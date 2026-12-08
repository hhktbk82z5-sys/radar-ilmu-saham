"use client";

import { useEffect, useState } from "react";
import type { PicksPayload } from "@/lib/picks";

const STATIC = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

/** Picks: baked snapshot first, then the live /api/picks (every 3 minutes) when a server exists. */
export function usePicks() {
  const [data, setData] = useState<PicksPayload | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let alive = true;
    let gotLive = false;
    import("@/data/snapshot/picks.json")
      .then((m) => {
        if (alive && !gotLive) setData((m.default ?? m) as unknown as PicksPayload);
      })
      .catch(() => undefined)
      .finally(() => STATIC && alive && setLoading(false));
    if (STATIC) return () => void (alive = false);
    const poll = () =>
      fetch("/api/picks", { cache: "no-store" })
        .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
        .then((j: PicksPayload) => {
          if (!alive) return;
          gotLive = true;
          setData(j);
          setError(null);
        })
        .catch((e: Error) => alive && !gotLive && setError(e.message))
        .finally(() => alive && setLoading(false));
    void poll();
    const t = window.setInterval(() => document.visibilityState === "visible" && void poll(), 180_000);
    return () => {
      alive = false;
      window.clearInterval(t);
    };
  }, []);

  return { data, error, loading };
}
