"use client";

import { useEffect, useRef } from "react";
import {
  AreaSeries,
  CandlestickSeries,
  ColorType,
  CrosshairMode,
  HistogramSeries,
  LineSeries,
  LineStyle,
  createChart,
  type IChartApi,
  type UTCTimestamp,
} from "lightweight-charts";
import type { Candle } from "@/lib/types";
import { fibLevels } from "@/utils/fibonacciMath";
import { ema, findFVG } from "@/utils/indicators";
import { useApp } from "./AppProvider";

/** Shown in MYT so Bursa and US bars line up with the clock on the page. */
const MYT_OFFSET = 8 * 3600;

export interface PriceMark {
  price: number;
  title: string;
  color: string;
  dashed?: boolean;
  /** Hide the price-axis tag (keeps the line title) for secondary levels. */
  quiet?: boolean;
}

/** A free line (e.g. a Gann angle) as [timeMs, price] points; may run past the last bar. */
export interface ChartLine {
  pts: [number, number][];
  color: string;
  title?: string;
  width?: 1 | 2 | 3;
  dashed?: boolean;
}

export interface LWOverlays {
  ema25?: boolean;
  ema50?: boolean;
  volume?: boolean;
  fvg?: boolean;
  fib?: boolean;
}

function css(name: string, fallback: string) {
  if (typeof window === "undefined") return fallback;
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim() || fallback;
}

function toTime(ms: number, intraday: boolean): UTCTimestamp {
  const s = Math.floor(ms / 1000);
  return (intraday ? s + MYT_OFFSET : s - (s % 86400)) as UTCTimestamp;
}

const dataKey = (c: Candle[]) => (c.length ? `${c.length}:${c[0].t}:${c[c.length - 1].t}:${c[c.length - 1].c}` : "0");

/** Sorted, de-duplicated bars: lightweight-charts rejects anything else. */
function clean(candles: Candle[], intraday: boolean) {
  const out: (Candle & { time: UTCTimestamp })[] = [];
  for (const c of [...candles].sort((a, b) => a.t - b.t)) {
    const time = toTime(c.t, intraday);
    if (out.length && out[out.length - 1].time >= time) out[out.length - 1] = { ...c, time };
    else out.push({ ...c, time });
  }
  return out;
}

/**
 * TradingView Lightweight Charts™ drawn from real OHLC data (Yahoo Finance).
 * Works where the embedded TradingView widget is blocked, e.g. the static build.
 */
