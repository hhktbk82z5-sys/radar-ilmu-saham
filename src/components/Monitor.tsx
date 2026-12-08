"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { ArrowRight, CandlestickChart, Pause, Play, Ruler, X } from "lucide-react";
import { BURSA, STOCKS, US, shariahRef, tvSymbol, type Instrument } from "@/data/universe";
import { useCandles, withLivePrice, type Series } from "@/hooks/useCandles";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useNow } from "@/hooks/useNow";
import type { Candle, SetupTag } from "@/lib/types";
import { roundToTick } from "@/utils/bursaCalculator";
import { mytDate, mytTime, num, price, snapTime } from "@/utils/format";
import { analyse, type Snapshot } from "@/utils/indicators";
import { useApp } from "./AppProvider";
import { motion, staggerContainer, itemVariants } from "./motion";
import { LWChart, LWSpark } from "./LWChart";
import { TechGauge } from "./TechGauge";
import { TVChart, TVMini, TVTechnical } from "./TradingView";
import { Btn, Change, Pill, SectionHead, ShariahTag, SourceBadge, cx } from "./ui";

type Filter = "semua" | "myx" | "us" | "syariah" | "SWING" | "INTRADAY" | "BTST" | "BREAKOUT" | "PULLBACK" | "rsiw" | "vol";

/** Plan-style categories shown as a prominent segmented control. */
const STYLE_FILTERS: { id: Filter; label: string; desc: string }[] = [
  { id: "BTST", label: "BTST", desc: "Beli hari ini, jual esok" },
  { id: "INTRADAY", label: "Intraday", desc: "Masuk & keluar hari sama" },
  { id: "SWING", label: "Swing", desc: "Pegang beberapa hari–minggu" },
];

const FILTERS: { id: Filter; label: string }[] = [
  { id: "semua", label: "Semua" },
  { id: "myx", label: "Bursa Malaysia (.KL)" },
  { id: "us", label: `US Stocks (${US.length} Kaunter)` },
  { id: "BREAKOUT", label: "Breakout" },
  { id: "PULLBACK", label: "Pullback" },
  { id: "rsiw", label: "RSI W 60–80" },
  { id: "vol", label: "Volum ≥ 1.5x" },
];

export interface Row {
  inst: Instrument;
  candles: Candle[];
  snap: Snapshot;
  source: Series["source"];
}

/** Shared analysis rows for the monitor and the #pro-data scanner. */
export function useRows(): { rows: Row[]; loading: boolean } {
  const { market } = useApp();
  const symbols = useMemo(() => STOCKS.map((s) => s.symbol), []);
  const { data, loading } = useCandles(symbols, "1d");
  const rows = useMemo(
    () =>
      STOCKS.map((inst) => {
        const series = data[inst.symbol];
        const candles = withLivePrice(series, market.quotes[inst.symbol]?.price);
        return { inst, candles, snap: analyse(candles), source: series.source };
      }),
    [data, market.quotes],
  );
  return { rows, loading };
}

export type PlanMode = "SWING" | "INTRADAY" | "BTST";

export interface TradePlan {
  mode: PlanMode;
  entry: number;
  stop: number;
  tp1: number;
  tp2: number;
  tp3: number;
  risk: number;
  rrr: number;
  hold: string;
  interval: string; // TradingView chart interval for this style
  note: string;
}

export const PLAN_LABEL: Record<PlanMode, string> = { BTST: "BTST", INTRADAY: "Intraday", SWING: "Swing" };
export const PLAN_MODES: PlanMode[] = ["BTST", "INTRADAY", "SWING"];

/** Pick the most relevant plan style from a counter's active setups. */
export function defaultMode(s: Snapshot): PlanMode {
  if (s.setups.includes("INTRADAY")) return "INTRADAY";
  if (s.setups.includes("BTST")) return "BTST";
  return "SWING";
}

