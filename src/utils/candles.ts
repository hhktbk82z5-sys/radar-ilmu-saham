import type { Candle, Timeframe } from "@/lib/types";

/** Deterministic PRNG so synthetic (fallback / training) charts are stable between renders. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function hashString(s: string): number {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

const TF_MS: Record<Timeframe, number> = {
  "15m": 15 * 60_000,
  "1h": 60 * 60_000,
  "4h": 4 * 60 * 60_000,
  "1d": 86_400_000,
  "1wk": 7 * 86_400_000,
};

/**
 * Synthetic candles (clearly labelled in UI as ILUSTRASI) used only when no
 * historical feed is reachable, and for the training lab (Makmal Sejarah).
 * The series is rescaled so that the last close equals `anchor`.
 */
export function syntheticCandles(seedKey: string, count: number, anchor: number, tf: Timeframe = "1d", vol = 0.018): Candle[] {
  const rnd = mulberry32(hashString(seedKey + tf));
  const raw: Candle[] = [];
  let price = 100;
  let drift = (rnd() - 0.45) * 0.004;
  const now = Date.now();
  for (let i = 0; i < count; i++) {
    if (i % 18 === 0) drift = (rnd() - 0.45) * 0.006;
    const o = price;
    const move = drift + (rnd() - 0.5) * vol * 2;
    const c = Math.max(1, o * (1 + move));
    const h = Math.max(o, c) * (1 + rnd() * vol * 0.8);
    const l = Math.min(o, c) * (1 - rnd() * vol * 0.8);
    const spike = rnd() > 0.9 ? 2 + rnd() * 2 : 1;
    const v = Math.round((0.6 + rnd()) * 1_000_000 * spike * (1 + Math.abs(move) * 20));
    raw.push({ t: now - (count - i) * TF_MS[tf], o, h, l, c, v });
    price = c;
  }
  const k = anchor / raw[raw.length - 1].c;
  return raw.map((x) => ({ ...x, o: x.o * k, h: x.h * k, l: x.l * k, c: x.c * k }));
}

/** Parses OHLCV CSV: header must contain date/time, open, high, low, close, (volume). */
export function parseCandleCSV(text: string): { candles: Candle[]; error?: string } {
  const lines = text.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length < 3) return { candles: [], error: "Fail terlalu pendek. Perlukan sekurang-kurangnya 3 baris data." };
  const sep = lines[0].includes(";") ? ";" : ",";
  const head = lines[0].split(sep).map((h) => h.trim().toLowerCase().replace(/"/g, ""));
  const idx = (names: string[]) => head.findIndex((h) => names.includes(h));
  const iT = idx(["date", "time", "datetime", "tarikh", "timestamp"]);
  const iO = idx(["open", "buka", "o"]);
  const iH = idx(["high", "tinggi", "h"]);
  const iL = idx(["low", "rendah", "l"]);
  const iC = idx(["close", "tutup", "c", "adj close"]);
  const iV = idx(["volume", "volum", "v"]);
  if ([iO, iH, iL, iC].some((i) => i < 0)) {
    return { candles: [], error: "Lajur wajib tidak dijumpai: open, high, low, close (pilihan: date, volume)." };
  }
  const candles: Candle[] = [];
  for (let r = 1; r < lines.length; r++) {
    const cells = lines[r].split(sep).map((c) => c.trim().replace(/"/g, ""));
    const o = parseFloat(cells[iO]);
    const h = parseFloat(cells[iH]);
    const l = parseFloat(cells[iL]);
    const c = parseFloat(cells[iC]);
    if ([o, h, l, c].some((n) => !Number.isFinite(n))) continue;
    const tRaw = iT >= 0 ? cells[iT] : "";
    const parsed = tRaw ? (/^\d+$/.test(tRaw) ? Number(tRaw) * (tRaw.length <= 10 ? 1000 : 1) : Date.parse(tRaw)) : NaN;
    candles.push({ t: Number.isFinite(parsed) ? parsed : r * 86_400_000, o, h, l, c, v: iV >= 0 ? parseFloat(cells[iV]) || 0 : 0 });
  }
  if (candles.length < 3) return { candles: [], error: "Tiada baris sah ditemui." };
  candles.sort((a, b) => a.t - b.t);
  return { candles };
}
