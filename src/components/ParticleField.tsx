"use client";

import { useEffect, useRef } from "react";
import type { MotionValue } from "framer-motion";

export type ShapeId = "chart" | "radar" | "word";

interface Props {
  /** Real closing prices; the "chart" shape is drawn from these. */
  closes: number[];
  shape: ShapeId;
  word?: string;
  className?: string;
  /** 0 = formed, 1 = fully shattered outward in depth. Usually driven by scroll. */
  scatter?: MotionValue<number>;
}

type RGB = [number, number, number];
const PALETTE: Record<ShapeId, RGB[]> = {
  chart: [
    [94, 234, 212],
    [134, 239, 172],
    [167, 243, 208],
    [224, 255, 247],
  ],
  radar: [
    [139, 156, 255],
    [182, 156, 255],
    [214, 200, 255],
    [240, 236, 255],
  ],
  word: [
    [255, 138, 120],
    [255, 190, 170],
    [255, 228, 214],
    [255, 255, 255],
  ],
};

function sprite([r, g, b]: RGB): HTMLCanvasElement {
  const c = document.createElement("canvas");
  c.width = c.height = 24;
  const x = c.getContext("2d")!;
  const grd = x.createRadialGradient(12, 12, 0, 12, 12, 12);
  grd.addColorStop(0, `rgba(${r},${g},${b},1)`);
  grd.addColorStop(0.25, `rgba(${r},${g},${b},0.55)`);
  grd.addColorStop(1, `rgba(${r},${g},${b},0)`);
  x.fillStyle = grd;
  x.fillRect(0, 0, 24, 24);
  return c;
}

/** Draw a shape in white on an offscreen canvas, then sample its lit pixels as particle targets. */
function sample(shape: ShapeId, w: number, h: number, closes: number[], word: string, n: number): Float32Array<ArrayBuffer> {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x = c.getContext("2d")!;
  x.fillStyle = x.strokeStyle = "#fff";
  const wide = w > 760;
  // Keep the shape clear of the headline (top-left) on wide screens.
  const box = wide ? { l: w * 0.36, t: h * 0.16, r: w * 0.84, b: h * 0.74 } : { l: w * 0.06, t: h * 0.44, r: w * 0.94, b: h * 0.78 };
  const bw = box.r - box.l;
  const bh = box.b - box.t;

  if (shape === "chart" && closes.length > 2) {
    const data = closes.slice(-160);
    const lo = Math.min(...data);
    const hi = Math.max(...data);
    const px = (i: number) => box.l + (i / (data.length - 1)) * bw;
    const py = (v: number) => box.b - ((v - lo) / (hi - lo || 1)) * bh * 0.82;
    // fading area under the line
    const g = x.createLinearGradient(0, box.t, 0, box.b + 30);
    g.addColorStop(0, "rgba(255,255,255,0.2)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(px(0), box.b + 30);
    data.forEach((v, i) => x.lineTo(px(i), py(v)));
    x.lineTo(px(data.length - 1), box.b + 30);
    x.fill();
    x.lineWidth = 7;
    x.lineJoin = "round";
    x.beginPath();
    data.forEach((v, i) => (i ? x.lineTo(px(i), py(v)) : x.moveTo(px(i), py(v))));
    x.stroke();
    x.beginPath();
    x.arc(px(data.length - 1), py(data[data.length - 1]), 9, 0, Math.PI * 2);
    x.fill();
  } else if (shape === "radar") {
    const cx = box.l + bw / 2;
    const cy = box.t + bh / 2;
    const R = Math.min(bw, bh) * 0.56;
    x.lineWidth = 2.5;
    for (const k of [1, 0.72, 0.45, 0.18]) {
      x.beginPath();
      x.arc(cx, cy, R * k, 0, Math.PI * 2);
      x.stroke();
    }
    x.beginPath();
    x.moveTo(cx - R, cy);
    x.lineTo(cx + R, cy);
    x.moveTo(cx, cy - R);
    x.lineTo(cx, cy + R);
    x.stroke();
    // sweep wedge + a few blips
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, R);
    g.addColorStop(0, "rgba(255,255,255,0.75)");
    g.addColorStop(1, "rgba(255,255,255,0.15)");
    x.fillStyle = g;
    x.beginPath();
    x.moveTo(cx, cy);
    x.arc(cx, cy, R, -Math.PI / 2, -Math.PI / 2 + 0.9);
    x.closePath();
    x.fill();
    x.fillStyle = "#fff";
    for (const [a, d] of [
      [0.4, 0.6],
      [2.2, 0.38],
      [3.9, 0.8],
      [5.1, 0.55],
    ]) {
      x.beginPath();
      x.arc(cx + Math.cos(a) * R * d, cy + Math.sin(a) * R * d, 7, 0, Math.PI * 2);
      x.fill();
    }
  } else {
    const size = Math.min(bh * 0.6, (bw * 0.9) / (Math.max(4, word.length) * 0.74));
    const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-intertight").trim() || "system-ui";
    x.font = `800 ${size}px ${fam}, system-ui, sans-serif`;
    x.textAlign = "center";
    x.textBaseline = "middle";
    x.fillText(word, box.l + bw / 2, box.t + bh / 2);
  }

  const img = x.getImageData(0, 0, w, h).data;
  const pts: number[] = [];
  const step = w > 1000 ? 3 : 2;
  for (let yy = 0; yy < h; yy += step) {
    for (let xx = 0; xx < w; xx += step) {
      const a = img[(yy * w + xx) * 4 + 3];
      // keep a pixel with probability ~ its brightness so gradients read as density
      if (a > 20 && Math.random() * 255 < a) pts.push(xx, yy);
    }
  }
  const out = new Float32Array(n * 2);
  const count = pts.length / 2;
  for (let i = 0; i < n; i++) {
    const j = count ? Math.floor(Math.random() * count) : 0;
    out[i * 2] = count ? pts[j * 2] + (Math.random() - 0.5) * step : Math.random() * w;
    out[i * 2 + 1] = count ? pts[j * 2 + 1] + (Math.random() - 0.5) * step : Math.random() * h;
  }
  return out;
}

