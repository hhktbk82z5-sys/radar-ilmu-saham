"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { scrollToTarget } from "@/lib/smoothScroll";
import { useLiveMarketData, type LiveMarket } from "@/hooks/useLiveMarketData";
import type { Timeframe } from "@/lib/types";

export type Skin = "dark" | "light";
export type CurriculumTab = "akademi" | "pusat" | "pustaka" | "kamus";
export type View = "utama" | "monitor" | "cadangan" | "ipo" | "ilmu" | "terminal" | "fibonacci" | "pro-data";

export interface NavOpts {
  tab?: CurriculumTab;
  scrollTo?: string;
}

/** Map a URL hash to a view (+ curriculum tab). */
function parseHash(hash: string): { view: View; tab?: CurriculumTab } {
  const h = hash.replace(/^#/, "").toLowerCase();
  if (h === "monitor") return { view: "monitor" };
  if (h === "cadangan" || h === "picks") return { view: "cadangan" };
  if (h === "ipo") return { view: "ipo" };
  if (h === "akademi") return { view: "ilmu", tab: "akademi" };
  if (h === "pusat") return { view: "ilmu", tab: "pusat" };
  if (h === "kamus") return { view: "ilmu", tab: "kamus" };
  if (h === "pustaka" || h === "perpustakaan") return { view: "ilmu", tab: "pustaka" };
  if (h === "terminal" || h === "terminal-plan" || h === "jurnal") return { view: "terminal" };
  if (h === "fibonacci") return { view: "fibonacci" };
  if (h === "pro-data") return { view: "pro-data" };
  return { view: "utama" };
}

function hashFor(v: View, tab?: CurriculumTab): string {
  if (v === "ilmu") return tab === "pusat" || tab === "kamus" || tab === "pustaka" ? tab : "akademi";
  if (v === "utama") return "utama";
  return v;
}

export interface PlanPrefill {
  code?: string;
  market?: "MYX" | "US";
  entry?: number;
  stop?: number;
  tp1?: number;
  tp2?: number;
  tp3?: number;
  nonce: number;
}

export interface FibPrefill {
  low: number;
  high: number;
  nonce: number;
}

interface AppState {
  view: View;
  navigate: (v: View, opts?: NavOpts) => void;
  skin: Skin;
  toggleSkin: () => void;
  sound: boolean;
  toggleSound: () => void;
  beep: (dir: "up" | "down") => void;
  market: LiveMarket;
  studioSymbol: string;
  setStudioSymbol: (s: string) => void;
  studioTf: Timeframe;
  setStudioTf: (t: Timeframe) => void;
  plan: PlanPrefill | null;
  sendToPlan: (p: Omit<PlanPrefill, "nonce">) => void;
  fib: FibPrefill | null;
  sendToFib: (f: Omit<FibPrefill, "nonce">) => void;
  curriculumTab: CurriculumTab;
  setCurriculumTab: (t: CurriculumTab) => void;
  guideOpen: boolean;
  setGuideOpen: (b: boolean) => void;
}

const Ctx = createContext<AppState | null>(null);

export function useApp() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useApp mesti di dalam AppProvider");
  return c;
}

