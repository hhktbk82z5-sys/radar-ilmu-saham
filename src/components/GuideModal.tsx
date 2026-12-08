"use client";

import { useEffect, useRef } from "react";
import { X } from "lucide-react";
import { useApp } from "./AppProvider";

const STEPS: [string, string][] = [
  ["Pantau", "Seksyen 01 memaparkan harga langsung Bursa & US. Tapis mengikut pasaran, Syariah atau setup. Klik kad untuk membuka laci teknikal & Syariah."],
  ["Belajar", "Seksyen 02: 32 pelajaran A–Z dengan Makmal Sejarah (modal latihan RM2,000), 33 kad visual Pusat Ilmu dan Kamus Istilah. Kemajuan disimpan dalam pelayar anda."],
  ["Banding", "Seksyen 03: seret pembahagi merah (atau guna kekunci anak panah) untuk membandingkan peraturan Bursa Malaysia dan US."],
  ["Rancang", "Seksyen 04: pilih kaunter di Studio Carta, kira lot & titik pulang modal, lukis Fibonacci dan isi paras ke kalkulator dengan satu klik."],
  ["Rekod", "Jurnal Dagangan mengira win rate & P&L. Simpan SOP 'Strategi Saya' dan eksport ke .csv."],
  ["Semak data", "Seksyen #pro-data menunjukkan sama ada suapan LIVE atau AUTO-FALLBACK, kiraan detik sesi pasaran dan pendedahan data."],
];

export function GuideModal() {
  const { guideOpen, setGuideOpen } = useApp();
  const ref = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (guideOpen && !d.open) {
      opener.current = document.activeElement;
      d.showModal();
    } else if (!guideOpen && d.open) d.close();
  }, [guideOpen]);

  return (
    <dialog
      ref={ref}
      onClose={() => {
        setGuideOpen(false);
        (opener.current as HTMLElement | null)?.focus?.();
      }}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      aria-labelledby="guide-title"
      className="glass-strong m-auto w-[min(720px,calc(100vw-2rem))] max-h-[90dvh] rounded-2xl p-0"
    >
      <div className="flex items-start justify-between gap-4 border-b border-hair p-5">
        <div>
          <p className="num text-[10px] uppercase tracking-wider text-crimson">Panduan</p>
          <h2 id="guide-title" className="display mt-2 text-4xl text-ink">
            Cara guna Radar
          </h2>
        </div>
        <button
          type="button"
          onClick={() => ref.current?.close()}
          className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-[2px] border border-line text-ink hover:border-ink"
          aria-label="Tutup panduan"
        >
          <X aria-hidden className="h-5 w-5" />
        </button>
      </div>
      <ol>
        {STEPS.map(([h, b], i) => (
          <li key={h} className="grid grid-cols-[64px_1fr] border-b border-hair">
            <span className="display border-r border-hair p-4 text-3xl text-crimson">{String(i + 1).padStart(2, "0")}</span>
            <div className="p-4">
              <p className="text-[15px] font-semibold text-ink">{h}</p>
              <p className="mt-1 text-[14px] leading-relaxed text-mute">{b}</p>
            </div>
          </li>
        ))}
      </ol>
      <p className="p-5 text-[12px] text-faint">Pintasan: Esc menutup tetingkap. Bunyi berbunyi apabila harga snapshot berubah (aktifkan di bar atas).</p>
    </dialog>
  );
}
