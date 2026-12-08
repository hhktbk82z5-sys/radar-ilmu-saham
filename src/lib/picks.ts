/**
 * Stock picks for SWING / BTST / INTRADAY — pure maths, shared by server and client.
 *
 * Every number comes from real market data:
 *  - stage 1 (screen): TradingView indicators for every Shariah-compliant Bursa stock;
 *  - stage 2 (verify): Yahoo Finance candles for the best candidates → Fibonacci,
 *    Gann and a historical back-test of the very same entry rule on that stock.
 */
import type { Candle } from "./types";
import { atr, ema, macd, rsi, sma } from "@/utils/indicators";
import { roundToTick, tickSize } from "@/utils/bursaCalculator";

export type Style = "SWING" | "BTST" | "INTRADAY";
export const STYLES: Style[] = ["SWING", "BTST", "INTRADAY"];

export interface Check {
  label: string;
  ok: boolean;
  value: string;
}

export interface FibInfo {
  lo: number;
  hi: number;
  loT: number;
  hiT: number;
  /** retracements (pullback) and extensions (targets) */
  levels: { r: number; p: number; kind: "ret" | "ext" }[];
}

export interface GannAngle {
  name: string; // "1x1"
  ratio: number; // price units per bar relative to 1x1
  now: number; // value of the angle at the last bar
  pts: [number, number][]; // [time, value] for drawing
}

export interface GannInfo {
  pivotT: number;
  pivotP: number;
  unit: number; // price per bar on the 1x1
  angles: GannAngle[];
  between: [string | null, string | null]; // angle below / above price
  status: "kuat" | "sederhana" | "lemah" | "patah";
  sq9: { deg: number; p: number }[];
  cycles: { days: number; date: string; passed: boolean }[] | null;
}

export interface Plan {
  /** Recommended entry: Fibonacci pullback (SWING) or current price (BTST / INTRADAY). */
  primary: "pull" | "now";
  entry: number; // buy now
  pullHi: number; // expected pullback zone (Fibonacci)
  pullLo: number;
  entryPull: number; // conservative entry inside the zone
  stop: number;
  tp1: number;
  tp2: number;
  tp3: number;
  tpLabels: [string, string, string];
  rrr: number;
  rrrPull: number;
  hold: string;
}

export interface Backtest {
  trades: number;
  wins: number;
  winRate: number | null; // %
  avgRet: number | null; // % per trade
}

export type CRow = [number, number, number, number, number, number];

export interface Pick {
  tv: string;
  ticker: string;
  code: string;
  yahoo: string;
  name: string;
  sector: string;
  price: number;
  chg: number;
  valueTraded: number; // avg daily value (RM)
  score: number; // 0–100 indicator confluence now
  rank: number; // final rank score
  checks: Check[];
  plan: Plan;
  fib: FibInfo;
  gann: GannInfo;
  bt: Backtest;
  tf: "1d" | "1h";
  candles: CRow[];
}

export type VariantId = "S_PULL" | "S_BRK" | "S_MACD" | "B_STR" | "B_BRK" | "B_MOM" | "I_EMA" | "I_VWAP" | "I_MOM";

export interface VariantResult {
  id: VariantId;
  name: string;
  rule: string;
  bt: Backtest;
}

export interface StyleResult {
  /** Strategy used for the picks: the best back-tested variant on the liquid basket. */
  variant: VariantId;
  compare: VariantResult[];
  basket: number;
  scanned: number;
  passed: number;
  verified: number;
  agg: Backtest;
  picks: Pick[];
}

export interface PicksPayload {
  capturedAt: string;
  source: "live" | "snapshot";
  styles: Record<Style, StyleResult>;
}

export const STYLE_META: Record<Style, { title: string; hold: string; tf: "1d" | "1h"; lookback: number; win: string }> = {
  SWING: { title: "Swing", hold: "Beberapa hari – minggu", tf: "1d", lookback: 60, win: "Menang jika +2×ATR dicapai sebelum −1.5×ATR dalam 20 hari dagangan" },
  // BTST: signal on the daily chart, Fibonacci drawn on the last ~3 sessions of 1-hour bars (next-day targets)
  BTST: { title: "BTST", hold: "Beli hari ini, jual esok", tf: "1h", lookback: 18, win: "Menang jika harga esok mencecah +0.5×ATR dari harga tutup" },
  INTRADAY: { title: "Intraday", hold: "Masuk & keluar hari sama", tf: "1h", lookback: 35, win: "Menang jika +1×ATR(1j) dicapai sebelum −1×ATR dalam 7 bar 1 jam" },
};

