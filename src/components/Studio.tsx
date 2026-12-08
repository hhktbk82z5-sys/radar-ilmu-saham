"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, Download, Plus, Trash2, Upload } from "lucide-react";
import { BY_SYMBOL, STOCKS } from "@/data/universe";
import { useCandles, withLivePrice } from "@/hooks/useCandles";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import type { Candle, Timeframe } from "@/lib/types";
import { DEFAULT_MYX, DEFAULT_US, computePlan, type CalcMarket, type CostConfig } from "@/utils/bursaCalculator";
import { parseCandleCSV } from "@/utils/candles";
import { fibLevels, fibPlan, type FibTrend } from "@/utils/fibonacciMath";
import { money, num, pct, price } from "@/utils/format";
import { tvSymbol } from "@/data/universe";
import { useApp } from "./AppProvider";
import type { StudioOverlays } from "./charts";
import { LWChart } from "./LWChart";
import { TVChart, type TVStudy } from "./TradingView";
import { Btn, Field, NumInput, Pill, SectionHead, Stat, cx } from "./ui";

const TFS: { id: Timeframe; label: string; tv: string }[] = [
  { id: "15m", label: "15 minit", tv: "15" },
  { id: "1h", label: "1 jam", tv: "60" },
  { id: "4h", label: "4 jam", tv: "240" },
  { id: "1d", label: "Harian", tv: "D" },
  { id: "1wk", label: "Mingguan", tv: "W" },
];

/** Map the Studio overlay toggles to TradingView study ids. */
function tvStudies(o: StudioOverlays): TVStudy[] {
  const s: TVStudy[] = [];
  if (o.ema25 || o.ema50) s.push("ema");
  if (o.volume) s.push("volume");
  return s;
}

/** Terminal & Plan view: chart studio + risk calculator (trading plan) + journal. */
export function TerminalView() {
  return (
    <section id="terminal" aria-labelledby="studio-title" className="border-b border-hair">
      <SectionHead
        id="studio-title"
        index="04"
        kicker="Execution & Risk Studio"
        title={
          <>
            Bukan sekadar analisis.
            <br />
            Pelan yang terkawal.
          </>
        }
      />
      <ChartStudio />
      <div className="grid grid-cols-1 xl:grid-cols-2">
        <Calculator />
        <JournalColumn />
      </div>
    </section>
  );
}

/** Fibonacci view: focused retracement & extension planner. */
export function FibonacciView() {
  return (
    <section aria-labelledby="fib-title" className="border-b border-hair">
      <SectionHead
        id="fib-title"
        index="04b"
        kicker="Fibonacci Planner"
        title={
          <>
            Retracement &
            <br />
            extension interaktif.
          </>
        }
      />
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,460px)_1fr]">
        <FibPlanner />
        <div className="border-t border-hair lg:border-l lg:border-t-0">
          <div className="border-b border-hair px-4 py-4 sm:px-6">
            <p className="num text-[10px] uppercase tracking-wider text-crimson">Carta Rujukan</p>
            <h3 className="display mt-1 text-2xl text-ink">Sahkan swing pada carta</h3>
            <p className="mt-1 text-[12px] text-mute">Guna carta untuk pilih Swing Low & Swing High sebenar sebelum mengira paras.</p>
          </div>
          <ChartStudio />
        </div>
      </div>
    </section>
  );
}

