"use client";

import type { Snapshot } from "@/utils/indicators";
import { motion } from "./motion";
import { cx } from "./ui";

type Vote = { label: string; v: -1 | 0 | 1 };

function votes(price: number, s: Snapshot): Vote[] {
  const cmp = (a: number | null, b: number | null): -1 | 0 | 1 => (a == null || b == null ? 0 : a > b ? 1 : a < b ? -1 : 0);
  const osc = (r: number | null): -1 | 0 | 1 => (r == null ? 0 : r >= 70 ? -1 : r <= 30 ? 1 : r >= 55 ? 1 : r <= 45 ? -1 : 0);
  return [
    { label: "Harga vs EMA25", v: cmp(price, s.ema25) },
    { label: "Harga vs EMA50", v: cmp(price, s.ema50) },
    { label: "Harga vs MA200", v: cmp(price, s.ma200) },
    { label: "EMA25 vs EMA50", v: cmp(s.ema25, s.ema50) },
    { label: "RSI(14) harian", v: osc(s.rsi14) },
    { label: "RSI mingguan", v: osc(s.rsiWeekly) },
  ];
}

const VERDICT = [
  { min: 0.5, text: "Beli Kuat", cls: "text-up" },
  { min: 0.1, text: "Beli", cls: "text-up" },
  { min: -0.1, text: "Neutral", cls: "text-mute" },
  { min: -0.5, text: "Jual", cls: "text-down" },
  { min: -Infinity, text: "Jual Kuat", cls: "text-down" },
];

/** Buy/Sell/Neutral gauge computed from the counter's real daily candles. */
export function TechGauge({ price, snap }: { price: number; snap: Snapshot }) {
  const vs = votes(price, snap);
  const score = vs.reduce((a, x) => a + x.v, 0) / vs.length; // -1..1
  const verdict = VERDICT.find((x) => score >= x.min)!;
  const angle = score * 90; // -90 (jual) .. 90 (beli)
  return (
    <div className="glass rounded-2xl p-5">
      <svg viewBox="0 0 200 112" className="mx-auto block w-full max-w-[280px]" aria-hidden>
        <defs>
          <linearGradient id="tg" x1="0" x2="1">
            <stop offset="0" stopColor="#ef6a5f" />
            <stop offset="0.5" stopColor="#c9c8c0" />
            <stop offset="1" stopColor="#16a97a" />
          </linearGradient>
        </defs>
        <path d="M14 100 A86 86 0 0 1 186 100" fill="none" stroke="url(#tg)" strokeWidth="12" strokeLinecap="round" />
        <motion.g initial={{ rotate: -90 }} animate={{ rotate: angle }} transition={{ type: "spring", stiffness: 90, damping: 14 }} style={{ originX: "100px", originY: "100px" }}>
          <line x1="100" y1="100" x2="100" y2="26" stroke="var(--ink)" strokeWidth="3" strokeLinecap="round" />
        </motion.g>
        <circle cx="100" cy="100" r="6" fill="var(--ink)" />
      </svg>
      <p className={cx("display mt-2 text-center text-3xl", verdict.cls)}>{verdict.text}</p>
      <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-1.5">
        {vs.map((x) => (
          <li key={x.label} className="num flex items-center justify-between text-[11px]">
            <span className="text-mute">{x.label}</span>
            <span className={x.v > 0 ? "text-up" : x.v < 0 ? "text-down" : "text-faint"}>{x.v > 0 ? "BELI" : x.v < 0 ? "JUAL" : "NEUTRAL"}</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[11px] text-faint">Dikira daripada lilin harian sebenar (Yahoo Finance). Panduan konteks, bukan nasihat.</p>
    </div>
  );
}
