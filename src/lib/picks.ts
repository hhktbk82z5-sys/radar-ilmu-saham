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
/** Market a pick comes from: Bursa Malaysia (SC list) or the US (indicative AAOIFI screen). */
export type PMarket = "MYX" | "US";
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
  market?: PMarket; // absent on older snapshots = MYX
  tv: string;
  ticker: string;
  code: string;
  yahoo: string;
  name: string;
  sector: string;
  price: number;
  chg: number;
  valueTraded: number; // avg daily value (RM, or USD for US)
  score: number; // 0–100 indicator confluence now
  rank: number; // final rank score
  checks: Check[];
  plan: Plan;
  fib: FibInfo;
  gann: GannInfo;
  bt: Backtest;
  tf: "1d" | "1h";
  candles: CRow[];
  /** Proven strategies (positive back-test) that fire on this stock now; the first drives the plan. */
  by?: VariantId[];
  /** Other well-known setups of the same style that also fire (not proven on this market's basket). */
  also?: VariantId[];
}

export type VariantId = "S_PULL" | "S_BRK" | "S_MACD" | "S_TT" | "S_TURTLE" | "S_WEIN" | "S_BB" | "S_ICHI" | "B_RSI2" | "B_IBS" | "B_STR" | "I_ORB" | "I_VWAP" | "I_LW";

export interface VariantResult {
  id: VariantId;
  name: string;
  rule: string;
  exit: string;
  src: string;
  bt: Backtest;
}

export interface StyleResult {
  market?: PMarket;
  /** Every strategy whose back-test after costs was positive (min. 15 trades); picks may come from any of them. */
  used?: VariantId[];
  /** Liquid counters that went into the screen (after the minimum-turnover filter). */
  liquid?: number;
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
  /** Bursa Malaysia. */
  styles: Record<Style, StyleResult>;
  /** US market (Swing & BTST only — its session runs at night in Malaysia). */
  us?: Partial<Record<Style, StyleResult>>;
  /** How the US Shariah universe was built. */
  usUniverse?: { listed: number; passed: number; rule: string };
}

/** Styles offered per market. US intraday is left out: the US session is 21:30–04:00 MYT. */
export const MARKET_STYLES: Record<PMarket, Style[]> = { MYX: ["SWING", "BTST", "INTRADAY"], US: ["SWING", "BTST"] };

/** Bursa round-trip costs used in every back-test (%): brokerage + clearing 0.03%×2 + stamp duty 0.1%×2. */
export const COST: Record<Style, number> = { SWING: 0.42, BTST: 0.42, INTRADAY: 0.36 };
/** US round-trip (%): low/zero commission brokers + SEC/TAF fees + a typical spread on liquid large caps. */
export const COST_US = 0.15;
export const costOf = (style: Style, m: PMarket = "MYX") => (m === "US" ? COST_US : COST[style]);

export const STYLE_META: Record<Style, { title: string; hold: string; tf: "1d" | "1h"; lookback: number; win: string }> = {
  SWING: { title: "Swing", hold: "Beberapa hari – minggu", tf: "1d", lookback: 60, win: "Keluar pada +2×ATR (untung) atau −1.5×ATR (cut loss), maks. 20 hari" },
  // BTST: signal on the daily chart, Fibonacci drawn on the last ~3 sessions of 1-hour bars (next-day targets)
  BTST: { title: "BTST", hold: "Beli petang, jual esok – 5 hari", tf: "1h", lookback: 18, win: "Beli pada harga tutup; keluar ikut peraturan strategi" },
  INTRADAY: { title: "Intraday", hold: "Masuk & keluar hari sama", tf: "1h", lookback: 35, win: "Semua posisi ditutup pada harga tutup hari yang sama" },
};

/**
 * Three published setups per style; the back-test on liquid Shariah stocks (after costs) decides which one is used.
 * BTST & intraday come from books / papers — see `src`.
 */
