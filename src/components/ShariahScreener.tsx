"use client";

import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ExternalLink, Search, Star, X } from "lucide-react";
import { loadShariahCloses, useShariah } from "@/hooks/useShariah";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { norm, ratingLabel, type ShStock } from "@/lib/shariahScreen";
import type { Candle } from "@/lib/types";
import { roundToTick } from "@/utils/bursaCalculator";
import { compact, num, pct, price, snapTime } from "@/utils/format";
import { LWChart, LWSpark } from "./LWChart";
import { Btn, Change, Pill, SectionHead, cx } from "./ui";

const STATIC = process.env.NEXT_PUBLIC_STATIC_DEMO === "1";
const PAGE = 30;
const DEFAULT_WATCH = ["MYX:TENAGA", "MYX:INARI", "MYX:AZAMJAYA", "MYX:TAKAFUL", "MYX:CCK", "NASDAQ:NVDA"];

type MarketF = "semua" | "MYX" | "US";
type KindF = "semua" | "Saham" | "REIT" | "ETF";
type Quick = "naik" | "ema" | "rsi" | "vol" | "beli" | "hampir52";
type SortK = "mcap" | "chg" | "vol" | "rsi" | "perf1M" | "nama";

const QUICK: { id: Quick; label: string; test: (s: ShStock) => boolean }[] = [
  { id: "naik", label: "Naik hari ini", test: (s) => (s.chg ?? 0) > 0 },
  { id: "ema", label: "Harga > EMA20 > EMA50", test: (s) => s.price !== null && s.ema20 !== null && s.ema50 !== null && s.price > s.ema20 && s.ema20 > s.ema50 },
  { id: "rsi", label: "RSI 50–70", test: (s) => s.rsi !== null && s.rsi >= 50 && s.rsi <= 70 },
  { id: "vol", label: "Volum ≥ 1.5× purata", test: (s) => !!s.vol && !!s.avgVol && s.vol >= 1.5 * s.avgVol },
  { id: "beli", label: "Rating TV: Beli", test: (s) => (s.rec ?? -1) >= 0.1 },
  { id: "hampir52", label: "≤ 5% dari paras 52M tinggi", test: (s) => !!s.price && !!s.hi52 && s.price >= s.hi52 * 0.95 },
];

const SORTS: { id: SortK; label: string }[] = [
  { id: "mcap", label: "Nilai pasaran" },
  { id: "chg", label: "% hari ini" },
  { id: "vol", label: "Volum" },
  { id: "rsi", label: "RSI(14)" },
  { id: "perf1M", label: "Prestasi 1 bulan" },
  { id: "nama", label: "Nama A–Z" },
];

const cur = (s: ShStock) => (s.market === "US" ? "USD" : "MYR");
const fmtP = (s: ShStock, v: number | null) => (v === null ? "—" : price(v, cur(s)));
const tvUrl = (s: ShStock) => `https://www.tradingview.com/symbols/${s.tv.replace(":", "-")}/`;
const yahooUrl = (s: ShStock) => (s.yahoo ? `https://finance.yahoo.com/quote/${s.yahoo}` : null);

/** Rank a stock for a query: exact ticker/code first, then prefixes, then any token match. -1 = no match. */
function score(s: ShStock, key: string, q: string, tokens: string[]): number {
  if (!q) return 0;
  const t = s.ticker.toLowerCase();
  if (t === q || s.code === q) return 1000;
  if (!tokens.every((tk) => key.includes(tk))) return -1;
  if (t.startsWith(q) || s.code.startsWith(q)) return 500 - t.length;
  if (norm(s.name).startsWith(q)) return 300;
  return 100;
}

/** Tiny inline SVG sparkline — cheap enough for every visible row. */
function Spark({ c, w = 96, h = 28 }: { c?: number[]; w?: number; h?: number }) {
  if (!c || c.length < 3) return <span className="block text-[10px] text-faint">—</span>;
  const lo = Math.min(...c);
  const hi = Math.max(...c);
  const k = hi - lo || 1;
  const pts = c.map((v, i) => `${((i / (c.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - lo) / k) * (h - 4)).toFixed(1)}`).join(" ");
  const up = c[c.length - 1] >= c[0];
  return (
    <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden className="block">
      <polyline points={pts} fill="none" stroke={up ? "var(--up, #16a97a)" : "var(--down, #ef6a5f)"} strokeWidth="1.4" strokeLinejoin="round" />
    </svg>
  );
}

