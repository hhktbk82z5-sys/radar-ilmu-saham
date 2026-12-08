"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useApp } from "./AppProvider";

/** Mounts a child only once it first scrolls near the viewport. */
function useInView<T extends HTMLElement>(rootMargin = "300px") {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(false);
  useEffect(() => {
    const el = ref.current;
    if (!el || inView) return;
    const io = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          setInView(true);
          io.disconnect();
        }
      },
      { rootMargin },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [inView, rootMargin]);
  return [ref, inView] as const;
}

type WidgetState = "loading" | "ok" | "fail";

/** The static build cannot load TradingView's embed scripts, so it goes straight to the real-data fallback. */
const EMBED = process.env.NEXT_PUBLIC_STATIC_DEMO !== "1";

/**
 * Embeds a TradingView widget by injecting its official external script with a
 * JSON config, exactly as TradingView documents. The widget is only built once
 * it scrolls into view. If the script does not produce an <iframe> within a few
 * seconds (e.g. TradingView unreachable, offline, or blocked), `fallback` is shown
 * instead — so the page never looks broken.
 */
function TVWidget({
  script,
  config,
  minHeight,
  fallback,
  label,
  rounded = true,
}: {
  script: string;
  config: Record<string, unknown>;
  minHeight: number | string;
  fallback?: ReactNode;
  label: string;
  rounded?: boolean;
}) {
  const { skin } = useApp();
  const [host, inView] = useInView<HTMLDivElement>();
  const boxRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<WidgetState>(EMBED ? "loading" : "fail");
  const theme = skin === "light" ? "light" : "dark";
  const key = JSON.stringify(config) + theme;

  useEffect(() => {
    if (!inView || !EMBED) return;
    const box = boxRef.current;
    if (!box) return;
    setState("loading");
    box.innerHTML = '<div class="tradingview-widget-container__widget" style="height:100%;width:100%"></div>';
    const s = document.createElement("script");
    s.src = script;
    s.async = true;
    s.type = "text/javascript";
    s.innerHTML = JSON.stringify({ colorTheme: theme, theme, isTransparent: true, locale: "en", ...config });
    box.appendChild(s);

    let settled = false;
    const mo = new MutationObserver(() => {
      if (box.querySelector("iframe")) {
        settled = true;
        setState("ok");
        mo.disconnect();
      }
    });
    mo.observe(box, { childList: true, subtree: true });
    const timer = window.setTimeout(() => {
      if (!settled) setState("fail");
    }, 6500);

    return () => {
      window.clearTimeout(timer);
      mo.disconnect();
      box.innerHTML = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [inView, script, key]);

  const showFallback = state === "fail" && fallback;
  if (!EMBED && !fallback) return null;

  return (
    <div ref={host} className="relative w-full" style={{ minHeight }} aria-label={label} role="img">
      {showFallback ? (
        <>
          {fallback}
        </>
      ) : (
        <div ref={boxRef} className={`tradingview-widget-container h-full w-full overflow-hidden ${rounded ? "rounded-[2px]" : ""}`} style={{ height: minHeight }} />
      )}
      {state === "loading" && !showFallback && (
        <div className="tv-skeleton pointer-events-none absolute inset-0 grid place-items-center">
          <span className="num text-[10px] uppercase tracking-wider text-faint">Memuat TradingView…</span>
        </div>
      )}
    </div>
  );
}

const TZ = "Asia/Kuala_Lumpur";

/** Scrolling ticker tape (TradingView), e.g. for the top strip and below the grid. */
export function TVTicker({ symbols, fallback }: { symbols: { tv: string; title: string }[]; fallback?: ReactNode }) {
  return (
    <TVWidget
      fallback={fallback}
      label="Pita harga langsung TradingView"
      minHeight={46}
      rounded={false}
      script="https://s3.tradingview.com/external-embedding/embed-widget-ticker-tape.js"
      config={{
        symbols: symbols.map((s) => ({ proName: s.tv, title: s.title })),
        showSymbolLogo: true,
        displayMode: "adaptive",
      }}
    />
  );
}

/** Small live chart for a stock card. */
export function TVMini({ tv, fallback }: { tv: string; fallback?: ReactNode }) {
  return (
    <TVWidget
      label={`Carta mini TradingView ${tv}`}
      minHeight={128}
      fallback={fallback}
      script="https://s3.tradingview.com/external-embedding/embed-widget-mini-symbol-overview.js"
      config={{
        symbol: tv,
        dateRange: "3M",
        autosize: true,
        chartOnly: false,
        noTimeScale: false,
        width: "100%",
        height: "100%",
      }}
    />
  );
}

export type TVStudy = "ema" | "rsi" | "volume" | "macd" | "bbands";

const STUDY_ID: Record<TVStudy, string> = {
  ema: "MAExp@tv-basicstudies",
  rsi: "RSI@tv-basicstudies",
  volume: "Volume@tv-basicstudies",
  macd: "MACD@tv-basicstudies",
  bbands: "BB@tv-basicstudies",
};

/** Full interactive Advanced Chart (Studio + drawer). */
export function TVChart({
  tv,
  interval = "D",
  studies = ["ema", "volume"],
  minHeight = 420,
  allowSymbolChange = true,
  fallback,
}: {
  tv: string;
  interval?: string;
  studies?: TVStudy[];
  minHeight?: number;
  allowSymbolChange?: boolean;
  fallback?: ReactNode;
}) {
  return (
    <TVWidget
      label={`Carta TradingView ${tv}`}
      minHeight={minHeight}
      fallback={fallback}
      script="https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js"
      config={{
        symbol: tv,
        interval,
        timezone: TZ,
        style: "1",
        autosize: true,
        hide_side_toolbar: false,
        allow_symbol_change: allowSymbolChange,
        studies: studies.map((s) => STUDY_ID[s]),
        support_host: "https://www.tradingview.com",
      }}
    />
  );
}

/** Buy/sell technical-rating gauge. */
export function TVTechnical({ tv, interval = "1D", minHeight = 400, fallback }: { tv: string; interval?: string; minHeight?: number; fallback?: ReactNode }) {
  return (
    <TVWidget
      fallback={fallback}
      label={`Penilaian teknikal TradingView ${tv}`}
      minHeight={minHeight}
      script="https://s3.tradingview.com/external-embedding/embed-widget-technical-analysis.js"
      config={{
        symbol: tv,
        interval,
        width: "100%",
        height: "100%",
        showIntervalTabs: true,
        displayMode: "single",
      }}
    />
  );
}
