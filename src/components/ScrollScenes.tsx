"use client";

import { useMemo, useRef, useState } from "react";
import {
  AnimatePresence,
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { BY_SYMBOL, STOCKS, type Instrument } from "@/data/universe";
import { useCandles, withLivePrice } from "@/hooks/useCandles";
import { useShariah } from "@/hooks/useShariah";
import type { Candle } from "@/lib/types";
import { analyse } from "@/utils/indicators";
import { pct, price } from "@/utils/format";
import { useApp } from "./AppProvider";
import { buildPlan, PLAN_LABEL, type PlanMode } from "./Monitor";
import { cx } from "./ui";

const EASE = [0.22, 1, 0.36, 1] as const;

/** Real-close sparkline with optional horizontal price levels (entry / stop / targets). */
function Spark({ candles, levels = [], className }: { candles: Candle[]; levels?: { v: number; color: string; label: string }[]; className?: string }) {
  const W = 320;
  const H = 120;
  const cs = candles.slice(-60);
  if (cs.length < 2) return <div className={className} />;
  const vals = [...cs.map((c) => c.c), ...levels.map((l) => l.v)];
  const lo = Math.min(...vals);
  const hi = Math.max(...vals);
  const pad = (hi - lo) * 0.08 || 1;
  const y = (v: number) => H - ((v - lo + pad) / (hi - lo + pad * 2)) * H;
  const x = (i: number) => (i / (cs.length - 1)) * W;
  const d = cs.map((c, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(c.c).toFixed(1)}`).join("");
  const up = cs[cs.length - 1].c >= cs[0].c;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className={className} preserveAspectRatio="none" aria-hidden>
      <defs>
        <linearGradient id={`sp-${up}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={up ? "#16a97a" : "#ef6a5f"} stopOpacity="0.28" />
          <stop offset="1" stopColor={up ? "#16a97a" : "#ef6a5f"} stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={`${d}L${W},${H}L0,${H}Z`} fill={`url(#sp-${up})`} />
      <path d={d} fill="none" stroke={up ? "#16a97a" : "#ef6a5f"} strokeWidth="2" vectorEffect="non-scaling-stroke" />
      {levels.map((l) => (
        <motion.g key={l.label} initial={false} animate={{ y: y(l.v) }} transition={{ duration: 0.9, ease: EASE }}>
          <line x1="0" x2={W} y1="0" y2="0" stroke={l.color} strokeWidth="1.2" strokeDasharray="5 4" vectorEffect="non-scaling-stroke" />
        </motion.g>
      ))}
    </svg>
  );
}

/** Glass stock card with real price, change and 60-day line. */
function StockCard({ inst, className }: { inst: Instrument; className?: string }) {
  const { market } = useApp();
  const { data } = useCandles([inst.symbol], "1d");
  const q = market.quotes[inst.symbol];
  const s = data[inst.symbol];
  const candles = s && s.source !== "ilustrasi" ? withLivePrice(s, q?.price) : [];
  return (
    <div className={cx("rounded-[26px] border border-white/70 bg-white/70 p-6 shadow-[0_40px_80px_-30px_rgba(30,30,60,0.45)] backdrop-blur-xl", className)}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="num text-[11px] uppercase tracking-[0.18em] text-faint">{inst.market === "MYX" ? `Bursa · ${inst.code}` : "NASDAQ / NYSE"}</p>
          <p className="display mt-1 text-[clamp(1.8rem,3vw,2.6rem)] text-ink">{inst.short}</p>
          <p className="text-[12px] text-mute">{q?.name ?? inst.name}</p>
        </div>
        <span className="num rounded-full border border-up/40 px-2.5 py-1 text-[10px] uppercase tracking-wider text-up">◆ Patuh Syariah</span>
      </div>
      <Spark candles={candles} className="mt-4 h-[110px] w-full" />
      <div className="mt-3 flex items-baseline justify-between">
        <p className="num text-2xl tabular-nums text-ink">
          <span className="mr-1 text-[11px] text-faint">{inst.currency}</span>
          {q && q.source !== "rujukan" ? price(q.price, inst.currency) : "—"}
        </p>
        {q && q.source !== "rujukan" && <p className={cx("num text-sm tabular-nums", q.changePct >= 0 ? "text-up" : "text-down")}>{pct(q.changePct)}</p>}
      </div>
      <p className="num mt-2 text-[10px] uppercase tracking-[0.14em] text-faint">Yahoo Finance · 60 hari</p>
    </div>
  );
}

/* ───────────────────────── Scene: text behind the object ───────────────────────── */

/**
 * Giant "SYARIAH" sits between two real stock cards: one behind the word, one in
 * front of it, both turning in 3D as you scroll (the CSWATCH "RESISTANT" layering).
 */
export function SyariahScene() {
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  const wordX = useTransform(p, [0, 1], ["14%", "-14%"]);
  const frontRotY = useTransform(p, [0.1, 0.9], [-32, 22]);
  const frontRotX = useTransform(p, [0.1, 0.9], [14, -8]);
  const frontY = useTransform(p, [0, 1], [120, -120]);
  const backRotY = useTransform(p, [0.1, 0.9], [24, -18]);
  const backY = useTransform(p, [0, 1], [40, -60]);
  const sideOpacity = useTransform(p, [0.25, 0.4, 0.75, 0.9], [0, 1, 1, 0]);

  const patuh = STOCKS.filter((s) => s.shariah === "patuh");
  const sh = useShariah();
  const nMyx = sh.list.filter((x) => x.market === "MYX").length;
  const { navigate } = useApp();
  const front = BY_SYMBOL["5347.KL"] ?? patuh[0];
  const back = patuh.find((s) => s.market === "US") ?? patuh[1];

  return (
    <section ref={ref} aria-labelledby="syariah-title" className="relative overflow-x-clip px-3 py-24 sm:px-5 sm:py-32">
      <div className="relative mx-auto flex min-h-[86svh] max-w-[1400px] items-center justify-center [perspective:1400px]">
        {/* back card: behind the word */}
        <motion.div className="absolute left-[4%] top-[8%] w-[min(300px,62vw)] opacity-70 blur-[1.5px] max-md:hidden" style={{ rotateY: backRotY, y: backY, rotateZ: -6 }}>
          <StockCard inst={back} />
        </motion.div>

        {/* the giant word */}
        <motion.h2
          id="syariah-title"
          className="pointer-events-none relative z-10 whitespace-nowrap text-center font-[family-name:var(--font-display)] text-[clamp(4.5rem,21vw,22rem)] font-extrabold leading-none tracking-[-0.06em] text-ink"
          style={{ x: wordX }}
        >
          SYARIAH
        </motion.h2>

        {/* front card: in front of the word */}
        <motion.div className="absolute z-20 w-[min(360px,78vw)] [transform-style:preserve-3d]" style={{ rotateY: frontRotY, rotateX: frontRotX, y: frontY }}>
          <StockCard inst={front} />
        </motion.div>

        <motion.div className="absolute bottom-0 left-0 z-30 max-w-[30ch]" style={{ opacity: sideOpacity }}>
          <p className="num text-[10px] uppercase tracking-[0.2em] text-crimson">02 / Patuh Syariah sahaja</p>
          <p className="mt-2 text-[14px] leading-relaxed text-mute">
            {nMyx ? `${nMyx} kaunter Bursa patuh Syariah` : `${patuh.length} kaunter patuh Syariah`} boleh dicari dengan harga sebenar TradingView. Rujukan: senarai SC
            Malaysia (MYX) dan saringan AAOIFI (US).
          </p>
          <button
            type="button"
            onClick={() => navigate("monitor", { scrollTo: "cari-syariah" })}
            className="num mt-3 inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-full bg-ink px-4 text-[11px] uppercase tracking-wider text-canvas transition-transform duration-200 hover:-translate-y-0.5"
          >
            Cari saham Syariah →
          </button>
        </motion.div>
        <motion.p
          className="num absolute bottom-0 right-0 z-30 hidden text-right text-[10px] uppercase tracking-[0.2em] text-faint sm:block"
          style={{ opacity: sideOpacity }}
        >
          Indikatif · sahkan sebelum membeli
        </motion.p>
      </div>
    </section>
  );
}

/* ───────────────────────── Scene: pinned plan sequence ───────────────────────── */

const STEPS: { mode: PlanMode; ghost: string; title: string[]; body: string }[] = [
  { mode: "BTST", ghost: "BTST", title: ["Beli hari ini,", "jual esok."], body: "Masuk menjelang tutup pasaran bila momentum kuat, keluar pada sesi pagi esok." },
  { mode: "INTRADAY", ghost: "INTRADAY", title: ["Masuk dan keluar", "hari yang sama."], body: "Henti rugi ketat berasaskan ATR — tiada posisi dibawa semalaman." },
  { mode: "SWING", ghost: "SWING", title: ["Tunggang trend", "beberapa hari."], body: "Masuk pada pullback ke EMA, sasaran berlapis TP1 · TP2 · TP3." },
];

function MaskLines({ lines, k }: { lines: string[]; k: string }) {
  return (
    <span className="block">
      {lines.map((l, i) => (
        <span key={i} className="block overflow-hidden pb-[0.06em]">
          <motion.span
            key={k + i}
            className="block"
            initial={{ y: "110%" }}
            animate={{ y: "0%" }}
            exit={{ y: "-110%" }}
            transition={{ duration: 0.75, ease: EASE, delay: i * 0.08 }}
          >
            {l}
          </motion.span>
        </span>
      ))}
    </span>
  );
}

function Ghost({ text, x }: { text: string; x: MotionValue<string> }) {
  return (
    <motion.p
      aria-hidden
      className="pointer-events-none absolute left-0 top-1/2 -translate-y-1/2 whitespace-nowrap font-[family-name:var(--font-display)] text-[clamp(8rem,30vw,30rem)] font-extrabold leading-none tracking-[-0.05em] text-transparent [-webkit-text-stroke:1.5px_var(--line)]"
      style={{ x }}
    >
      <AnimatePresence mode="wait">
        <motion.span key={text} className="inline-block" initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -40 }} transition={{ duration: 0.7, ease: EASE }}>
          {text}
        </motion.span>
      </AnimatePresence>
    </motion.p>
  );
}

