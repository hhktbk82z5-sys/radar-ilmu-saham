import type { Candle, Quote, Timeframe } from "./types";

/**
 * Real Yahoo Finance data captured by `npm run snapshot`. Loaded lazily (one
 * chunk per timeframe) and used only when the live API is unreachable, e.g. in
 * the static build. Never invented: if a file is missing, callers fall back.
 */
type Row = [number, number, number, number, number, number];

export interface QuoteSnapshot {
  capturedAt: string;
  quotes: Quote[];
}

let quotesP: Promise<QuoteSnapshot | null> | null = null;
export function loadQuoteSnapshot(): Promise<QuoteSnapshot | null> {
  quotesP ??= import("@/data/snapshot/quotes.json")
    .then((m) => (m.default ?? m) as unknown as QuoteSnapshot)
    .catch(() => null);
  return quotesP;
}

const loaders: Record<Timeframe, () => Promise<{ default: unknown }>> = {
  "15m": () => import("@/data/snapshot/candles-15m.json"),
  "1h": () => import("@/data/snapshot/candles-1h.json"),
  "4h": () => import("@/data/snapshot/candles-4h.json"),
  "1d": () => import("@/data/snapshot/candles-1d.json"),
  "1wk": () => import("@/data/snapshot/candles-1wk.json"),
};

const candleP = new Map<Timeframe, Promise<Record<string, Candle[]>>>();
export function loadCandleSnapshot(tf: Timeframe): Promise<Record<string, Candle[]>> {
  let p = candleP.get(tf);
  if (!p) {
    p = loaders[tf]()
      .then((m) => {
        const j = (m.default ?? m) as { series: Record<string, Row[]> };
        return Object.fromEntries(
          Object.entries(j.series).map(([s, rows]) => [s, rows.map(([t, o, h, l, c, v]) => ({ t, o, h, l, c, v }))]),
        );
      })
      .catch(() => ({}));
    candleP.set(tf, p);
  }
  return p;
}
