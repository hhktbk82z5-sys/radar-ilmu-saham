import { NextResponse } from "next/server";
import { ALL, BY_SYMBOL, type Instrument } from "@/data/universe";
import type { FeedState, LiveResponse, Quote } from "@/lib/types";

export const dynamic = "force-dynamic";

const UA = { "User-Agent": "Mozilla/5.0 (compatible; RadarIlmuSaham/1.0)", Accept: "application/json" };
const TIMEOUT_MS = 6000;

function withTimeout(ms: number) {
  return AbortSignal.timeout(ms);
}

async function finnhubQuote(inst: Instrument, key: string): Promise<Quote | null> {
  try {
    const res = await fetch(`https://finnhub.io/api/v1/quote?symbol=${encodeURIComponent(inst.symbol)}&token=${key}`, {
      next: { revalidate: 15 },
      signal: withTimeout(TIMEOUT_MS),
    });
    if (!res.ok) return null;
    const j = (await res.json()) as { c: number; d: number; dp: number; h: number; l: number; o: number; pc: number; t: number };
    if (!j || !j.c) return null;
    return {
      symbol: inst.symbol,
      price: j.c,
      prevClose: j.pc,
      change: j.d ?? j.c - j.pc,
      changePct: j.dp ?? ((j.c - j.pc) / j.pc) * 100,
      open: j.o,
      high: j.h,
      low: j.l,
      source: "finnhub",
      ts: j.t ? j.t * 1000 : Date.now(),
    };
  } catch {
    return null;
  }
}

interface YahooMeta {
  regularMarketPrice?: number;
  chartPreviousClose?: number;
  previousClose?: number;
  regularMarketDayHigh?: number;
  regularMarketDayLow?: number;
  regularMarketVolume?: number;
  regularMarketTime?: number;
  shortName?: string;
  longName?: string;
}

async function yahooQuote(inst: Instrument): Promise<Quote | null> {
  for (const host of ["query1", "query2"]) {
    try {
      const res = await fetch(
        `https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(inst.symbol)}?interval=1d&range=5d`,
        { headers: UA, next: { revalidate: 15 }, signal: withTimeout(TIMEOUT_MS) },
      );
      if (!res.ok) continue;
      const j = (await res.json()) as { chart?: { result?: { meta: YahooMeta; indicators?: { quote?: { open?: number[] }[] } }[] } };
      const r = j.chart?.result?.[0];
      const m = r?.meta;
      if (!m?.regularMarketPrice) continue;
      const pc = m.chartPreviousClose ?? m.previousClose ?? m.regularMarketPrice;
      const opens = r?.indicators?.quote?.[0]?.open ?? [];
      return {
        symbol: inst.symbol,
        price: m.regularMarketPrice,
        prevClose: pc,
        change: m.regularMarketPrice - pc,
        changePct: pc ? ((m.regularMarketPrice - pc) / pc) * 100 : 0,
        open: opens.at(-1) ?? undefined,
        high: m.regularMarketDayHigh,
        low: m.regularMarketDayLow,
        volume: m.regularMarketVolume,
        name: m.longName ?? m.shortName,
        source: "yahoo",
        ts: m.regularMarketTime ? m.regularMarketTime * 1000 : Date.now(),
      };
    } catch {
      /* try next host */
    }
  }
  return null;
}

function reference(inst: Instrument): Quote {
  return { symbol: inst.symbol, price: inst.ref, prevClose: inst.ref, change: 0, changePct: 0, source: "rujukan", ts: Date.now() };
}

function state(ok: number, total: number): FeedState {
  if (total === 0) return "no-key";
  if (ok === total) return "live";
  if (ok > 0) return "partial";
  return "error";
}

export async function GET(req: Request) {
  const url = new URL(req.url);
  const only = url.searchParams.get("symbols");
  const list = only ? only.split(",").map((s) => BY_SYMBOL[s]).filter(Boolean) : ALL;
  const key = process.env.FINNHUB_API_KEY || process.env.NEXT_PUBLIC_FINNHUB_API_KEY || "";

  let finnhubTried = 0;
  let finnhubOk = 0;
  let yahooTried = 0;
  let yahooOk = 0;

  const quotes = await Promise.all(
    list.map(async (inst): Promise<Quote> => {
      if (inst.finnhub && key) {
        finnhubTried++;
        const q = await finnhubQuote(inst, key);
        if (q) {
          finnhubOk++;
          return q;
        }
      }
      yahooTried++;
      const y = await yahooQuote(inst);
      if (y) {
        yahooOk++;
        return y;
      }
      return reference(inst);
    }),
  );

  const now = new Date();
  const body: LiveResponse = {
    quotes,
    feeds: {
      finnhub: key ? state(finnhubOk, finnhubTried) : "no-key",
      yahoo: state(yahooOk, yahooTried),
      liveCount: quotes.filter((q) => q.source !== "rujukan").length,
      total: quotes.length,
    },
    serverTime: now.toISOString(),
    serverTimeMYT: now.toLocaleString("en-GB", { timeZone: "Asia/Kuala_Lumpur", hour12: false }),
  };

  return NextResponse.json(body, { headers: { "Cache-Control": "no-store" } });
}
