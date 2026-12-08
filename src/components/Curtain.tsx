"use client";

import { useEffect, useRef, useState } from "react";
import { animate, motion, useMotionValue, useTransform } from "framer-motion";
import type { View } from "./AppProvider";
import { scrollToTarget } from "@/lib/smoothScroll";

const EXPO = [0.76, 0, 0.24, 1] as const;

const LABEL: Record<View, { no: string; name: string; sub: string }> = {
  utama: { no: "00", name: "Utama", sub: "Radar Ilmu Saham" },
  monitor: { no: "01", name: "Monitor Live", sub: "MYX · US · Pelan dagangan" },
  cadangan: { no: "02", name: "Cadangan", sub: "Swing · BTST · Intraday · Fibonacci · Gann" },
  ipo: { no: "03", name: "IPO", sub: "Bursa Malaysia · Analisis A–Z · Akan datang" },
  ilmu: { no: "04", name: "Pusat Ilmu", sub: "Akademi A–Z · Kad visual · Perpustakaan · Kamus" },
  terminal: { no: "05", name: "Terminal & Plan", sub: "Carta sebenar · Pelan risiko" },
  fibonacci: { no: "06", name: "Fibonacci", sub: "Retracement · Extension" },
  "pro-data": { no: "07", name: "Pro-Data", sub: "Data Yahoo Finance" },
};

/**
 * Page transition: an ink panel wipes up over the old view carrying the
 * destination's name, the view swaps (and scroll resets) while covered, then
 * the panel lifts off the top. Returns the view that should be rendered.
 */
export function useCurtain(view: View) {
  const [shown, setShown] = useState(view);
  const [target, setTarget] = useState<View | null>(null);
  const cover = useMotionValue(0); // 0 hidden below → 1 covering → 2 gone above
  const busy = target !== null;
  const latest = useRef(view);
  latest.current = view;

  // Runs on each navigation; a navigation that arrives mid-transition is
  // picked up when the curtain lifts (busy → false re-runs this effect).
  useEffect(() => {
    if (view === shown || busy) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      setShown(view);
      scrollToTarget(0, { immediate: true });
      return;
    }
    setTarget(view);
    cover.set(0);
    animate(cover, 1, {
      duration: 0.75,
      ease: EXPO,
      onComplete: () => {
        const next = latest.current;
        setShown(next);
        setTarget(next);
        scrollToTarget(0, { immediate: true });
        window.setTimeout(() => {
          animate(cover, 2, {
            duration: 0.85,
            ease: EXPO,
            onComplete: () => {
              setTarget(null);
              cover.set(0);
            },
          });
        }, 260);
      },
    });
  }, [view, shown, busy, cover]);

  return { shown, curtain: <CurtainPanel cover={cover} target={target} /> };
}

function CurtainPanel({ cover, target }: { cover: ReturnType<typeof useMotionValue<number>>; target: View | null }) {
  // Panel: rises from below (clip from bottom), leaves upward (clip from top).
  const clip = useTransform(cover, (c) =>
    c <= 1 ? `inset(${(1 - c) * 100}% 0% 0% 0%)` : `inset(0% 0% ${(c - 1) * 100}% 0%)`,
  );
  // Accent sheet trails the main panel a little for depth.
  const clip2 = useTransform(cover, (c) => {
    const k = Math.min(2, Math.max(0, c * 1.12 - 0.06));
    return k <= 1 ? `inset(${(1 - k) * 100}% 0% 0% 0%)` : `inset(0% 0% ${Math.min(100, (k - 1) * 100)}% 0%)`;
  });
  const textY = useTransform(cover, [0, 1, 2], ["60%", "0%", "-60%"]);
  const textO = useTransform(cover, [0, 0.55, 1, 1.45, 2], [0, 0.2, 1, 0.2, 0]);
  const lineW = useTransform(cover, [0.4, 1, 1.6], ["0%", "100%", "100%"]);

  if (!target) return null;
  const l = LABEL[target];
  return (
    <div className="pointer-events-auto fixed inset-0 z-[150]" aria-hidden>
      <motion.div className="absolute inset-0 bg-[#e8463a]" style={{ clipPath: clip2 }} />
      <motion.div className="absolute inset-0 flex flex-col justify-between bg-[#0b0910] p-6 text-white sm:p-10" style={{ clipPath: clip }}>
        <div className="flex items-center justify-between">
          <p className="num text-[10px] uppercase tracking-[0.24em] text-white/50">Radar Ilmu Saham</p>
          <p className="num text-[10px] uppercase tracking-[0.24em] text-white/50">{l.no} / 07</p>
        </div>
        <div className="overflow-hidden">
          <motion.div style={{ y: textY, opacity: textO }}>
            <p className="num mb-4 text-[11px] uppercase tracking-[0.24em] text-[#e8463a]">{l.sub}</p>
            <p className="hero-type text-[clamp(3.2rem,12vw,10rem)] leading-[0.92] text-white">{l.name}</p>
          </motion.div>
        </div>
        <div className="h-px w-full bg-white/10">
          <motion.div className="h-full bg-white/70" style={{ width: lineW }} />
        </div>
      </motion.div>
    </div>
  );
}
