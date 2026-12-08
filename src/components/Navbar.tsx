"use client";

import { useState } from "react";
import { ArrowUpRight, Menu, Moon, Sun, Volume2, VolumeX, X } from "lucide-react";
import { useApp, type CurriculumTab, type View } from "./AppProvider";
import { motion } from "./motion";
import { snapTime } from "@/utils/format";
import { cx } from "./ui";

interface NavLink {
  view: View;
  label: string;
  tab?: CurriculumTab;
}

const LINKS: NavLink[] = [
  { view: "utama", label: "Utama" },
  { view: "monitor", label: "Monitor Live" },
  { view: "cadangan", label: "Cadangan" },
  { view: "ipo", label: "IPO" },
  { view: "ilmu", tab: "akademi", label: "Akademi A–Z" },
  { view: "ilmu", tab: "pusat", label: "Pusat Ilmu" },
  { view: "terminal", label: "Terminal & Plan" },
  { view: "fibonacci", label: "Fibonacci" },
  { view: "pro-data", label: "#Pro-Data" },
];

export function Navbar() {
  const { view, navigate, curriculumTab, skin, toggleSkin, sound, toggleSound, setGuideOpen, market } = useApp();
  const [open, setOpen] = useState(false);
  const live = (market.feeds?.liveCount ?? 0) > 0;

  const isActive = (l: NavLink) => (l.view === "ilmu" ? view === "ilmu" && curriculumTab === l.tab : view === l.view);
  const go = (l: NavLink) => navigate(l.view, l.tab ? { tab: l.tab } : undefined);

  return (
    <header className="glass-strong sticky top-0 z-40">
      <div className="flex h-14 items-stretch">
        <button
          type="button"
          onClick={() => navigate("utama")}
          className="flex items-center gap-3 border-r border-[var(--glass-hair)] px-4 sm:px-6"
          aria-label="Radar Ilmu Saham — Utama"
        >
          <span aria-hidden className="grid h-7 w-7 place-items-center rounded-[2px] bg-crimson">
            <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="#fff" strokeWidth={2.2}>
              <circle cx="12" cy="12" r="8" />
              <path d="M12 12 L18 6" />
              <circle cx="12" cy="12" r="2" fill="#fff" />
            </svg>
          </span>
          <span className="display text-[17px] tracking-tight text-ink sm:text-[19px]">Radar Ilmu Saham</span>
        </button>

        <nav aria-label="Navigasi utama" className="hidden flex-1 items-stretch min-[1380px]:flex">
          {LINKS.map((l) => {
            const active = isActive(l);
            return (
              <button
                key={l.label}
                type="button"
                onClick={() => go(l)}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "num relative flex items-center whitespace-nowrap border-r border-[var(--glass-hair)] px-3 text-[10.5px] uppercase tracking-wide transition-colors duration-150 hover:text-ink 2xl:px-4 2xl:text-[11px]",
                  l.view === "pro-data" ? "text-crimson" : active ? "text-ink" : "text-mute",
                )}
              >
                {l.label}
                {active && (
                  <motion.span
                    layoutId="activeNavTab"
                    className="absolute inset-x-2 bottom-0 h-[2px] rounded-full bg-crimson"
                    transition={{ type: "spring", stiffness: 520, damping: 38 }}
                  />
                )}
              </button>
            );
          })}
        </nav>

        <div className="ml-auto flex items-stretch">
          <div className="num hidden items-center gap-2 whitespace-nowrap border-l border-[var(--glass-hair)] px-3 text-[10px] uppercase tracking-wider text-ink md:flex" aria-live="polite">
            <span className={cx("live-dot h-2 w-2 rounded-full", live || market.snapshotAt ? "bg-bull" : "bg-crimson")} aria-hidden />
            {live ? "MYX & US LIVE" : market.snapshotAt ? `YAHOO · ${snapTime(market.snapshotAt).replace(/ \d{4},/, "")}` : "MENYAMBUNG…"}
          </div>
          <button
            type="button"
            onClick={() => setGuideOpen(true)}
            className="num hidden cursor-pointer items-center gap-1 whitespace-nowrap border-l border-[var(--glass-hair)] px-3 text-[11px] uppercase tracking-wider text-ink hover:bg-[var(--glass-hair)] sm:flex"
          >
            Cara Guna <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={toggleSound}
            aria-pressed={sound}
            className="num flex min-w-[44px] cursor-pointer items-center justify-center gap-1.5 border-l border-[var(--glass-hair)] px-3 text-[11px] uppercase tracking-wider text-ink hover:bg-[var(--glass-hair)]"
          >
            {sound ? <Volume2 aria-hidden className="h-4 w-4 text-crimson" /> : <VolumeX aria-hidden className="h-4 w-4" />}
            <span className="hidden 2xl:inline">Bunyi: {sound ? "Aktif" : "Senyap"}</span>
            <span className="sr-only 2xl:hidden">Bunyi {sound ? "aktif" : "senyap"}</span>
          </button>
          <button
            type="button"
            onClick={toggleSkin}
            aria-label={skin === "dark" ? "Tukar ke kulit cerah" : "Tukar ke kulit gelap"}
            className="num flex min-w-[44px] cursor-pointer items-center justify-center gap-1.5 border-l border-[var(--glass-hair)] px-3 text-[11px] uppercase tracking-wider text-ink hover:bg-[var(--glass-hair)]"
          >
            {skin === "dark" ? <Sun aria-hidden className="h-4 w-4" /> : <Moon aria-hidden className="h-4 w-4" />}
            <span className="hidden lg:inline">{skin === "dark" ? "Light" : "Dark"}</span>
          </button>
          <button
            type="button"
            onClick={() => setOpen((o) => !o)}
            aria-expanded={open}
            aria-controls="mobile-nav"
            aria-label={open ? "Tutup menu" : "Buka menu"}
            className="flex min-w-[48px] cursor-pointer items-center justify-center border-l border-[var(--glass-hair)] text-ink hover:bg-[var(--glass-hair)] min-[1380px]:hidden"
          >
            {open ? <X aria-hidden className="h-5 w-5" /> : <Menu aria-hidden className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {open && (
        <nav id="mobile-nav" aria-label="Navigasi mudah alih" className="grid grid-cols-2 border-t border-[var(--glass-hair)] bg-canvas min-[1380px]:hidden">
          {LINKS.map((l) => {
            const active = isActive(l);
            return (
              <button
                key={l.label}
                type="button"
                onClick={() => {
                  go(l);
                  setOpen(false);
                }}
                aria-current={active ? "page" : undefined}
                className={cx(
                  "num flex min-h-[48px] items-center gap-2 border-b border-r border-[var(--glass-hair)] px-4 text-left text-[12px] uppercase tracking-wider hover:bg-[var(--glass-hair)]",
                  active ? "text-crimson" : "text-ink",
                )}
              >
                {active && <span aria-hidden className="h-3 w-0.5 bg-crimson" />}
                {l.label}
              </button>
            );
          })}
          <button
            type="button"
            onClick={() => {
              setGuideOpen(true);
              setOpen(false);
            }}
            className="num flex min-h-[48px] cursor-pointer items-center gap-1 border-b border-r border-[var(--glass-hair)] px-4 text-[12px] uppercase tracking-wider text-crimson"
          >
            Cara Guna <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
          </button>
        </nav>
      )}
    </header>
  );
}