/* ── Studio Carta & Timeframe ───────────────────────────────────── */
export function ChartStudio() {
  const { studioSymbol, setStudioSymbol, studioTf, setStudioTf, market } = useApp();
  const [overlays, setOverlays] = useState<StudioOverlays>({ ema25: true, ema50: true, volume: true, fvg: false, fib: false });
  const [custom, setCustom] = useState<{ name: string; candles: Candle[] } | null>(null);
  const [csvError, setCsvError] = useState<string | null>(null);
  const symbols = useMemo(() => [studioSymbol], [studioSymbol]);
  const { data, loading } = useCandles(symbols, studioTf);
  const inst = BY_SYMBOL[studioSymbol];
  const series = data[studioSymbol];
  const candles = custom?.candles ?? (series ? withLivePrice(series, market.quotes[studioSymbol]?.price) : []);
  const q = market.quotes[studioSymbol];
  const intraday = studioTf === "15m" || studioTf === "1h" || studioTf === "4h";

  const onFile = async (f: File | undefined) => {
    if (!f) return;
    if (f.size > 5_000_000) {
      setCsvError("Fail melebihi 5MB.");
      return;
    }
    const { candles: cs, error } = parseCandleCSV(await f.text());
    if (error) {
      setCsvError(error);
      return;
    }
    setCsvError(null);
    setCustom({ name: f.name, candles: cs });
  };

  return (
    <div className="border-b border-hair">
      <div className="grid grid-cols-1 border-b border-hair lg:grid-cols-[auto_1fr_auto]">
        <div className="flex items-center gap-3 border-b border-hair px-4 py-3 sm:px-8 lg:border-b-0 lg:border-r">
          <label htmlFor="studio-ticker" className="num text-[10px] uppercase tracking-wider text-mute">
            Studio Carta
          </label>
          <select
            id="studio-ticker"
            className="field !w-auto"
            value={custom ? "__csv" : studioSymbol}
            onChange={(e) => {
              if (e.target.value === "__csv") return;
              setCustom(null);
              setStudioSymbol(e.target.value);
            }}
          >
            {custom && <option value="__csv">CSV: {custom.name}</option>}
            <optgroup label="Bursa Malaysia">
              {STOCKS.filter((s) => s.market === "MYX").map((s) => (
                <option key={s.symbol} value={s.symbol}>
                  {s.short} ({s.code})
                </option>
              ))}
            </optgroup>
            <optgroup label="US Stocks">
              {STOCKS.filter((s) => s.market === "US").map((s) => (
                <option key={s.symbol} value={s.symbol}>
                  {s.short}
                </option>
              ))}
            </optgroup>
          </select>
        </div>
        <div className="flex flex-wrap items-center gap-2 border-b border-hair px-4 py-3 sm:px-8 lg:border-b-0" role="group" aria-label="Timeframe">
          {TFS.map((t) => (
            <Pill key={t.id} active={studioTf === t.id} onClick={() => setStudioTf(t.id)}>
              {t.label}
            </Pill>
          ))}
          <span className="mx-1 hidden h-6 w-px bg-hair sm:block" aria-hidden />
          {(
            [
              ["ema25", "EMA25"],
              ["ema50", "EMA50"],
              ["volume", "Volum"],
              ["fvg", "Fair Value Gap"],
              ["fib", "Fibonacci"],
            ] as [keyof StudioOverlays, string][]
          ).map(([k, l]) => (
            <Pill key={k} active={overlays[k]} onClick={() => setOverlays((o) => ({ ...o, [k]: !o[k] }))}>
              {l}
            </Pill>
          ))}
        </div>
        <div className="flex items-center gap-2 px-4 py-3 sm:px-8 lg:border-l lg:border-hair">
          <label className="num inline-flex min-h-[40px] cursor-pointer items-center gap-2 rounded-[2px] border border-line px-3 text-[11px] uppercase tracking-wider text-ink hover:border-ink focus-within:outline focus-within:outline-2 focus-within:outline-crimson">
            <Upload aria-hidden className="h-4 w-4" /> Muat naik CSV
            <input type="file" accept=".csv,text/csv" className="sr-only" onChange={(e) => onFile(e.target.files?.[0])} />
          </label>
        </div>
      </div>
      {csvError && (
        <p role="alert" className="border-b border-hair px-4 py-2 text-[13px] text-down sm:px-8">
          {csvError}
        </p>
      )}
      <div className="flex flex-wrap items-baseline gap-x-6 gap-y-1 px-4 pt-4 sm:px-8">
        <p className="display text-3xl text-ink">{custom ? custom.name : inst?.short}</p>
        {!custom && q && (
          <p className="num text-lg tabular-nums text-ink">
            {inst.currency} {price(q.price, inst.currency)} <span className={q.changePct >= 0 ? "text-up" : "text-down"}>{pct(q.changePct)}</span>
          </p>
        )}
        <p className="num text-[11px] uppercase tracking-wider text-faint">
          {custom ? `${custom.candles.length} lilin dari CSV` : series?.source === "yahoo" ? "Sejarah: Yahoo Finance (langsung)" : series?.source === "snapshot" ? "Sejarah sebenar: Yahoo Finance" : loading ? "Memuat…" : "Carta ilustrasi (suapan sejarah tidak tersedia)"}
        </p>
      </div>
      <div className="px-2 pb-4 pt-2 sm:px-6">
        {custom ? (
          candles.length > 2 ? (
            <LWChart candles={candles} overlays={overlays} intraday={intraday} height={480} label={`Carta ${custom.name} ${studioTf}`} />
          ) : (
            <p className="p-8 text-mute">Tiada data.</p>
          )
        ) : inst ? (
          <TVChart
            tv={tvSymbol(inst)}
            interval={TFS.find((t) => t.id === studioTf)?.tv ?? "D"}
            studies={tvStudies(overlays)}
            minHeight={460}
            fallback={
              candles.length > 2 ? (
                <LWChart candles={candles} overlays={overlays} intraday={intraday} height={480} label={`Carta ${inst.short} ${studioTf}`} />
              ) : (
                <p className="p-8 text-mute">Tiada data.</p>
              )
            }
          />
        ) : (
          <p className="p-8 text-mute">Tiada data.</p>
        )}
      </div>
      <p className="px-4 pb-4 text-[11px] text-faint sm:px-8">
        Carta dikuasakan TradingView (widget langsung, atau TradingView Lightweight Charts™ dengan data sebenar Yahoo Finance). EMA25, EMA50, Volum, Fair Value Gap dan Fibonacci boleh ditogol. Format CSV: lajur date, open, high, low, close, volume (pemisah koma atau titik koma).
      </p>
    </div>
  );
}

