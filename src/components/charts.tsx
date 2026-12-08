"use client";

import { useId, useMemo } from "react";
import type { Candle } from "@/lib/types";
import { ema, findFVG } from "@/utils/indicators";
import { fibLevels } from "@/utils/fibonacciMath";

const UP = "var(--up)";
const DOWN = "var(--down)";

function scaleY(min: number, max: number, top: number, bottom: number) {
  const span = max - min || 1;
  return (v: number) => bottom - ((v - min) / span) * (bottom - top);
}

function linePath(values: (number | null)[], x: (i: number) => number, y: (v: number) => number) {
  let d = "";
  let pen = false;
  values.forEach((v, i) => {
    if (v === null) {
      pen = false;
      return;
    }
    d += `${pen ? "L" : "M"}${x(i).toFixed(1)},${y(v).toFixed(1)}`;
    pen = true;
  });
  return d;
}

/** Card-sized candlestick chart with EMA25 / EMA50 and volume bars. */
export function MiniChart({ candles, label }: { candles: Candle[]; label: string }) {
  const W = 320;
  const H = 130;
  const VOL_H = 26;
  const view = useMemo(() => {
    const closes = candles.map((c) => c.c);
    const e25 = ema(closes, 25);
    const e50 = ema(closes, 50);
    const n = 48;
    const start = Math.max(0, candles.length - n);
    const cs = candles.slice(start);
    const a = e25.slice(start);
    const b = e50.slice(start);
    const lows = [...cs.map((c) => c.l), ...(a.filter(Boolean) as number[]), ...(b.filter(Boolean) as number[])];
    const highs = [...cs.map((c) => c.h), ...(a.filter(Boolean) as number[]), ...(b.filter(Boolean) as number[])];
    const min = Math.min(...lows);
    const max = Math.max(...highs);
    const maxV = Math.max(...cs.map((c) => c.v), 1);
    return { cs, a, b, min, max, maxV };
  }, [candles]);
  const step = W / view.cs.length;
  const x = (i: number) => i * step + step / 2;
  const y = scaleY(view.min, view.max, 6, H - VOL_H - 6);

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={label} preserveAspectRatio="none">
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={0} x2={W} y1={(H - VOL_H) * f} y2={(H - VOL_H) * f} stroke="var(--hair)" strokeWidth={1} />
      ))}
      {view.cs.map((c, i) => (
        <rect
          key={"v" + i}
          x={x(i) - step * 0.35}
          width={step * 0.7}
          y={H - (c.v / view.maxV) * (VOL_H - 2)}
          height={(c.v / view.maxV) * (VOL_H - 2)}
          fill={c.c >= c.o ? UP : DOWN}
          opacity={0.3}
        />
      ))}
      {view.cs.map((c, i) => {
        const up = c.c >= c.o;
        const top = y(Math.max(c.o, c.c));
        const bot = y(Math.min(c.o, c.c));
        return (
          <g key={i}>
            <line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} stroke={up ? UP : DOWN} strokeWidth={1} />
            <rect x={x(i) - step * 0.32} width={step * 0.64} y={top} height={Math.max(1, bot - top)} fill={up ? UP : DOWN} />
          </g>
        );
      })}
      <path d={linePath(view.a, x, y)} fill="none" stroke="#e0574a" strokeWidth={1.4} />
      <path d={linePath(view.b, x, y)} fill="none" stroke="var(--ink)" strokeWidth={1} strokeDasharray="3 2" opacity={0.75} />
    </svg>
  );
}

export interface StudioOverlays {
  ema25: boolean;
  ema50: boolean;
  volume: boolean;
  fvg: boolean;
  fib: boolean;
}

