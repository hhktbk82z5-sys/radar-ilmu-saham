import { NextResponse } from "next/server";
import type { IpoPayload } from "@/lib/ipo";
import { computeIpo } from "@/lib/ipoServer";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// One TradingView scan + one Yahoo history per IPO: cache for 30 minutes.
let cache: { at: number; data: IpoPayload } | null = null;
let inflight: Promise<IpoPayload> | null = null;
const TTL = 1_800_000;

export async function GET() {
  try {
    if (!cache || Date.now() - cache.at > TTL) {
      inflight ??= computeIpo().finally(() => (inflight = null));
      cache = { at: Date.now(), data: await inflight };
    }
    return NextResponse.json(cache.data, { headers: { "Cache-Control": "public, s-maxage=1800, stale-while-revalidate=3600" } });
  } catch (e) {
    if (cache) return NextResponse.json(cache.data);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Ralat" }, { status: 502 });
  }
}