/**
 * Glowing particle field that morphs between shapes and scatters away from the
 * pointer — the "particle face / hands" look from award-style hero sections.
 */
export function ParticleField({ closes, shape, word = "RADAR", className, scatter }: Props) {
  const scatterRef = useRef(scatter);
  scatterRef.current = scatter;
  const ref = useRef<HTMLCanvasElement>(null);
  const api = useRef<{ setShape: (s: ShapeId) => void } | null>(null);
  const closesKey = closes.length ? `${closes.length}:${closes[closes.length - 1]}` : "0";

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d")!;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let w = 0;
    let h = 0;
    let n = 0;
    let pos: Float32Array<ArrayBuffer> = new Float32Array(0);
    let vel = new Float32Array(0);
    let tgt: Float32Array<ArrayBuffer> = new Float32Array(0);
    let seed = new Float32Array(0);
    let current: ShapeId = shape;
    let sprites = PALETTE[current].map(sprite);
    let morphAt = 0;
    const mouse = { x: -9999, y: -9999 };
    let raf = 0;
    let visible = true;

    const build = () => {
      const r = canvas.getBoundingClientRect();
      w = Math.max(1, Math.floor(r.width));
      h = Math.max(1, Math.floor(r.height));
      canvas.width = w * dpr;
      canvas.height = h * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const next = Math.round(Math.min(4200, Math.max(1200, (w * h) / 240)));
      if (next !== n) {
        n = next;
        pos = new Float32Array(n * 2);
        vel = new Float32Array(n * 2);
        seed = new Float32Array(n);
        for (let i = 0; i < n; i++) {
          pos[i * 2] = Math.random() * w;
          pos[i * 2 + 1] = Math.random() * h;
          seed[i] = Math.random();
        }
      }
      tgt = sample(current, w, h, closes, word, n);
      if (reduce) pos.set(tgt);
      morphAt = performance.now();
    };

    const setShape = (s: ShapeId) => {
      if (s === current && tgt.length) return;
      current = s;
      tgt = sample(s, w, h, closes, word, n);
      morphAt = performance.now();
      window.setTimeout(() => (sprites = PALETTE[s].map(sprite)), 380);
      if (reduce) {
        pos.set(tgt);
        sprites = PALETTE[s].map(sprite);
        draw(performance.now());
      }
    };
    api.current = { setShape };

    const draw = (now: number) => {
      ctx.globalCompositeOperation = "source-over";
      ctx.clearRect(0, 0, w, h);
      ctx.globalCompositeOperation = "lighter";
      const since = (now - morphAt) / 1000;
      const t = now / 1000;
      const sc = Math.max(0, Math.min(1, scatterRef.current?.get() ?? 0));
      const ease = sc * sc * (3 - 2 * sc);
      const cx = w * (w > 760 ? 0.6 : 0.5);
      const cy = h * 0.5;
      const reach = Math.hypot(w, h) * 0.9;
      for (let i = 0; i < n; i++) {
        const ix = i * 2;
        const iy = ix + 1;
        const s = seed[i];
        // Shatter: push each target outward from the centre and twist it, deeper particles travel further.
        let gx = tgt[ix];
        let gy = tgt[iy];
        if (ease > 0) {
          const ox = gx - cx;
          const oy = gy - cy;
          const ang = Math.atan2(oy, ox) + ease * (s - 0.5) * 1.6;
          const dist = Math.hypot(ox, oy) + ease * reach * (0.25 + s * s * 0.9);
          gx = cx + Math.cos(ang) * dist;
          gy = cy + Math.sin(ang) * dist - ease * 60 * s;
        }
        if (!reduce) {
          // staggered start makes the morph flow across the field
          const active = since > s * 0.9 || ease > 0;
          const k = active ? 0.018 + s * 0.02 + ease * 0.05 : 0.002;
          let ax = (gx - pos[ix]) * k + Math.sin(t * 1.3 + s * 40) * 0.05;
          let ay = (gy - pos[iy]) * k + Math.cos(t * 1.1 + s * 30) * 0.05;
          const dx = pos[ix] - mouse.x;
          const dy = pos[iy] - mouse.y;
          const d2 = dx * dx + dy * dy;
          if (d2 < 14400) {
            const f = (1 - Math.sqrt(d2) / 120) * 2.4;
            const d = Math.sqrt(d2) || 1;
            ax += (dx / d) * f;
            ay += (dy / d) * f;
          }
          vel[ix] = (vel[ix] + ax) * 0.86;
          vel[iy] = (vel[iy] + ay) * 0.86;
          pos[ix] += vel[ix];
          pos[iy] += vel[iy];
        }
        if (reduce && ease > 0) {
          pos[ix] = gx;
          pos[iy] = gy;
        }
        const twinkle = 0.55 + 0.45 * Math.sin(t * 2 + s * 60);
        // Closer (higher-seed) particles grow as they fly at the viewer.
        const size = (2.6 + s * 5.2) * (0.8 + 0.35 * twinkle) * (1 + ease * s * s * 5);
        ctx.globalAlpha = (0.35 + 0.55 * twinkle) * (1 - ease * 0.55);
        ctx.drawImage(sprites[Math.floor(s * sprites.length)], pos[ix] - size / 2, pos[iy] - size / 2, size, size);
      }
      ctx.globalAlpha = 1;
    };

    const loop = (now: number) => {
      if (visible && document.visibilityState === "visible") draw(now);
      raf = requestAnimationFrame(loop);
    };

    build();
    if (reduce) draw(performance.now());
    else raf = requestAnimationFrame(loop);

    const ro = new ResizeObserver(() => {
      build();
      if (reduce) draw(performance.now());
    });
    ro.observe(canvas);
    const io = new IntersectionObserver(([e]) => (visible = e.isIntersecting));
    io.observe(canvas);
    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      mouse.x = e.clientX - r.left;
      mouse.y = e.clientY - r.top;
    };
    const onLeave = () => {
      mouse.x = mouse.y = -9999;
    };
    const host = canvas.parentElement ?? canvas;
    host.addEventListener("pointermove", onMove);
    host.addEventListener("pointerleave", onLeave);

    return () => {
      cancelAnimationFrame(raf);
      ro.disconnect();
      io.disconnect();
      host.removeEventListener("pointermove", onMove);
      host.removeEventListener("pointerleave", onLeave);
      api.current = null;
    };
    // Rebuild only when the real data changes; shape changes go through setShape.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [closesKey, word]);

  useEffect(() => {
    api.current?.setShape(shape);
  }, [shape]);

  return <canvas ref={ref} className={className} aria-hidden />;
}