function RangeBar({ s }: { s: ShStock }) {
  if (s.price === null || s.hi52 === null || s.lo52 === null || s.hi52 <= s.lo52) return <span className="text-faint">—</span>;
  const x = Math.min(1, Math.max(0, (s.price - s.lo52) / (s.hi52 - s.lo52)));
  return (
    <div className="w-[92px]" title={`52M: ${fmtP(s, s.lo52)} – ${fmtP(s, s.hi52)}`}>
      <div className="relative h-1 rounded-full bg-[var(--glass-hair)]">
        <span className="absolute top-1/2 h-2.5 w-2.5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-canvas bg-ink" style={{ left: `${x * 100}%` }} />
      </div>
      <div className="num mt-1 flex justify-between text-[9px] text-faint">
        <span>{fmtP(s, s.lo52)}</span>
        <span>{fmtP(s, s.hi52)}</span>
      </div>
    </div>
  );
}

function Rating({ rec }: { rec: number | null }) {
  const r = ratingLabel(rec);
  return (
    <span
      className={cx(
        "num whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider",
        r.tone === "up" ? "bg-up/12 text-up" : r.tone === "down" ? "bg-down/12 text-down" : "bg-[var(--glass-hair)] text-mute",
      )}
    >
      {r.label}
    </span>
  );
}

function StarBtn({ on, onClick, label }: { on: boolean; onClick: () => void; label: string }) {
  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      aria-pressed={on}
      aria-label={on ? `Buang ${label} dari watchlist` : `Tambah ${label} ke watchlist`}
      className={cx(
        "grid h-9 w-9 shrink-0 cursor-pointer place-items-center rounded-full transition-colors duration-150",
        on ? "text-[#e0a526]" : "text-faint hover:text-ink",
      )}
    >
      <motion.span key={String(on)} initial={{ scale: 0.6 }} animate={{ scale: 1 }} transition={{ type: "spring", stiffness: 500, damping: 18 }}>
        <Star aria-hidden className="h-4 w-4" fill={on ? "currentColor" : "none"} />
      </motion.span>
    </button>
  );
}