/** Build a BTST / Intraday / Swing trade plan from the snapshot + recent candles. */
export function buildPlan(inst: Instrument, s: Snapshot, candles: Candle[], p: number, mode: PlanMode): TradePlan | null {
  if (!(p > 0)) return null;
  const mkt = inst.market === "US" ? "US" : "MYX";
  const last = candles[candles.length - 1];
  const atr = s.atrPct && s.atrPct > 0 ? (p * s.atrPct) / 100 : p * 0.02;

  let stopRaw: number;
  let m2: number;
  let m3: number;
  let hold: string;
  let interval: string;
  let note: string;

  if (mode === "INTRADAY") {
    stopRaw = p - Math.max(atr * 1.1, p * 0.008);
    m2 = 1.5;
    m3 = 2;
    hold = "Tutup hari sama";
    interval = "60";
    note = "Stop ikut ATR; keluar sebelum pasaran tutup. Saiz kecil, laksana pantas.";
  } else if (mode === "BTST") {
    const dayLow = last ? Math.min(last.l, p * 0.985) : p * 0.98;
    stopRaw = Math.min(dayLow, p - atr * 0.8);
    m2 = 1.5;
    m3 = 2.2;
    hold = "Jual esok (BTST)";
    interval = "D";
    note = "Beli hampir waktu tutup atas momentum; jual keesokan hari. Ada risiko gap semalaman.";
  } else {
    stopRaw = s.ema50 && s.ema50 < p ? Math.min(s.ema50, p * 0.97) : s.support < p ? s.support : p * 0.95;
    m2 = 2.5;
    m3 = 3.5;
    hold = "Beberapa hari–minggu";
    interval = "D";
    note = "Cut loss bawah EMA50/support; biar pemenang berjalan ke sasaran gandaan risiko.";
  }

  const stop = roundToTick(stopRaw, mkt, "down");
  const risk = p - stop;
  if (!(risk > 0)) return null;
  const entry = roundToTick(p, mkt, "near");
  const tp = (m: number) => roundToTick(p + risk * m, mkt, "near");
  const tp1 = mode === "SWING" ? roundToTick(Math.max(p + risk * 1.5, s.resistance > p ? s.resistance : 0), mkt, "near") : tp(1);
  const tp2 = tp(m2);
  const tp3 = tp(m3);
  const rrr = (tp1 - entry) / (entry - stop || 1);
  return { mode, entry, stop, tp1, tp2, tp3, risk, rrr, hold, interval, note };
}

function matches(r: Row, f: Filter): boolean {
  switch (f) {
    case "semua":
      return true;
    case "myx":
      return r.inst.market === "MYX";
    case "us":
      return r.inst.market === "US";
    case "syariah":
      return r.inst.shariah === "patuh";
    case "rsiw":
      return r.snap.rsiWeekly !== null && r.snap.rsiWeekly >= 60 && r.snap.rsiWeekly <= 80;
    case "vol":
      return (r.snap.volRatio ?? 0) >= 1.5;
    default:
      return r.snap.setups.includes(f as SetupTag);
  }
}