/** Three well-known setups per style; the back-test on liquid Shariah stocks decides which one is used. */
export const VARIANTS: Record<Style, { id: VariantId; name: string; rule: string }[]> = {
  SWING: [
    { id: "S_PULL", name: "Pullback EMA20 dalam trend", rule: "Harga > EMA50 > EMA200, EMA20 > EMA50, harga −1%…+4% dari EMA20, RSI 45–65, MACD > isyarat" },
    { id: "S_BRK", name: "Breakout paras tinggi 1 bulan", rule: "Tutup ≥ 98% paras tertinggi 20 hari, naik dari semalam, volum ≥ 1.5× purata, harga > EMA50" },
    { id: "S_MACD", name: "MACD silang naik", rule: "MACD baru silang atas garis isyarat, harga > EMA50, RSI > 50" },
  ],
  BTST: [
    { id: "B_STR", name: "Tutup kuat + volum", rule: "Naik ≥ 1.5%, tutup di 25% teratas julat hari, volum ≥ 1.5× purata, RSI 55–75, harga > EMA20 > EMA50" },
    { id: "B_BRK", name: "Breakout paras tinggi 1 bulan", rule: "Tutup di paras tertinggi 20 hari, naik ≥ 1%, volum ≥ 1.2× purata" },
    { id: "B_MOM", name: "Momentum 2 hari", rule: "Naik 2 hari berturut-turut, RSI 60–80, harga > EMA10" },
  ],
  INTRADAY: [
    { id: "I_EMA", name: "Susunan EMA + RSI + MACD", rule: "Harga > EMA20, EMA10 > EMA20, RSI 50–70, MACD > isyarat, volum ≥ 1.2× purata" },
    { id: "I_VWAP", name: "Pantulan VWAP", rule: "Harga sentuh VWAP sesi lalu tutup di atasnya (lilin hijau), RSI > 50" },
    { id: "I_MOM", name: "Momentum 1 jam", rule: "Harga > EMA20 > EMA50 (1 jam), RSI 55–75, volum ≥ 1.5× purata" },
  ],
};

export const RET = [0.236, 0.382, 0.5, 0.618, 0.786];
export const EXT = [1.272, 1.618, 2, 2.618];

const DAY = 86_400_000;

/** Last swing (low → high) inside the lookback window; Fibonacci levels on it. */
export function fibSwing(c: Candle[], lookback: number): FibInfo & { loIdx: number; hiIdx: number } {
  const start = Math.max(0, c.length - lookback);
  let hiIdx = start;
  for (let i = start; i < c.length; i++) if (c[i].h >= c[hiIdx].h) hiIdx = i;
  let loIdx = start;
  for (let i = start; i <= hiIdx; i++) if (c[i].l <= c[loIdx].l) loIdx = i;
  if (hiIdx - loIdx < 3) {
    // high at the very start of the window: use the lowest low, then the high after it
    loIdx = start;
    for (let i = start; i < c.length; i++) if (c[i].l <= c[loIdx].l) loIdx = i;
    hiIdx = loIdx;
    for (let i = loIdx; i < c.length; i++) if (c[i].h >= c[hiIdx].h) hiIdx = i;
  }
  const lo = c[loIdx].l;
  const hi = Math.max(c[hiIdx].h, lo * 1.001);
  const range = hi - lo;
  return {
    lo,
    hi,
    loT: c[loIdx].t,
    hiT: c[hiIdx].t,
    loIdx,
    hiIdx,
    levels: [
      ...RET.map((r) => ({ r, p: hi - range * r, kind: "ret" as const })),
      ...EXT.map((r) => ({ r, p: lo + range * r, kind: "ext" as const })),
    ],
  };
}

/** Gann Square of 9 around a price (worked in sen/cents): ±45°, 90°, 135°, 180°. */
export function squareOf9(price: number): { deg: number; p: number }[] {
  const s = Math.sqrt(price * 100);
  const out: { deg: number; p: number }[] = [];
  for (const k of [-4, -3, -2, -1, 1, 2, 3, 4]) out.push({ deg: k * 45, p: (s + k * 0.125) ** 2 / 100 });
  return out;
}

const GANN = [
  { name: "4x1", ratio: 4 },
  { name: "2x1", ratio: 2 },
  { name: "1x1", ratio: 1 },
  { name: "1x2", ratio: 0.5 },
  { name: "1x4", ratio: 0.25 },
];

