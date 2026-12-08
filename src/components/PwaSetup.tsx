"use client";

import { useEffect, useState } from "react";
import { Share, SquarePlus, WifiOff, X } from "lucide-react";

/**
 * Jadikan laman ini "app":
 * - daftar service worker (luar talian & muat pantas) — hanya build produksi,
 *   https/localhost, dan bukan dalam iframe (contoh: paparan artifact);
 * - petunjuk "Tambah ke Skrin Utama" untuk Safari iPad/iPhone;
 * - jalur amaran apabila luar talian.
 */
export function PwaSetup() {
  const [hint, setHint] = useState(false);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    const framed = window.self !== window.top;
    const secure = location.protocol === "https:" || location.hostname === "localhost";
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator && secure && !framed) {
      navigator.serviceWorker.register("sw.js").catch(() => {});
    }

    const ua = navigator.userAgent;
    const ios = /iPad|iPhone|iPod/.test(ua) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const safari = /Safari/.test(ua) && !/CriOS|FxiOS|EdgiOS/.test(ua);
    const standalone = window.matchMedia("(display-mode: standalone)").matches || (navigator as Navigator & { standalone?: boolean }).standalone === true;
    let dismissed = false;
    try {
      dismissed = localStorage.getItem("ris-pwa-hint") === "0";
    } catch {}
    if (ios && safari && !standalone && !framed && !dismissed) {
      const t = setTimeout(() => setHint(true), 6000);
      return () => clearTimeout(t);
    }
  }, []);

  useEffect(() => {
    const on = () => setOffline(!navigator.onLine);
    on();
    window.addEventListener("online", on);
    window.addEventListener("offline", on);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", on);
    };
  }, []);

  const close = () => {
    setHint(false);
    try {
      localStorage.setItem("ris-pwa-hint", "0");
    } catch {}
  };

  return (
    <>
      {offline && (
        <div role="status" className="num fixed inset-x-0 bottom-0 z-[90] flex items-center justify-center gap-2 bg-ink px-4 py-2 pb-[calc(0.5rem+env(safe-area-inset-bottom))] text-[11px] uppercase tracking-wider text-canvas">
          <WifiOff aria-hidden className="h-3.5 w-3.5" /> Luar talian — memaparkan data simpanan terakhir
        </div>
      )}
      {hint && (
        <div
          role="dialog"
          aria-label="Pasang Radar Ilmu Saham sebagai app"
          className="glass-strong fixed bottom-4 left-1/2 z-[95] w-[min(440px,calc(100vw-2rem))] -translate-x-1/2 rounded-2xl p-4 pb-[calc(1rem+env(safe-area-inset-bottom))] shadow-xl"
        >
          <div className="flex items-start gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="icons/apple-touch-icon.png" alt="" className="h-12 w-12 shrink-0 rounded-xl" />
            <div className="min-w-0 flex-1">
              <p className="text-[15px] font-semibold text-ink">Pasang sebagai app</p>
              <p className="mt-1 text-[13px] leading-relaxed text-mute">
                Tekan <Share aria-label="Kongsi" className="inline h-4 w-4 -translate-y-0.5 text-[#0a84ff]" /> <b className="text-ink">Kongsi</b>, kemudian{" "}
                <SquarePlus aria-hidden className="inline h-4 w-4 -translate-y-0.5" /> <b className="text-ink">Tambah ke Skrin Utama</b>. Radar akan dibuka skrin penuh seperti app,
                dan boleh dibaca tanpa internet.
              </p>
            </div>
            <button type="button" onClick={close} aria-label="Tutup" className="grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full text-mute hover:bg-panel">
              <X aria-hidden className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </>
  );
}
