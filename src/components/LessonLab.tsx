"use client";

import { useMemo, useState } from "react";
import { FastForward, LogIn, RotateCcw } from "lucide-react";
import type { Lesson } from "@/data/academy32";
import { DEFAULT_MYX, LOT_SIZE, contractCosts, netPnL, roundToTick } from "@/utils/bursaCalculator";
import { syntheticCandles } from "@/utils/candles";
import { money, num } from "@/utils/format";
import { atr, ema } from "@/utils/indicators";
import { ReplayChart } from "./charts";
import { Btn, cx } from "./ui";

const CAPITAL = 2000;
const RISK_PCT = 2;
const START = 30;
const TOTAL = 60;

interface Position {
  idx: number;
  entry: number;
  stop: number;
  target: number;
  units: number;
  buyCost: number;
  riskAtStop: number;
}

interface Result {
  outcome: "untung" | "rugi" | "terbuka";
  exit: number;
  pnl: number;
  at: number;
}

export function LessonLab({ lesson }: { lesson: Lesson }) {
  const candles = useMemo(() => syntheticCandles(`makmal-${lesson.n}`, TOTAL, 0.8 + (lesson.n % 9) * 0.17, "1d", 0.028), [lesson.n]);
  const [shown, setShown] = useState(START);
  const [pos, setPos] = useState<Position | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const visible = candles.slice(0, shown);
  const last = visible[visible.length - 1];

  const computeStop = (entry: number): number => {
    const recent = visible.slice(-5);
    let s: number;
    switch (lesson.lab.stopRule) {
      case "ema25": {
        const e = ema(visible.map((c) => c.c), 25).at(-1) ?? entry * 0.95;
        s = Math.min(e * 0.99, entry * 0.985);
        break;
      }
      case "atr": {
        const a = atr(visible, 14).at(-1) ?? entry * 0.03;
        s = entry - 1.5 * a;
        break;
      }
      case "fib": {
        const win = visible.slice(-30);
        const lo = Math.min(...win.map((c) => c.l));
        const hi = Math.max(...win.map((c) => c.h));
        s = hi - (hi - lo) * 0.786;
        if (s >= entry) s = Math.min(...recent.map((c) => c.l));
        break;
      }
      default:
        s = Math.min(...recent.map((c) => c.l));
    }
    if (!(s < entry)) s = entry * 0.95;
    return roundToTick(s - 0.005, "MYX", "down");
  };

  const enter = () => {
    const entry = roundToTick(last.c, "MYX", "near");
    const stop = computeStop(entry);
    const perUnit = entry - stop;
    const riskBudget = (CAPITAL * RISK_PCT) / 100;
    let units = Math.floor(riskBudget / perUnit / LOT_SIZE) * LOT_SIZE;
    while (units > 0 && units * entry + contractCosts(units * entry, DEFAULT_MYX).total > CAPITAL) units -= LOT_SIZE;
    if (units <= 0) {
      setMsg(`Henti rugi RM${stop.toFixed(3)} terlalu jauh: 1 lot berisiko RM${(perUnit * LOT_SIZE).toFixed(2)} > had RM${riskBudget.toFixed(2)}. Mara dan tunggu lokasi lebih baik.`);
      return;
    }
    setMsg(null);
    const target = roundToTick(entry + perUnit * lesson.lab.rr, "MYX", "near");
    setPos({
      idx: shown - 1,
      entry,
      stop,
      target,
      units,
      buyCost: contractCosts(units * entry, DEFAULT_MYX).total,
      riskAtStop: -netPnL(units, entry, stop, DEFAULT_MYX),
    });
    setResult({ outcome: "terbuka", exit: entry, pnl: 0, at: shown - 1 });
  };

  const advance = () => {
    if (shown >= TOTAL) return;
    const next = candles[shown];
    setShown((s) => s + 1);
    if (pos && result?.outcome === "terbuka") {
      if (next.l <= pos.stop) {
        const exit = Math.min(next.o, pos.stop);
        setResult({ outcome: "rugi", exit, pnl: netPnL(pos.units, pos.entry, exit, DEFAULT_MYX), at: shown });
      } else if (next.h >= pos.target) {
        const exit = Math.max(next.o, pos.target);
        setResult({ outcome: "untung", exit, pnl: netPnL(pos.units, pos.entry, exit, DEFAULT_MYX), at: shown });
      } else {
        setResult({ outcome: "terbuka", exit: next.c, pnl: netPnL(pos.units, pos.entry, next.c, DEFAULT_MYX), at: shown });
      }
    }
  };

  const reset = () => {
    setShown(START);
    setPos(null);
    setResult(null);
    setMsg(null);
  };

  const done = result && result.outcome !== "terbuka";

  return (
    <div className="rounded-[2px] border border-line bg-canvas">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-hair px-4 py-3">
        <p className="num text-[11px] font-bold uppercase tracking-wider text-crimson">Makmal Sejarah • Modal Latihan RM2,000</p>
        <p className="num text-[10px] uppercase tracking-wider text-mute">
          Lilin {shown}/{TOTAL} · data latihan
        </p>
      </div>
      <p className="px-4 pt-3 text-[13px] text-mute">Uji keputusan anda, satu lilin pada satu masa. {lesson.lab.hint}</p>
      <div className="px-4 py-3">
        <ReplayChart candles={visible} entry={pos?.entry} stop={pos?.stop} target={pos?.target} entryIndex={pos?.idx} />
      </div>

      <dl className="grid grid-cols-2 border-t border-hair sm:grid-cols-3">
        {[
          ["Harga masuk", pos ? `RM${pos.entry.toFixed(3)}` : "—"],
          ["Henti rugi", pos ? `RM${pos.stop.toFixed(3)}` : "—"],
          ["Sasaran untung", pos ? `RM${pos.target.toFixed(3)} (1:${lesson.lab.rr})` : "—"],
          ["Saiz latihan (lot)", pos ? `${num(pos.units / LOT_SIZE)} lot · ${num(pos.units)} unit` : "—"],
          ["Caj belian", pos ? money(pos.buyCost) : "—"],
          ["Risiko pada henti", pos ? `${money(pos.riskAtStop)} (${((pos.riskAtStop / CAPITAL) * 100).toFixed(2)}%)` : `had ${money((CAPITAL * RISK_PCT) / 100)}`],
        ].map(([k, v], i) => (
          <div key={k} className={cx("border-b border-hair px-4 py-2.5", i % 3 !== 2 && "sm:border-r", i % 2 === 0 && "border-r sm:border-r")}>
            <dt className="num text-[10px] uppercase tracking-wider text-mute">{k}</dt>
            <dd className="num mt-0.5 text-[13px] tabular-nums text-ink">{v}</dd>
          </div>
        ))}
      </dl>

      <div aria-live="polite" className="px-4 pt-3 text-[13px]">
        {msg && <p className="text-down">{msg}</p>}
        {result && (
          <p className={cx("num", result.outcome === "untung" ? "text-up" : result.outcome === "rugi" ? "text-down" : "text-ink")}>
            {result.outcome === "terbuka"
              ? `Posisi terbuka · P&L bersih semasa ${money(result.pnl)}`
              : result.outcome === "untung"
                ? `SASARAN DICAPAI pada RM${result.exit.toFixed(3)} · untung bersih ${money(result.pnl)}`
                : `HENTI RUGI DICAPAI pada RM${result.exit.toFixed(3)} · rugi bersih ${money(result.pnl)} — kerugian terkawal.`}
          </p>
        )}
      </div>

      <div className="flex flex-wrap gap-2 p-4">
        <Btn onClick={advance} disabled={shown >= TOTAL || !!done}>
          <FastForward aria-hidden className="h-4 w-4" /> Mara 1 Lilin
        </Btn>
        <Btn variant="ghost" onClick={enter} disabled={!!pos}>
          <LogIn aria-hidden className="h-4 w-4" /> Masuk Posisi
        </Btn>
        <Btn variant="ghost" onClick={reset}>
          <RotateCcw aria-hidden className="h-4 w-4" /> Ulang
        </Btn>
      </div>
    </div>
  );
}