/* ── Kalkulator Bursa & US ──────────────────────────────────────── */
interface CalcState {
  code: string;
  market: CalcMarket;
  capital: number;
  riskPct: number;
  entry: number;
  stop: number;
  tp1: number;
  tp2: number;
  tp3: number;
  allocationPct: number;
  slippageTicks: number;
  cfg: CostConfig;
}

const INITIAL: CalcState = {
  code: "TENAGA",
  market: "MYX",
  capital: 10000,
  riskPct: 1,
  entry: 1.0,
  stop: 0.95,
  tp1: 1.1,
  tp2: 1.15,
  tp3: 1.25,
  allocationPct: 50,
  slippageTicks: 0,
  cfg: DEFAULT_MYX,
};

export function Calculator() {
  const { plan: prefill } = useApp();
  const [s, setS] = useLocalStorage<CalcState>("ris-kalkulator", INITIAL);
  const set = <K extends keyof CalcState>(k: K, v: CalcState[K]) => setS((p) => ({ ...p, [k]: v }));
  const setCfg = <K extends keyof CostConfig>(k: K, v: CostConfig[K]) => setS((p) => ({ ...p, cfg: { ...p.cfg, [k]: v } }));

  useEffect(() => {
    if (!prefill) return;
    setS((p) => {
      const market = prefill.market ?? p.market;
      return {
        ...p,
        code: prefill.code ?? p.code,
        market,
        cfg: market !== p.market ? (market === "US" ? DEFAULT_US : DEFAULT_MYX) : p.cfg,
        entry: prefill.entry ?? p.entry,
        stop: prefill.stop ?? p.stop,
        tp1: prefill.tp1 ?? p.tp1,
        tp2: prefill.tp2 ?? p.tp2,
        tp3: prefill.tp3 ?? p.tp3,
      };
    });
  }, [prefill, setS]);

  const out = useMemo(() => computePlan({ ...s, cfg: { ...s.cfg, market: s.market } }), [s]);
  const cur = s.market === "MYX" ? "MYR" : "USD";
  const unit = s.market === "MYX" ? "RM" : "USD";

  return (
    <div id="terminal-plan" className="border-b border-hair xl:border-b-0 xl:border-r">
      <div className="border-b border-hair px-4 py-4 sm:px-6">
        <p className="num text-[10px] uppercase tracking-wider text-crimson">Kolum 01</p>
        <h3 className="display mt-1 text-2xl text-ink">Kalkulator Bursa & US</h3>
        <p className="mt-1 text-[12px] text-mute">Kos kontrak, position sizing & titik pulang modal</p>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:p-6">
        <Field label="Kod Kaunter" id="c-code">
          <input id="c-code" className="field" value={s.code} onChange={(e) => set("code", e.target.value.toUpperCase())} />
        </Field>
        <Field label="Pasaran" id="c-mkt">
          <select
            id="c-mkt"
            className="field"
            value={s.market}
            onChange={(e) => {
              const m = e.target.value as CalcMarket;
              setS((p) => ({ ...p, market: m, cfg: m === "US" ? DEFAULT_US : DEFAULT_MYX }));
            }}
          >
            <option value="MYX">Bursa Malaysia MYR</option>
            <option value="US">US Stock USD</option>
          </select>
        </Field>
        <Field label={`Modal ${unit}`} id="c-cap">
          <NumInput id="c-cap" value={s.capital} onChange={(v) => set("capital", v)} min={0} />
        </Field>
        <Field label="Risiko Modal %" id="c-risk">
          <NumInput id="c-risk" value={s.riskPct} onChange={(v) => set("riskPct", v)} step="0.1" min={0} />
        </Field>
        <Field label="Harga Masuk" id="c-entry">
          <NumInput id="c-entry" value={s.entry} onChange={(v) => set("entry", v)} step="0.005" />
        </Field>
        <Field label="Cut Loss" id="c-stop">
          <NumInput id="c-stop" value={s.stop} onChange={(v) => set("stop", v)} step="0.005" />
        </Field>
        <Field label="TP1" id="c-tp1">
          <NumInput id="c-tp1" value={s.tp1} onChange={(v) => set("tp1", v)} step="0.005" />
        </Field>
        <Field label="TP2" id="c-tp2">
          <NumInput id="c-tp2" value={s.tp2} onChange={(v) => set("tp2", v)} step="0.005" />
        </Field>
        <Field label="TP3" id="c-tp3">
          <NumInput id="c-tp3" value={s.tp3} onChange={(v) => set("tp3", v)} step="0.005" />
        </Field>
        <Field label="Had Peruntukan %" id="c-alloc">
          <NumInput id="c-alloc" value={s.allocationPct} onChange={(v) => set("allocationPct", v)} min={0} />
        </Field>
        <details className="col-span-2 rounded-[2px] border border-line">
          <summary className="num flex min-h-[44px] cursor-pointer items-center justify-between px-3 text-[11px] uppercase tracking-wider text-ink">
            Caj & Gelinciran <span aria-hidden>+</span>
          </summary>
          <div className="grid grid-cols-2 gap-3 border-t border-hair p-3">
            <Field label="Brokeraj %" id="c-brk" hint="0.05%–0.08%">
              <NumInput id="c-brk" value={s.cfg.brokeragePct} onChange={(v) => setCfg("brokeragePct", v)} step="0.01" />
            </Field>
            <Field label={`Min Brokeraj ${unit}`} id="c-minb">
              <NumInput id="c-minb" value={s.cfg.minBrokerage} onChange={(v) => setCfg("minBrokerage", v)} />
            </Field>
            <Field label="SST %" id="c-sst">
              <NumInput id="c-sst" value={s.cfg.sstPct} onChange={(v) => setCfg("sstPct", v)} />
            </Field>
            <Field label="Clearing Fee %" id="c-clr">
              <NumInput id="c-clr" value={s.cfg.clearingPct} onChange={(v) => setCfg("clearingPct", v)} step="0.01" />
            </Field>
            <Field label="Stamp Duty /RM1,000" id="c-stamp">
              <NumInput id="c-stamp" value={s.cfg.stampPer1000} onChange={(v) => setCfg("stampPer1000", v)} step="0.5" />
            </Field>
            <Field label="Gelinciran Tick" id="c-slip">
              <NumInput id="c-slip" value={s.slippageTicks} onChange={(v) => set("slippageTicks", v)} min={0} step="1" />
            </Field>
          </div>
        </details>
      </div>

      <div className="border-t border-hair p-4 sm:p-6" aria-live="polite">
        {!out.valid ? (
          <p className="text-[13px] text-down">{out.error}</p>
        ) : (
          <>
            <div className="grid grid-cols-2 gap-x-4">
              <Stat big label={s.market === "MYX" ? "Bilangan Lot" : "Bilangan Share"} value={s.market === "MYX" ? `${num(out.lots)} lot` : `${num(out.units)} share`} tone="crimson" />
              <Stat big label="Modal Diperlukan" value={money(out.capitalRequired, cur)} />
              <Stat label="Unit" value={num(out.units)} />
              <Stat label="Dihadkan oleh" value={out.limitedBy} />
              <Stat label="Titik Pulang Modal" value={money(out.breakeven, cur, s.market === "MYX" ? 3 : 2)} tone="up" />
              <Stat label="Risiko Maksimum" value={`${money(out.maxRisk, cur)} / bajet ${money(out.riskBudget, cur)}`} tone="down" />
              <Stat label="Caj Belian" value={money(out.buyCosts.total, cur)} />
              <Stat label="Harga Masuk Efektif" value={money(out.effEntry, cur, 3)} />
            </div>
            <table className="mt-4 w-full text-left">
              <caption className="num mb-1 text-left text-[10px] uppercase tracking-wider text-mute">Risk-to-Reward Ratio (RRR) bersih caj</caption>
              <thead>
                <tr className="num border-b border-hair text-[10px] uppercase text-faint">
                  <th scope="col" className="py-1 font-normal">Sasaran</th>
                  <th scope="col" className="py-1 text-right font-normal">Harga</th>
                  <th scope="col" className="py-1 text-right font-normal">Untung bersih</th>
                  <th scope="col" className="py-1 text-right font-normal">RRR</th>
                </tr>
              </thead>
              <tbody>
                {out.targets.map((t) => (
                  <tr key={t.label} className="num border-b border-hair text-[13px] tabular-nums">
                    <th scope="row" className="py-1.5 font-normal text-ink">{t.label}</th>
                    <td className="py-1.5 text-right text-ink">{price(t.price, cur)}</td>
                    <td className={cx("py-1.5 text-right", t.netProfit >= 0 ? "text-up" : "text-down")}>{money(t.netProfit, cur)}</td>
                    <td className={cx("py-1.5 text-right font-bold", t.rrr < 1.5 ? "text-down" : "text-up")}>1:{t.rrr.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {out.rrrWarning && (
              <p role="alert" className="mt-3 rounded-[2px] border border-down px-3 py-2 text-[13px] font-semibold text-down">
                Amaran: RRR TP1 di bawah 1:1.5 selepas caj. Pertimbangkan sasaran lebih jauh atau cut loss lebih rapat.
              </p>
            )}
          </>
        )}
      </div>
    </div>
  );
}

/* ── Fibonacci Planner ──────────────────────────────────────────── */
export function FibPlanner() {
  const { fib, sendToPlan, navigate } = useApp();
  const [low, setLow] = useState(1.0);
  const [high, setHigh] = useState(2.0);
  const [trend, setTrend] = useState<FibTrend>("up");

  useEffect(() => {
    if (!fib) return;
    setLow(+fib.low.toFixed(4));
    setHigh(+fib.high.toFixed(4));
    setTrend("up");
  }, [fib]);

  const valid = Number.isFinite(low) && Number.isFinite(high) && high > low && low > 0;
  const levels = valid ? fibLevels(low, high, trend) : [];
  const W = 400;
  const H = 360;
  const prices = levels.map((l) => l.price);
  const min = Math.min(...prices, low);
  const max = Math.max(...prices, high);
  const y = (p: number) => 16 + ((max - p) / (max - min || 1)) * (H - 32);
  const dp = high < 10 ? 3 : 2;
  const zone = levels.filter((l) => l.golden);

  return (
    <div id="fibonacci" className="border-b border-hair xl:border-b-0 xl:border-r">
      <div className="border-b border-hair px-4 py-4 sm:px-6">
        <p className="num text-[10px] uppercase tracking-wider text-crimson">Kolum 02</p>
        <h3 className="display mt-1 text-2xl text-ink">Fibonacci Planner</h3>
        <p className="mt-1 text-[12px] text-mute">Retracement & extension interaktif</p>
      </div>
      <div className="grid grid-cols-2 gap-3 p-4 sm:p-6">
        <Field label="Swing Low" id="f-low">
          <NumInput id="f-low" value={low} onChange={setLow} step="0.005" />
        </Field>
        <Field label="Swing High" id="f-high">
          <NumInput id="f-high" value={high} onChange={setHigh} step="0.005" />
        </Field>
        <div className="col-span-2 flex gap-2" role="group" aria-label="Arah trend">
          <Pill active={trend === "up"} onClick={() => setTrend("up")}>
            Uptrend Pullback
          </Pill>
          <Pill active={trend === "down"} onClick={() => setTrend("down")}>
            Downtrend Bounce
          </Pill>
        </div>
      </div>
      {valid ? (
        <>
          <div className="px-4 sm:px-6">
            <svg viewBox={`0 0 ${W} ${H}`} className="block h-auto w-full rounded-[2px] border border-line bg-canvas" role="img" aria-label={`Paras Fibonacci dari ${low} ke ${high}`}>
              {zone.length > 1 && (
                <rect x={0} y={y(Math.max(...zone.map((z) => z.price)))} width={W} height={Math.abs(y(zone[0].price) - y(zone[zone.length - 1].price))} fill="var(--up)" opacity={0.15} />
              )}
              {levels.map((l) => {
                const isGold = l.ratio === 0.618;
                const color = l.kind === "extension" ? "#e0574a" : l.golden ? "var(--up)" : "var(--mute)";
                return (
                  <g key={l.kind + l.ratio}>
                    <line x1={0} x2={W} y1={y(l.price)} y2={y(l.price)} stroke={color} strokeWidth={isGold ? 2 : 1} strokeDasharray={l.kind === "extension" ? "6 4" : undefined} />
                    <text x={6} y={y(l.price) - 4} fontSize={11} fill={color} fontFamily="var(--font-mono)">
                      {l.kind === "extension" ? "EXT " : ""}
                      {l.label}
                    </text>
                    <text x={W - 6} y={y(l.price) - 4} textAnchor="end" fontSize={11} fill={color} fontFamily="var(--font-mono)">
                      {l.price.toFixed(dp)}
                    </text>
                  </g>
                );
              })}
              <polyline
                points={trend === "up" ? `40,${y(low)} 180,${y(high)} 260,${y(levels[4].price)}` : `40,${y(high)} 180,${y(low)} 260,${y(levels[4].price)}`}
                fill="none"
                stroke="var(--ink)"
                strokeWidth={2}
              />
            </svg>
          </div>
          <div className="p-4 sm:p-6">
            <ul className="mb-4 grid grid-cols-2 gap-x-4">
              {levels.map((l) => (
                <li key={l.kind + l.ratio} className={cx("num flex justify-between border-b border-hair py-1 text-[12px] tabular-nums", l.golden ? "text-up" : l.kind === "extension" ? "text-crimson" : "text-ink")}>
                  <span>
                    {l.kind === "extension" ? "Ext " : ""}
                    {(l.ratio * 100).toFixed(1)}%
                  </span>
                  <span>{l.price.toFixed(dp)}</span>
                </li>
              ))}
            </ul>
            <Btn
              className="w-full"
              onClick={() => {
                const p = fibPlan(low, high, trend);
                sendToPlan({ entry: +p.entry.toFixed(4), stop: +Math.min(p.stop, p.entry * 0.999).toFixed(4), tp1: +p.tp1.toFixed(4), tp2: +p.tp2.toFixed(4), tp3: +p.tp3.toFixed(4) });
                navigate("terminal", { scrollTo: "terminal-plan" });
              }}
              disabled={trend === "down"}
            >
              Isi Paras Ini ke Kalkulator <ArrowRight aria-hidden className="h-4 w-4" />
            </Btn>
            {trend === "down" && <p className="mt-2 text-[12px] text-faint">Kalkulator merancang posisi beli sahaja — gunakan Uptrend Pullback untuk mengisi paras.</p>}
            <p className="mt-2 text-[12px] text-faint">Isian: Entry 61.8% · Cut loss 78.6% · TP1 127.2% · TP2 161.8% · TP3 200%.</p>
          </div>
        </>
      ) : (
        <p className="p-6 text-[13px] text-down">Swing High mesti lebih tinggi daripada Swing Low.</p>
      )}
    </div>
  );
}

/* ── Rule card + Jurnal Dagangan & Strategi Saya ────────────────── */
interface Trade {
  id: string;
  date: string;
  code: string;
  setup: string;
  entry: number;
  exit: number;
  units: number;
  note: string;
}

interface Sop {
  id: string;
  text: string;
  done: boolean;
}

const SOP_DEFAULT: Sop[] = [
  { id: "1", text: "01 Konteks: trend Daily menaik, harga > EMA50", done: false },
  { id: "2", text: "02 Pencetus: lilin tutup + volum ≥ 1.5x", done: false },
  { id: "3", text: "03 Pembatalan ditetapkan sebelum entry", done: false },
  { id: "4", text: "04 Saiz posisi ikut risiko 1%", done: false },
];

export function JournalColumn() {
  const [trades, setTrades] = useLocalStorage<Trade[]>("ris-jurnal", []);
  const [sop, setSop] = useLocalStorage<Sop[]>("ris-sop", SOP_DEFAULT);
  const [form, setForm] = useState({ code: "", setup: "Pullback EMA25", entry: NaN, exit: NaN, units: NaN, note: "" });
  const [sopText, setSopText] = useState("");
  const [err, setErr] = useState<string | null>(null);

  const stats = useMemo(() => {
    const pnl = trades.map((t) => (t.exit - t.entry) * t.units);
    const wins = pnl.filter((p) => p > 0).length;
    return { n: trades.length, wins, winRate: trades.length ? (wins / trades.length) * 100 : 0, net: pnl.reduce((a, b) => a + b, 0) };
  }, [trades]);

  const add = () => {
    if (!form.code || !(form.entry > 0) || !(form.exit > 0) || !(form.units > 0)) {
      setErr("Isi kod, harga masuk, harga keluar dan unit.");
      return;
    }
    setErr(null);
    setTrades((p) => [
      { id: crypto.randomUUID(), date: new Date().toISOString().slice(0, 10), code: form.code.toUpperCase(), setup: form.setup, entry: form.entry, exit: form.exit, units: form.units, note: form.note },
      ...p,
    ]);
    setForm((f) => ({ ...f, code: "", entry: NaN, exit: NaN, units: NaN, note: "" }));
  };

  const exportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const rows = [
      ["tarikh", "kaunter", "setup", "entry", "exit", "unit", "pnl_kasar", "nota"],
      ...trades.map((t) => [t.date, t.code, t.setup, t.entry, t.exit, t.units, ((t.exit - t.entry) * t.units).toFixed(2), t.note]),
    ];
    const blob = new Blob([rows.map((r) => r.map(esc).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `jurnal-dagangan-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  return (
    <div id="jurnal" className="flex flex-col">
      <figure className="bg-crimson p-6 text-white sm:p-8">
        <p className="num text-[10px] uppercase tracking-wider text-white/85">Kolum 03 · Peraturan Emas</p>
        <blockquote className="display mt-4 text-[clamp(1.75rem,3vw,2.5rem)] text-white">
          “Kawal risiko sebelum masuk posisi. Biar pelan, Fibonacci dan probabiliti bekerja untuk anda.”
        </blockquote>
      </figure>

      <div className="border-b border-hair px-4 py-4 sm:px-6">
        <h3 className="display text-2xl text-ink">Jurnal Dagangan & Nota Setup</h3>
        <div className="mt-3 grid grid-cols-3 gap-px overflow-hidden rounded-[2px] border border-line bg-line">
          {[
            ["Dagangan", String(stats.n), ""],
            ["Win Rate", `${stats.winRate.toFixed(1)}%`, stats.n ? (stats.winRate >= 50 ? "text-up" : "text-down") : ""],
            ["P&L Bersih", stats.net.toLocaleString("en-MY", { maximumFractionDigits: 2 }), stats.net >= 0 ? "text-up" : "text-down"],
          ].map(([k, v, c]) => (
            <div key={k} className="bg-panel p-3">
              <p className="num text-[9px] uppercase tracking-wider text-mute">{k}</p>
              <p className={cx("num mt-1 text-lg font-bold tabular-nums text-ink", c)}>{v}</p>
            </div>
          ))}
        </div>
        <p className="mt-1 text-[11px] text-faint">P&L kasar dalam mata wang dagangan (sebelum caj).</p>
      </div>

      <div className="grid grid-cols-2 gap-3 p-4 sm:p-6">
        <Field label="Kaunter" id="j-code">
          <input id="j-code" className="field" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
        </Field>
        <Field label="Setup" id="j-setup">
          <select id="j-setup" className="field" value={form.setup} onChange={(e) => setForm({ ...form, setup: e.target.value })}>
            {["Pullback EMA25", "Breakout", "BTST", "Fibonacci 61.8%", "FVG", "CHoCH / Reversal", "Intraday VWAP", "Lain-lain"].map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </Field>
        <Field label="Harga Masuk" id="j-entry">
          <NumInput id="j-entry" value={form.entry} onChange={(v) => setForm({ ...form, entry: v })} />
        </Field>
        <Field label="Harga Keluar" id="j-exit">
          <NumInput id="j-exit" value={form.exit} onChange={(v) => setForm({ ...form, exit: v })} />
        </Field>
        <Field label="Unit" id="j-units">
          <NumInput id="j-units" value={form.units} onChange={(v) => setForm({ ...form, units: v })} step="100" />
        </Field>
        <Field label="Nota" id="j-note">
          <input id="j-note" className="field !font-sans" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        </Field>
        {err && (
          <p role="alert" className="col-span-2 text-[12px] text-down">
            {err}
          </p>
        )}
        <div className="col-span-2 flex flex-wrap gap-2">
          <Btn onClick={add}>
            <Plus aria-hidden className="h-4 w-4" /> Rekod Dagangan
          </Btn>
          <Btn variant="ghost" onClick={exportCsv} disabled={!trades.length}>
            <Download aria-hidden className="h-4 w-4" /> Eksport .csv
          </Btn>
        </div>
      </div>

      {trades.length > 0 && (
        <ul className="max-h-64 overflow-y-auto border-t border-hair scroll-thin">
          {trades.map((t) => {
            const p = (t.exit - t.entry) * t.units;
            return (
              <li key={t.id} className="num flex items-center gap-3 border-b border-hair px-4 py-2 text-[12px] sm:px-6">
                <span className="w-20 shrink-0 text-faint">{t.date}</span>
                <span className="min-w-0 flex-1 truncate text-ink">
                  <b>{t.code}</b> · {t.setup}
                </span>
                <span className={cx("tabular-nums", p >= 0 ? "text-up" : "text-down")}>{p.toFixed(2)}</span>
                <button
                  type="button"
                  onClick={() => setTrades((x) => x.filter((y) => y.id !== t.id))}
                  aria-label={`Padam dagangan ${t.code} ${t.date}`}
                  className="grid h-9 w-9 cursor-pointer place-items-center text-faint hover:text-down"
                >
                  <Trash2 aria-hidden className="h-4 w-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div className="border-t border-hair p-4 sm:p-6">
        <p className="num text-[10px] uppercase tracking-wider text-mute">Strategi Saya · Senarai SOP</p>
        <ul className="mt-2">
          {sop.map((x) => (
            <li key={x.id} className="flex items-center gap-2 border-b border-hair py-1">
              <input
                id={`sop-${x.id}`}
                type="checkbox"
                checked={x.done}
                onChange={() => setSop((p) => p.map((y) => (y.id === x.id ? { ...y, done: !y.done } : y)))}
                className="h-5 w-5 accent-[#e0574a]"
              />
              <label htmlFor={`sop-${x.id}`} className={cx("flex-1 py-1.5 text-[13px]", x.done ? "text-faint line-through" : "text-ink")}>
                {x.text}
              </label>
              <button
                type="button"
                onClick={() => setSop((p) => p.filter((y) => y.id !== x.id))}
                aria-label={`Padam SOP: ${x.text}`}
                className="grid h-9 w-9 cursor-pointer place-items-center text-faint hover:text-down"
              >
                <Trash2 aria-hidden className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
        <form
          className="mt-3 flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            if (!sopText.trim()) return;
            setSop((p) => [...p, { id: crypto.randomUUID(), text: sopText.trim(), done: false }]);
            setSopText("");
          }}
        >
          <label htmlFor="sop-new" className="sr-only">
            Langkah SOP baharu
          </label>
          <input id="sop-new" className="field !font-sans" placeholder="Tambah langkah SOP…" value={sopText} onChange={(e) => setSopText(e.target.value)} />
          <Btn type="submit" variant="ghost">
            <Plus aria-hidden className="h-4 w-4" />
            <span className="sr-only">Tambah</span>
          </Btn>
        </form>
        <button
          type="button"
          onClick={() => setSop((p) => p.map((y) => ({ ...y, done: false })))}
          className="num mt-3 min-h-[36px] cursor-pointer text-[11px] uppercase tracking-wider text-mute underline-offset-4 hover:text-ink hover:underline"
        >
          Set semula semakan
        </button>
      </div>
    </div>
  );
}
