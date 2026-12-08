import type { Candle, Timeframe } from "./types";
import { aggregate } from "@/utils/indicators";

/** Yahoo Finance chart API (server side). Shared by /api/stocks/candles and /api/picks. */
export const TF: Record<Timeframe, { interval: string; range: string; group?: number; revalidate: number }> = {
  "15m": { interval: "15m", range: "5d", revalidate: 60 },
  "1h": { interval: "60m", range: "1mo", revalidate: 300 },
  "4h": { interval: "60m", range: "3mo", group: 4, revalidate: 600 },
  "1d": { interval: "1d", range: "1y", revalidate: 900 },
  "1wk": { interval: "1wk", range: "5y", revalidate: 3600 },
};

export async function yahooCandles(symbol: string, tf: Timeframe, range?: string): Promise<Candle[]> {
  const cfg = { ...TF[tf], ...(range ? { range } : {}) };
  for (const host of ["query1", "query2"]) {
    try {
      const res = await fetch(
        `https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=${cfg.interval}&range=${cfg.range}`,
        {
          headers: { "User-Agent": "Mozilla/5.0 (compatible; RadarIlmuSaham/1.0)" },
          next: { revalidate: cfg.revalidate },
          signal: AbortSignal.timeout(7000),
        },
      );
      if (!res.ok) continue;
      const j = (await res.json()) as {
        chart?: { result?: { timestamp?: number[]; indicators: { quote: { open: number[]; high: number[]; low: number[]; close: number[]; volume: number[] }[] } }[] };
      };
      const r = j.chart?.result?.[0];
      const ts = r?.timestamp ?? [];
      const q = r?.indicators?.quote?.[0];
      if (!q || !ts.length) continue;
      const out: Candle[] = [];
      ts.forEach((t, i) => {
        const o = q.open[i], h = q.high[i], l = q.low[i], c = q.close[i];
        if ([o, h, l, c].every((x) => typeof x === "number" && Number.isFinite(x))) {
          out.push({ t: t * 1000, o, h, l, c, v: q.volume[i] ?? 0 });
        }
      });
      return cfg.group ? aggregate(out, cfg.group) : out;
    } catch {
      /* try next host */
    }
  }
  return [];
}