export function ShariahScreener() {
  const sh = useShariah();
  const [watch, setWatch] = useLocalStorage<string[]>("ris-watchlist-syariah", DEFAULT_WATCH);
  const [q, setQ] = useState("");
  const dq = useDeferredValue(q);
  const [mkt, setMkt] = useState<MarketF>("semua");
  const [kind, setKind] = useState<KindF>("semua");
  const [sector, setSector] = useState("semua");
  const [quick, setQuick] = useState<Quick[]>([]);
  const [sort, setSort] = useState<SortK>("mcap");
  const [limit, setLimit] = useState(PAGE);
  const [sel, setSel] = useState<string | null>(null);
  const [closes, setCloses] = useState<Record<string, { t0: number; c: number[] }>>({});
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    let live = true;
    loadShariahCloses().then((c) => live && setCloses(c));
    return () => {
      live = false;
    };
  }, []);

  // "/" focuses the search from anywhere on the page.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.key !== "/" || e.metaKey || e.ctrlKey || t?.closest("input, textarea, select, [contenteditable=true], dialog")) return;
      e.preventDefault();
      input.current?.focus();
      input.current?.scrollIntoView({ block: "center", behavior: "smooth" });
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => setLimit(PAGE), [dq, mkt, kind, sector, quick, sort]);

  const sectors = useMemo(() => {
    const m = new Map<string, number>();
    sh.list.forEach((s) => {
      if (mkt === "semua" || s.market === mkt) m.set(s.sector, (m.get(s.sector) ?? 0) + 1);
    });
    return [...m.entries()].sort((a, b) => b[1] - a[1]);
  }, [sh.list, mkt]);

  const counts = useMemo(
    () => ({ MYX: sh.list.filter((s) => s.market === "MYX").length, US: sh.list.filter((s) => s.market === "US").length }),
    [sh.list],
  );

  const results = useMemo(() => {
    const qq = norm(dq);
    const tokens = qq.split(" ").filter(Boolean);
    const tests = QUICK.filter((x) => quick.includes(x.id)).map((x) => x.test);
    const out: { s: ShStock; sc: number }[] = [];
    sh.list.forEach((s, i) => {
      if (mkt !== "semua" && s.market !== mkt) return;
      if (kind !== "semua" && s.kind !== kind) return;
      if (sector !== "semua" && s.sector !== sector) return;
      if (!tests.every((t) => t(s))) return;
      const sc = score(s, sh.keys[i], qq, tokens);
      if (sc >= 0) out.push({ s, sc });
    });
    const val = (s: ShStock): number => {
      switch (sort) {
        case "chg":
          return s.chg ?? -1e9;
        case "vol":
          return (s.vol ?? 0) * (s.price ?? 0) * (s.market === "US" ? 4.4 : 1); // traded value, ~MYR
        case "rsi":
          return s.rsi ?? -1;
        case "perf1M":
          return s.perf1M ?? -1e9;
        default:
          return (s.mcap ?? 0) * (s.market === "US" ? 4.4 : 1);
      }
    };
    // Bursa first when sorting by size (USD giants would otherwise bury every Malaysian counter).
    const mk = (s: ShStock) => (sort === "mcap" && s.market === "US" ? 1 : 0);
    out.sort((a, b) => b.sc - a.sc || mk(a.s) - mk(b.s) || (sort === "nama" ? a.s.ticker.localeCompare(b.s.ticker) : val(b.s) - val(a.s)));
    return out.map((x) => x.s);
  }, [sh.list, sh.keys, dq, mkt, kind, sector, quick, sort]);

  const inWatch = (tv: string) => watch.includes(tv);
  const toggle = (tv: string) => setWatch((w) => (w.includes(tv) ? w.filter((x) => x !== tv) : [tv, ...w].slice(0, 40)));
  const watched = watch.map((tv) => sh.byTv[tv]).filter(Boolean);
  const spark = (s: ShStock) => {
    const c = s.yahoo ? closes[s.yahoo]?.c : undefined;
    return c ? c.slice(-60) : undefined;
  };
  const selected = sel ? (sh.byTv[sel] ?? null) : null;
  const ready = sh.list.length > 0;

  return (
    <section id="cari-syariah" aria-labelledby="cari-syariah-title" className="border-b border-hair">
      <SectionHead
        id="cari-syariah-title"
        index="01"
        kicker="Watchlist & Carian Syariah"
        title={
          <>
            Setiap saham patuh
            <br />
            Syariah. Satu carian.
          </>
        }
        aside={
          <div className="num text-right">
            <p className="text-[10px] uppercase tracking-wider text-mute">Senarai patuh Syariah</p>
            <p className="hero-type mt-1 text-6xl tabular-nums text-ink">{ready ? counts.MYX : "···"}</p>
            <p className="mt-1 text-[11px] text-mute">kaunter Bursa (SC Malaysia) + {counts.US} US indikatif</p>
            <p className="mt-2 text-[10px] uppercase tracking-wider text-faint">
              {sh.source === "tradingview" ? "● TradingView live · setiap 30s" : sh.capturedAt ? `TradingView · ${snapTime(sh.capturedAt)}` : "Memuat…"}
            </p>
          </div>
        }
      />

      {/* Watchlist */}
      <div className="border-b border-hair px-4 py-5 sm:px-8">
        <div className="mb-3 flex items-baseline justify-between gap-3">
          <p className="num text-[11px] uppercase tracking-[0.2em] text-ink">
            <Star aria-hidden className="mr-1.5 inline h-3.5 w-3.5 -translate-y-px text-[#e0a526]" fill="currentColor" />
            Watchlist saya <span className="text-faint">({watched.length})</span>
          </p>
          <p className="text-[11px] text-faint">Tekan ★ pada mana-mana kaunter untuk simpan di peranti ini.</p>
        </div>
        {watched.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line p-5 text-sm text-mute">Watchlist kosong — cari kaunter di bawah dan tekan ★.</p>
        ) : (
          <ul className="scroll-thin -mx-1 flex gap-3 overflow-x-auto px-1 pb-2" data-lenis-prevent>
            <AnimatePresence initial={false}>
              {watched.map((s) => (
                <motion.li
                  key={s.tv}
                  layout
                  initial={{ opacity: 0, scale: 0.9, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.9 }}
                  transition={{ type: "spring", stiffness: 380, damping: 32 }}
                  className="glass glass-tile relative w-[200px] shrink-0 overflow-hidden rounded-2xl"
                >
                  <button type="button" onClick={() => setSel(s.tv)} className="block w-full cursor-pointer p-3.5 text-left" aria-label={`Buka ${s.ticker}`}>
                    <p className="num truncate pr-7 text-[14px] font-bold text-ink">
                      {s.ticker}
                      <span className="ml-1 text-[11px] font-normal text-faint">{s.market === "MYX" ? s.code : "US"}</span>
                    </p>
                    <p className="truncate text-[11px] text-mute">{s.name}</p>
                    <div className="mt-2">
                      <Spark c={spark(s)} w={170} h={34} />
                    </div>
                    <div className="mt-2 flex items-baseline justify-between">
                      <p className="num text-[15px] font-bold tabular-nums text-ink">{fmtP(s, s.price)}</p>
                      {s.chg !== null && <Change value={s.chg} className="text-[11px]" />}
                    </div>
                  </button>
                  <div className="absolute right-1 top-1">
                    <StarBtn on onClick={() => toggle(s.tv)} label={s.ticker} />
                  </div>
                </motion.li>
              ))}
            </AnimatePresence>
          </ul>
        )}
      </div>

      {/* Search + filters */}
      <div className="flex flex-col gap-3 border-b border-hair px-4 py-5 sm:px-8">
        <label className="glass flex min-h-[56px] items-center gap-3 rounded-2xl px-4 focus-within:ring-2 focus-within:ring-crimson/40">
          <Search aria-hidden className="h-5 w-5 shrink-0 text-mute" />
          <span className="sr-only">Cari saham patuh Syariah</span>
          <input
            ref={input}
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder={ready ? `Cari ${sh.list.length} kaunter — nama, kod (5347) atau ticker (TENAGA)` : "Memuat senarai Syariah…"}
            className="min-w-0 flex-1 bg-transparent text-[16px] text-ink outline-none placeholder:text-faint"
            autoComplete="off"
            spellCheck={false}
          />
          {q ? (
            <button type="button" onClick={() => setQ("")} className="grid h-8 w-8 cursor-pointer place-items-center rounded-full text-mute hover:text-ink" aria-label="Kosongkan carian">
              <X aria-hidden className="h-4 w-4" />
            </button>
          ) : (
            <kbd className="num hidden rounded border border-line px-1.5 text-[11px] text-faint sm:block">/</kbd>
          )}
        </label>

        <div className="flex flex-wrap items-center gap-2">
          <div className="glass flex overflow-hidden rounded-full p-0.5" role="group" aria-label="Pasaran">
            {(
              [
                ["semua", `Semua`],
                ["MYX", `Bursa (${counts.MYX})`],
                ["US", `US (${counts.US})`],
              ] as [MarketF, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={mkt === id}
                onClick={() => {
                  setMkt(id);
                  setSector("semua");
                }}
                className={cx(
                  "num min-h-[34px] cursor-pointer rounded-full px-3.5 text-[11px] uppercase tracking-wider transition-colors duration-150",
                  mkt === id ? "bg-ink text-canvas" : "text-mute hover:text-ink",
                )}
              >
                {label}
              </button>
            ))}
          </div>
          <select
            value={kind}
            onChange={(e) => setKind(e.target.value as KindF)}
            aria-label="Jenis sekuriti"
            className="num min-h-[36px] cursor-pointer rounded-full border border-line bg-panel px-3 text-[11px] uppercase tracking-wider text-ink"
          >
            <option value="semua">Semua jenis</option>
            <option value="Saham">Saham</option>
            <option value="REIT">REIT</option>
            <option value="ETF">ETF</option>
          </select>
          <select
            value={sector}
            onChange={(e) => setSector(e.target.value)}
            aria-label="Sektor"
            className="num min-h-[36px] max-w-[220px] cursor-pointer rounded-full border border-line bg-panel px-3 text-[11px] uppercase tracking-wider text-ink"
          >
            <option value="semua">Semua sektor</option>
            {sectors.map(([s, n]) => (
              <option key={s} value={s}>
                {s} ({n})
              </option>
            ))}
          </select>
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as SortK)}
            aria-label="Susun ikut"
            className="num min-h-[36px] cursor-pointer rounded-full border border-line bg-panel px-3 text-[11px] uppercase tracking-wider text-ink sm:ml-auto"
          >
            {SORTS.map((s) => (
              <option key={s.id} value={s.id}>
                Susun: {s.label}
              </option>
            ))}
          </select>
        </div>
        <div className="scroll-thin flex gap-2 overflow-x-auto" role="toolbar" aria-label="Penapis teknikal" data-lenis-prevent>
          {QUICK.map((f) => (
            <Pill key={f.id} active={quick.includes(f.id)} onClick={() => setQuick((x) => (x.includes(f.id) ? x.filter((y) => y !== f.id) : [...x, f.id]))} controls="syariah-results">
              {f.label}
            </Pill>
          ))}
        </div>
      </div>

      <p className="num px-4 pt-4 text-[11px] uppercase tracking-wider text-mute sm:px-8" aria-live="polite">
        {ready ? `${results.length} kaunter patuh Syariah ditemui` : "Memuat…"}
        {sh.error && !ready && <span className="text-down"> · gagal memuat ({sh.error})</span>}
      </p>

      {/* Results */}
      <div id="syariah-results" className="px-2 pb-6 pt-2 sm:px-6">
        <div className="hidden grid-cols-[36px_minmax(0,2.2fr)_1fr_0.9fr_1fr_0.6fr_1fr_110px_100px] items-center gap-3 border-b border-hair px-2 pb-2 lg:grid">
          {["", "Kaunter", "Harga", "Hari ini", "Volum", "RSI", "Rating TV", "Julat 52M", "60 hari"].map((h, i) => (
            <span key={i} className={cx("num text-[10px] uppercase tracking-wider text-faint", i >= 2 && i <= 5 && "text-right")}>
              {h}
            </span>
          ))}
        </div>
        <ul>
          {results.slice(0, limit).map((s, idx) => (
            <motion.li
              key={s.tv}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: Math.min(idx % PAGE, 12) * 0.02, ease: [0.22, 1, 0.36, 1] }}
              className="border-b border-hair"
            >
              <div
                role="button"
                tabIndex={0}
                onClick={() => setSel(s.tv)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    setSel(s.tv);
                  }
                }}
                aria-label={`Buka butiran ${s.ticker}, ${s.name}`}
                className="grid cursor-pointer grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 rounded-lg px-2 py-3 transition-colors duration-150 hover:bg-[var(--glass-hair)] lg:grid-cols-[36px_minmax(0,2.2fr)_1fr_0.9fr_1fr_0.6fr_1fr_110px_100px]"
              >
                <StarBtn on={inWatch(s.tv)} onClick={() => toggle(s.tv)} label={s.ticker} />
                <div className="min-w-0">
                  <p className="num truncate text-[14px] font-bold text-ink">
                    {s.ticker}
                    <span className="ml-1.5 text-[11px] font-normal text-faint">{s.market === "MYX" ? s.code : "US"}</span>
                    {s.kind !== "Saham" && <span className="ml-1.5 rounded border border-line px-1 text-[9px] font-normal text-mute">{s.kind}</span>}
                  </p>
                  <p className="truncate text-[12px] text-mute">{s.name}</p>
                  <p className="truncate text-[10px] text-faint lg:hidden">{s.industry}</p>
                </div>
                <div className="text-right lg:hidden">
                  <p className="num text-[14px] font-bold tabular-nums text-ink">{fmtP(s, s.price)}</p>
                  {s.chg !== null && <Change value={s.chg} className="text-[11px]" />}
                </div>
                <p className="num hidden text-right text-[14px] font-bold tabular-nums text-ink lg:block">
                  <span className="mr-1 text-[9px] font-normal text-faint">{cur(s)}</span>
                  {fmtP(s, s.price)}
                </p>
                <p className="hidden text-right lg:block">{s.chg !== null ? <Change value={s.chg} className="text-[12px]" /> : "—"}</p>
                <p className="num hidden text-right text-[12px] tabular-nums text-mute lg:block">
                  {s.vol !== null ? compact(s.vol) : "—"}
                  {s.vol && s.avgVol ? (
                    <span className={cx("block text-[10px]", s.vol >= 1.5 * s.avgVol ? "text-up" : "text-faint")}>{(s.vol / s.avgVol).toFixed(1)}× purata</span>
                  ) : null}
                </p>
                <p className={cx("num hidden text-right text-[12px] tabular-nums lg:block", (s.rsi ?? 50) >= 70 ? "text-down" : (s.rsi ?? 50) <= 30 ? "text-up" : "text-ink")}>
                  {num(s.rsi, 0)}
                </p>
                <div className="hidden lg:block">
                  <Rating rec={s.rec} />
                </div>
                <div className="hidden lg:block">
                  <RangeBar s={s} />
                </div>
                <div className="hidden lg:block">
                  <Spark c={spark(s)} />
                </div>
              </div>
            </motion.li>
          ))}
        </ul>
        {ready && results.length === 0 && (
          <p className="px-2 py-10 text-center text-sm text-mute">
            Tiada kaunter patuh Syariah sepadan dengan “{q}”. Kaunter yang tiada dalam senarai SC Malaysia tidak dipaparkan.
          </p>
        )}
        {results.length > limit && (
          <div className="flex justify-center pt-5">
            <Btn variant="ghost" onClick={() => setLimit((l) => l + PAGE * 2)}>
              Tunjuk lagi · {results.length - limit} baki
            </Btn>
          </div>
        )}
        <p className="mt-6 px-2 text-[11px] leading-relaxed text-faint">
          Sumber: penanda <em>Shariah-compliant</em> TradingView bagi Bursa Malaysia (senarai Majlis Penasihat Syariah, Suruhanjaya Sekuriti Malaysia — dikemas kini Mei &amp; November).
          Harga, volum, RSI, EMA dan rating teknikal dari TradingView; carta harian dari Yahoo Finance. US: saringan AAOIFI indikatif (Zoya/Musaffa), bukan senarai rasmi.
          Kaunter Pasaran LEAP (kod 5 digit) tiada carta Yahoo. Bukan nasihat pelaburan — sahkan status dengan broker anda.
        </p>
      </div>

      <ShariahDrawer s={selected} onClose={() => setSel(null)} watched={selected ? inWatch(selected.tv) : false} onToggle={() => selected && toggle(selected.tv)} closes={closes} />
    </section>
  );
}

