"use client";

import { useCallback, useRef, useState } from "react";
import { MoveHorizontal } from "lucide-react";
import { useNow } from "@/hooks/useNow";
import { usOpenMYT } from "@/utils/sessions";
import { Kicker } from "./ui";

function Panel({ side, rows, title, sub }: { side: "myx" | "us"; rows: [string, string][]; title: string; sub: string }) {
  return (
    <div className={side === "myx" ? "bg-panel" : "bg-canvas"} style={{ width: "100%", height: "100%" }}>
      <div className="flex h-full flex-col p-6 sm:p-10">
        <p className="num text-[11px] uppercase tracking-wider text-mute">{sub}</p>
        <p className="display mt-2 text-[clamp(2.5rem,6vw,5rem)] text-ink">{title}</p>
        <dl className="mt-auto pt-8">
          {rows.map(([k, v]) => (
            <div key={k} className="grid h-[64px] grid-cols-[minmax(0,140px)_1fr] items-center gap-4 overflow-hidden border-t border-hair">
              <dt className="num text-[10px] uppercase tracking-wider text-mute">{k}</dt>
              <dd className="line-clamp-2 text-[13px] font-medium leading-snug text-ink sm:text-[14px]">{v}</dd>
            </div>
          ))}
        </dl>
      </div>
    </div>
  );
}

export function DualMarket() {
  const [split, setSplit] = useState(50);
  const box = useRef<HTMLDivElement>(null);
  const dragging = useRef(false);
  const now = useNow(60_000);

  const setFromX = useCallback((clientX: number) => {
    const r = box.current?.getBoundingClientRect();
    if (!r) return;
    setSplit(Math.min(95, Math.max(5, ((clientX - r.left) / r.width) * 100)));
  }, []);

  const MYX: [string, string][] = [
    ["Mata wang", "MYR (Ringgit)"],
    ["Unit dagangan", "1 Lot = 100 unit"],
    ["Waktu (MYT)", "09:00–12:30 · 14:30–17:00"],
    ["Pra-buka / lanjutan", "Pra-buka 08:30 & 14:00 · tiada sesi lanjutan"],
    ["Kos", "Brokeraj 0.05–0.08% (min RM8) + Clearing 0.03% + Stamp + SST"],
    ["Tick", "0.5 sen (< RM1) · 1 sen (RM1–9.99) · 2 sen (RM10+)"],
    ["Syariah", "Senarai SC Malaysia (Mei & Nov)"],
  ];
  const US: [string, string][] = [
    ["Mata wang", "USD (Dolar AS)"],
    ["Unit dagangan", "1 Share / Fractional"],
    ["Waktu (MYT)", now ? usOpenMYT(now) : "21:30–04:00 (DST) / 22:30–05:00"],
    ["Pra-buka / lanjutan", "Pre-market 16:00 · After-hours hingga 08:00 MYT (DST)"],
    ["Kos", "Komisen broker (rendah/sifar) + yuran FX + yuran regulatori"],
    ["Tick", "USD0.01 bagi saham ≥ USD1"],
    ["Syariah", "Piawaian AAOIFI · Zoya / Musaffa"],
  ];

  return (
    <section id="dual-market" aria-labelledby="dual-title" className="grid grid-cols-1 border-b border-hair lg:grid-cols-[38fr_62fr]">
      <div className="flex flex-col justify-between border-b border-hair px-4 py-10 sm:px-8 lg:border-b-0 lg:border-r lg:py-14">
        <div className="flex gap-4">
          <span aria-hidden className="w-1 shrink-0 bg-crimson" />
          <div>
            <Kicker>
              <span className="text-crimson">03</span> / Multi-Market Architecture
            </Kicker>
            <h2 id="dual-title" className="display mt-3 text-[clamp(2.25rem,5vw,4.5rem)] text-ink">
              Satu sistem. Dua pasaran.
            </h2>
          </div>
        </div>
        <p className="mt-8 max-w-[48ch] text-[15px] leading-relaxed text-mute">
          Kalkulator, pengimbas dan kurikulum yang sama memahami kedua-dua pasaran: lot 100 unit dan caj Bursa untuk MYX, saham penuh dan sesi malam MYT
          untuk US. Seret pembahagi merah untuk membandingkan.
        </p>
        <label htmlFor="split-range" className="num mt-8 text-[10px] uppercase tracking-wider text-mute">
          Kedudukan pembahagi ({Math.round(split)}% Bursa)
        </label>
        <input
          id="split-range"
          type="range"
          min={5}
          max={95}
          value={Math.round(split)}
          onChange={(e) => setSplit(Number(e.target.value))}
          className="mt-2 w-full accent-[#e0574a]"
        />
      </div>

      <div
        ref={box}
        className="relative min-h-[720px] touch-pan-y select-none overflow-hidden"
        onPointerDown={(e) => {
          dragging.current = true;
          (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
          setFromX(e.clientX);
        }}
        onPointerMove={(e) => dragging.current && setFromX(e.clientX)}
        onPointerUp={() => (dragging.current = false)}
        onPointerCancel={() => (dragging.current = false)}
      >
        <div className="absolute inset-0">
          <Panel side="us" rows={US} title="US Stocks" sub="NYSE / NASDAQ · USD" />
        </div>
        <div className="absolute inset-0" style={{ clipPath: `inset(0 ${100 - split}% 0 0)` }}>
          <Panel side="myx" rows={MYX} title="Bursa Malaysia" sub="MYX · MYR" />
        </div>
        <div className="pointer-events-none absolute inset-y-0 w-[3px] -translate-x-1/2 bg-crimson" style={{ left: `${split}%` }} />
        <div
          role="slider"
          tabIndex={0}
          aria-label="Pembahagi perbandingan Bursa Malaysia dan US"
          aria-valuemin={5}
          aria-valuemax={95}
          aria-valuenow={Math.round(split)}
          aria-valuetext={`${Math.round(split)}% Bursa Malaysia`}
          onKeyDown={(e) => {
            if (e.key === "ArrowLeft") setSplit((s) => Math.max(5, s - 5));
            if (e.key === "ArrowRight") setSplit((s) => Math.min(95, s + 5));
            if (e.key === "Home") setSplit(5);
            if (e.key === "End") setSplit(95);
          }}
          className="absolute top-1/2 grid h-14 w-14 -translate-x-1/2 -translate-y-1/2 cursor-ew-resize place-items-center rounded-[2px] bg-crimson text-white shadow-[0_0_0_6px_var(--canvas)]"
          style={{ left: `${split}%` }}
        >
          <MoveHorizontal aria-hidden className="h-6 w-6" />
        </div>
      </div>
    </section>
  );
}
