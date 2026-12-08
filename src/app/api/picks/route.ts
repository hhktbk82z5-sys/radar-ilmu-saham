import { NextResponse } from "next/server";
import type { PicksPayload } from "@/lib/picks";
import { computePicks } from "@/lib/picksServer";

export const dynamic = "force-dynamic";
export const maxDuration = 30;

// One scan + ~30 Yahoo histories per run: cache for 3 minutes.
let cache: { at: number; data: PicksPayload } | null = null;
let inflight: Promise<PicksPayload> | null = null;
const TTL = 180_000;

export async function GET() {
  try {
    if (!cache || Date.now() - cache.at > TTL) {
      inflight ??= computePicks().finally(() => (inflight = null));
      cache = { at: Date.now(), data: await inflight };
    }
    return NextResponse.json(cache.data, { headers: { "Cache-Control": "public, s-maxage=180, stale-while-revalidate=300" } });
  } catch (e) {
    if (cache) return NextResponse.json(cache.data);
    return NextResponse.json({ error: e instanceof Error ? e.message : "Ralat" }, { status: 502 });
  }
}
