"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { motion, useMotionTemplate, useScroll, useSpring, useTransform, type MotionValue } from "framer-motion";
import { ALL, INDEX } from "@/data/universe";
import { useCandles } from "@/hooks/useCandles";
import { useNow } from "@/hooks/useNow";
import { INTRO_EVENT, isIntroDone } from "@/lib/intro";
import type { Candle } from "@/lib/types";
import { mytTime, pct, price, snapTime } from "@/utils/format";
import { useApp } from "./AppProvider";
import { ParticleField, type ShapeId } from "./ParticleField";
import { cx } from "./ui";

const SHAPES: { id: ShapeId; no: string; label: string; caption: string }[] = [
  { id: "chart", no: "01", label: "Carta FBMKLCI", caption: "Zarah membentuk carta sebenar FBMKLCI · 160 hari dagangan" },
  { id: "radar", no: "02", label: "Radar setup", caption: "Pengimbas BTST · Intraday · Swing merentas 37 kaunter" },
  { id: "word", no: "03", label: "Radar Ilmu", caption: "32 pelajaran A–Z · 33 kad Pusat Ilmu · Bahasa Melayu" },
];
const CYCLE_MS = 6500;
const EASE = [0.22, 1, 0.36, 1] as const;

export function useIntro() {
  const [done, setDone] = useState(isIntroDone);
  useEffect(() => {
    if (done) return;
    const on = () => setDone(true);
    window.addEventListener(INTRO_EVENT, on);
    return () => window.removeEventListener(INTRO_EVENT, on);
  }, [done]);
  return done;
}