/** Full-size studio candlestick chart. */
export function StudioChart({
  candles,
  overlays,
  currency,
  title,
}: {
  candles: Candle[];
  overlays: StudioOverlays;
  currency: string;
  title: string;
}) {
  const clip = useId();
  const W = 1200;
  const H = 420;
  const VOL_H = overlays.volume ? 70 : 0;
  const AXIS = 70;
  const v = useMemo(() => {
    const n = Math.min(120, candles.length);
    const start = candles.length - n;
    const closes = candles.map((c) => c.c);
    const e25 = ema(closes, 25).slice(start);
    const e50 = ema(closes, 50).slice(start);
    const cs = candles.slice(start);
    const fvgs = findFVG(cs).slice(-6);
    let lowI = 0;
    let highI = 0;
    cs.forEach((c, i) => {
      if (c.l < cs[lowI].l) lowI = i;
      if (c.h > cs[highI].h) highI = i;
    });
    const trendUp = lowI < highI;
    const fib = fibLevels(cs[lowI].l, cs[highI].h, trendUp ? "up" : "down").filter((l) => l.kind === "retracement");
    const min = Math.min(...cs.map((c) => c.l));
    const max = Math.max(...cs.map((c) => c.h));
    const maxV = Math.max(...cs.map((c) => c.v), 1);
    return { cs, e25, e50, fvgs, fib, min, max, maxV };
  }, [candles]);

  const plotW = W - AXIS;
  const step = plotW / v.cs.length;
  const x = (i: number) => i * step + step / 2;
  const pad = (v.max - v.min) * 0.06;
  const y = scaleY(v.min - pad, v.max + pad, 10, H - VOL_H - 20);
  const ticks = Array.from({ length: 6 }, (_, i) => v.min - pad + ((v.max - v.min + 2 * pad) * i) / 5);
  const last = v.cs[v.cs.length - 1];
  const dp = last && last.c < 1 ? 3 : 2;

  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={title}>
      <defs>
        <clipPath id={clip}>
          <rect x={0} y={0} width={plotW} height={H} />
        </clipPath>
      </defs>
      {ticks.map((t, i) => (
        <g key={i}>
          <line x1={0} x2={plotW} y1={y(t)} y2={y(t)} stroke="var(--hair)" strokeWidth={1} />
          <text x={plotW + 8} y={y(t) + 4} fontSize={12} fill="var(--mute)" fontFamily="var(--font-mono)">
            {t.toFixed(dp)}
          </text>
        </g>
      ))}
      <g clipPath={`url(#${clip})`}>
        {overlays.fib &&
          v.fib.map((l) => (
            <g key={l.ratio}>
              <line x1={0} x2={plotW} y1={y(l.price)} y2={y(l.price)} stroke={l.golden ? "var(--up)" : "var(--mute)"} strokeDasharray="6 4" strokeWidth={1} opacity={0.8} />
              <text x={6} y={y(l.price) - 4} fontSize={11} fill={l.golden ? "var(--up)" : "var(--mute)"} fontFamily="var(--font-mono)">
                FIB {l.label} · {l.price.toFixed(dp)}
              </text>
            </g>
          ))}
        {overlays.fvg &&
          v.fvgs.map((z, i) => (
            <rect
              key={i}
              x={x(z.index - 2)}
              width={plotW - x(z.index - 2)}
              y={y(z.top)}
              height={Math.max(1, y(z.bottom) - y(z.top))}
              fill={z.dir === "bull" ? "var(--up)" : "var(--down)"}
              opacity={0.12}
            />
          ))}
        {overlays.volume &&
          v.cs.map((c, i) => (
            <rect
              key={"v" + i}
              x={x(i) - step * 0.35}
              width={step * 0.7}
              y={H - (c.v / v.maxV) * (VOL_H - 4)}
              height={(c.v / v.maxV) * (VOL_H - 4)}
              fill={c.c >= c.o ? UP : DOWN}
              opacity={0.35}
            />
          ))}
        {v.cs.map((c, i) => {
          const up = c.c >= c.o;
          const top = y(Math.max(c.o, c.c));
          const bot = y(Math.min(c.o, c.c));
          return (
            <g key={i}>
              <line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} stroke={up ? UP : DOWN} strokeWidth={1} />
              <rect x={x(i) - step * 0.33} width={step * 0.66} y={top} height={Math.max(1, bot - top)} fill={up ? UP : DOWN} />
            </g>
          );
        })}
        {overlays.ema25 && <path d={linePath(v.e25, x, y)} fill="none" stroke="#e0574a" strokeWidth={2} />}
        {overlays.ema50 && <path d={linePath(v.e50, x, y)} fill="none" stroke="var(--ink)" strokeWidth={1.5} strokeDasharray="5 3" />}
      </g>
      {last && (
        <g>
          <line x1={0} x2={plotW} y1={y(last.c)} y2={y(last.c)} stroke="#e0574a" strokeWidth={1} strokeDasharray="2 3" />
          <rect x={plotW} y={y(last.c) - 10} width={AXIS} height={20} fill="#e0574a" />
          <text x={plotW + 6} y={y(last.c) + 4} fontSize={12} fill="#fff" fontFamily="var(--font-mono)" fontWeight={700}>
            {last.c.toFixed(dp)}
          </text>
        </g>
      )}
      <line x1={plotW} x2={plotW} y1={0} y2={H} stroke="var(--line)" />
      <text x={plotW - 6} y={H - VOL_H - 4} textAnchor="end" fontSize={11} fill="var(--faint)" fontFamily="var(--font-mono)">
        {currency}
      </text>
    </svg>
  );
}