export function Monitor() {
  const { market } = useApp();
  const now = useNow();
  const { rows, loading } = useRows();
  const [filter, setFilter] = useState<Filter>("semua");
  const [shariahOnly, setShariahOnly] = useLocalStorage<boolean>("ris-syariah-only", true);
  const [showAll, setShowAll] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const opener = useRef<HTMLElement | null>(null);

  // The plan strip on each card follows the active style filter.
  const planMode: PlanMode = filter === "INTRADAY" ? "INTRADAY" : filter === "BTST" ? "BTST" : "SWING";
  const filtered = rows.filter((r) => matches(r, filter) && (!shariahOnly || r.inst.shariah === "patuh"));
  const visible = showAll ? filtered : filtered.slice(0, 12);
  const sel = rows.find((r) => r.inst.symbol === selected) ?? null;

  return (
    <section id="monitor" aria-labelledby="monitor-title" className="border-b border-hair">
      <SectionHead
        id="monitor-title"
        index="02"
        kicker="Live Stock Monitor"
        title={
          <>
            Data langsung.
            <br />
            Peluang sebenar.
          </>
        }
        aside={
          <div className="num text-right">
            <p className="text-[10px] uppercase tracking-wider text-mute">Waktu Malaysia (MYT)</p>
            <p className="mt-1 text-3xl font-bold tabular-nums text-ink">{now ? mytTime(now) : "--:--:--"}</p>
            <p className="mt-1 text-[11px] text-mute">{now ? mytDate(now) : "—"}</p>
            <p className="mt-2 text-[10px] uppercase tracking-wider text-faint">
              {market.lastPoll && !market.snapshotAt
                ? `Kemas kini: ${mytTime(new Date(market.lastPoll))} · setiap 15s`
                : market.snapshotAt
                  ? `Harga tutup Yahoo · ${snapTime(market.snapshotAt)}`
                  : "Kemas kini: memuat…"}
            </p>
          </div>
        }
      />

      <div className="flex flex-col gap-3 border-b border-hair px-4 py-4 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2" role="group" aria-label="Gaya dagangan">
            <span className="num text-[10px] uppercase tracking-wider text-mute">Gaya</span>
            <div className="glass flex overflow-hidden rounded-full p-0.5">
              {STYLE_FILTERS.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  aria-pressed={filter === f.id}
                  title={f.desc}
                  onClick={() => setFilter(filter === f.id ? "semua" : f.id)}
                  aria-controls="stock-grid"
                  className={cx(
                    "num min-h-[34px] cursor-pointer rounded-full px-4 text-[11px] uppercase tracking-wider transition-colors duration-150",
                    filter === f.id ? "bg-crimson text-white shadow-sm" : "text-mute hover:text-ink",
                  )}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={shariahOnly}
            onClick={() => setShariahOnly((v) => !v)}
            className={cx(
              "num inline-flex min-h-[36px] cursor-pointer items-center gap-2 rounded-full border px-3 text-[11px] uppercase tracking-wider transition-colors duration-150",
              shariahOnly ? "border-up/50 bg-up/10 text-up" : "border-line text-mute hover:text-ink",
            )}
          >
            <span aria-hidden className={cx("relative h-4 w-7 rounded-full transition-colors duration-150", shariahOnly ? "bg-up" : "bg-line")}>
              <span className={cx("absolute top-0.5 h-3 w-3 rounded-full bg-white transition-all duration-150", shariahOnly ? "left-3.5" : "left-0.5")} />
            </span>
            Patuh Syariah sahaja
          </button>
        </div>
        <div className="flex gap-2 overflow-x-auto scroll-thin" role="toolbar" aria-label="Penapis tambahan">
          {FILTERS.map((f) => (
            <Pill key={f.id} active={filter === f.id} onClick={() => setFilter(f.id)} controls="stock-grid">
              {f.label}
            </Pill>
          ))}
        </div>
      </div>

      <p className="sr-only" aria-live="polite">
        {filtered.length} kaunter sepadan dengan penapis.
      </p>

      <motion.div
        id="stock-grid"
        className="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 sm:gap-5 sm:p-6 lg:grid-cols-3"
        variants={staggerContainer}
        initial="initial"
        animate="animate"
      >
        {visible.map((r, idx) => {
          const q = market.quotes[r.inst.symbol];
          return (
            <motion.div
              key={r.inst.symbol}
              variants={itemVariants}
              whileHover={{ y: -4 }}
              transition={{ type: "spring", stiffness: 380, damping: 30 }}
              className="glass glass-tile glass-bevel group flex flex-col overflow-hidden rounded-2xl focus-within:z-10"
            >
              <div className="relative border-b border-[var(--glass-hair)]">
                <span className="num pointer-events-none absolute right-2 top-2 z-10 rounded-full border border-[var(--glass-edge)] bg-[var(--glass-strong)] px-2 py-0.5 text-[9px] uppercase tracking-wider text-faint backdrop-blur">
                  {process.env.NEXT_PUBLIC_STATIC_DEMO === "1" ? "Yahoo · 90 hari" : "TradingView"}
                </span>
                <TVMini
                  tv={tvSymbol(r.inst)}
                  fallback={
                    <div className="pt-2">
                      <LWSpark candles={r.candles} label={`Carta 90 hari ${r.inst.short}`} />
                    </div>
                  }
                />
                {r.source === "ilustrasi" && (
                  <span className="num pointer-events-none absolute left-2 top-2 z-10 rounded-full border border-[var(--glass-edge)] bg-[var(--glass-strong)] px-2 py-0.5 text-[9px] uppercase tracking-wider text-faint backdrop-blur">
                    Data terhad
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={(e) => {
                  opener.current = e.currentTarget;
                  setSelected(r.inst.symbol);
                }}
                className="grid cursor-pointer grid-cols-[auto_1fr] gap-x-4 p-4 text-left transition-colors duration-150 hover:bg-[var(--glass-hair)]"
                aria-label={`Buka analisis teknikal, pelan dagangan & Syariah ${r.inst.short}`}
              >
                <span className="display row-span-3 text-[clamp(2.5rem,5vw,3.75rem)] text-crimson">{String(idx + 1).padStart(2, "0")}</span>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="num truncate text-[15px] font-bold text-ink">
                      {r.inst.short}
                      {r.inst.market === "MYX" && <span className="ml-1 font-normal text-faint">{r.inst.code}</span>}
                    </p>
                    <p className="truncate text-[12px] text-mute">{q?.name ?? r.inst.name}</p>
                  </div>
                  <ShariahTag status={r.inst.shariah} refText={shariahRef(r.inst)} />
                </div>
                <div className="mt-2 flex items-baseline justify-between gap-2">
                  <p className="num text-lg font-bold tabular-nums text-ink">
                    <span className="mr-1 text-[10px] font-normal text-faint">{r.inst.currency}</span>
                    {q ? price(q.price, r.inst.currency) : "—"}
                  </p>
                  {q && <Change value={q.changePct} className="text-[13px]" />}
                </div>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="num text-[10px] text-mute">RSI(14) {num(r.snap.rsi14, 1)}</span>
                  {q && <SourceBadge source={q.source} />}
                  {r.snap.setups
                    .filter((s) => s !== "SWING" && s !== "INTRADAY")
                    .map((s) => (
                      <span key={s} className="num rounded-full bg-crimson px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                        {s}
                      </span>
                    ))}
                </div>
              </button>
              {(() => {
                const pl = buildPlan(r.inst, r.snap, r.candles, q?.price ?? 0, planMode);
                if (!pl) return null;
                const cur = r.inst.currency;
                return (
                  <div className="mt-auto border-t border-[var(--glass-hair)]" aria-label={`Pelan dagangan ${PLAN_LABEL[planMode]} ${r.inst.short}`}>
                    <div className="flex items-center justify-between px-3 pt-2">
                      <span className="num text-[9px] font-bold uppercase tracking-wider text-crimson">Pelan · {PLAN_LABEL[planMode]}</span>
                      <span className="num text-[9px] uppercase tracking-wider text-faint">RRR 1:{pl.rrr.toFixed(1)}</span>
                    </div>
                    <dl className="grid grid-cols-3">
                      <div className="px-2 py-2 text-center">
                        <dt className="num text-[9px] uppercase tracking-wider text-mute">Masuk</dt>
                        <dd className="num text-[12.5px] font-bold tabular-nums text-ink">{price(pl.entry, cur)}</dd>
                      </div>
                      <div className="border-x border-[var(--glass-hair)] px-2 py-2 text-center">
                        <dt className="num text-[9px] uppercase tracking-wider text-mute">Cut Loss</dt>
                        <dd className="num text-[12.5px] font-bold tabular-nums text-down">{price(pl.stop, cur)}</dd>
                      </div>
                      <div className="px-2 py-2 text-center">
                        <dt className="num text-[9px] uppercase tracking-wider text-mute">TP1</dt>
                        <dd className="num text-[12.5px] font-bold tabular-nums text-up">{price(pl.tp1, cur)}</dd>
                      </div>
                    </dl>
                  </div>
                );
              })()}
            </motion.div>
          );
        })}
        {!filtered.length && (
          <p className="col-span-full px-8 py-16 text-center text-mute">
            {loading ? "Memuat data carta…" : "Tiada kaunter memenuhi penapis ini buat masa ini. Cuba penapis lain."}
          </p>
        )}
      </motion.div>

      {filtered.length > 12 && (
        <div className="flex justify-center border-b border-hair py-4">
          <Btn variant="ghost" onClick={() => setShowAll((s) => !s)}>
            {showAll ? "Papar 12 sahaja" : `Papar semua ${filtered.length} kaunter`}
          </Btn>
        </div>
      )}

      <Marquee />

      <StockDrawer
        row={sel}
        onClose={() => {
          setSelected(null);
          opener.current?.focus();
        }}
      />
    </section>
  );
}

function Marquee() {
  const { market } = useApp();
  const [paused, setPaused] = useState(false);
  const items = [...BURSA, ...US];
  const strip = (
    <ul className="flex shrink-0 items-center" aria-hidden>
      {items.map((i) => {
        const q = market.quotes[i.symbol];
        return (
          <li key={i.symbol} className="num flex items-center gap-2 whitespace-nowrap border-r border-hair px-5 text-[12px]">
            <span className="font-bold text-ink">{i.short}</span>
            <span className="tabular-nums text-mute">{q ? price(q.price, i.currency) : "—"}</span>
            {q && <Change value={q.changePct} />}
          </li>
        );
      })}
    </ul>
  );
  return (
    <div className={cx("marquee-wrap flex items-stretch border-b border-hair bg-panel/60", paused && "marquee-paused")}>
      <button
        type="button"
        onClick={() => setPaused((p) => !p)}
        aria-pressed={paused}
        aria-label={paused ? "Mainkan pita ticker" : "Jeda pita ticker"}
        className="flex min-w-[48px] cursor-pointer items-center justify-center border-r border-hair bg-crimson text-white"
      >
        {paused ? <Play aria-hidden className="h-4 w-4" /> : <Pause aria-hidden className="h-4 w-4" />}
      </button>
      <div className="relative flex-1 overflow-hidden py-3">
        <div className="marquee-track flex w-max">
          {strip}
          {strip}
        </div>
      </div>
    </div>
  );
}

function StockDrawer({ row, onClose }: { row: Row | null; onClose: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const { market, setStudioSymbol, sendToPlan, sendToFib, navigate } = useApp();
  const [planMode, setPlanMode] = useState<PlanMode>("SWING");

  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (row && !d.open) d.showModal();
    if (!row && d.open) d.close();
  }, [row]);

  // Default to the plan style that best fits the counter's active setups.
  useEffect(() => {
    if (row?.snap) setPlanMode(defaultMode(row.snap));
  }, [row]);

  const inst = row?.inst;
  const q = inst ? market.quotes[inst.symbol] : undefined;
  const s = row?.snap;
  const cur = inst?.currency ?? "MYR";
  const mkt = inst?.market === "US" ? "US" : "MYX";
  const p = q?.price ?? 0;

  const pl = row && inst && s ? buildPlan(inst, s, row.candles, p, planMode) : null;
  const close = () => onClose();

  return (
    <dialog
      ref={ref}
      onClose={close}
      onClick={(e) => {
        if (e.target === ref.current) ref.current?.close();
      }}
      aria-labelledby="drawer-title"
      className="drawer glass-strong m-0 ml-auto h-dvh max-h-dvh w-full max-w-[560px] p-0"
    >
      {row && inst && s && (
        <div className="flex h-full flex-col">
          <div className="flex items-start justify-between border-b border-hair p-5">
            <div>
              <p className="num text-[10px] uppercase tracking-wider text-mute">
                Laci Teknikal & Syariah · {inst.market === "MYX" ? `Bursa ${inst.code}.KL` : "NYSE / NASDAQ"}
              </p>
              <h3 id="drawer-title" className="display mt-2 text-5xl text-ink">
                {inst.short}
              </h3>
              <p className="text-sm text-mute">{q?.name ?? inst.name}</p>
            </div>
            <button
              type="button"
              onClick={() => ref.current?.close()}
              className="grid h-11 w-11 cursor-pointer place-items-center rounded-[2px] border border-line text-ink hover:border-ink"
              aria-label="Tutup laci"
            >
              <X aria-hidden className="h-5 w-5" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto scroll-thin">
            <div className="flex items-baseline justify-between border-b border-hair px-5 py-4">
              <p className="num text-3xl font-bold tabular-nums text-ink">
                <span className="mr-1 text-sm font-normal text-faint">{cur}</span>
                {q ? price(q.price, cur) : "—"}
              </p>
              <div className="flex items-center gap-2">
                {q && <Change value={q.changePct} className="text-base" />}
                {q && <SourceBadge source={q.source} />}
              </div>
            </div>
            <div className="border-b border-hair">
              <div className="flex items-center justify-between px-5 pb-2 pt-4">
                <p className="num text-[10px] uppercase tracking-wider text-mute">
                  Carta langsung · {pl?.interval === "60" ? "1 jam" : pl?.interval === "W" ? "mingguan" : "harian"}
                </p>
                <span className="num text-[10px] uppercase tracking-wider text-faint">TradingView · data Yahoo</span>
              </div>
              <TVChart
                tv={tvSymbol(inst)}
                interval={pl?.interval ?? "D"}
                studies={["ema", "rsi", "volume"]}
                minHeight={360}
                allowSymbolChange={false}
                fallback={
                  <div className="px-2 pb-3">
                    <LWChart
                      candles={row.candles}
                      height={360}
                      label={`Carta harian ${inst.short} dengan pelan ${pl ? PLAN_LABEL[pl.mode] : ""}`}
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
                    {row.source === "ilustrasi" && <p className="mt-2 text-[11px] text-faint">Carta ilustrasi — sejarah harga sebenar tidak dapat dimuat. Paras di bawah adalah anggaran.</p>}
                  </div>
                }
              />
            </div>

            {pl && (
              <div className="border-b border-hair p-5">
                <div className="flex items-center justify-between gap-2">
                  <p className="num text-[10px] uppercase tracking-wider text-crimson">Pelan Dagangan</p>
                  <span className="num rounded-full border border-crimson/40 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-crimson">RRR 1:{pl.rrr.toFixed(1)}</span>
                </div>
                <div className="mt-2 flex items-center gap-1 rounded-full border border-line p-0.5" role="group" aria-label="Gaya pelan dagangan">
                  {PLAN_MODES.map((m) => (
                    <button
                      key={m}
                      type="button"
                      aria-pressed={planMode === m}
                      onClick={() => setPlanMode(m)}
                      className={cx(
                        "num min-h-[32px] flex-1 cursor-pointer rounded-full px-2 text-[11px] uppercase tracking-wider transition-colors duration-150",
                        planMode === m ? "bg-crimson text-white" : "text-mute hover:text-ink",
                      )}
                    >
                      {PLAN_LABEL[m]}
                    </button>
                  ))}
                </div>
                <p className="num mt-2 text-[11px] text-mute">Tempoh pegang: <span className="text-ink">{pl.hold}</span></p>
                <div className="mt-3 overflow-hidden rounded-xl border border-[var(--glass-hair)]">
                  <div className="grid grid-cols-2">
                    <div className="border-b border-r border-[var(--glass-hair)] p-3">
                      <p className="num text-[10px] uppercase tracking-wider text-mute">Harga Masuk</p>
                      <p className="num mt-0.5 text-lg font-bold tabular-nums text-ink">{price(pl.entry, cur)}</p>
                    </div>
                    <div className="border-b border-[var(--glass-hair)] p-3">
                      <p className="num text-[10px] uppercase tracking-wider text-mute">Cut Loss</p>
                      <p className="num mt-0.5 text-lg font-bold tabular-nums text-down">{price(pl.stop, cur)}</p>
                      <p className="num text-[10px] text-faint">Risiko {price(pl.risk, cur)}/unit</p>
                    </div>
                  </div>
                  <dl className="grid grid-cols-3">
                    {([["TP1", pl.tp1], ["TP2", pl.tp2], ["TP3", pl.tp3]] as [string, number][]).map(([k, v], i) => {
                      const rMult = (v - pl.entry) / (pl.entry - pl.stop || 1);
                      return (
                        <div key={k} className={cx("p-3", i < 2 && "border-r border-[var(--glass-hair)]")}>
                          <dt className="num text-[10px] uppercase tracking-wider text-mute">
                            {k} · {rMult.toFixed(1)}R
                          </dt>
                          <dd className="num mt-0.5 text-base font-bold tabular-nums text-up">{price(v, cur)}</dd>
                        </div>
                      );
                    })}
                  </dl>
                </div>
                <p className="mt-2 text-[11px] leading-relaxed text-faint">{pl.note} Edit penuh (lot, caj, modal) di Studio.</p>
              </div>
            )}

            <dl className="grid grid-cols-2 border-b border-hair">
              {[
                ["Resistance (20H)", price(s.resistance, cur), "down"],
                ["Support (20H)", price(s.support, cur), "up"],
                ["EMA25", s.ema25 ? price(s.ema25, cur) : "—", "crimson"],
                ["EMA50", s.ema50 ? price(s.ema50, cur) : "—", undefined],
                ["MA200", s.ma200 ? price(s.ma200, cur) : "—", undefined],
                ["RSI(14) Harian", num(s.rsi14, 1), undefined],
                ["RSI(14) Mingguan", num(s.rsiWeekly, 1), s.rsiWeekly && s.rsiWeekly >= 60 && s.rsiWeekly <= 80 ? "up" : undefined],
                ["Nisbah Volum", s.volRatio ? `${s.volRatio.toFixed(2)}x` : "—", (s.volRatio ?? 0) >= 1.5 ? "up" : undefined],
              ].map(([k, v, tone], i) => (
                <div key={k} className={cx("border-b border-hair px-5 py-3", i % 2 === 0 && "border-r")}>
                  <dt className="num text-[10px] uppercase tracking-wider text-mute">{k}</dt>
                  <dd className={cx("num mt-1 text-base tabular-nums", tone === "up" && "text-up", tone === "down" && "text-down", tone === "crimson" && "text-crimson", !tone && "text-ink")}>
                    {v}
                  </dd>
                </div>
              ))}
            </dl>

            <div className="border-b border-hair p-5">
              <p className="num text-[10px] uppercase tracking-wider text-mute">Setup automatik</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {s.setups.length ? (
                  s.setups.map((t) => (
                    <span key={t} className="num rounded-[2px] bg-crimson px-2 py-1 text-[10px] font-bold uppercase text-white">
                      {t}
                    </span>
                  ))
                ) : (
                  <span className="text-sm text-mute">Tiada setup aktif — kekal dalam watchlist.</span>
                )}
              </div>
            </div>

            <div className="border-b border-hair p-5">
              <p className="num text-[10px] uppercase tracking-wider text-mute">Saringan Syariah</p>
              <div className="mt-2 flex items-center gap-2">
                <ShariahTag status={inst.shariah} />
                <span className="num text-[11px] text-mute">Rujukan: {shariahRef(inst)}</span>
              </div>
              <p className="mt-3 text-[13px] leading-relaxed text-mute">
                {inst.market === "MYX"
                  ? "Senarai SC Malaysia dikemas kini dua kali setahun (Mei & November). Penanda aras: tunai konvensional dan hutang berfaedah masing-masing < 33% daripada jumlah aset, serta had sumbangan aktiviti tidak patuh."
                  : "Piawaian AAOIFI melalui Zoya / Musaffa: hutang berfaedah dan sekuriti berfaedah < 30% daripada nilai pasaran, pendapatan tidak patuh < 5%."}{" "}
                Status di sini adalah indikatif — sahkan pada sumber rasmi sebelum membeli.
              </p>
            </div>

            <div className="p-5">
              <p className="num text-[10px] uppercase tracking-wider text-mute">Penilaian teknikal · pelbagai tempoh</p>
              <p className="mb-3 mt-1 text-[12px] text-mute">Ringkasan isyarat Beli / Jual / Neutral agregat daripada osilator & purata bergerak. Panduan konteks, bukan nasihat.</p>
              <TVTechnical tv={tvSymbol(inst)} interval="1D" minHeight={380} fallback={q ? <TechGauge price={q.price} snap={row.snap} /> : undefined} />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-2 border-t border-hair p-4 sm:grid-cols-3">
            <Btn
              variant="ghost"
              onClick={() => {
                setStudioSymbol(inst.symbol);
                ref.current?.close();
                navigate("terminal");
              }}
            >
              <CandlestickChart aria-hidden className="h-4 w-4" /> Buka di Studio Carta
            </Btn>
            <Btn
              onClick={() => {
                if (pl) sendToPlan({ code: inst.short, market: mkt, entry: pl.entry, stop: pl.stop, tp1: pl.tp1, tp2: pl.tp2, tp3: pl.tp3 });
                ref.current?.close();
                navigate("terminal", { scrollTo: "terminal-plan" });
              }}
            >
              Hantar ke Trading Plan <ArrowRight aria-hidden className="h-4 w-4" />
            </Btn>
            <Btn
              variant="ghost"
              onClick={() => {
                const last = row.candles.slice(-60);
                sendToFib({ low: Math.min(...last.map((c) => c.l)), high: Math.max(...last.map((c) => c.h)) });
                ref.current?.close();
                navigate("fibonacci");
              }}
            >
              <Ruler aria-hidden className="h-4 w-4" /> Kira Fibonacci <ArrowRight aria-hidden className="h-4 w-4" />
            </Btn>
          </div>
        </div>
      )}
    </dialog>
  );
}
