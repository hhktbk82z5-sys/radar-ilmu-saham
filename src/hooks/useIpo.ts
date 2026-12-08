"use client";

import { useEffect, useState } from "react";
import type { IpoPayload } from "@/lib/ipo";

const STATIC = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";

/** IPO data: baked snapshot first, then the live /api/ipo once when a server exists. */
export function useIpo() {
  const [data, setData] = useState<IpoPayload | null>(null);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    let alive = true;
    let gotLive = false;
    import("@/data/snapshot/ipo.json")
      .then((m) => alive && !gotLive && setData((m.default ?? m) as unknown as IpoPayload))
      .catch(() => undefined)
      .finally(() => STATIC && alive && setLoading(false));
    if (STATIC) return () => void (alive = false);
    fetch("/api/ipo", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((j: IpoPayload) => {
        if (!alive) return;
        gotLive = true;
        setData(j);
      })
      .catch(() => undefined)
      .finally(() => alive && setLoading(false));
    return () => void (alive = false);
  }, []);
  return { data, loading };
}