/** Replay chart for the Makmal Sejarah lab. */
export function ReplayChart({
  candles,
  entry,
  stop,
  target,
  entryIndex,
}: {
  candles: Candle[];
  entry?: number;
  stop?: number;
  target?: number;
  entryIndex?: number;
}) {
  const W = 640;
  const H = 220;
  const min = Math.min(...candles.map((c) => c.l), stop ?? Infinity);
  const max = Math.max(...candles.map((c) => c.h), target ?? -Infinity);
  const total = 60;
  const step = W / total;
  const x = (i: number) => i * step + step / 2;
  const y = scaleY(min, max, 18, H - 18);
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full" role="img" aria-label={`Carta latihan: ${candles.length} lilin dipaparkan`}>
      {[0.25, 0.5, 0.75].map((f) => (
        <line key={f} x1={0} x2={W} y1={H * f} y2={H * f} stroke="var(--hair)" />
      ))}
      {target !== undefined && (
        <>
          <line x1={0} x2={W} y1={y(target)} y2={y(target)} stroke="var(--up)" strokeDasharray="4 3" />
          <text x={W - 4} y={y(target) - 5} textAnchor="end" fontSize={10} fill="var(--up)" fontFamily="var(--font-mono)">
            SASARAN {target.toFixed(3)}
          </text>
        </>
      )}
      {entry !== undefined && (
        <>
          <line x1={0} x2={W} y1={y(entry)} y2={y(entry)} stroke="var(--ink)" strokeDasharray="4 3" />
          <text x={W - 4} y={y(entry) - 4} textAnchor="end" fontSize={10} fill="var(--ink)" fontFamily="var(--font-mono)">
            MASUK {entry.toFixed(3)}
          </text>
        </>
      )}
      {stop !== undefined && (
        <>
          <line x1={0} x2={W} y1={y(stop)} y2={y(stop)} stroke="var(--down)" strokeDasharray="4 3" />
          <text x={W - 4} y={y(stop) + 13} textAnchor="end" fontSize={10} fill="var(--down)" fontFamily="var(--font-mono)">
            HENTI {stop.toFixed(3)}
          </text>
        </>
      )}
      {entryIndex !== undefined && <line x1={x(entryIndex)} x2={x(entryIndex)} y1={0} y2={H} stroke="#e0574a" strokeWidth={1} opacity={0.6} />}
      {candles.map((c, i) => {
        const up = c.c >= c.o;
        const top = y(Math.max(c.o, c.c));
        const bot = y(Math.min(c.o, c.c));
        return (
          <g key={i}>
            <line x1={x(i)} x2={x(i)} y1={y(c.h)} y2={y(c.l)} stroke={up ? UP : DOWN} />
            <rect x={x(i) - step * 0.32} width={step * 0.64} y={top} height={Math.max(1, bot - top)} fill={up ? UP : DOWN} />
          </g>
        );
      })}
    </svg>
  );
}
