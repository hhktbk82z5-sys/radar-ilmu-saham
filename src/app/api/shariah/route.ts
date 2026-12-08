import { NextResponse } from "next/server";
import { fetchShariahUniverse, type ShUniverse } from "@/lib/shariahScreen";

export const dynamic = "force-dynamic";

// Small in-memory cache: the screener changes at most every few seconds and
// every visitor would otherwise trigger the same ~900-row scan.
let cache: { at: number; data: ShUniverse } | null = null;
const TTL = 30_000;

export async function GET() {
  try {
    if (!cache || Date.now() - cache.at > TTL) cache = { at: Date.now(), data: await fetchShariahUniverse() };
    return NextResponse.json(cache.data, { headers: { "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60" } });
  } catch (e) {
    if (cache) return NextResponse.json(cache.data);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Ralat TradingView" }, { status: 502 });
  }
}
