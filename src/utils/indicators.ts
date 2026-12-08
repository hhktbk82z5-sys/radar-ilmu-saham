import type { Candle, SetupTag } from "@/lib/types";

export function sma(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = [];
  let sum = 0;
  for (let i = 0; i < values.length; i++) {
    sum += values[i];
    if (i >= period) sum -= values[i - period];
    out.push(i >= period - 1 ? sum / period : null);
  }
  return out;
}

export function ema(values: number[], period: number): (number | null)[] {
  const out: (number | null)[] = [];
  const k = 2 / (period + 1);
  let prev: number | null = null;
  for (let i = 0; i < values.length; i++) {
    if (i < period - 1) {
      out.push(null);
      continue;
    }
    if (prev === null) {
      let s = 0;
      for (let j = i - period + 1; j <= i; j++) s += values[j];
      prev = s / period;
    } else {
      prev = values[i] * k + prev * (1 - k);
    }
    out.push(prev);
  }
  return out;
}

/** Wilder RSI */
export function rsi(values: number[], period = 14): (number | null)[] {
  const out: (number | null)[] = [null];
  let gain = 0;
  let loss = 0;
  for (let i = 1; i < values.length; i++) {
    const d = values[i] - values[i - 1];
    const g = Math.max(d, 0);
    const l = Math.max(-d, 0);
    if (i <= period) {
      gain += g;
      loss += l;
      if (i === period) {
        gain /= period;
        loss /= period;
        out.push(loss === 0 ? 100 : 100 - 100 / (1 + gain / loss));
      } else out.push(null);
    } else {
      gain = (gain * (period - 1) + g) / period;
      loss = (loss * (period - 1) + l) / period;
      out.push(loss === 0 ? 100 : 100 - 100 / (1 + gain / loss));
    }
  }
  return out;
}

export function macd(values: number[], fast = 12, slow = 26, signal = 9) {
  const f = ema(values, fast);
  const s = ema(values, slow);
  const line = values.map((_, i) => (f[i] !== null && s[i] !== null ? (f[i] as number) - (s[i] as number) : null));
  const firstIdx = line.findIndex((x) => x !== null);
  const sig: (number | null)[] = line.map(() => null);
  if (firstIdx >= 0) {
    const compact = line.slice(firstIdx) as number[];
    const e = ema(compact, signal);
    e.forEach((v, i) => (sig[firstIdx + i] = v));
  }
  const hist = line.map((v, i) => (v !== null && sig[i] !== null ? v - (sig[i] as number) : null));
  return { line, signal: sig, hist };
}

export function atr(candles: Candle[], period = 14): (number | null)[] {
  const tr = candles.map((c, i) =>
    i === 0 ? c.h - c.l : Math.max(c.h - c.l, Math.abs(c.h - candles[i - 1].c), Math.abs(c.l - candles[i - 1].c)),
  );
  return sma(tr, period);
}

export function toWeekly(candles: Candle[]): Candle[] {
  const out: Candle[] = [];
  let cur: Candle | null = null;
  let curWeek = -1;
  for (const c of candles) {
    const d = new Date(c.t);
    // ISO-ish week key: days since epoch shifted to Monday
    const day = Math.floor(c.t / 86_400_000);
    const week = Math.floor((day + 3) / 7);
    void d;
    if (week !== curWeek) {
      if (cur) out.push(cur);
      cur = { ...c };
      curWeek = week;
    } else if (cur) {
      cur.h = Math.max(cur.h, c.h);
      cur.l = Math.min(cur.l, c.l);
      cur.c = c.c;
      cur.v += c.v;
    }
  }
  if (cur) out.push(cur);
  return out;
}

export function aggregate(candles: Candle[], n: number): Candle[] {
  const out: Candle[] = [];
  for (let i = 0; i < candles.length; i += n) {
    const chunk = candles.slice(i, i + n);
    out.push({
      t: chunk[0].t,
      o: chunk[0].o,
      h: Math.max(...chunk.map((c) => c.h)),
      l: Math.min(...chunk.map((c) => c.l)),
      c: chunk[chunk.length - 1].c,
      v: chunk.reduce((s, c) => s + c.v, 0),
    });
  }
  return out;
}

export interface FVGZone {
  index: number; // index of the 3rd candle
  top: number;
  bottom: number;
  dir: "bull" | "bear";
}

/** Three-candle Fair Value Gap: wick of candle 1 and candle 3 do not overlap. */
export function findFVG(candles: Candle[]): FVGZone[] {
  const zones: FVGZone[] = [];
  for (let i = 2; i < candles.length; i++) {
    const a = candles[i - 2];
    const c = candles[i];
    if (c.l > a.h) zones.push({ index: i, bottom: a.h, top: c.l, dir: "bull" });
    else if (c.h < a.l) zones.push({ index: i, bottom: c.h, top: a.l, dir: "bear" });
  }
  return zones;
}

export interface Snapshot {
  ema25: number | null;
  ema50: number | null;
  ma200: number | null;
  rsi14: number | null;
  rsiWeekly: number | null;
  volRatio: number | null;
  support: number;
  resistance: number;
  atrPct: number | null;
  setups: SetupTag[];
}

/** Computes indicators + automated setup tags from daily candles. */
export function analyse(candles: Candle[]): Snapshot {
  const closes = candles.map((c) => c.c);
  const last = candles[candles.length - 1];
  const prev = candles[candles.length - 2] ?? last;
  const e25 = ema(closes, 25).at(-1) ?? null;
  const e50 = ema(closes, 50).at(-1) ?? null;
  const m200 = closes.length >= 200 ? (sma(closes, 200).at(-1) ?? null) : null;
  const r = rsi(closes, 14).at(-1) ?? null;
  const weekly = toWeekly(candles);
  const rw = weekly.length > 15 ? (rsi(weekly.map((w) => w.c), 14).at(-1) ?? null) : null;
  const vols = candles.slice(-21, -1).map((c) => c.v);
  const avgVol = vols.length ? vols.reduce((a, b) => a + b, 0) / vols.length : 0;
  const volRatio = avgVol > 0 ? last.v / avgVol : null;
  const lookback = candles.slice(-21, -1);
  const resistance = lookback.length ? Math.max(...lookback.map((c) => c.h)) : last.h;
  const support = lookback.length ? Math.min(...lookback.map((c) => c.l)) : last.l;
  const a = atr(candles, 14).at(-1) ?? null;
  const atrPct = a !== null && last.c ? (a / last.c) * 100 : null;

  const setups: SetupTag[] = [];
  const chg = prev.c ? ((last.c - prev.c) / prev.c) * 100 : 0;
  if (last.c > resistance && (volRatio ?? 0) >= 1.5) setups.push("BREAKOUT");
  if (e25 !== null && e50 !== null && e25 > e50 && last.c > e50 && Math.abs(last.l - e25) / e25 < 0.02) setups.push("PULLBACK");
  if ((volRatio ?? 0) >= 1.5) setups.push("VOLUM ≥ 1.5X");
  const range = last.h - last.l;
  if (range > 0 && (last.c - last.l) / range >= 0.8 && chg >= 2 && (volRatio ?? 0) >= 1.2) setups.push("BTST");
  if (e25 !== null && e50 !== null && e25 > e50 && rw !== null && rw >= 60 && rw <= 80) setups.push("SWING");
  if ((atrPct ?? 0) >= 2.5 && (volRatio ?? 0) >= 1.2) setups.push("INTRADAY");

  return { ema25: e25, ema50: e50, ma200: m200, rsi14: r, rsiWeekly: rw, volRatio, support, resistance, atrPct, setups };
}
