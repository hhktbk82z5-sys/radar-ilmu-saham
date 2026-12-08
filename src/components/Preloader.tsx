"use client";

import { useEffect, useState } from "react";
import { animate, AnimatePresence, motion, useMotionValue, useMotionValueEvent } from "framer-motion";
import { markIntroDone } from "@/lib/intro";
import { useApp } from "./AppProvider";

const EXPO = [0.76, 0, 0.24, 1] as const;
const MIN_MS = 1500;
const MAX_MS = 3500;

/**
 * Intro loader: deep ink screen, pill progress and a counter that waits for the
 * real market data, then lifts away like a curtain (the "Momentum" intro).
 */
export function Preloader() {
  const { market } = useApp();
  const ready = !!(market.snapshotAt || market.lastPoll);
  const [show, setShow] = useState(true);
  const [minDone, setMinDone] = useState(false);
  const [count, setCount] = useState(0);
  const progress = useMotionValue(0);
  useMotionValueEvent(progress, "change", (v) => setCount(Math.round(v)));

  useEffect(() => {
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const a = animate(progress, 82, { duration: reduce ? 0.2 : MIN_MS / 1000, ease: [0.4, 0, 0.2, 1] });
    const t1 = window.setTimeout(() => setMinDone(true), reduce ? 200 : MIN_MS);
    const t2 = window.setTimeout(() => setMinDone(true), MAX_MS);
    document.documentElement.style.overflow = "hidden";
    return () => {
      a.stop();
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [progress]);

  const finish = () => {
    setShow(false);
    window.setTimeout(markIntroDone, 250);
  };

  useEffect(() => {
    if (!minDone || !show) return;
    if (!ready) {
      const t = window.setTimeout(finish, MAX_MS - MIN_MS);
      return () => window.clearTimeout(t);
    }
    const a = animate(progress, 100, { duration: 0.45, ease: "easeOut", onComplete: finish });
    return () => a.stop();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [minDone, ready, show, progress]);

  return (
    <AnimatePresence
      onExitComplete={() => {
        document.documentElement.style.overflow = "";
      }}
    >
      {show && (
        <motion.div
          key="preloader"
          role="status"
          aria-live="polite"
          aria-label={`Memuat ${count}%`}
          className="fixed inset-0 z-[200] flex flex-col justify-between bg-[#0b0910] p-6 text-white sm:p-10"
          initial={{ clipPath: "inset(0% 0% 0% 0%)" }}
          exit={{ clipPath: "inset(0% 0% 100% 0%)", transition: { duration: 1, ease: EXPO } }}
        >
          <div className="flex items-center justify-between">
            <p className="num text-[10px] uppercase tracking-[0.24em] text-white/50">Radar Ilmu Saham</p>
            <p className="num text-[10px] uppercase tracking-[0.24em] text-white/50">Bursa MYX · US</p>
          </div>

          <div className="flex flex-col items-center gap-5">
            <div className="h-[10px] w-[64px] overflow-hidden rounded-full bg-white/10">
              <motion.div className="h-full rounded-full bg-white" style={{ width: `${count}%` }} />
            </div>
            <p className="num text-[10px] uppercase tracking-[0.24em] text-white/45">
              {ready ? "Data Yahoo Finance sedia" : "Memuat data Yahoo Finance"}
            </p>
          </div>

          <div className="flex items-end justify-between">
            <p className="max-w-[28ch] text-[12px] leading-relaxed text-white/40">Harga sebenar · Carta TradingView · Pelan BTST, Intraday &amp; Swing</p>
            <p className="hero-type tabular-nums text-[clamp(4rem,14vw,11rem)] leading-none text-white">
              {String(count).padStart(3, "0")}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
