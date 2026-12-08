import { NextResponse } from "next/server";
import { BY_SYMBOL } from "@/data/universe";
import type { CandlesResponse, Timeframe } from "@/lib/types";
import { TF, yahooCandles } from "@/lib/yahoo";

export const dynamic = "force-dynamic";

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