export function scrollToId(id: string) {
  const el = document.getElementById(id);
  if (el) scrollToTarget(el);
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [view, setView] = useState<View>("utama");
  const [skin, setSkin] = useState<Skin>("light");
  const [sound, setSound] = useState(false);
  const market = useLiveMarketData();
  const [studioSymbol, setStudioSymbol] = useState("5347.KL");
  const [studioTf, setStudioTf] = useState<Timeframe>("1d");
  const [plan, setPlan] = useState<PlanPrefill | null>(null);
  const [fib, setFib] = useState<FibPrefill | null>(null);
  const [curriculumTab, setCurriculumTab] = useState<CurriculumTab>("akademi");
  const [guideOpen, setGuideOpen] = useState(false);
  const audio = useRef<AudioContext | null>(null);

  const pendingScroll = useRef<string | null>(null);

  useEffect(() => {
    const s = document.documentElement.dataset.skin as Skin | undefined;
    if (s === "light" || s === "dark") setSkin(s);
    try {
      setSound(localStorage.getItem("ris-sound") === "1");
    } catch {
      /* storage unavailable */
    }
  }, []);

  // Sync the active view with the URL hash (deep-linkable, back/forward aware).
  useEffect(() => {
    const apply = () => {
      const { view: v, tab } = parseHash(window.location.hash);
      setView(v);
      if (tab) setCurriculumTab(tab);
    };
    apply();
    window.addEventListener("hashchange", apply);
    return () => window.removeEventListener("hashchange", apply);
  }, []);

  // After a view change, scroll to a pending in-view anchor (CTAs) once the page
  // curtain has lifted; the curtain itself resets scroll to the top.
  useEffect(() => {
    const id = pendingScroll.current;
    pendingScroll.current = null;
    if (!id) return;
    const t = window.setTimeout(() => {
      const el = document.getElementById(id);
      if (el) scrollToTarget(el);
    }, 1500);
    return () => window.clearTimeout(t);
  }, [view]);

  const navigate = useCallback((v: View, opts?: NavOpts) => {
    if (opts?.tab) setCurriculumTab(opts.tab);
    pendingScroll.current = opts?.scrollTo ?? null;
    const target = hashFor(v, opts?.tab);
    const current = window.location.hash.replace(/^#/, "");
    if (current === target) {
      // Hash unchanged → hashchange won't fire; apply directly.
      setView(v);
      const id = pendingScroll.current;
      pendingScroll.current = null;
      if (id) window.setTimeout(() => scrollToId(id), 60);
    } else {
      window.location.hash = target;
    }
  }, []);

  const toggleSkin = useCallback(() => {
    setSkin((p) => {
      const n: Skin = p === "dark" ? "light" : "dark";
      document.documentElement.dataset.skin = n;
      try {
        localStorage.setItem("ris-skin", n);
      } catch {
        /* storage unavailable */
      }
      return n;
    });
  }, []);

  const beep = useCallback(
    (dir: "up" | "down") => {
      if (!sound) return;
      try {
        if (!audio.current) audio.current = new AudioContext();
        const ctx = audio.current;
        const o = ctx.createOscillator();
        const g = ctx.createGain();
        o.type = "square";
        o.frequency.value = dir === "up" ? 880 : 440;
        g.gain.setValueAtTime(0.0001, ctx.currentTime);
        g.gain.exponentialRampToValueAtTime(0.05, ctx.currentTime + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.12);
        o.connect(g).connect(ctx.destination);
        o.start();
        o.stop(ctx.currentTime + 0.13);
      } catch {
        /* audio unsupported */
      }
    },
    [sound],
  );

  const toggleSound = useCallback(() => {
    setSound((p) => {
      const n = !p;
      try {
        localStorage.setItem("ris-sound", n ? "1" : "0");
      } catch {
        /* storage unavailable */
      }
      if (n) {
        // Unlock audio on the user gesture.
        try {
          if (!audio.current) audio.current = new AudioContext();
          void audio.current.resume();
        } catch {
          /* ignore */
        }
      }
      return n;
    });
  }, []);

  // Tick sound when hero tickers move
  const lastPrices = useRef<Record<string, number>>({});
  useEffect(() => {
    if (!sound) {
      lastPrices.current = Object.fromEntries(Object.values(market.quotes).map((q) => [q.symbol, q.price]));
      return;
    }
    let dir: "up" | "down" | null = null;
    for (const q of Object.values(market.quotes)) {
      const p = lastPrices.current[q.symbol];
      if (p !== undefined && p !== q.price) dir = q.price > p ? "up" : "down";
      lastPrices.current[q.symbol] = q.price;
    }
    if (dir) beep(dir);
  }, [market.quotes, sound, beep]);

  const sendToPlan = useCallback((p: Omit<PlanPrefill, "nonce">) => setPlan({ ...p, nonce: Date.now() }), []);
  const sendToFib = useCallback((f: Omit<FibPrefill, "nonce">) => setFib({ ...f, nonce: Date.now() }), []);

  const value = useMemo<AppState>(
    () => ({
      view,
      navigate,
      skin,
      toggleSkin,
      sound,
      toggleSound,
      beep,
      market,
      studioSymbol,
      setStudioSymbol,
      studioTf,
      setStudioTf,
      plan,
      sendToPlan,
      fib,
      sendToFib,
      curriculumTab,
      setCurriculumTab,
      guideOpen,
      setGuideOpen,
    }),
    [view, navigate, skin, toggleSkin, sound, toggleSound, beep, market, studioSymbol, studioTf, plan, sendToPlan, fib, sendToFib, curriculumTab, guideOpen],
  );

  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