export function gann(c: Candle[], f: { lo: number; hi: number; loIdx: number; hiIdx: number }, daily: boolean, now = Date.now()): GannInfo {
  const n = c.length - 1;
  const bars = Math.max(1, f.hiIdx - f.loIdx);
  const a = atr(c, 14).at(-1) ?? (f.hi - f.lo) / 10;
  // 1x1 runs from the swing low through the swing high; guard against a vertical spike.
  const unit = Math.max((f.hi - f.lo) / bars, (a ?? 0) * 0.15, 1e-6);
  const step = daily ? DAY : 3_600_000;
  const extend = daily ? 15 : 0;
  const future: number[] = [];
  let t = c[n].t;
  for (let i = 0; i < extend; i++) {
    t += step;
    while (daily && [0, 6].includes(new Date(t).getUTCDay())) t += step;
    future.push(t);
  }
  const angles: GannAngle[] = GANN.map((g) => {
    const at = (k: number) => f.lo + unit * g.ratio * (k - f.loIdx);
    const pts: [number, number][] = [[c[f.loIdx].t, f.lo]];
    // draw to where the line leaves the visible price range
    const cap = f.hi + (f.hi - f.lo) * 1.2;
    for (let k = f.loIdx + 1; k <= n; k++) {
      const v = at(k);
      pts.push([c[k].t, v]);
      if (v > cap) break;
    }
    if (pts.at(-1)![1] <= cap) future.forEach((ft, i) => pts.push([ft, at(n + 1 + i)]));
    return { name: g.name, ratio: g.ratio, now: at(n), pts };
  });
  const p = c[n].c;
  const sorted = [...angles].sort((x, y) => x.now - y.now);
  const below = [...sorted].reverse().find((x) => x.now <= p) ?? null;
  const above = sorted.find((x) => x.now > p) ?? null;
  const one = angles.find((x) => x.name === "1x1")!.now;
  const half = angles.find((x) => x.name === "1x2")!.now;
  const quarter = angles.find((x) => x.name === "1x4")!.now;
  const status = p >= one ? "kuat" : p >= half ? "sederhana" : p >= quarter ? "lemah" : "patah";
  let cycles: GannInfo["cycles"] = null;
  if (daily) {
    const pivot = c[f.loIdx].t;
    const all = [30, 45, 60, 90, 120, 144, 180, 270, 360].map((d) => ({
      days: d,
      date: new Date(pivot + d * DAY).toISOString().slice(0, 10),
      passed: pivot + d * DAY < now,
    }));
    const lastPassed = all.filter((x) => x.passed).slice(-1);
    cycles = [...lastPassed, ...all.filter((x) => !x.passed).slice(0, 3)];
  }
  return {
    pivotT: c[f.loIdx].t,
    pivotP: f.lo,
    unit,
    angles,
    between: [below?.name ?? null, above?.name ?? null],
    status,
    sq9: squareOf9(p),
    cycles,
  };
}

