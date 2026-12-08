"use client";

import { useEffect, useState } from "react";
import { BY_SYMBOL } from "@/data/universe";
import { loadCandleSnapshot } from "@/lib/snapshot";
import type { Candle, CandlesResponse, Timeframe } from "@/lib/types";
import { syntheticCandles } from "@/utils/candles";

export interface Series {
  candles: Candle[];
  /** yahoo = live API; snapshot = real Yahoo history bundled at build time; ilustrasi = synthetic, labelled. */
  source: "yahoo" | "snapshot" | "ilustrasi";
}

const cache = new Map<string, Series>();
const pending = new Map<string, Promise<void>>();

async function fromSnapshot(missing: string[], tf: Timeframe) {
  const snap = await loadCandleSnapshot(tf);
  for (const s of missing) {
    if (cache.has(s + tf)) continue;
    const c = snap[s];
    cache.set(s + tf, c && c.length >= 30 ? { candles: c, source: "snapshot" } : fallback(s, tf));
  }
}

function load(missing: string[], tf: Timeframe): Promise<void> {
  const k = missing.join(",") + "|" + tf;
  const existing = pending.get(k);
  if (existing) return existing;
  const p: Promise<void> =
    process.env.NEXT_PUBLIC_STATIC_DEMO === "1"
      ? fromSnapshot(missing, tf)
      : fetch(`/api/stocks/candles?tf=${tf}&symbols=${encodeURIComponent(missing.join(","))}`)
          .then((r) => (r.ok ? (r.json() as Promise<CandlesResponse>) : Promise.reject(new Error(String(r.status)))))
          .then((j) => {
            for (const s of j.series) if (s.candles.length >= 30) cache.set(s.symbol + tf, { candles: s.candles, source: "yahoo" });
          })
          .catch(() => undefined)
          .then(() => fromSnapshot(missing, tf));
  const done = p.finally(() => pending.delete(k));
  pending.set(k, done);
  return done;
}

function fallback(symbol: string, tf: Timeframe): Series {
  const inst = BY_SYMBOL[symbol];
  return { candles: syntheticCandles(symbol, 260, inst?.ref ?? 1, tf), source: "ilustrasi" };
}

/**
 * Fetches historical candles for many symbols in one request. Any symbol the
 * feed cannot serve falls back to a deterministic, clearly-labelled ILUSTRASI series.
 */
export function useCandles(symbols: string[], tf: Timeframe = "1d") {
  const key = symbols.join(",") + "|" + tf;
  const [data, setData] = useState<Record<string, Series>>(() =>
    Object.fromEntries(symbols.map((s) => [s, cache.get(s + tf) ?? fallback(s, tf)])),
  );
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const missing = symbols.filter((s) => !cache.has(s + tf));
    setData(Object.fromEntries(symbols.map((s) => [s, cache.get(s + tf) ?? fallback(s, tf)])));
    if (!missing.length) {
      setLoading(false);
      return;
    }
    setLoading(true);
    load(missing, tf).finally(() => {
        if (cancelled) return;
        setData(Object.fromEntries(symbols.map((s) => [s, cache.get(s + tf) ?? fallback(s, tf)])));
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  return { data, loading };
}

/** Rescales an ILUSTRASI series so its last close tracks the live price; real series get the live tick appended to the last bar. */
export function withLivePrice(series: Series, livePrice: number | undefined): Candle[] {
  const c = series.candles;
  if (!livePrice || !c.length) return c;
  if (series.source === "ilustrasi") {
    const k = livePrice / c[c.length - 1].c;
    return c.map((x) => ({ ...x, o: x.o * k, h: x.h * k, l: x.l * k, c: x.c * k }));
  }
  const last = c[c.length - 1];
  return [...c.slice(0, -1), { ...last, c: livePrice, h: Math.max(last.h, livePrice), l: Math.min(last.l, livePrice) }];
}