export function LWChart({
  candles,
  height = 440,
  intraday = false,
  overlays = { ema25: true, ema50: true, volume: true },
  marks = [],
  lines = [],
  label,
}: {
  candles: Candle[];
  height?: number;
  intraday?: boolean;
  overlays?: LWOverlays;
  marks?: PriceMark[];
  lines?: ChartLine[];
  label: string;
}) {
  const { skin } = useApp();
  const box = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || candles.length < 2) return;
    const mute = css("--faint", "#9a9a9f");
    const hair = css("--hair", "#ecebe4");
    const up = "#16a97a";
    const down = "#ef6a5f";

    const chart = createChart(el, {
      autoSize: true,
      layout: {
        background: { type: ColorType.Solid, color: "transparent" },
        textColor: mute,
        fontFamily: "var(--font-jetbrains), ui-monospace, monospace",
        fontSize: 11,
        attributionLogo: true,
      },
      grid: { vertLines: { color: hair }, horzLines: { color: hair } },
      rightPriceScale: { borderVisible: false, scaleMargins: { top: 0.08, bottom: overlays.volume ? 0.24 : 0.06 } },
      timeScale: { borderVisible: false, timeVisible: intraday, secondsVisible: false, rightOffset: 6 },
      crosshair: { mode: CrosshairMode.Normal },
    });
    chartRef.current = chart;

    const bars = clean(candles, intraday);
    const price = chart.addSeries(CandlestickSeries, {
      upColor: up,
      downColor: down,
      borderVisible: false,
      wickUpColor: up,
      wickDownColor: down,
    });
    price.setData(bars.map((b) => ({ time: b.time, open: b.o, high: b.h, low: b.l, close: b.c })));
    // Bursa sub-ringgit prices trade in half-sen ticks: show 3 decimals.
    const lastC = bars.length ? bars[bars.length - 1].c : 1;
    const pf = lastC < 1 ? { type: "price" as const, precision: 3, minMove: 0.001 } : { type: "price" as const, precision: 2, minMove: 0.01 };
    const keyLevels = marks.filter((m) => !m.quiet).map((m) => m.price);
    price.applyOptions({
      priceFormat: pf,
      // keep entry, cut loss and every TP inside the visible range
      autoscaleInfoProvider: (orig: () => { priceRange: { minValue: number; maxValue: number } } | null) => {
        const r = orig();
        if (!r || !keyLevels.length) return r;
        return { ...r, priceRange: { minValue: Math.min(r.priceRange.minValue, ...keyLevels), maxValue: Math.max(r.priceRange.maxValue, ...keyLevels) } };
      },
    });

    if (overlays.volume) {
      const vol = chart.addSeries(HistogramSeries, { priceFormat: { type: "volume" }, priceScaleId: "vol", lastValueVisible: false, priceLineVisible: false });
      vol.priceScale().applyOptions({ scaleMargins: { top: 0.82, bottom: 0 } });
      vol.setData(bars.map((b) => ({ time: b.time, value: b.v, color: b.c >= b.o ? "rgba(22,169,122,0.35)" : "rgba(239,106,95,0.35)" })));
    }

    const closes = bars.map((b) => b.c);
    const line = (period: number, color: string) => {
      const s = chart.addSeries(LineSeries, { color, lineWidth: 2, priceLineVisible: false, lastValueVisible: false, crosshairMarkerVisible: false });
      const e = ema(closes, period);
      s.setData(bars.flatMap((b, i) => (e[i] == null ? [] : [{ time: b.time, value: e[i] as number }])));
    };
    if (overlays.ema25) line(25, "#4a90e2");
    if (overlays.ema50) line(50, "#e0a43a");

    const recent = bars.slice(-120);
    if (overlays.fib && recent.length > 5) {
      let lo = 0;
      let hi = 0;
      recent.forEach((b, i) => {
        if (b.l < recent[lo].l) lo = i;
        if (b.h > recent[hi].h) hi = i;
      });
      for (const f of fibLevels(recent[lo].l, recent[hi].h, lo < hi ? "up" : "down").filter((l) => l.kind === "retracement")) {
        price.createPriceLine({ price: f.price, color: "rgba(224,87,74,0.55)", lineWidth: 1, lineStyle: LineStyle.Dotted, axisLabelVisible: true, title: `Fib ${f.label.replace(" (Golden Pocket)", "")}` });
      }
    }
    if (overlays.fvg) {
      for (const z of findFVG(recent).slice(-3)) {
        const color = z.dir === "bull" ? "rgba(22,169,122,0.7)" : "rgba(239,106,95,0.7)";
        price.createPriceLine({ price: z.top, color, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: "FVG" });
        price.createPriceLine({ price: z.bottom, color, lineWidth: 1, lineStyle: LineStyle.Dashed, axisLabelVisible: false, title: "" });
      }
    }
    for (const m of marks) {
      price.createPriceLine({ price: m.price, color: m.color, lineStyle: m.dashed ? LineStyle.Dashed : LineStyle.Solid, axisLabelVisible: !m.quiet, title: m.title, lineWidth: m.quiet ? 1 : 2 });
    }

    let ahead = 0;
    const lastT = bars.length ? bars[bars.length - 1].time : 0;
    for (const ln of lines) {
      const s = chart.addSeries(LineSeries, {
        color: ln.color,
        lineWidth: ln.width ?? 1,
        lineStyle: ln.dashed ? LineStyle.Dashed : LineStyle.Solid,
        priceLineVisible: false,
        lastValueVisible: false,
        title: ln.title,
        crosshairMarkerVisible: false,
        priceFormat: pf,
        autoscaleInfoProvider: () => null, // do not let projected lines squash the candles
      });
      const pts: { time: UTCTimestamp; value: number }[] = [];
      for (const [t, v] of ln.pts) {
        const time = toTime(t, intraday);
        if (pts.length && pts[pts.length - 1].time >= time) continue;
        pts.push({ time, value: v });
      }
      s.setData(pts);
      ahead = Math.max(ahead, pts.filter((p) => p.time > lastT).length);
    }

    chart.timeScale().setVisibleLogicalRange({ from: Math.max(0, bars.length - (intraday ? 90 : 130)), to: bars.length + Math.max(4, ahead) });
    return () => {
      chart.remove();
      chartRef.current = null;
    };
    // Rebuild only when the data actually changes, not on every parent render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey(candles), intraday, overlays.ema25, overlays.ema50, overlays.volume, overlays.fib, overlays.fvg, JSON.stringify(marks), JSON.stringify(lines), skin]);

  return (
    <div className="relative w-full" style={{ height }} role="img" aria-label={label}>
      <div ref={box} className="absolute inset-0" />
    </div>
  );
}

/** Compact area sparkline for stock cards — real closes, no axes. */
export function LWSpark({ candles, height = 128, label }: { candles: Candle[]; height?: number; label: string }) {
  const { skin } = useApp();
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = box.current;
    if (!el || candles.length < 2) return;
    const bars = clean(candles.slice(-90), false);
    const upTrend = bars[bars.length - 1].c >= bars[0].c;
    const color = upTrend ? "#16a97a" : "#ef6a5f";
    const chart = createChart(el, {
      autoSize: true,
      layout: { background: { type: ColorType.Solid, color: "transparent" }, textColor: css("--faint", "#9a9a9f"), attributionLogo: false, fontSize: 10 },
      grid: { vertLines: { visible: false }, horzLines: { visible: false } },
      rightPriceScale: { visible: false },
      leftPriceScale: { visible: false },
      timeScale: { visible: false, borderVisible: false },
      crosshair: { mode: CrosshairMode.Magnet, vertLine: { labelVisible: false }, horzLine: { labelVisible: false } },
      handleScroll: false,
      handleScale: false,
    });
    const s = chart.addSeries(AreaSeries, {
      lineColor: color,
      topColor: upTrend ? "rgba(22,169,122,0.28)" : "rgba(239,106,95,0.28)",
      bottomColor: "rgba(255,255,255,0)",
      lineWidth: 2,
      priceLineVisible: false,
      lastValueVisible: false,
    });
    s.setData(bars.map((b) => ({ time: b.time, value: b.c })));
    chart.timeScale().fitContent();
    return () => chart.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dataKey(candles), skin]);

  return <div ref={box} className="w-full" style={{ height }} role="img" aria-label={label} />;
}