/** Entry, Fibonacci pullback zone, stop and TP1–TP3 for a style. */
export function plan(style: Style, c: Candle[], f: FibInfo, ctx: { vwap?: number | null; dayLow?: number | null; atrDaily?: number | null }): Plan | null {
  const p = c[c.length - 1].c;
  const a = atr(c, 14).at(-1) ?? null;
  if (!a || a <= 0) return null;
  const tick = tickSize(p, "MYX");
  const R = (x: number, m: "up" | "down" | "near" = "near") => roundToTick(x, "MYX", m);
  const lvl = (r: number) => f.levels.find((x) => x.kind === "ret" && x.r === r)!.p;

  // Expected pullback: the first Fibonacci zone under the current price.
  const rets = [0.382, 0.5, 0.618, 0.786].map((r) => ({ r, p: lvl(r) }));
  const under = rets.filter((x) => x.p < p * 0.998);
  let zHi: number;
  let zLo: number;
  if (under.length >= 2) {
    zHi = under[0].p;
    zLo = under[1].p;
  } else if (under.length === 1) {
    zHi = under[0].p;
    zLo = Math.max(f.lo, under[0].p - (f.hi - f.lo) * 0.168);
  } else {
    zHi = p - a * 0.5;
    zLo = p - a;
  }
  const entry = R(p);
  let stop: number;
  const aD = ctx.atrDaily ?? a;
  if (style === "SWING") {
    // below the 78.6% level / zone, but never more than 2×ATR under the pullback entry
    const zMid = (zHi + zLo) / 2;
    stop = Math.max(Math.min(lvl(0.786), zLo) - a * 0.2, f.lo - tick, zMid - 2 * a);
    stop = Math.min(stop, zLo - tick);
  } else if (style === "BTST") {
    stop = Math.max((ctx.dayLow ?? p - aD) - tick, p - aD); // today's low, max one daily ATR
  } else {
    stop = Math.max((ctx.vwap ?? p - a) - tick, p - 1.2 * a); // session VWAP
  }
  stop = Math.min(stop, entry - 2 * tick); // at least two ticks of room on low-priced stocks
  stop = R(stop, "down");
  if (stop <= 0) return null;

  const entryPull = R((zHi + zLo) / 2);
  const primary: Plan["primary"] = style === "SWING" ? "pull" : "now";
  const base = primary === "pull" ? entryPull : entry;
  const risk = Math.max(base - stop, tick);
  // Fibonacci targets above the recommended entry, at least ~0.8R away so TP1 is worth the risk.
  const tgt = [
    { label: "Retest puncak (100%)", p: f.hi },
    ...EXT.map((e) => ({ label: `Fib ${(e * 100).toFixed(1)}%`, p: f.lo + (f.hi - f.lo) * e })),
  ].filter((x) => x.p >= base + risk * 0.8);
  while (tgt.length < 3) {
    const last = tgt.at(-1)?.p ?? base + risk;
    tgt.push({ label: "Lanjutan + ATR", p: last + a });
  }
  const [t1, t2, t3] = tgt.slice(0, 3);
  const tp1 = R(t1.p);
  const tp2 = Math.max(R(t2.p), tp1 + tick);
  const tp3 = Math.max(R(t3.p), tp2 + tick);
  return {
    primary,
    entry,
    pullHi: R(zHi),
    pullLo: R(zLo),
    entryPull,
    stop,
    tp1,
    tp2: +tp2.toFixed(4),
    tp3: +tp3.toFixed(4),
    tpLabels: [t1.label, t2.label, t3.label],
    rrr: (tp1 - entry) / Math.max(entry - stop, tick),
    rrrPull: (tp1 - entryPull) / Math.max(entryPull - stop, tick),
    hold: STYLE_META[style].hold,
  };
}

/** Indicator arrays for back-testing (session VWAP only on intraday bars). */
export interface Ind {
  c: Candle[];
  e10: (number | null)[];
  e20: (number | null)[];
  e50: (number | null)[];
  e200: (number | null)[];
  r: (number | null)[];
  hist: (number | null)[];
  at: (number | null)[];
  v20: (number | null)[];
  hh20: (number | null)[]; // highest high of the previous 20 bars
  vwap: (number | null)[];
}

export function indicators(c: Candle[], intraday: boolean): Ind {
  const cl = c.map((x) => x.c);
  const hh20 = c.map((_, i) => (i >= 20 ? Math.max(...c.slice(i - 20, i).map((x) => x.h)) : null));
  const vwap: (number | null)[] = [];
  if (intraday) {
    let day = "";
    let pv = 0;
    let vv = 0;
    for (const x of c) {
      const d = new Date(x.t + 8 * 3_600_000).toISOString().slice(0, 10); // MYT session
      if (d !== day) {
        day = d;
        pv = 0;
        vv = 0;
      }
      pv += ((x.h + x.l + x.c) / 3) * x.v;
      vv += x.v;
      vwap.push(vv ? pv / vv : null);
    }
  }
  return {
    c,
    e10: ema(cl, 10),
    e20: ema(cl, 20),
    e50: ema(cl, 50),
    e200: ema(cl, 200),
    r: rsi(cl, 14),
    hist: macd(cl).hist,
    at: atr(c, 14),
    v20: sma(c.map((x) => x.v), 20),
    hh20,
    vwap,
  };
}