export const VARIANTS: Record<Style, { id: VariantId; name: string; rule: string; exit: string; src: string }[]> = {
  SWING: [
    { id: "S_TT", name: "Trend Template + pivot breakout (SEPA)", rule: "Peringkat 2: harga > SMA50 > SMA150 > SMA200, SMA200 naik sebulan, ≥ 30% atas paras rendah 52 minggu dan ≤ 25% dari paras tinggi 52 minggu; beli bila tutup pecah paras tinggi 20 hari dengan volum ≥ 1.4×", exit: "+2×ATR / −1.5×ATR", src: "Mark Minervini — Trade Like a Stock Market Wizard (2013); William O'Neil — How to Make Money in Stocks (CAN SLIM)" },
    { id: "S_TURTLE", name: "Turtle — pecah paras tinggi 20 hari", rule: "Tutup pertama di atas paras tertinggi 20 hari sebelumnya (saluran Donchian)", exit: "+2×ATR / −1.5×ATR", src: "Richard Dennis & William Eckhardt — peraturan Turtle; Curtis Faith, Way of the Turtle (2007)" },
    { id: "S_WEIN", name: "Weinstein — masuk Peringkat 2", rule: "Tutup melintasi atas SMA150 (≈ purata 30 minggu) yang sedang naik, dengan volum ≥ 1.5× purata", exit: "+2×ATR / −1.5×ATR", src: "Stan Weinstein — Secrets for Profiting in Bull and Bear Markets (1988)" },
    { id: "S_BB", name: "Bollinger Squeeze breakout", rule: "Lebar jalur Bollinger (20, 2) berada di 20% paling sempit dalam 6 bulan, kemudian tutup pecah jalur atas dengan volum ≥ 1.2×", exit: "+2×ATR / −1.5×ATR", src: "John Bollinger — Bollinger on Bollinger Bands (2001), 'Method I'" },
    { id: "S_ICHI", name: "Ichimoku — Tenkan silang Kijun atas awan", rule: "Tenkan-sen (9) silang ke atas Kijun-sen (26) dan harga tutup di atas awan Kumo", exit: "+2×ATR / −1.5×ATR", src: "Goichi Hosoda — Ichimoku Kinko Hyo; Nicole Elliott, Ichimoku Charts (2007)" },
    { id: "S_PULL", name: "Pullback EMA20 dalam trend", rule: "Harga > EMA50 > EMA200, EMA20 > EMA50, harga −1%…+4% dari EMA20, RSI 45–65, MACD > isyarat", exit: "+2×ATR / −1.5×ATR", src: "Analisis teknikal klasik (trend + pullback)" },
    { id: "S_BRK", name: "Breakout paras tinggi 1 bulan", rule: "Tutup ≥ 98% paras tertinggi 20 hari, naik dari semalam, volum ≥ 1.5× purata, harga > EMA50", exit: "+2×ATR / −1.5×ATR", src: "Darvas / Minervini — breakout dengan volum" },
    { id: "S_MACD", name: "MACD silang naik", rule: "MACD baru silang atas garis isyarat, harga > EMA50, RSI > 50", exit: "+2×ATR / −1.5×ATR", src: "Gerald Appel — MACD" },
  ],
  BTST: [
    { id: "B_RSI2", name: "RSI(2) Connors — beli ketika jatuh dalam trend naik", rule: "Harga > SMA200 (trend naik) dan RSI(2) < 5 (jatuh melampau 2–3 hari). Beli pada harga tutup.", exit: "Jual pada tutup pertama di atas SMA5 (biasanya 1–3 hari), maks. 5 hari", src: "Larry Connors & Cesar Alvarez, Short Term Trading Strategies That Work (2008)" },
    { id: "B_IBS", name: "IBS rendah — tutup dekat paras terendah", rule: "Harga > SMA200 dan IBS < 0.2, iaitu tutup di 20% terbawah julat hari (IBS = (tutup − rendah) ÷ (tinggi − rendah))", exit: "Jual pada tutup pertama di atas SMA5, maks. 5 hari", src: "Pagonidis, The IBS Effect: Mean Reversion in Equity ETFs (2013)" },
    { id: "B_STR", name: "Tutup kuat + volum (BTST lazim)", rule: "Naik ≥ 1.5%, tutup di 25% teratas julat hari, volum ≥ 1.5× purata, RSI 55–75, harga > EMA20 > EMA50", exit: "Jual esok: had +0.5×ATR, jika tidak capai jual pada tutup", src: "Amalan BTST runcit (perbandingan)" },
  ],
  INTRADAY: [
    { id: "I_ORB", name: "Opening Range Breakout + volum relatif", rule: "Lilin 1 jam pertama hijau dan volumnya ≥ 2× purata jam pertama 14 hari (saham 'in play'). Beli bila pecah paras tinggi jam pertama.", exit: "Cut loss di paras rendah jam pertama; jika tidak, jual pada tutup hari", src: "Toby Crabel (1990); Zarattini, Barbon & Aziz — A Profitable Day Trading Strategy for the U.S. Equity Market (2024)" },
    { id: "I_VWAP", name: "Trend VWAP", rule: "Pegang selagi lilin 1 jam tutup di atas VWAP sesi; masuk pada bar seterusnya selepas tutup > VWAP.", exit: "Jual bila lilin tutup bawah VWAP atau pada tutup hari", src: "Zarattini & Aziz — VWAP: The Holy Grail for Day Trading Systems (2023)" },
    { id: "I_LW", name: "Volatility Breakout Larry Williams", rule: "Beli bila harga ≥ harga buka + 0.3 × julat semalam, hanya jika tutup semalam > SMA20 harian.", exit: "Jual pada tutup hari", src: "Larry Williams — Long-Term Secrets to Short-Term Trading" },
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
export function plan(
  style: Style,
  c: Candle[],
  f: FibInfo,
  ctx: { vwap?: number | null; dayLow?: number | null; atrDaily?: number | null; variant?: VariantId; orb?: { hi: number; lo: number }; exitTarget?: number; market?: PMarket },
): Plan | null {
  const p = c[c.length - 1].c;
  const a = atr(c, 14).at(-1) ?? null;
  if (!a || a <= 0) return null;
  const mk = ctx.market ?? "MYX";
  const tick = tickSize(p, mk);
  const R = (x: number, m: "up" | "down" | "near" = "near") => roundToTick(x, mk, m);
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
  // ORB: the entry is the break of the first hour's high (a buy-stop if it has not broken yet).
  const entry = ctx.variant === "I_ORB" && ctx.orb && p <= ctx.orb.hi ? +(R(ctx.orb.hi) + tick).toFixed(4) : R(p);
  let stop: number;
  const aD = ctx.atrDaily ?? a;
  if (style === "SWING") {
    // below the 78.6% level / zone, but never more than 2×ATR under the pullback entry
    const zMid = (zHi + zLo) / 2;
    stop = Math.max(Math.min(lvl(0.786), zLo) - a * 0.2, f.lo - tick, zMid - 2 * a);
    stop = Math.min(stop, zLo - tick);
  } else if (style === "BTST") {
    stop =
      ctx.variant === "B_RSI2" || ctx.variant === "B_IBS"
        ? p - 1.5 * aD // mean reversion buys weakness: a disaster stop only (Connors uses none)
        : Math.max((ctx.dayLow ?? p - aD) - tick, p - aD); // today's low, max one daily ATR
  } else if (ctx.variant === "I_ORB" && ctx.orb) {
    stop = ctx.orb.lo - tick; // the opening range low
  } else if (ctx.variant === "I_LW") {
    stop = Math.max((ctx.dayLow ?? p - a) - tick, p - 1.2 * a);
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
  const fibT = [
    { label: "Retest puncak (100%)", p: f.hi },
    ...EXT.map((e) => ({ label: `Fib ${(e * 100).toFixed(1)}%`, p: f.lo + (f.hi - f.lo) * e })),
  ];
  // Mean reversion (Connors): TP1 is the strategy's own exit — the 5-day SMA — then the Fibonacci targets.
  const ex = ctx.exitTarget;
  let tgt = fibT.filter((x) => x.p >= base + risk * 0.8);
  if (ex && ex >= base + tick) {
    // Bounce targets: Fibonacci retracements of the latest drop (highest high of ~5 sessions → lowest low after it).
    const w = c.slice(-35);
    let hiI = 0;
    w.forEach((x, i) => { if (x.h >= w[hiI].h) hiI = i; });
    const dLo = Math.min(...w.slice(hiI).map((x) => x.l));
    const dHi = w[hiI].h;
    const bounce = [0.382, 0.5, 0.618, 0.786, 1].map((r) => ({ label: r === 1 ? "Retest puncak kejatuhan" : `Pantulan Fib ${(r * 100).toFixed(1)}%`, p: dLo + (dHi - dLo) * r }));
    tgt = [{ label: "SMA5 · keluar strategi", p: ex }, ...[...bounce, ...fibT].filter((x) => x.p >= ex + tick).sort((x, y) => x.p - y.p)];
  }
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
  s5: (number | null)[];
  s200: (number | null)[];
  r: (number | null)[];
  r2: (number | null)[];
  hist: (number | null)[];
  at: (number | null)[];
  v20: (number | null)[];
  hh20: (number | null)[]; // highest high of the previous 20 bars
  vwap: (number | null)[];
  s50: (number | null)[];
  s150: (number | null)[];
  hi52: (number | null)[]; // highest high of the last 252 bars (incl. this one)
  lo52: (number | null)[];
  bbU: (number | null)[];
  bw: (number | null)[]; // Bollinger bandwidth (upper − lower) ÷ middle
  tk: (number | null)[]; // Ichimoku Tenkan-sen (9)
  kj: (number | null)[]; // Kijun-sen (26)
  kumo: (number | null)[]; // top of the cloud under bar i (spans plotted 26 bars ahead)
}

const roll = (c: Candle[], n: number, f: (x: Candle) => number, pick: (a: number[]) => number) =>
  c.map((_, i) => (i >= n - 1 ? pick(c.slice(i - n + 1, i + 1).map(f)) : null));
const mid = (c: Candle[], n: number) => {
  const hi = roll(c, n, (x) => x.h, (a) => Math.max(...a));
  const lo = roll(c, n, (x) => x.l, (a) => Math.min(...a));
  return hi.map((h, i) => (h === null || lo[i] === null ? null : (h + (lo[i] as number)) / 2));
};

const mytDay = (t: number) => new Date(t + 8 * 3_600_000).toISOString().slice(0, 10); // Bursa session date

export function indicators(c: Candle[], intraday: boolean): Ind {
  const cl = c.map((x) => x.c);
  const hh20 = c.map((_, i) => (i >= 20 ? Math.max(...c.slice(i - 20, i).map((x) => x.h)) : null));
  const vwap: (number | null)[] = [];
  if (intraday) {
    let day = "";
    let pv = 0;
    let vv = 0;
    for (const x of c) {
      const d = mytDay(x.t);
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
  const s20 = sma(cl, 20);
  const sd = cl.map((_, i) => {
    const m = s20[i];
    if (m === null || m === undefined || i < 19) return null;
    const w = cl.slice(i - 19, i + 1);
    return Math.sqrt(w.reduce((a, x) => a + (x - m) ** 2, 0) / 20);
  });
  const tk = mid(c, 9), kj = mid(c, 26), sB = mid(c, 52);
  const sA = tk.map((t, i) => (t === null || kj[i] === null ? null : (t + (kj[i] as number)) / 2));
  const kumo = c.map((_, i) => {
    const a = sA[i - 26], b = sB[i - 26];
    return a === null || a === undefined || b === null || b === undefined ? null : Math.max(a, b);
  });
  return {
    s50: sma(cl, 50),
    s150: sma(cl, 150),
    hi52: roll(c, 252, (x) => x.h, (a) => Math.max(...a)),
    lo52: roll(c, 252, (x) => x.l, (a) => Math.min(...a)),
    bbU: s20.map((m, i) => (m === null || m === undefined || sd[i] === null ? null : m + 2 * (sd[i] as number))),
    bw: s20.map((m, i) => (m === null || m === undefined || !m || sd[i] === null ? null : (4 * (sd[i] as number)) / m)),
    tk,
    kj,
    kumo,
    c,
    e10: ema(cl, 10),
    e20: ema(cl, 20),
    e50: ema(cl, 50),
    e200: ema(cl, 200),
    s5: sma(cl, 5),
    s200: sma(cl, 200),
    r: rsi(cl, 14),
    r2: rsi(cl, 2),
    hist: macd(cl).hist,
    at: atr(c, 14),
    v20: sma(c.map((x) => x.v), 20),
    hh20,
    vwap,
  };
}

/** Does a daily variant fire on bar i? Mirrors the TradingView screen for the same variant. */
export function signal(id: VariantId, d: Ind, i: number): boolean {
  const x = d.c[i];
  const p = d.c[i - 1];
  const E20 = d.e20[i], E50 = d.e50[i], E200 = d.e200[i], R = d.r[i], H = d.hist[i], V = d.v20[i], S200 = d.s200[i];
  if (E20 === null || E50 === null || R === null || !p) return false;
  const volX = V ? x.v / V : 0;
  switch (id) {
    case "S_PULL":
      return E200 !== null && x.c > E50 && E50 > E200 && E20 > E50 && x.c >= E20 * 0.99 && x.c <= E20 * 1.04 && R >= 45 && R <= 65 && (H ?? 0) > 0;
    case "S_BRK":
      return d.hh20[i] !== null && x.c >= (d.hh20[i] as number) * 0.98 && x.c > p.c && volX >= 1.5 && x.c > E50;
    case "S_MACD":
      return (H ?? 0) > 0 && (d.hist[i - 1] ?? 0) <= 0 && x.c > E50 && R > 50;
    case "S_TT": {
      const a = d.s50[i], b = d.s150[i], c2 = d.s200[i], c2m = d.s200[i - 20], hi = d.hi52[i], lo = d.lo52[i], hh = d.hh20[i];
      if (a == null || b == null || c2 == null || c2m == null || hi == null || lo == null || hh == null) return false;
      return x.c > a && a > b && b > c2 && c2 > c2m && x.c >= lo * 1.3 && x.c >= hi * 0.75 && x.c > hh && volX >= 1.4;
    }
    case "S_TURTLE": {
      const hh = d.hh20[i], hp = d.hh20[i - 1];
      return hh != null && hp != null && x.c > hh && p.c <= hp;
    }
    case "S_WEIN": {
      const m = d.s150[i], mp = d.s150[i - 1], m10 = d.s150[i - 10];
      return m != null && mp != null && m10 != null && x.c > m && p.c <= mp && m > m10 && volX >= 1.5;
    }
    case "S_BB": {
      const u = d.bbU[i], up = d.bbU[i - 1], bwp = d.bw[i - 1];
      if (u == null || up == null || bwp == null || i < 130) return false;
      const hist = d.bw.slice(i - 126, i).filter((v): v is number => v != null).sort((a, b) => a - b);
      const p20 = hist[Math.floor(hist.length * 0.2)];
      return x.c > u && p.c <= up && p20 !== undefined && bwp <= p20 && volX >= 1.2;
    }
    case "S_ICHI": {
      const t = d.tk[i], k = d.kj[i], tp = d.tk[i - 1], kp = d.kj[i - 1], cl = d.kumo[i];
      return t != null && k != null && tp != null && kp != null && cl != null && t > k && tp <= kp && x.c > cl && x.c > k;
    }
    case "B_RSI2":
      return S200 !== null && x.c > S200 && (d.r2[i] ?? 100) < 5;
    case "B_IBS":
      return S200 !== null && x.c > S200 && x.h > x.l && (x.c - x.l) / (x.h - x.l) < 0.2;
    case "B_STR": {
      const pos = x.h > x.l ? (x.c - x.l) / (x.h - x.l) : 0;
      return x.c >= p.c * 1.015 && pos >= 0.75 && volX >= 1.5 && R >= 55 && R <= 75 && x.c > E20 && E20 > E50;
    }
    default:
      return false; // intraday variants are session-based: see backtestIntraday
  }
}

/** Group intraday bars by Bursa session. */
export function sessions(c: Candle[]): { day: string; s: number; e: number }[] {
  const out: { day: string; s: number; e: number }[] = [];
  c.forEach((x, i) => {
    const d = mytDay(x.t);
    if (!out.length || out[out.length - 1].day !== d) out.push({ day: d, s: i, e: i });
    else out[out.length - 1].e = i;
  });
  return out;
}

type Trade = { g: number }; // gross return, fraction

function summarise(style: Style, t: Trade[], market: PMarket = "MYX"): Backtest {
  const cost = costOf(style, market) / 100;
  const net = t.map((x) => x.g - cost);
  const wins = net.filter((x) => x > 0).length;
  return {
    trades: t.length,
    wins,
    winRate: t.length ? (wins / t.length) * 100 : null,
    avgRet: t.length ? (net.reduce((s, x) => s + x, 0) / t.length) * 100 : null,
  };
}

/** Intraday variants on 1-hour bars, one session at a time; every position is flat by the close. */
function backtestIntraday(id: VariantId, c: Candle[]): Trade[] {
  const ss = sessions(c);
  const t: Trade[] = [];
  const tk = (p: number) => tickSize(p, "MYX");
  const dayCloses = ss.map((d) => c[d.e].c);
  for (let k = 15; k < ss.length; k++) {
    const { s, e } = ss[k];
    if (e - s < 3) continue;
    const B = c.slice(s, e + 1);
    const close = B[B.length - 1].c;
    if (id === "I_ORB") {
      const or = B[0];
      const avg = ss.slice(k - 14, k).reduce((a, d) => a + c[d.s].v, 0) / 14;
      if (!(or.c > or.o) || !(avg > 0) || or.v < 2 * avg) continue;
      const trig = or.h + tk(or.h);
      for (let j = 1; j < B.length; j++) {
        if (B[j].h < trig) continue;
        const ent = Math.max(trig, B[j].o);
        let ex = close;
        if (B[j].l <= or.l) ex = or.l;
        else for (let m = j + 1; m < B.length; m++) if (B[m].l <= or.l) { ex = Math.min(or.l, B[m].o); break; }
        t.push({ g: ex / ent - 1 });
        break;
      }
    } else if (id === "I_VWAP") {
      let pv = 0, vv = 0, pos: number | null = null;
      for (let j = 0; j < B.length; j++) {
        const x = B[j];
        pv += ((x.h + x.l + x.c) / 3) * x.v;
        vv += x.v;
        const vw = vv ? pv / vv : x.c;
        if (pos === null && j >= 1 && j < B.length - 1 && x.c > vw * 1.001) pos = B[j + 1].o;
        else if (pos !== null && (x.c < vw || j === B.length - 1)) {
          t.push({ g: (j === B.length - 1 ? x.c : B[j + 1].o) / pos - 1 });
          pos = null;
        }
      }
    } else if (id === "I_LW") {
      const prev = ss[k - 1];
      const P = c.slice(prev.s, prev.e + 1);
      const range = Math.max(...P.map((x) => x.h)) - Math.min(...P.map((x) => x.l));
      const sma20 = dayCloses.slice(k - 20 < 0 ? 0 : k - 20, k).reduce((a, x) => a + x, 0) / Math.min(20, k);
      if (!(dayCloses[k - 1] > sma20) || !(range > 0)) continue;
      const trig = B[0].o + 0.3 * range;
      const j = B.findIndex((x) => x.h >= trig);
      if (j >= 0) t.push({ g: close / Math.max(trig, B[j].o) - 1 });
    }
  }
  return t;
}

/** Back-test a variant on one stock's history, net of Bursa costs (no overlapping trades; stop wins ties). */
export function backtest(style: Style, id: VariantId, c: Candle[], market: PMarket = "MYX"): Backtest {
  if (style === "INTRADAY") return summarise(style, backtestIntraday(id, c), market);
  const d = indicators(c, false);
  const t: Trade[] = [];
  for (let i = 55; i < c.length - 1; i++) {
    const A = d.at[i];
    if (!A || !signal(id, d, i)) continue;
    const entry = c[i].c;
    if (style === "SWING") {
      const up = entry + 2 * A, dn = entry - 1.5 * A, last = Math.min(c.length - 1, i + 20);
      let exit = c[last].c;
      let j = i + 1;
      for (; j <= last; j++) {
        if (c[j].l <= dn) { exit = dn; break; }
        if (c[j].h >= up) { exit = up; break; }
      }
      t.push({ g: exit / entry - 1 });
      i = Math.min(j, last);
    } else if (id === "B_STR") {
      const n1 = c[i + 1], tgt = entry + 0.5 * A;
      t.push({ g: (n1.o >= tgt ? n1.o : n1.h >= tgt ? tgt : n1.c) / entry - 1 });
      i += 1;
    } else {
      // Connors exit: first close above the 5-day SMA, at most 5 sessions
      let j = i + 1;
      while (j < Math.min(c.length - 1, i + 5) && !(c[j].c > (d.s5[j] ?? Infinity))) j++;
      t.push({ g: c[j].c / entry - 1 });
      i = j;
    }
  }
  return summarise(style, t, market);
}

export type WCheck = Check & { w: number; req?: boolean };

/**
 * Stage-2 checks on the real candles (things TradingView's scanner does not give): RSI(2), SMA5 exit,
 * the first hour of today's session, session VWAP, yesterday's range.
 */
export function liveChecks(
  id: VariantId,
  c: Candle[],
  price: number,
): { checks: WCheck[]; orb?: { hi: number; lo: number }; trigger?: number; exitTarget?: number } {
  const out: WCheck[] = [];
  const add = (label: string, ok: boolean, value: string, w: number, req = false) => out.push({ label, ok, value, w, req });
  const f = (x: number | null | undefined, dp = 3) => (x === null || x === undefined || !Number.isFinite(x) ? "—" : x.toFixed(dp));
  if (id === "S_TT" || id === "S_TURTLE" || id === "S_WEIN" || id === "S_BB" || id === "S_ICHI") {
    const d = indicators(c, false);
    const i = c.length - 1;
    const ok = signal(id, d, i);
    const lab: Record<string, [string, string]> = {
      S_TT: ["Trend Template lulus & pecah paras tinggi 20 hari (carta)", `Tinggi 52M ${f(d.hi52[i])} · SMA150 ${f(d.s150[i])}`],
      S_TURTLE: ["Tutup pertama atas saluran Donchian 20 hari (carta)", `Donchian ${f(d.hh20[i])}`],
      S_WEIN: ["Silang atas SMA150 yang naik, dengan volum (carta)", `SMA150 ${f(d.s150[i])}`],
      S_BB: ["Squeeze 6 bulan, kemudian pecah jalur atas (carta)", `Jalur atas ${f(d.bbU[i])}`],
      S_ICHI: ["Tenkan silang Kijun, harga atas awan (carta)", `Kijun ${f(d.kj[i])} · Awan ${f(d.kumo[i])}`],
    };
    add(lab[id][0], ok, lab[id][1], 2, true);
    return { checks: out };
  }
  if (id === "B_RSI2" || id === "B_IBS") {
    const d = indicators(c, false);
    const i = c.length - 1;
    const r2 = d.r2[i];
    if (id === "B_RSI2") {
      add("RSI(2) < 10 (jatuh melampau)", (r2 ?? 100) < 10, `RSI2 ${f(r2, 1)}`, 1, true);
      add("RSI(2) < 5 (syarat penuh Connors)", (r2 ?? 100) < 5, `RSI2 ${f(r2, 1)}`, 2);
    } else add("RSI(2) < 25", (r2 ?? 100) < 25, `RSI2 ${f(r2, 1)}`, 1);
    add("Sasaran keluar: tutup > SMA5", true, `SMA5 ${f(d.s5[i])}`, 0.5);
    return { checks: out, exitTarget: d.s5[i] ?? undefined };
  }
  if (id === "I_ORB" || id === "I_VWAP" || id === "I_LW") {
    const ss = sessions(c);
    const k = ss.length - 1;
    if (k < 15) return { checks: [{ label: "Data 1 jam mencukupi", ok: false, value: "—", w: 1, req: true }] };
    const B = c.slice(ss[k].s, ss[k].e + 1);
    if (id === "I_ORB") {
      const or = B[0];
      const avg = ss.slice(k - 14, k).reduce((a, d) => a + c[d.s].v, 0) / 14;
      const rv = avg > 0 ? or.v / avg : 0;
      add("Lilin 1 jam pertama hijau", or.c > or.o, `${f(or.o)} → ${f(or.c)}`, 1, true);
      add("Volum jam pertama ≥ 2× purata (in play)", rv >= 2, `${rv.toFixed(1)}× purata`, 2, true);
      add("Harga pecah paras tinggi jam pertama", price > or.h, `Tinggi ${f(or.h)}`, 2);
      add("Harga masih atas paras rendah jam pertama", price > or.l, `Rendah ${f(or.l)}`, 1, true);
      return { checks: out, orb: { hi: or.h, lo: or.l } };
    }
    if (id === "I_VWAP") {
      let pv = 0, vv = 0;
      const vws = B.map((x) => ((pv += ((x.h + x.l + x.c) / 3) * x.v), (vv += x.v), vv ? pv / vv : x.c));
      const vw = vws[vws.length - 1];
      add("Harga > VWAP sesi (1 jam)", price > vw, `VWAP ${f(vw)}`, 2, true);
      add("VWAP sedang naik", vw > vws[0], `Awal ${f(vws[0])}`, 1);
      return { checks: out };
    }
    const P = c.slice(ss[k - 1].s, ss[k - 1].e + 1);
    const range = Math.max(...P.map((x) => x.h)) - Math.min(...P.map((x) => x.l));
    const closes = ss.slice(k - 20, k).map((d) => c[d.e].c);
    const sma20 = closes.reduce((a, x) => a + x, 0) / closes.length;
    const trig = B[0].o + 0.3 * range;
    add("Tutup semalam > SMA20 harian", P[P.length - 1].c > sma20, `SMA20 ${f(sma20)}`, 1, true);
    add("Harga ≥ buka + 0.3× julat semalam", price >= trig, `Picu ${f(trig)}`, 2, true);
    return { checks: out, trigger: trig };
  }
  return { checks: out };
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