/**
 * Pinned for three screens: one trade-plan card persists and travels while the
 * plan switches BTST → Intraday → Swing (the MOXLAB hand-off), with real numbers.
 */
export function PlanScene() {
  const { market, navigate } = useApp();
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end end"] });
  const p = useSpring(scrollYProgress, { stiffness: 120, damping: 30, mass: 0.4 });
  const [step, setStep] = useState(0);
  useMotionValueEvent(scrollYProgress, "change", (v) => setStep(Math.min(2, Math.max(0, Math.floor(v * 3 - 0.0001)))));

  const ghostX = useTransform(p, [0, 1], ["4%", "-38%"]);
  const cardX = useTransform(p, [0, 0.33, 0.66, 1], ["0%", "-10%", "6%", "-4%"]);
  const cardRot = useTransform(p, [0, 0.33, 0.66, 1], [-5, 3, -2, 4]);
  const cardY = useTransform(p, [0, 0.5, 1], [30, -20, 10]);
  const bar = useTransform(p, [0, 1], ["0%", "100%"]);

  const inst = BY_SYMBOL["5347.KL"];
  const { data } = useCandles([inst.symbol], "1d");
  const q = market.quotes[inst.symbol];
  const s = data[inst.symbol];
  const real = !!s && s.source !== "ilustrasi";
  const candles = useMemo(() => (real ? withLivePrice(s, q?.price) : []), [real, s, q?.price]);
  const snap = useMemo(() => (candles.length > 30 ? analyse(candles) : null), [candles]);
  const st = STEPS[step];
  const plan = snap && q && q.source !== "rujukan" ? buildPlan(inst, snap, candles, q.price, st.mode) : null;

  const rows: [string, number | undefined, string][] = [
    ["Masuk", plan?.entry, "text-ink"],
    ["Cut loss", plan?.stop, "text-down"],
    ["TP1", plan?.tp1, "text-up"],
    ["TP2", plan?.tp2, "text-up"],
  ];

  return (
    <section ref={ref} aria-labelledby="plan-title" className="relative h-[320svh]">
      <div className="sticky top-[56px] flex h-[calc(100svh-56px)] items-center overflow-hidden px-4 sm:px-10">
        <Ghost text={st.ghost} x={ghostX} />

        <div className="relative z-10 mx-auto grid w-full max-w-[1300px] grid-cols-1 items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
          <div>
            <p className="num text-[10px] uppercase tracking-[0.2em] text-crimson">
              03 / Pelan dagangan · {String(step + 1).padStart(2, "0")} — 03
            </p>
            <h2 id="plan-title" className="hero-type mt-4 text-[clamp(2.4rem,5.4vw,5.2rem)] text-ink">
              <AnimatePresence mode="wait">
                <MaskLines key={st.mode} k={st.mode} lines={st.title} />
              </AnimatePresence>
            </h2>
            <AnimatePresence mode="wait">
              <motion.p
                key={st.mode}
                className="mt-6 max-w-[42ch] text-[15px] leading-relaxed text-mute"
                initial={{ opacity: 0, y: 14 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.5, ease: EASE }}
              >
                {st.body}
              </motion.p>
            </AnimatePresence>
            <div className="mt-8 flex items-center gap-4">
              {STEPS.map((x, i) => (
                <span key={x.mode} className={cx("num text-[11px] uppercase tracking-[0.16em] transition-colors duration-500", i === step ? "text-ink" : "text-faint")}>
                  {PLAN_LABEL[x.mode]}
                </span>
              ))}
            </div>
            <div className="mt-3 h-px w-full max-w-[360px] bg-hair">
              <motion.div className="h-full bg-crimson" style={{ width: bar }} />
            </div>
          </div>

          {/* the persistent, travelling card */}
          <motion.div
            className="mx-auto w-full max-w-[440px] rounded-[28px] border border-white/70 bg-white/75 p-6 shadow-[0_50px_100px_-40px_rgba(30,30,60,0.5)] backdrop-blur-xl sm:p-8"
            style={{ x: cardX, rotate: cardRot, y: cardY }}
          >
            <div className="flex items-start justify-between">
              <div>
                <p className="num text-[10px] uppercase tracking-[0.18em] text-faint">Pelan {PLAN_LABEL[st.mode]} · data Yahoo</p>
                <p className="display mt-1 text-4xl text-ink">{inst.short}</p>
              </div>
              <AnimatePresence mode="wait">
                <motion.span
                  key={st.mode}
                  className="num rounded-full bg-ink px-3 py-1 text-[11px] uppercase tracking-wider text-canvas"
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.35 }}
                >
                  {plan ? `RRR 1:${plan.rrr.toFixed(1)}` : PLAN_LABEL[st.mode]}
                </motion.span>
              </AnimatePresence>
            </div>
            <Spark
              candles={candles}
              className="mt-5 h-[130px] w-full"
              levels={
                plan
                  ? [
                      { v: plan.entry, color: "#4a90e2", label: "entry" },
                      { v: plan.stop, color: "#ef6a5f", label: "stop" },
                      { v: plan.tp1, color: "#16a97a", label: "tp1" },
                    ]
                  : []
              }
            />
            <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3">
              {rows.map(([k, v, cls]) => (
                <div key={k} className="border-t border-hair pt-2">
                  <dt className="num text-[10px] uppercase tracking-[0.16em] text-faint">{k}</dt>
                  <AnimatePresence mode="wait">
                    <motion.dd
                      key={st.mode + k}
                      className={cx("num mt-1 text-xl tabular-nums", cls)}
                      initial={{ opacity: 0, y: 10, filter: "blur(4px)" }}
                      animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
                      exit={{ opacity: 0, y: -10, filter: "blur(4px)" }}
                      transition={{ duration: 0.4, ease: EASE }}
                    >
                      {v != null ? price(v, inst.currency) : "—"}
                    </motion.dd>
                  </AnimatePresence>
                </div>
              ))}
            </dl>
            <p className="mt-5 text-[12px] text-mute">Tempoh pegang: {plan?.hold ?? "—"}</p>
            <button
              type="button"
              onClick={() => navigate("monitor")}
              className="num mt-5 inline-flex min-h-[44px] w-full cursor-pointer items-center justify-center rounded-full bg-ink text-[11px] uppercase tracking-[0.16em] text-canvas transition-transform hover:-translate-y-0.5"
            >
              Lihat semua pelan di Monitor
            </button>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