/** Mask-reveal a line of thin display type, word by word, once `play` is true. */
function Line({ text, play, delay = 0, className }: { text: string; play: boolean; delay?: number; className?: string }) {
  return (
    <span className={cx("block", className)}>
      {text.split(" ").map((w, i) => (
        <span key={i} className="inline-block overflow-hidden pb-[0.08em] align-bottom">
          <motion.span
            className="inline-block"
            initial={{ y: "110%" }}
            animate={play ? { y: "0%" } : { y: "110%" }}
            transition={{ duration: 1.1, ease: EASE, delay: delay + i * 0.07 }}
          >
            {w}
            {" "}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

/**
 * Foreground layer of huge, soft candlesticks (real FBMKLCI bars) that rises
 * faster than the scene behind it — the "clouds" in the Momentum transition.
 */
function CandleFog({ candles, y, opacity }: { candles: Candle[]; y: MotionValue<string>; opacity: MotionValue<number> }) {
  const bars = candles.slice(-26);
  if (bars.length < 5) return null;
  const lo = Math.min(...bars.map((b) => b.l));
  const hi = Math.max(...bars.map((b) => b.h));
  const H = 600;
  const sy = (v: number) => H - ((v - lo) / (hi - lo || 1)) * (H * 0.75) - 40;
  const step = 1600 / bars.length;
  return (
    <motion.svg
      aria-hidden
      viewBox="0 0 1600 600"
      preserveAspectRatio="xMidYMax slice"
      className="pointer-events-none absolute inset-x-0 bottom-0 h-[70%] w-full"
      style={{ y, opacity, filter: "blur(14px)" }}
    >
      <defs>
        <linearGradient id="fog-up" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5eead4" stopOpacity="0.55" />
          <stop offset="1" stopColor="#0b0910" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="fog-down" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#ff8a78" stopOpacity="0.5" />
          <stop offset="1" stopColor="#0b0910" stopOpacity="0" />
        </linearGradient>
      </defs>
      {bars.map((b, i) => {
        const up = b.c >= b.o;
        const top = sy(Math.max(b.o, b.c));
        return (
          <g key={b.t}>
            <rect x={i * step + step * 0.47} y={sy(b.h)} width={step * 0.06} height={H} fill={up ? "url(#fog-up)" : "url(#fog-down)"} />
            <rect x={i * step + step * 0.18} y={top} width={step * 0.64} height={H} rx={step * 0.08} fill={up ? "url(#fog-up)" : "url(#fog-down)"} />
          </g>
        );
      })}
    </motion.svg>
  );
}

export function CinematicHero() {
  const { market, navigate } = useApp();
  const now = useNow();
  const intro = useIntro();
  const { data } = useCandles([INDEX.symbol], "1d");
  const series = data[INDEX.symbol];
  const real = !!series && series.source !== "ilustrasi";
  const closes = real ? series.candles.map((c) => c.c) : [];
  const [shape, setShape] = useState<ShapeId>("chart");
  const [tick, setTick] = useState(0);

  // ── Scroll choreography (the stage stays pinned for ~1.3 extra screens) ──
  const wrap = useRef<HTMLElement>(null);
  const { scrollYProgress: raw } = useScroll({ target: wrap, offset: ["start start", "end end"] });
  const p = useSpring(raw, { stiffness: 140, damping: 30, mass: 0.4 });
  const headY = useTransform(p, [0, 0.32], ["0%", "-150%"]);
  const paraOpacity = useTransform(p, [0, 0.18], [1, 0]);
  const paraY = useTransform(p, [0, 0.25], [0, -40]);
  const scatter = useTransform(p, [0.12, 0.72], [0, 1]);
  const fogY = useTransform(p, [0, 0.9], ["55%", "-25%"]);
  const fogOpacity = useTransform(p, [0.02, 0.25, 0.85, 1], [0, 0.95, 0.95, 0.5]);
  const secondY = useTransform(p, [0.42, 0.7], ["115%", "0%"]);
  const stageScale = useTransform(p, [0.8, 1], [1, 0.93]);
  const stageRadius = useTransform(p, [0.8, 1], [28, 44]);
  const dim = useTransform(p, [0.55, 1], [0, 0.45]);
  const railOpacity = useTransform(p, [0, 0.12], [1, 0]);
  const hintOpacity = useTransform(p, [0, 0.06], [1, 0]);
  const radius = useMotionTemplate`${stageRadius}px`;

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setTimeout(() => {
      // hold the current shape while the user is scrubbing the scene
      if (raw.get() > 0.08) return setTick((t) => t + 1);
      setShape((s) => SHAPES[(SHAPES.findIndex((x) => x.id === s) + 1) % SHAPES.length].id);
    }, CYCLE_MS);
    return () => window.clearTimeout(id);
  }, [shape, tick, raw]);

  const pick = (s: ShapeId) => {
    setShape(s);
    setTick((t) => t + 1);
  };

  const klci = market.quotes[INDEX.symbol];
  const realCount = Object.values(market.quotes).filter((q) => q.source !== "rujukan").length;
  const active = SHAPES.find((s) => s.id === shape)!;
  const live = (market.feeds?.liveCount ?? 0) > 0;

  return (
    <section ref={wrap} aria-labelledby="hero-title" className="relative h-[230svh] px-3 sm:px-5">
      <div className="sticky top-[64px] pt-3 sm:pt-4">
        <motion.div
          className="stage relative isolate h-[max(560px,calc(100svh-84px))] overflow-hidden text-white will-change-transform"
          style={{ scale: stageScale, borderRadius: radius }}
          initial={{ filter: "brightness(0.15) blur(6px)" }}
          animate={intro ? { filter: "brightness(1) blur(0px)" } : undefined}
          transition={{ duration: 1.6, ease: EASE }}
        >
          <motion.div
            className="absolute inset-0"
            initial={{ scale: 1.12 }}
            animate={intro ? { scale: 1 } : undefined}
            transition={{ duration: 1.8, ease: EASE }}
          >
            <ParticleField closes={closes} shape={shape} word="RADAR" scatter={scatter} className="absolute inset-0 h-full w-full" />
          </motion.div>
          <div className="stage-vignette pointer-events-none absolute inset-0" aria-hidden />
          {real && <CandleFog candles={series.candles} y={fogY} opacity={fogOpacity} />}
          <motion.div className="pointer-events-none absolute inset-0 bg-[#06060a]" style={{ opacity: dim }} aria-hidden />

          {/* top-left: kicker + headline (pushed up and clipped on scroll) */}
          <div className="pointer-events-none absolute left-5 right-5 top-6 sm:left-10 sm:top-10 lg:right-auto lg:max-w-[52%]">
            <motion.p
              className="num flex items-center gap-2 text-[10px] uppercase tracking-[0.2em] text-white/60"
              initial={{ opacity: 0 }}
              animate={intro ? { opacity: 1 } : undefined}
              transition={{ duration: 0.8, delay: 0.3 }}
            >
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-[#5eead4]" /> Radar Ilmu Saham · Bursa MYX & US
            </motion.p>
            <div className="mt-5 overflow-hidden">
              <motion.h1 id="hero-title" className="hero-type text-[clamp(2.6rem,6.6vw,6.4rem)]" style={{ y: headY }}>
                <Line text="Data sebenar," play={intro} delay={0.15} />
                <span className="sr-only"> keputusan tenang.</span>
              </motion.h1>
            </div>
            <motion.p className="mt-5 max-w-[40ch] text-[14px] leading-relaxed text-white/60 sm:text-[15px]" style={{ opacity: paraOpacity, y: paraY }}>
              Harga dan carta dari Yahoo Finance &amp; TradingView, pelan BTST · Intraday · Swing, dan 32 pelajaran A–Z — untuk kaunter patuh Syariah.
            </motion.p>
          </div>

          {/* second half of the headline rises from a mask as the chart shatters */}
          <div className="pointer-events-none absolute inset-x-5 bottom-[8.5rem] overflow-hidden text-center sm:inset-x-10 sm:bottom-36" aria-hidden>
            <motion.p className="hero-type text-[clamp(2.8rem,9vw,9rem)]" style={{ y: secondY }}>
              keputusan tenang.
            </motion.p>
          </div>

          {/* right rail: shape selector */}
          <motion.nav
            aria-label="Bentuk zarah"
            className="absolute right-5 top-1/2 hidden -translate-y-1/2 flex-col gap-3 sm:right-8 md:flex"
            style={{ opacity: railOpacity }}
          >
            {SHAPES.map((s) => (
              <button key={s.id} type="button" onClick={() => pick(s.id)} aria-pressed={shape === s.id} className="group flex cursor-pointer items-center justify-end gap-3 text-right">
                <span className={cx("num text-[10px] uppercase tracking-[0.18em] transition-colors", shape === s.id ? "text-white" : "text-white/35 group-hover:text-white/70")}>
                  {s.no} · {s.label}
                </span>
                <span className={cx("h-px transition-all duration-500", shape === s.id ? "w-10 bg-white" : "w-4 bg-white/30 group-hover:w-6")} />
              </button>
            ))}
          </motion.nav>

          {/* caption + scroll hint */}
          <motion.div className="pointer-events-none absolute bottom-[6.2rem] left-5 hidden sm:left-10 sm:block" style={{ opacity: railOpacity }}>
            <motion.p
              key={shape}
              className="num text-[10px] uppercase tracking-[0.18em] text-white/45"
              initial={{ opacity: 0, x: -8 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ duration: 0.6, ease: EASE }}
            >
              {active.no} — {active.caption}
            </motion.p>
          </motion.div>
          <motion.div
            className="num pointer-events-none absolute bottom-[6.2rem] left-1/2 hidden -translate-x-1/2 flex-col items-center gap-1 text-[10px] uppercase tracking-[0.2em] text-white/50 md:flex"
            style={{ opacity: hintOpacity }}
            aria-hidden
          >
            Skrol
            <motion.span animate={{ y: [0, 5, 0] }} transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}>
              <ChevronDown className="h-4 w-4" />
            </motion.span>
          </motion.div>

          {/* bottom bar: CTAs + real stats */}
          <div className="absolute inset-x-0 bottom-0 flex flex-col gap-4 border-t border-white/10 bg-black/25 px-5 py-4 backdrop-blur-md sm:flex-row sm:items-center sm:justify-between sm:px-10 sm:py-5">
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => navigate("monitor")}
                className="group inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-full bg-white px-5 text-[13px] font-semibold text-[#0b0b10] transition-transform hover:-translate-y-0.5"
              >
                Pantau saham live <ArrowRight aria-hidden className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </button>
              <button
                type="button"
                onClick={() => navigate("ilmu", { tab: "akademi" })}
                className="inline-flex min-h-[44px] cursor-pointer items-center rounded-full border border-white/25 px-5 text-[13px] text-white transition-colors hover:border-white/60 hover:bg-white/5"
              >
                Mula belajar A–Z
              </button>
            </div>
            <dl className="num grid grid-cols-3 gap-4 text-[11px] sm:gap-8 [&_dt]:tracking-[0.08em] sm:[&_dt]:tracking-[0.16em]">
              <div>
                <dt className="uppercase text-white/45">FBMKLCI</dt>
                <dd className="mt-1 text-[15px] tabular-nums">
                  {klci && klci.source !== "rujukan" ? price(klci.price, "PTS") : "—"}{" "}
                  {klci && klci.source !== "rujukan" && <span className={klci.changePct >= 0 ? "text-[#5eead4]" : "text-[#ff8a78]"}>{pct(klci.changePct)}</span>}
                </dd>
              </div>
              <div>
                <dt className="uppercase text-white/45">Harga sebenar</dt>
                <dd className="mt-1 text-[15px] tabular-nums">
                  {realCount}/{ALL.length} <span className="text-white/45">kaunter</span>
                </dd>
              </div>
              <div>
                <dt className="uppercase text-white/45">{live ? "Langsung" : "Yahoo Finance"}</dt>
                <dd className="mt-1 text-[15px] tabular-nums">{live ? (now ? `${mytTime(now)} MYT` : "—") : market.snapshotAt ? snapTime(market.snapshotAt).replace(/ \d{4},/, "") : "Memuat…"}</dd>
              </div>
            </dl>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
