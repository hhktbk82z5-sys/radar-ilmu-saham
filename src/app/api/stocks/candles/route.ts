import { NextResponse } from "next/server";
import { BY_SYMBOL } from "@/data/universe";
import type { Candle, CandlesResponse, Timeframe } from "@/lib/types";
import { aggregate } from "@/utils/indicators";

export const dynamic = "force-dynamic";

const TF: Record<Timeframe, { interval: string; range: string; group?: number; revalidate: number }> = {
  "15m": { interval: "15m", range: "5d", revalidate: 60 },
  "1h": { interval: "60m", range: "1mo", revalidate: 300 },
  "4h": { interval: "60m", range: "3mo", group: 4, revalidate: 600 },
  "1d": { interval: "1d", range: "1y", revalidate: 900 },
  "1wk": { interval: "1wk", range: "5y", revalidate: 3600 },
};

async function yahooCandles(symbol: string, tf: Timeframe): Promise<Candle[]> {
  const cfg = TF[tf];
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

export async function GET(req: Request) {
  const url = new URL(req.url);
  const tf = (url.searchParams.get("tf") as Timeframe) || "1d";
  if (!TF[tf]) return NextResponse.json({ error: "Timeframe tidak sah" }, { status: 400 });
  const symbols = (url.searchParams.get("symbols") ?? "")
    .split(",")
    // Built-in counters, plus any Bursa (5347.KL, 5235SS.KL, 0839EA.KL) or US ticker from the Shariah screener.
    .filter((s) => BY_SYMBOL[s] || /^(\d{4}([A-Z]{2})?\.KL|[A-Z]{1,5})$/.test(s))
    .slice(0, 40);

  const series = await Promise.all(
    symbols.map(async (symbol) => {
      const candles = await yahooCandles(symbol, tf);
      return { symbol, candles, source: candles.length ? ("yahoo" as const) : ("none" as const) };
    }),
  );
  const body: CandlesResponse = { tf, series };
  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
