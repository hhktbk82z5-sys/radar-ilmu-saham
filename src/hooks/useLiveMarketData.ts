"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ALL, US } from "@/data/universe";
import { loadQuoteSnapshot } from "@/lib/snapshot";
import type { LiveResponse, Quote } from "@/lib/types";

export type WsState = "tiada-kunci" | "menyambung" | "langsung" | "terputus";

export interface LiveMarket {
  quotes: Record<string, Quote>;
  feeds: LiveResponse["feeds"] | null;
  serverTime: string | null;
  lastPoll: number | null;
  pollError: string | null;
  loading: boolean;
  ws: WsState;
  wsTrades: number;
  /** ISO time the bundled Yahoo snapshot was captured; null when none is in use. */
  snapshotAt: string | null;
  refresh: () => void;
}

const POLL_MS = 15_000;

function referenceQuotes(): Record<string, Quote> {
  return Object.fromEntries(
    ALL.map((i) => [i.symbol, { symbol: i.symbol, price: i.ref, prevClose: i.ref, change: 0, changePct: 0, source: "rujukan" as const, ts: 0 }]),
  );
}

/**
 * Polls /api/stocks/live every 15s and, when NEXT_PUBLIC_FINNHUB_API_KEY is set,
 * streams US trades from the Finnhub WebSocket on top of the polled snapshot.
 */
export function useLiveMarketData(): LiveMarket {
  const [quotes, setQuotes] = useState<Record<string, Quote>>(referenceQuotes);
  const [feeds, setFeeds] = useState<LiveResponse["feeds"] | null>(null);
  const [serverTime, setServerTime] = useState<string | null>(null);
  const [lastPoll, setLastPoll] = useState<number | null>(null);
  const [pollError, setPollError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [ws, setWs] = useState<WsState>("tiada-kunci");
  const [wsTrades, setWsTrades] = useState(0);
  const [snapshotAt, setSnapshotAt] = useState<string | null>(null);
  const inFlight = useRef(false);
  const gotLive = useRef(false);

  // Real Yahoo snapshot first, so even the static build never shows invented prices.
  useEffect(() => {
    loadQuoteSnapshot().then((snap) => {
      if (!snap || gotLive.current) return;
      setQuotes((prev) => {
        const next = { ...prev };
        for (const q of snap.quotes) if (!next[q.symbol] || next[q.symbol].source === "rujukan") next[q.symbol] = q;
        return next;
      });
      setSnapshotAt(snap.capturedAt);
    });
  }, []);

  const poll = useCallback(async () => {
    if (process.env.NEXT_PUBLIC_STATIC_DEMO === "1") {
      setPollError("Versi statik — tiada pelayan API; snapshot sebenar Yahoo Finance dipaparkan");
      setLoading(false);
      return;
    }
    if (inFlight.current) return;
    inFlight.current = true;
    try {
      const res = await fetch("/api/stocks/live", { cache: "no-store" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const j = (await res.json()) as LiveResponse;
      if (j.quotes.some((q) => q.source !== "rujukan")) {
        gotLive.current = true;
        setSnapshotAt(null);
      }
      setQuotes((prev) => {
        const next = { ...prev };
        for (const q of j.quotes) {
          const p = prev[q.symbol];
          // Don't let a 15s REST snapshot overwrite a fresher WebSocket tick.
          if (p && p.source === "finnhub-ws" && p.ts > q.ts) {
            next[q.symbol] = { ...p, prevClose: q.prevClose, change: p.price - q.prevClose, changePct: ((p.price - q.prevClose) / q.prevClose) * 100 };
          } else if (q.source === "rujukan" && p && p.source === "snapshot") {
            // keep the real snapshot rather than a placeholder
          } else next[q.symbol] = q;
        }
        return next;
      });
      setFeeds(j.feeds);
      setServerTime(j.serverTime);
      setLastPoll(Date.now());
      setPollError(null);
    } catch (e) {
      setPollError(e instanceof Error ? e.message : "Ralat rangkaian");
    } finally {
      inFlight.current = false;
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    poll();
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") poll();
    }, POLL_MS);
    return () => window.clearInterval(id);
  }, [poll]);

  useEffect(() => {
    const key = process.env.NEXT_PUBLIC_FINNHUB_API_KEY;
    if (!key) {
      setWs("tiada-kunci");
      return;
    }
    let socket: WebSocket | null = null;
    let retry: number | undefined;
    let closed = false;
    let attempts = 0;
    const symbols = US.map((u) => u.symbol);

    const connect = () => {
      setWs("menyambung");
      socket = new WebSocket(`wss://ws.finnhub.io?token=${key}`);
      socket.onopen = () => {
        attempts = 0;
        setWs("langsung");
        symbols.forEach((s) => socket?.send(JSON.stringify({ type: "subscribe", symbol: s })));
      };
      socket.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data as string) as { type: string; data?: { s: string; p: number; t: number }[] };
          if (msg.type !== "trade" || !msg.data?.length) return;
          const latest: Record<string, { p: number; t: number }> = {};
          for (const t of msg.data) if (!latest[t.s] || latest[t.s].t < t.t) latest[t.s] = { p: t.p, t: t.t };
          setWsTrades((n) => n + msg.data!.length);
          setQuotes((prev) => {
            const next = { ...prev };
            for (const [s, { p, t }] of Object.entries(latest)) {
              const q = prev[s];
              if (!q) continue;
              const pc = q.prevClose || p;
              next[s] = { ...q, price: p, change: p - pc, changePct: ((p - pc) / pc) * 100, source: "finnhub-ws", ts: t };
            }
            return next;
          });
        } catch {
          /* ignore malformed frame */
        }
      };
      socket.onclose = () => {
        if (closed) return;
        setWs("terputus");
        attempts++;
        retry = window.setTimeout(connect, Math.min(30_000, 2000 * 2 ** attempts));
      };
      socket.onerror = () => socket?.close();
    };
    connect();
    return () => {
      closed = true;
      window.clearTimeout(retry);
      socket?.close();
    };
  }, []);

  return useMemo(
    () => ({ quotes, feeds, serverTime, lastPoll, pollError, loading, ws, wsTrades, snapshotAt, refresh: poll }),
    [quotes, feeds, serverTime, lastPoll, pollError, loading, ws, wsTrades, snapshotAt, poll],
  );
}