/** Does variant `id` fire on bar i? Mirrors the TradingView screen for the same variant. */
export function signal(id: VariantId, d: Ind, i: number): boolean {
  const x = d.c[i];
  const p = d.c[i - 1];
  const E10 = d.e10[i], E20 = d.e20[i], E50 = d.e50[i], E200 = d.e200[i], R = d.r[i], H = d.hist[i], V = d.v20[i];
  if (E20 === null || E50 === null || R === null || !p) return false;
  const volX = V ? x.v / V : 0;
  switch (id) {
    case "S_PULL":
      return E200 !== null && x.c > E50 && E50 > E200 && E20 > E50 && x.c >= E20 * 0.99 && x.c <= E20 * 1.04 && R >= 45 && R <= 65 && (H ?? 0) > 0;
    case "S_BRK":
      return d.hh20[i] !== null && x.c >= (d.hh20[i] as number) * 0.98 && x.c > p.c && volX >= 1.5 && x.c > E50;
    case "S_MACD":
      return (H ?? 0) > 0 && (d.hist[i - 1] ?? 0) <= 0 && x.c > E50 && R > 50;
    case "B_STR": {
      const pos = x.h > x.l ? (x.c - x.l) / (x.h - x.l) : 0;
      return x.c >= p.c * 1.015 && pos >= 0.75 && volX >= 1.5 && R >= 55 && R <= 75 && x.c > E20 && E20 > E50;
    }
    case "B_BRK":
      return d.hh20[i] !== null && x.c >= (d.hh20[i] as number) && x.c >= p.c * 1.01 && volX >= 1.2;
    case "B_MOM": {
      const pp = d.c[i - 2];
      return !!pp && x.c > p.c && p.c > pp.c && R >= 60 && R <= 80 && E10 !== null && x.c > E10;
    }
    case "I_EMA":
      return x.c > E20 && (E10 ?? 0) > E20 && R >= 50 && R <= 70 && (H ?? 0) > 0 && volX >= 1.2;
    case "I_VWAP": {
      const vw = d.vwap[i];
      return vw !== null && x.l <= vw * 1.002 && x.c > vw && x.c > x.o && R > 50;
    }
    case "I_MOM":
      return x.c > E20 && E20 > E50 && R >= 55 && R <= 75 && volX >= 1.5;
  }
}

/** Back-test a variant on one stock's history (no overlapping trades; stop wins ties). */
export function backtest(style: Style, id: VariantId, c: Candle[]): Backtest {
  const d = indicators(c, style === "INTRADAY");
  let trades = 0;
  let wins = 0;
  let sum = 0;
  const horizon = style === "SWING" ? 20 : style === "BTST" ? 1 : 7;
  for (let i = 55; i < c.length - 1; i++) {
    const A = d.at[i];
    if (!A || !signal(id, d, i)) continue;
    const entry = c[i].c;
    const up = style === "SWING" ? entry + 2 * A : style === "BTST" ? entry + 0.5 * A : entry + A;
    const dn = style === "SWING" ? entry - 1.5 * A : style === "BTST" ? -Infinity : entry - A;
    let won = false;
    let exit = c[Math.min(c.length - 1, i + horizon)].c;
    let j = i + 1;
    for (; j <= Math.min(c.length - 1, i + horizon); j++) {
      if (c[j].l <= dn) {
        exit = dn;
        break;
      }
      if (c[j].h >= up) {
        won = true;
        exit = up;
        break;
      }
    }
    if (style === "BTST") exit = won ? up : c[i + 1].c;
    trades++;
    if (won) wins++;
    sum += (exit / entry - 1) * 100;
    i = style === "BTST" ? i + 1 : Math.min(j, i + horizon);
  }
  return { trades, wins, winRate: trades ? (wins / trades) * 100 : null, avgRet: trades ? sum / trades : null };
}

export function mergeBt(list: Backtest[]): Backtest {
  const trades = list.reduce((s, b) => s + b.trades, 0);
  const wins = list.reduce((s, b) => s + b.wins, 0);
  const sum = list.reduce((s, b) => s + (b.avgRet ?? 0) * b.trades, 0);
  return { trades, wins, winRate: trades ? (wins / trades) * 100 : null, avgRet: trades ? sum / trades : null };
}

export const toRows = (c: Candle[]): CRow[] => c.map((x) => [x.t, x.o, x.h, x.l, x.c, x.v]);
export const fromRows = (r: CRow[]): Candle[] => r.map(([t, o, h, l, c, v]) => ({ t, o, h, l, c, v }));

export const GANN_STATUS: Record<GannInfo["status"], { label: string; read: string; tone: "up" | "flat" | "down" }> = {
  kuat: { label: "Kuat", read: "Harga di atas garis 1x1 — trend naik sihat; 1x1 menjadi sokongan utama.", tone: "up" },
  sederhana: { label: "Sederhana", read: "Harga di bawah 1x1 tetapi di atas 1x2 — momentum perlahan; 1x2 sokongan seterusnya.", tone: "flat" },
  lemah: { label: "Lemah", read: "Harga jatuh ke bawah 1x2 — trend lemah; 1x4 sokongan terakhir sebelum trend patah.", tone: "down" },
  patah: { label: "Trend patah", read: "Harga di bawah 1x4 — trend naik dari pivot ini sudah patah; tunggu pivot baharu.", tone: "down" },
};