/** Simple swing plan from real ATR(14): stop 1.5×ATR below, targets at 1.5R and 2.5R, Bursa/US tick-rounded. */
function atrPlan(s: ShStock) {
  if (!s.price || !s.atr || s.atr <= 0) return null;
  const m = s.market === "US" ? "US" : "MYX";
  const entry = roundToTick(s.price, m, "near");
  const stop = roundToTick(s.price - 1.5 * s.atr, m, "down");
  const risk = entry - stop;
  if (!(risk > 0) || stop <= 0) return null;
  const tp1 = roundToTick(entry + 1.5 * risk, m, "near");
  const tp2 = roundToTick(entry + 2.5 * risk, m, "near");
  return { entry, stop, tp1, tp2, rrr: (tp1 - entry) / risk, riskPct: (risk / entry) * 100 };
}

function ShariahDrawer({
  s,
  onClose,
  watched,
  onToggle,
  closes,
}: {
  s: ShStock | null;
  onClose: () => void;
  watched: boolean;
  onToggle: () => void;
  closes: Record<string, { t0: number; c: number[] }>;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [candles, setCandles] = useState<Candle[] | null>(null);
  const [src, setSrc] = useState<"yahoo" | "snapshot" | null>(null);

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (s && !d.open) d.showModal();
    if (!s && d.open) d.close();
  }, [s]);

  // Real daily candles: live Yahoo via the API when a server exists, else the baked 6-month closes.
  useEffect(() => {
    setCandles(null);
    setSrc(null);
    if (!s?.yahoo) return;
    let live = true;
    const fromSnap = () => {
      const x = closes[s.yahoo!];
      if (!x || !live) return;
      const day = 86_400_000;
      let t = x.t0;
      const out: Candle[] = [];
      x.c.forEach((c, i) => {
        if (i) {
          t += day;
          while ([0, 6].includes(new Date(t).getUTCDay())) t += day;
        }
        out.push({ t, o: c, h: c, l: c, c, v: 0 });
      });
      setCandles(out);
      setSrc("snapshot");
    };
    if (STATIC) fromSnap();
    else
      fetch(`/api/stocks/candles?tf=1d&symbols=${encodeURIComponent(s.yahoo)}`)
        .then((r) => r.json())
        .then((j: { series: { candles: Candle[] }[] }) => {
          const c = j.series?.[0]?.candles ?? [];
          if (!live) return;
          if (c.length) {
            setCandles(c);
            setSrc("yahoo");
          } else fromSnap();
        })
        .catch(fromSnap);
    return () => {
      live = false;
    };
  }, [s, closes]);

  const pl = s ? atrPlan(s) : null;
  const perf: [string, number | null][] = s
    ? [
        ["1 minggu", s.perfW],
        ["1 bulan", s.perf1M],
        ["3 bulan", s.perf3M],
        ["Tahun ini", s.perfYTD],
      ]
    : [];
  const maxPerf = Math.max(5, ...perf.map(([, v]) => Math.abs(v ?? 0)));

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      aria-labelledby="sh-drawer-title"
      className="drawer glass-strong m-0 ml-auto h-dvh max-h-dvh w-full max-w-[600px] p-0"
    >
      {s && (
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between gap-3 border-b border-hair p-5">
            <div className="min-w-0">
              <p className={cx("num inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] uppercase tracking-wider", s.market === "MYX" ? "border-up/50 text-up" : "border-line text-mute")}>
                ◆ {s.market === "MYX" ? "Patuh Syariah · SC Malaysia" : "Patuh (indikatif) · AAOIFI"}
              </p>
              <h3 id="sh-drawer-title" className="hero-type mt-3 truncate text-5xl text-ink">
                {s.ticker}
              </h3>
              <p className="truncate text-sm text-mute">
                {s.name} · {s.market === "MYX" ? `Bursa ${s.code}` : s.tv.split(":")[0]}
              </p>
              <p className="truncate text-[11px] text-faint">
                {s.sector} · {s.industry}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-1">
              <StarBtn on={watched} onClick={onToggle} label={s.ticker} />
              <button
                type="button"
                onClick={() => ref.current?.close()}
                className="grid h-11 w-11 cursor-pointer place-items-center rounded-full border border-line text-ink hover:border-ink"
                aria-label="Tutup"
              >
                <X aria-hidden className="h-5 w-5" />
              </button>
            </div>
          </div>

          <div className="flex-1 overflow-y-auto scroll-thin" data-lenis-prevent>
            <div className="flex items-baseline justify-between border-b border-hair px-5 py-4">
              <p className="num text-3xl font-bold tabular-nums text-ink">
                <span className="mr-1 text-sm font-normal text-faint">{cur(s)}</span>
                {fmtP(s, s.price)}
              </p>
              <div className="flex items-center gap-2">
                {s.chg !== null && <Change value={s.chg} className="text-base" />}
                <Rating rec={s.rec} />
              </div>
            </div>

            <div className="border-b border-hair px-3 pb-3 pt-4">
              <p className="num mb-2 px-2 text-[10px] uppercase tracking-wider text-mute">
                {src === "yahoo" ? "Carta harian · Yahoo Finance (live)" : src === "snapshot" ? "Harga tutup 6 bulan · Yahoo Finance" : "Carta"}
              </p>
              {!s.yahoo ? (
                <p className="px-2 py-8 text-center text-sm text-mute">Kaunter ini tiada di Yahoo Finance (Pasaran LEAP). Lihat carta di TradingView.</p>
              ) : !candles ? (
                <div className="h-[260px] animate-pulse rounded-xl bg-[var(--glass-hair)]" />
              ) : src === "yahoo" ? (
                <LWChart
                  candles={candles}
                  height={300}
                  label={`Carta harian ${s.ticker}`}
                  marks={
                    pl
                      ? [
                          { price: pl.entry, title: "MASUK", color: "#4a90e2" },
                          { price: pl.stop, title: "CUT LOSS", color: "#ef6a5f", dashed: true },
                          { price: pl.tp1, title: "TP1", color: "#16a97a", dashed: true },
                          { price: pl.tp2, title: "TP2", color: "#16a97a", dashed: true },
                        ]
                      : []
                  }
                />
              ) : (
                <LWSpark candles={candles} height={200} label={`Harga tutup 6 bulan ${s.ticker}`} />
              )}
            </div>

            <dl className="grid grid-cols-2 border-b border-hair sm:grid-cols-3">
              {(
                [
                  ["Nilai pasaran", s.mcap ? `${s.market === "US" ? "$" : "RM"}${compact(s.mcap)}` : "—"],
                  ["Volum hari ini", s.vol !== null ? compact(s.vol) : "—"],
                  ["Purata volum 10H", s.avgVol !== null ? compact(s.avgVol) : "—"],
                  ["RSI(14)", num(s.rsi, 1)],
                  ["EMA20", fmtP(s, s.ema20)],
                  ["EMA50", fmtP(s, s.ema50)],
                  ["ATR(14)", fmtP(s, s.atr)],
                  ["P/E", num(s.pe, 1)],
                  ["Hasil dividen", s.dy !== null ? pct(s.dy, 2, false) : "—"],
                ] as [string, string][]
              ).map(([k, v]) => (
                <div key={k} className="border-b border-r border-hair px-4 py-3 last:border-r-0">
                  <dt className="num text-[10px] uppercase tracking-wider text-faint">{k}</dt>
                  <dd className="num mt-1 text-[15px] font-bold tabular-nums text-ink">{v}</dd>
                </div>
              ))}
            </dl>

            <div className="border-b border-hair px-5 py-4">
              <p className="num mb-3 text-[10px] uppercase tracking-wider text-mute">Prestasi</p>
              <ul className="space-y-2">
                {perf.map(([k, v]) => (
                  <li key={k} className="grid grid-cols-[80px_1fr_64px] items-center gap-3">
                    <span className="text-[12px] text-mute">{k}</span>
                    <span className="relative h-2 rounded-full bg-[var(--glass-hair)]">
                      <span className="absolute left-1/2 top-0 h-full w-px bg-line" />
                      {v !== null && (
                        <motion.span
                          className={cx("absolute top-0 h-full rounded-full", v >= 0 ? "bg-up" : "bg-down")}
                          style={v >= 0 ? { left: "50%" } : { right: "50%" }}
                          initial={{ width: 0 }}
                          animate={{ width: `${(Math.abs(v) / maxPerf) * 50}%` }}
                          transition={{ duration: 0.8, ease: [0.22, 1, 0.36, 1] }}
                        />
                      )}
                    </span>
                    <span className={cx("num text-right text-[12px] tabular-nums", (v ?? 0) >= 0 ? "text-up" : "text-down")}>{pct(v)}</span>
                  </li>
                ))}
              </ul>
              <div className="mt-4 flex items-center justify-between gap-3">
                <span className="num text-[10px] uppercase tracking-wider text-faint">Julat 52 minggu</span>
                <RangeBar s={s} />
              </div>
            </div>

            {pl && (
              <div className="border-b border-hair px-5 py-4">
                <div className="flex items-baseline justify-between">
                  <p className="num text-[10px] uppercase tracking-wider text-mute">Pelan swing ringkas · ATR(14)</p>
                  <span className="num rounded-full bg-ink px-2 py-0.5 text-[10px] text-canvas">RRR 1:{pl.rrr.toFixed(1)}</span>
                </div>
                <div className="mt-3 grid grid-cols-4 gap-2">
                  {(
                    [
                      ["Masuk", pl.entry, "text-ink"],
                      ["Cut loss", pl.stop, "text-down"],
                      ["TP1", pl.tp1, "text-up"],
                      ["TP2", pl.tp2, "text-up"],
                    ] as [string, number, string][]
                  ).map(([k, v, c]) => (
                    <div key={k} className="rounded-xl border border-hair p-2.5">
                      <p className="num text-[9px] uppercase tracking-wider text-faint">{k}</p>
                      <p className={cx("num mt-1 text-[14px] font-bold tabular-nums", c)}>{fmtP(s, v)}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-faint">
                  Cut loss 1.5×ATR di bawah harga (risiko {pl.riskPct.toFixed(1)}%), sasaran 1.5R &amp; 2.5R, dibundarkan ke saiz tick. Pendidikan sahaja.
                </p>
              </div>
            )}

            <div className="flex flex-wrap gap-2 px-5 py-5">
              <Btn variant={watched ? "ghost" : "primary"} onClick={onToggle}>
                <Star aria-hidden className="h-4 w-4" fill={watched ? "currentColor" : "none"} />
                {watched ? "Dalam watchlist" : "Tambah ke watchlist"}
              </Btn>
              <a href={tvUrl(s)} target="_blank" rel="noopener noreferrer" className="num inline-flex min-h-[44px] items-center gap-2 rounded-[2px] border border-line px-4 text-[12px] font-bold uppercase tracking-wider text-ink hover:border-ink">
                TradingView <ExternalLink aria-hidden className="h-3.5 w-3.5" />
              </a>
              {yahooUrl(s) && (
                <a href={yahooUrl(s)!} target="_blank" rel="noopener noreferrer" className="num inline-flex min-h-[44px] items-center gap-2 rounded-[2px] border border-line px-4 text-[12px] font-bold uppercase tracking-wider text-ink hover:border-ink">
                  Yahoo <ExternalLink aria-hidden className="h-3.5 w-3.5" />
                </a>
              )}
            </div>
          </div>
        </div>
      )}
    </dialog>
  );
}
