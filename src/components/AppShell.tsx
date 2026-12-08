"use client";

import { useEffect, type ComponentType } from "react";
import { useApp, type View } from "./AppProvider";
import { Curriculum } from "./Curriculum";
import { GuideModal } from "./GuideModal";
import { Preloader } from "./Preloader";
import { startSmoothScroll } from "@/lib/smoothScroll";
import { HomeView } from "./HomeView";
import { Monitor } from "./Monitor";
import { ShariahScreener } from "./ShariahScreener";
import { Picks } from "./Picks";
import { IpoView } from "./IpoView";
import { Navbar } from "./Navbar";
import { ProData } from "./ProData";
import { FibonacciView, TerminalView } from "./Studio";
import { TopTicker } from "./TopTicker";
import { Page } from "./motion";
import { useCurtain } from "./Curtain";
import { PwaSetup } from "./PwaSetup";

function MonitorView() {
  return (
    <>
      <ShariahScreener />
      <Monitor />
    </>
  );
}

const VIEWS: Record<View, ComponentType> = {
  utama: HomeView,
  monitor: MonitorView,
  cadangan: Picks,
  ipo: IpoView,
  ilmu: Curriculum,
  terminal: TerminalView,
  fibonacci: FibonacciView,
  "pro-data": ProData,
};

export function AppShell() {
  const { view } = useApp();
  const { shown, curtain } = useCurtain(view);
  const ActiveView = VIEWS[shown] ?? HomeView;

  useEffect(() => startSmoothScroll(), []);

  // Drives the per-view colour wash in globals.css.
  useEffect(() => {
    document.documentElement.dataset.view = shown;
  }, [shown]);

  return (
    <>
      <Preloader />
      <PwaSetup />
      <Navbar />
      <TopTicker />
      <main id="kandungan" className="w-full">
        <Page key={shown}>
          <ActiveView />
        </Page>
      </main>
      <footer className="grid grid-cols-1 gap-6 border-t border-hair px-4 py-10 sm:px-8 md:grid-cols-[1fr_auto]">
        <div>
          <p className="display text-4xl text-ink">Radar Ilmu Saham</p>
          <p className="mt-2 max-w-[70ch] text-[13px] leading-relaxed text-mute">
            Untuk tujuan pendidikan sahaja. Bukan nasihat pelaburan, cadangan beli/jual atau fatwa Syariah. Dagangan saham melibatkan risiko kehilangan modal.
            Sahkan harga, caj broker dan status Syariah dengan broker anda, Bursa Malaysia, Suruhanjaya Sekuriti dan penapis AAOIFI.
          </p>
        </div>
        <p className="num self-end text-[11px] uppercase tracking-wider text-faint">ONE SITE. TWO SKINS. · MYX &amp; US</p>
      </footer>
      <GuideModal />
      {curtain}
    </>
  );
}
