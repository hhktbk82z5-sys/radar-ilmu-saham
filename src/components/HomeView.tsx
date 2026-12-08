"use client";

import { Activity, ArrowUpRight, BookOpen, LayoutGrid, LineChart, Ruler, Radar, Rocket, Target } from "lucide-react";
import { useApp, type CurriculumTab, type View } from "./AppProvider";
import { DualMarket } from "./DualMarket";
import { CinematicHero } from "./CinematicHero";
import { MarketBoard } from "./Hero";
import { PlanScene, SyariahScene } from "./ScrollScenes";
import { motion, staggerContainer, itemVariants } from "./motion";
import { Kicker } from "./ui";

interface Entry {
  view: View;
  tab?: CurriculumTab;
  no: string;
  label: string;
  desc: string;
  Icon: typeof Activity;
}

const ENTRIES: Entry[] = [
  { view: "monitor", no: "01", label: "Monitor Live", desc: "Pantau kaunter MYX & US + pelan BTST/Intraday/Swing.", Icon: Activity },
  { view: "cadangan", no: "02", label: "Cadangan", desc: "Saham Syariah untuk Swing, BTST & Intraday + Fibonacci & Gann.", Icon: Target },
  { view: "ipo", no: "03", label: "IPO Bursa", desc: "Setiap IPO sejak 2024 dianalisis A–Z: tawaran, fundamental, penilaian, prestasi.", Icon: Rocket },
  { view: "ilmu", tab: "akademi", no: "04", label: "Akademi A–Z", desc: "32 pelajaran berstruktur + rujukan buku, video & artikel.", Icon: BookOpen },
  { view: "ilmu", tab: "pusat", no: "05", label: "Pusat Ilmu", desc: "33 kad visual konsep teknikal & risiko.", Icon: LayoutGrid },
  { view: "terminal", no: "06", label: "Terminal & Plan", desc: "Carta, kalkulator lot/caj & jurnal dagangan.", Icon: LineChart },
  { view: "fibonacci", no: "07", label: "Fibonacci", desc: "Retracement & extension interaktif.", Icon: Ruler },
  { view: "pro-data", no: "08", label: "#Pro-Data", desc: "Radar setup & diagnostik suapan data langsung.", Icon: Radar },
];

function QuickNav() {
  const { navigate } = useApp();
  return (
    <section aria-labelledby="quicknav-title" className="border-b border-hair px-4 py-10 sm:px-8 lg:py-14">
      <div className="flex gap-4">
        <span aria-hidden className="w-1 shrink-0 self-stretch bg-crimson" />
        <div>
          <Kicker>
            <span className="text-crimson">00</span> / Mula Di Sini
          </Kicker>
          <h2 id="quicknav-title" className="display mt-3 text-[clamp(2rem,5vw,3.75rem)] text-ink">
            Pilih destinasi anda.
          </h2>
        </div>
      </div>
      <motion.div
        className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        {ENTRIES.map((e) => (
          <motion.button
            key={e.label}
            type="button"
            variants={itemVariants}
            whileHover={{ y: -4 }}
            transition={{ type: "spring", stiffness: 380, damping: 30 }}
            onClick={() => navigate(e.view, e.tab ? { tab: e.tab } : undefined)}
            className="glass glass-tile glass-bevel group flex flex-col items-start gap-3 rounded-2xl p-5 text-left"
          >
            <div className="flex w-full items-center justify-between">
              <span className="num text-[11px] uppercase tracking-wider text-crimson">{e.no}</span>
              <e.Icon aria-hidden className="h-5 w-5 text-mute transition-colors group-hover:text-crimson" />
            </div>
            <span className="display text-2xl text-ink">{e.label}</span>
            <span className="text-[13px] leading-relaxed text-mute">{e.desc}</span>
            <span className="num mt-1 inline-flex items-center gap-1 text-[10px] uppercase tracking-wider text-crimson">
              Buka <ArrowUpRight aria-hidden className="h-3.5 w-3.5" />
            </span>
          </motion.button>
        ))}
      </motion.div>
    </section>
  );
}

export function HomeView() {
  return (
    <div>
      <CinematicHero />
      <SyariahScene />
      <PlanScene />
      <QuickNav />
      <MarketBoard />
      <DualMarket />
    </div>
  );
}
