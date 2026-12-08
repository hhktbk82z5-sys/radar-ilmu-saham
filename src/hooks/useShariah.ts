"use client";

import { useEffect, useSyncExternalStore } from "react";
import { decodeRow, searchKey, type ShStock, type ShUniverse } from "@/lib/shariahScreen";

/**
 * The full Shariah-compliant universe (~900 Bursa counters + indicative US list).
 * Real data only: the baked TradingView snapshot first, then the live
 * /api/shariah feed (every 30s) whenever a server is available.
 */
export interface ShState {
  list: ShStock[];
  byTv: Record<string, ShStock>;
  keys: string[]; // search keys, aligned with list
  capturedAt: string | null;
  source: "tradingview" | "snapshot" | null;
  error: string | null;
}

const STATIC = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";
let state: ShState = { list: [], byTv: {}, keys: [], capturedAt: null, source: null, error: null };
const subs = new Set<() => void>();
let started = false;
let gotLive = false;

function set(u: ShUniverse) {
  const list = u.rows.map(decodeRow);
  state = {
    list,
    byTv: Object.fromEntries(list.map((s) => [s.tv, s])),
    keys: list.map(searchKey),
    capturedAt: u.capturedAt,
    source: u.source,
    error: null,
  };
  subs.forEach((f) => f());
}

async function poll() {
  try {
    const res = await fetch("/api/shariah", { cache: "no-store" });
    if (!res.ok) throw new Error(String(res.status));
    gotLive = true;
    set((await res.json()) as ShUniverse);
  } catch (e) {
    if (!gotLive) {
      state = { ...state, error: e instanceof Error ? e.message : "ralat" };
      subs.forEach((f) => f());
    }
  }
}

function start() {
  if (started) return;
  started = true;
  import("@/data/snapshot/shariah.json")
    .then((m) => {
      if (!gotLive) set((m.default ?? m) as unknown as ShUniverse);
    })
    .catch(() => undefined);
  if (STATIC) return;
  void poll();
  window.setInterval(() => {
    if (document.visibilityState === "visible") void poll();
  }, 30_000);
}

const EMPTY = state;
export function useShariah(): ShState {
  useEffect(start, []);
  return useSyncExternalStore(
    (f) => {
      subs.add(f);
      return () => subs.delete(f);
    },
    () => state,
    () => EMPTY,
  );
}

/** 6-month daily closes from the snapshot: Yahoo symbol → closes (oldest first). */
let closesP: Promise<Record<string, { t0: number; c: number[] }>> | null = null;
export function loadShariahCloses() {
  closesP ??= import("@/data/snapshot/shariah-closes.json")
    .then((m) => {
      const j = (m.default ?? m) as unknown as { closes: Record<string, number[]> };
      return Object.fromEntries(Object.entries(j.closes).map(([k, [t0, ...c]]) => [k, { t0, c }]));
    })
    .catch(() => ({}));
  return closesP;
}
