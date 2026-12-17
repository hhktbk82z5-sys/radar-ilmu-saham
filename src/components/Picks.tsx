"use client";

import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, Check, ExternalLink, X } from "lucide-react";
import { usePicks } from "@/hooks/usePicks";
import { GANN_STATUS, MARKET_STYLES, STYLE_META, costOf, fromRows, type VariantId, type PMarket, type Pick, type PicksPayload, type Style, type StyleResult } from "@/lib/picks";
import { pct, price, snapTime } from "@/utils/format";
import { LWChart, type ChartLine, type PriceMark } from "./LWChart";
import { SectionHead, cx } from "./ui";

const EASE = [0.22, 1, 0.36, 1] as const;
const PM = (m: PMarket | undefined) => (v: number) => price(v, m === "US" ? "USD" : "MYR");
/** Short name of the trader / author behind each setup, for badges. */
const SIFU: Record<VariantId, string> = {
  S_TT: "Minervini", S_TURTLE: "Turtle", S_WEIN: "Weinstein", S_BB: "Bollinger", S_ICHI: "Ichimoku", S_PULL: "Pullback EMA20", S_BRK: "Darvas",
  S_MACD: "MACD Appel", B_RSI2: "Connors RSI2", B_IBS: "IBS", B_STR: "Tutup kuat", I_ORB: "ORB Crabel", I_VWAP: "VWAP", I_LW: "Larry Williams",
};
function SifuBadges({ by, also, small }: { by?: VariantId[]; also?: VariantId[]; small?: boolean }) {
  if (!by?.length && !also?.length) return null;
  const cls = small ? "px-1.5 py-0.5 text-[9px]" : "px-2 py-0.5 text-[10px]";
  return (
    <>
      {by?.map((id) => (
        <span key={id} className={cx("num rounded-full bg-up/12 text-up", cls)} title="Strategi terbukti (ujian semula positif selepas kos) yang memberi isyarat">
          ✓ {SIFU[id]}
        </span>
      ))}
      {also?.map((id) => (
        <span key={id} className={cx("num rounded-full border border-line text-mute", cls)} title="Setup terkenal lain yang turut memberi isyarat, tetapi belum terbukti di pasaran ini">
          + {SIFU[id]}
        </span>
      ))}
    </>
  );
}
const MARKET_LABEL: Record<PMarket, string> = { MYX: "Bursa Malaysia", US: "Pasaran US" };
const GANN_COLOR: Record<string, string> = { "4x1": "#8e7cc3", "2x1": "#4a90e2", "1x1": "#111111", "1x2": "#e0a43a", "1x4": "#ef6a5f" };
const day = (t: number) => new Date(t).toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kuala_Lumpur" });
const dstr = (iso: string) => new Date(iso + "T00:00:00Z").toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric" });

export function Picks() {
  const { data, error, loading } = usePicks();
  const [market, setMarketRaw] = useState<PMarket>("MYX");
  const [style, setStyle] = useState<Style>("SWING");
  const [sel, setSel] = useState<Record<string, number>>({});
  const styles = MARKET_STYLES[market];
  const setMarket = (m: PMarket) => {
    setMarketRaw(m);
    if (!MARKET_STYLES[m].includes(style)) setStyle("SWING");
  };
  const res = data ? (market === "US" ? data.us?.[style] : data.styles[style]) : undefined;
  const key = `${market}-${style}`;
  const pick = res?.picks[sel[key] ?? 0] ?? res?.picks[0] ?? null;
  const usCount = data?.usUniverse?.passed ?? 0;
  const [shown, setShown] = useState<Record<string, number>>({});
  const [q, setQ] = useState("");
  const limit = shown[key] ?? 20;
  const ql = q.trim().toLowerCase();
  const list = (res?.picks ?? []).map((p, i) => ({ p, i })).filter(({ p }) => !ql || p.ticker.toLowerCase().includes(ql) || p.name.toLowerCase().includes(ql) || p.code.toLowerCase().includes(ql));

  return (
    <section id="cadangan" aria-labelledby="cadangan-title" className="border-b border-hair">
      <SectionHead
        id="cadangan-title"
        index="03"
        kicker="Cadangan Saham Syariah"
        title={
          <>
            Swing. BTST. Intraday.
            <br />
            Disaring, diuji, dilukis.
          </>
        }
        aside={
          <div className="num max-w-[34ch] text-right">
            <p className="text-[10px] uppercase tracking-wider text-mute">Imbasan terakhir</p>
            <p className="mt-1 text-[15px] font-bold text-ink">{data ? snapTime(data.capturedAt) : loading ? "Memuat…" : "—"}</p>
            <p className="mt-1 text-[11px] text-mute">
              {data ? `${data.styles.SWING.scanned} Syariah Bursa${usCount ? ` + ${usCount} Syariah US` : ""} disaring · TradingView + Yahoo` : ""}
            </p>
            <p className="mt-2 text-[10px] uppercase tracking-wider text-faint">{data?.source === "live" ? "● Live · setiap 3 minit" : "Snapshot data sebenar"}</p>
          </div>
        }
      />

      <Method />

      {/* Market + style tabs */}
      <div className="sticky top-[56px] z-20 flex flex-wrap items-center gap-2 border-b border-hair bg-[var(--glass-strong)] px-4 py-3 backdrop-blur-md sm:px-8">
        <div className="glass relative flex rounded-full p-1" role="tablist" aria-label="Pasaran">
          {(["MYX", "US"] as PMarket[]).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={market === m}
              onClick={() => setMarket(m)}
              disabled={m === "US" && !data?.us}
              className="relative z-10 flex min-h-[44px] cursor-pointer items-center justify-center rounded-full px-4 disabled:cursor-not-allowed disabled:opacity-40"
            >
              {market === m && <motion.span layoutId="picks-mkt" className="absolute inset-0 -z-10 rounded-full bg-crimson" transition={{ type: "spring", stiffness: 420, damping: 36 }} />}
              <span className={cx("num text-[12px] font-bold uppercase tracking-wider", market === m ? "text-canvas" : "text-ink")}>{m === "MYX" ? "🇲🇾 Bursa" : "🇺🇸 US"}</span>
            </button>
          ))}
        </div>
        <div className="glass relative flex w-full max-w-[560px] flex-1 rounded-full p-1" role="tablist" aria-label="Gaya dagangan">
          {styles.map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={style === s}
              aria-controls="picks-panel"
              onClick={() => setStyle(s)}
              className="relative z-10 flex min-h-[44px] flex-1 cursor-pointer flex-col items-center justify-center rounded-full px-2"
            >
              {style === s && (
                <motion.span layoutId="picks-tab" className="absolute inset-0 -z-10 rounded-full bg-ink" transition={{ type: "spring", stiffness: 420, damping: 36 }} />
              )}
              <span className={cx("num text-[12px] font-bold uppercase tracking-wider transition-colors", style === s ? "text-canvas" : "text-ink")}>{STYLE_META[s].title}</span>
              <span className={cx("text-[10px] transition-colors", style === s ? "text-canvas/70" : "text-faint")}>{STYLE_META[s].hold}</span>
            </button>
          ))}
        </div>
      </div>

      <div id="picks-panel" role="tabpanel">
        {!data && (
          <p className="px-4 py-16 text-center text-sm text-mute sm:px-8">{error ? `Gagal memuat cadangan (${error}).` : "Menyaring saham patuh Syariah…"}</p>
        )}
        <AnimatePresence mode="wait">
          {data && !res && (
            <p className="px-4 py-14 text-center text-sm text-mute sm:px-8">Data {MARKET_LABEL[market]} belum tersedia dalam imbasan ini.</p>
          )}
          {res && (
            <motion.div key={key} initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -12 }} transition={{ duration: 0.45, ease: EASE }}>
              <Funnel market={market} style={style} res={res} data={data!} />
              <Strategy style={style} res={res} market={market} />
              {res.picks.length === 0 ? (
                <p className="px-4 py-14 text-center text-sm text-mute sm:px-8">
                  Tiada saham patuh Syariah yang memenuhi strategi ini pada imbasan terakhir. Itu juga isyarat: lebih baik tunggu.
                </p>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)]">
                  <div className="border-b border-hair lg:border-b-0 lg:border-r">
                    {res.picks.length > 8 && (
                      <div className="border-b border-hair px-4 py-3 sm:px-6">
                        <input
                          type="search"
                          value={q}
                          onChange={(e) => setQ(e.target.value)}
                          placeholder={`Cari dalam ${res.picks.length} kaunter…`}
                          aria-label="Cari kaunter dalam senarai cadangan"
                          className="num w-full rounded-full border border-hair bg-transparent px-4 py-2.5 text-[13px] text-ink outline-none placeholder:text-faint focus:border-ink"
                        />
                      </div>
                    )}
                    <ol aria-label={`Senarai cadangan ${STYLE_META[style].title}`}>
                      {list.slice(0, ql ? list.length : limit).map(({ p, i }) => (
                        <PickRow key={p.tv} p={p} i={i} active={pick?.tv === p.tv} onClick={() => setSel((x) => ({ ...x, [key]: i }))} />
                      ))}
                    </ol>
                    {ql && list.length === 0 && <p className="px-4 py-6 text-center text-[12px] text-mute">Tiada padanan dalam senarai ini.</p>}
                    {!ql && list.length > limit && (
                      <button
                        type="button"
                        onClick={() => setShown((x) => ({ ...x, [key]: limit + 20 }))}
                        className="num w-full cursor-pointer border-t border-hair px-4 py-4 text-[12px] font-bold uppercase tracking-wider text-ink hover:bg-[var(--glass-hair)]"
                      >
                        Tunjuk {Math.min(20, list.length - limit)} lagi · baki {list.length - limit}
                      </button>
                    )}
                  </div>
                  <AnimatePresence mode="wait">
                    {pick && (
                      <motion.div key={pick.tv} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.4, ease: EASE }}>
                        <Detail p={pick} style={style} />
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <GannGuide />

      <p className="px-4 pb-10 pt-2 text-[11px] leading-relaxed text-faint sm:px-8">
        Pendidikan sahaja — bukan nasihat pelaburan atau cadangan beli/jual. Isyarat dijana secara automatik daripada data TradingView (indikator, status Syariah) dan Yahoo
        Finance (carta), dan boleh berubah setiap minit ketika pasaran dibuka. Ujian semula menggunakan harga lalu dan sudah menolak anggaran kos Bursa (brokeraj, yuran penjelasan, duti setem ≈ 0.36–0.42% pergi-balik) atau
        kos US (≈ 0.15%), tetapi bukan spread bida/tawar sepenuhnya; prestasi lalu tidak menjamin keputusan akan datang. Status Syariah US ialah saringan <b>indikatif</b> AAOIFI
        oleh app ini (bukan fatwa) — sahkan dengan Zoya, Musaffa atau penasihat Syariah. Sahkan status Syariah, harga dan risiko dengan broker anda sebelum membeli.
      </p>
    </section>
  );
}

/** Where every counter went: the full universe down to the list shown. */
function Funnel({ market, style, res, data }: { market: PMarket; style: Style; res: StyleResult; data: PicksPayload }) {
  const us = market === "US";
  const minVal = us ? (style === "SWING" ? "USD 20J" : "USD 50J") : style === "SWING" ? "RM 300 ribu" : "RM 1J";
  const steps: [number | null, string, string][] = [
    ...(us && data.usUniverse ? ([[data.usUniverse.listed, "Saham US", "NYSE · NASDAQ · ≥ USD 2 bilion"]] as [number, string, string][]) : []),
    [res.scanned, us ? "Lulus Syariah" : "Syariah Bursa", us ? "Saringan AAOIFI (indikatif)" : "Senarai SC Malaysia"],
    [res.liquid ?? null, "Cukup aktif", `Purata dagangan ≥ ${minVal} sehari`],
    [res.passed, "Ada setup", `Syarat ${STYLE_META[style].title} dipenuhi hari ini`],
    [res.verified, "Disahkan carta", "Fibonacci, Gann & ujian semula lulus"],
    [res.picks.length, "Dipaparkan", "Semua yang lulus, disusun ikut skor"],
  ];
  const max = steps[0][0] ?? 1;
  return (
    <div className="border-b border-hair px-4 py-6 sm:px-8">
      <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">Corong saringan · {MARKET_LABEL[market]} · {STYLE_META[style].title}</p>
      <ol className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
        {steps.map(([v, t, d], i) => (
          <li key={t} className={cx("rounded-xl border p-3", i === steps.length - 1 ? "border-crimson" : "border-hair")}>
            <p className={cx("display text-3xl tabular-nums", i === steps.length - 1 ? "text-crimson" : "text-ink")}>{v ?? "—"}</p>
            <p className="num mt-1 text-[11px] font-bold uppercase tracking-wider text-ink">{t}</p>
            <p className="mt-0.5 text-[11px] leading-snug text-mute">{d}</p>
            <span className="mt-2 block h-1 overflow-hidden rounded-full bg-[var(--glass-hair)]">
              <span className="block h-full rounded-full bg-ink" style={{ width: `${Math.max(2, ((v ?? 0) / max) * 100)}%` }} />
            </span>
          </li>
        ))}
      </ol>
      <p className="mt-3 max-w-[90ch] text-[12px] leading-relaxed text-mute">
        <b className="text-ink">Kenapa senarai pendek?</b> Semua kaunter diimbas.{" "}
        {us ? "" : "Tetapi kebanyakan kaunter Syariah Bursa terlalu kurang aktif — sukar beli/jual tanpa rugi pada spread. "}
        Strategi pula hanya memberi isyarat bila syaratnya benar-benar berlaku; pada hari biasa cuma sebilangan kecil saham membentuk setup. Senarai yang pendek bermakna
        penapis berfungsi — bukan peluang yang tersembunyi. Bilangan berubah setiap imbasan.
      </p>
      {us && data.usUniverse && <p className="mt-2 max-w-[90ch] text-[11px] leading-relaxed text-faint">{data.usUniverse.rule} Sahkan dengan Zoya/Musaffa sebelum membeli.</p>}
    </div>
  );
}

function Method() {
  const steps = [
    ["01", "Saring", "Semua saham patuh Syariah Bursa (senarai SC Malaysia) dan saham US yang lulus saringan AAOIFI diimbas dengan indikator TradingView: EMA, RSI, MACD, ADX, VWAP, volum."],
    ["02", "Uji", "Setup sifu terkenal — Minervini, O'Neil, Darvas, Turtle, Weinstein, Bollinger, Ichimoku, Connors, Crabel, Larry Williams — diuji semula 2 tahun pada 30 saham Syariah paling aktif setiap pasaran, selepas kos. Hanya yang terbukti untung digunakan."],
    ["03", "Lukis", "Setiap calon disahkan dengan carta sebenar Yahoo: Fibonacci untuk pullback & TP1–TP3, sudut Gann untuk kekuatan trend, rekod strategi pada saham itu."],
  ];
  return (
    <ol className="grid grid-cols-1 border-b border-hair md:grid-cols-3">
      {steps.map(([n, t, d], i) => (
        <motion.li
          key={n}
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          transition={{ duration: 0.6, delay: i * 0.1, ease: EASE }}
          className="border-b border-hair px-4 py-5 last:border-b-0 sm:px-8 md:border-b-0 md:border-r md:last:border-r-0"
        >
          <p className="num text-[10px] uppercase tracking-[0.2em] text-crimson">{n}</p>
          <p className="display mt-1 text-2xl text-ink">{t}</p>
          <p className="mt-1 text-[13px] leading-relaxed text-mute">{d}</p>
        </motion.li>
      ))}
    </ol>
  );
}

function Strategy({ style, res, market }: { style: Style; res: StyleResult; market: PMarket }) {
  const best = res.compare.find((v) => v.id === res.variant)!;
  const used = res.used ?? [res.variant];
  const usedV = used.map((id) => res.compare.find((v) => v.id === id)!).filter(Boolean);
  const maxWin = Math.max(60, ...res.compare.map((v) => v.bt.winRate ?? 0));
  const negative = (best.bt.avgRet ?? 0) <= 0;
  return (
    <div className="grid grid-cols-1 gap-6 border-b border-hair px-4 py-6 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.2fr)]">
      <div>
        <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">
          {negative ? "Strategi paling kurang rugi" : `${used.length} strategi sifu terbukti`} · {STYLE_META[style].title} · {MARKET_LABEL[market]}
        </p>
        <p className="display mt-2 text-3xl text-ink">{negative ? best.name : usedV.map((v) => SIFU[v.id]).join(" · ")}</p>
        <p className="mt-2 text-[13px] leading-relaxed text-mute">
          {negative
            ? best.rule
            : `${res.compare.length} setup terkenal diuji semula 2 tahun pada ${res.basket} saham Syariah paling aktif, selepas kos. Hanya yang memberi purata pulangan positif (min. 15 isyarat) digunakan; sesuatu saham layak jika sekurang-kurangnya satu daripadanya memberi isyarat hari ini.`}
        </p>
        <p className="mt-2 text-[13px] leading-relaxed text-ink">
          <span className="num mr-1.5 text-[10px] uppercase tracking-[0.2em] text-mute">Keluar</span>
          {best.exit}
        </p>
        {negative && <p className="mt-2 text-[12px] italic text-faint">Sumber: {best.src}</p>}
        <p className="num mt-3 text-[11px] uppercase tracking-wider text-mute">
          {res.passed} lulus saringan · {res.verified} disahkan carta · {res.picks.length} dipaparkan
        </p>
        {negative && (
          <p className="mt-3 flex gap-2 rounded-xl border border-down/40 bg-down/5 p-3 text-[12px] leading-relaxed text-down">
            <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            Amaran jujur: selepas kos {market === "US" ? "dagangan US" : "Bursa"}, tiada strategi {STYLE_META[style].title} yang diuji memberi purata pulangan positif. Ini yang paling kurang rugi — kos
            pergi-balik (~{costOf(style, market)}%) dan spread memakan kelebihan dagangan jangka pendek. Gunakan saiz kecil, limit order, dan patuhi cut loss.
          </p>
        )}
      </div>
      <div>
        <p className="num mb-3 text-[10px] uppercase tracking-[0.2em] text-mute">Perbandingan ujian semula · {res.basket} saham Syariah paling aktif</p>
        <ul className="space-y-3">
          {res.compare.map((v, i) => {
            const win = used.includes(v.id);
            return (
              <li key={v.id} className={cx("rounded-xl border p-3", win ? "border-ink" : "border-hair")}>
                <div className="flex items-baseline justify-between gap-2">
                  <p className={cx("text-[13px]", win ? "font-bold text-ink" : "text-mute")}>
                    {win ? (
                      <span className="num mr-2 rounded-full bg-ink px-2 py-0.5 text-[9px] uppercase tracking-wider text-canvas">Digunakan</span>
                    ) : (
                      <span className="num mr-2 rounded-full border border-line px-2 py-0.5 text-[9px] uppercase tracking-wider text-faint">Tidak lulus</span>
                    )}
                    {v.name}
                  </p>
                  <p className="num shrink-0 text-[11px] tabular-nums text-mute">{v.bt.trades} isyarat</p>
                </div>
                <p className="mt-0.5 text-[11px] leading-snug text-mute">{v.rule}</p>
                <p className="mt-0.5 truncate text-[11px] italic text-faint" title={v.src}>{v.src}</p>
                <div className="mt-2 grid grid-cols-[1fr_auto_auto] items-center gap-3">
                  <span className="h-2 overflow-hidden rounded-full bg-[var(--glass-hair)]">
                    <motion.span
                      className={cx("block h-full rounded-full", win ? "bg-ink" : "bg-line")}
                      initial={{ width: 0 }}
                      whileInView={{ width: `${((v.bt.winRate ?? 0) / maxWin) * 100}%` }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.9, delay: i * 0.08, ease: EASE }}
                    />
                  </span>
                  <span className="num text-[12px] font-bold tabular-nums text-ink">{v.bt.winRate === null ? "—" : `${v.bt.winRate.toFixed(1)}% menang`}</span>
                  <span className={cx("num w-[78px] text-right text-[12px] tabular-nums", (v.bt.avgRet ?? 0) > 0 ? "text-up" : "text-down")}>
                    {pct(v.bt.avgRet)}/dag.
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
        <p className="mt-2 text-[11px] text-faint">
          Pulangan & kadar menang <b>selepas kos {market === "US" ? "US" : "Bursa"}</b> (~{costOf(style, market)}% pergi-balik). "Digunakan" = purata pulangan bersih setiap dagangan positif dengan min. 15 isyarat. Strategi
          "tidak lulus" tidak digunakan walaupun popular — data tidak menyokongnya pada pasaran ini.
        </p>
      </div>
    </div>
  );
}

function PickRow({ p, i, active, onClick }: { p: Pick; i: number; active: boolean; onClick: () => void }) {
  const g = GANN_STATUS[p.gann.status];
  const P = PM(p.market);
  return (
    <motion.li initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ duration: 0.4, delay: i * 0.05, ease: EASE }} className="border-b border-hair last:border-b-0">
      <button
        type="button"
        onClick={onClick}
        aria-current={active || undefined}
        className={cx(
          "relative grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-4 text-left transition-colors duration-150 sm:px-6",
          active ? "bg-[var(--glass-hair)]" : "hover:bg-[var(--glass-hair)]",
        )}
      >
        {active && <motion.span layoutId="pick-bar" className="absolute inset-y-0 left-0 w-1 bg-crimson" />}
        <span className="display text-3xl text-crimson">{String(i + 1).padStart(2, "0")}</span>
        <span className="min-w-0">
          <span className="num block truncate text-[15px] font-bold text-ink">
            {p.ticker} {p.market !== "US" && <span className="text-[11px] font-normal text-faint">{p.code}</span>}
          </span>
          <span className="block truncate text-[11px] text-mute">{p.name}</span>
          <span className="mt-1 flex flex-wrap gap-1">
            <span className="num rounded-full bg-ink px-1.5 py-0.5 text-[9px] text-canvas">Skor {Math.round(p.score)}</span>
            <span className={cx("num rounded-full px-1.5 py-0.5 text-[9px]", g.tone === "up" ? "bg-up/12 text-up" : g.tone === "down" ? "bg-down/12 text-down" : "bg-[var(--glass-hair)] text-mute")}>
              Gann {g.label}
            </span>
            {p.bt.winRate !== null && <span className="num rounded-full border border-line px-1.5 py-0.5 text-[9px] text-mute">Sejarah {Math.round(p.bt.winRate)}% · {p.bt.trades}x</span>}
            <SifuBadges by={p.by} also={p.also} small />
          </span>
        </span>
        <span className="text-right">
          <span className="num block text-[15px] font-bold tabular-nums text-ink">{P(p.price)}</span>
          <span className={cx("num text-[11px] tabular-nums", p.chg > 0 ? "text-up" : p.chg < 0 ? "text-down" : "text-mute")}>{pct(p.chg)}</span>
        </span>
      </button>
    </motion.li>
  );
}

type Layer = "pelan" | "fib" | "gann";

function Detail({ p, style }: { p: Pick; style: Style }) {
  const [layers, setLayers] = useState<Layer[]>(["pelan", "fib", "gann"]);
  const candles = useMemo(() => fromRows(p.candles), [p.candles]);
  const P = PM(p.market);
  const us = p.market === "US";
  const pl = p.plan;
  const entry = pl.primary === "pull" ? pl.entryPull : pl.entry;
  const rrr = pl.primary === "pull" ? pl.rrrPull : pl.rrr;
  const g = GANN_STATUS[p.gann.status];
  const on = (l: Layer) => layers.includes(l);

  const marks: PriceMark[] = [];
  if (on("pelan")) {
    marks.push(
      { price: entry, title: pl.primary === "pull" ? "MASUK (pullback)" : "MASUK", color: "#4a90e2" },
      { price: pl.stop, title: "CUT LOSS", color: "#ef6a5f" },
      { price: pl.tp1, title: "TP1", color: "#16a97a", dashed: true },
      { price: pl.tp2, title: "TP2", color: "#16a97a", dashed: true },
      { price: pl.tp3, title: "TP3", color: "#16a97a", dashed: true },
    );
  }
  if (on("fib")) {
    for (const l of p.fib.levels.filter((x) => x.kind === "ret")) marks.push({ price: l.p, title: `${(l.r * 100).toFixed(1)}%`, color: l.r === 0.5 || l.r === 0.618 ? "rgba(142,124,195,0.95)" : "rgba(142,124,195,0.55)", dashed: true, quiet: true });
    marks.push({ price: p.fib.hi, title: "Fib 100%", color: "rgba(142,124,195,0.8)", dashed: true, quiet: true }, { price: p.fib.lo, title: "Fib 0%", color: "rgba(142,124,195,0.8)", dashed: true, quiet: true });
  }
  const lines: ChartLine[] = on("gann") ? p.gann.angles.map((a) => ({ pts: a.pts, color: GANN_COLOR[a.name], title: a.name, width: a.name === "1x1" ? 2 : 1 })) : [];

  const rows: [string, number, string, string][] = [
    [pl.primary === "pull" ? "Masuk (disyorkan) · pullback" : "Masuk (disyorkan)", entry, "", "text-ink"],
    ...(pl.primary === "pull" ? ([["Masuk agresif · harga semasa", pl.entry, `RRR 1:${pl.rrr.toFixed(1)}`, "text-mute"]] as [string, number, string, string][]) : []),
    ["Cut loss", pl.stop, pct((pl.stop / entry - 1) * 100), "text-down"],
    ["TP1", pl.tp1, `${pct((pl.tp1 / entry - 1) * 100)} · ${pl.tpLabels[0]}`, "text-up"],
    ["TP2", pl.tp2, `${pct((pl.tp2 / entry - 1) * 100)} · ${pl.tpLabels[1]}`, "text-up"],
    ["TP3", pl.tp3, `${pct((pl.tp3 / entry - 1) * 100)} · ${pl.tpLabels[2]}`, "text-up"],
  ];

  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-hair px-4 py-5 sm:px-6">
        <div className="min-w-0">
          <p className="num text-[10px] uppercase tracking-[0.2em] text-up">{us ? `◆ Syariah (indikatif AAOIFI) · ${p.tv.split(":")[0]}` : `◆ Patuh Syariah · Bursa ${p.code}`}</p>
          <h3 className="hero-type mt-1 text-5xl text-ink">{p.ticker}</h3>
          <p className="truncate text-[13px] text-mute">
            {p.name} · {p.sector}
          </p>
          {!!(p.by?.length || p.also?.length) && (
            <p className="mt-2 flex flex-wrap items-center gap-1">
              <span className="num mr-1 text-[10px] uppercase tracking-wider text-mute">Isyarat daripada</span>
              <SifuBadges by={p.by} also={p.also} />
            </p>
          )}
        </div>
        <div className="text-right">
          <p className="num text-3xl font-bold tabular-nums text-ink">
            <span className="mr-1 text-sm font-normal text-faint">{us ? "USD" : "MYR"}</span>
            {P(p.price)}
          </p>
          <p className="num text-[11px] text-mute">Purata nilai dagangan {us ? "USD" : "RM"}{(p.valueTraded / 1e6).toFixed(1)}J/hari</p>
        </div>
      </div>

      {/* Chart */}
      <div className="border-b border-hair px-2 pb-3 pt-3 sm:px-4">
        <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-2">
          <p className="num text-[10px] uppercase tracking-wider text-mute">
            Carta {p.tf === "1h" ? "1 jam" : "harian"} · Yahoo Finance {style === "BTST" && "· Fibonacci 3 sesi terakhir"}
          </p>
          <div className="flex gap-1" role="group" aria-label="Lapisan carta">
            {(
              [
                ["pelan", "Pelan"],
                ["fib", "Fibonacci"],
                ["gann", "Gann"],
              ] as [Layer, string][]
            ).map(([id, label]) => (
              <button
                key={id}
                type="button"
                aria-pressed={on(id)}
                onClick={() => setLayers((x) => (x.includes(id) ? x.filter((y) => y !== id) : [...x, id]))}
                className={cx(
                  "num min-h-[32px] cursor-pointer rounded-full border px-3 text-[10px] uppercase tracking-wider transition-colors",
                  on(id) ? "border-ink bg-ink text-canvas" : "border-line text-mute hover:text-ink",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <LWChart
          candles={candles}
          height={420}
          intraday={p.tf === "1h"}
          overlays={{ ema25: false, ema50: true, volume: true }}
          marks={marks}
          lines={lines}
          label={`Carta ${p.ticker} dengan Fibonacci, sudut Gann dan pelan ${STYLE_META[style].title}`}
        />
        {on("gann") && (
          <ul className="mt-2 flex flex-wrap gap-3 px-2" aria-label="Petunjuk warna Gann">
            {p.gann.angles.map((a) => (
              <li key={a.name} className="num flex items-center gap-1.5 text-[10px] text-mute">
                <span className="h-0.5 w-4" style={{ background: GANN_COLOR[a.name] }} /> {a.name}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2">
        {/* Plan */}
        <div className="border-b border-hair px-4 py-5 sm:px-6 xl:border-r">
          <div className="flex items-baseline justify-between">
            <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">Pelan {STYLE_META[style].title} · {pl.hold}</p>
            <span className="num rounded-full bg-ink px-2 py-0.5 text-[10px] text-canvas">RRR 1:{rrr.toFixed(1)}</span>
          </div>
          <div className="mt-3 rounded-xl border border-[rgba(142,124,195,0.5)] bg-[rgba(142,124,195,0.07)] p-3">
            <p className="num text-[10px] uppercase tracking-wider text-[#7a68b3]">Pullback dijangka · zon Fibonacci</p>
            <p className="num mt-1 text-xl font-bold tabular-nums text-ink">
              {P(pl.pullLo)} – {P(pl.pullHi)}
            </p>
            <p className="mt-1 text-[11px] leading-relaxed text-mute">
              {pl.primary === "pull"
                ? "Tunggu harga turun ke zon ini dan tunjuk lilin hijau/penolakan sebelum masuk — entry lebih murah, RRR lebih baik."
                : pl.pullHi < pl.stop
                  ? "Zon ini di bawah cut loss: jika harga jatuh ke sana, setup hari ini batal — tunggu isyarat baharu, kemudian zon ini menjadi kawasan sokongan untuk beli semula."
                  : "Jika harga turun dahulu, zon ini ialah kawasan beli semula; jika pecah di bawah cut loss, batalkan."}
            </p>
          </div>
          <table className="mt-3 w-full text-left">
            <tbody>
              {rows.map(([k, v, note, tone]) => (
                <tr key={k} className="border-b border-hair last:border-b-0">
                  <th scope="row" className="py-2 pr-2 text-[12px] font-normal text-mute">
                    {k}
                  </th>
                  <td className={cx("num py-2 text-right text-[15px] font-bold tabular-nums", tone)}>{P(v)}</td>
                  <td className="num py-2 pl-3 text-right text-[10px] text-faint">{note}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-[11px] leading-relaxed text-faint">
            Jual separuh di TP1 dan naikkan cut loss ke harga masuk; baki di TP2/TP3. Harga dibundarkan ke saiz tick {us ? "US (USD 0.01)" : "Bursa"}.
          </p>
        </div>

        {/* Signals + back-test */}
        <div className="border-b border-hair px-4 py-5 sm:px-6">
          <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">Indikator · skor {Math.round(p.score)}/100</p>
          <ul className="mt-3 space-y-1.5">
            {p.checks.map((c) => (
              <li key={c.label} className="flex items-start gap-2 text-[12px]">
                <span className={cx("mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full", c.ok ? "bg-up text-white" : "bg-[var(--glass-hair)] text-faint")}>
                  {c.ok ? <Check aria-hidden className="h-3 w-3" /> : <X aria-hidden className="h-3 w-3" />}
                </span>
                <span className={c.ok ? "text-ink" : "text-faint"}>
                  {c.label} <span className="num text-[10px] text-faint">· {c.value}</span>
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-4 rounded-xl border border-hair p-3">
            <p className="num text-[10px] uppercase tracking-wider text-mute">Strategi ini pada {p.ticker} (ujian semula)</p>
            {p.bt.trades ? (
              <p className="mt-1 text-[13px] text-ink">
                <b className="num">{p.bt.trades}</b> isyarat lalu · <b className="num">{p.bt.winRate?.toFixed(0)}%</b> menang · purata bersih{" "}
                <b className={cx("num", (p.bt.avgRet ?? 0) > 0 ? "text-up" : "text-down")}>{pct(p.bt.avgRet)}</b>
              </p>
            ) : (
              <p className="mt-1 text-[12px] text-mute">Tiada isyarat sama dalam sejarah saham ini — sampel tidak mencukupi.</p>
            )}
          </div>
        </div>

        {/* Fibonacci */}
        <div className="border-b border-hair px-4 py-5 sm:px-6 xl:border-r">
          <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">Fibonacci · ayunan {p.tf === "1h" ? "1 jam" : "harian"}</p>
          <p className="mt-2 text-[12px] text-mute">
            Rendah <b className="num text-ink">{P(p.fib.lo)}</b> ({day(p.fib.loT)}) → Tinggi <b className="num text-ink">{P(p.fib.hi)}</b> ({day(p.fib.hiT)})
          </p>
          <div className="mt-3 grid grid-cols-2 gap-x-6">
            <div>
              <p className="num mb-1 text-[9px] uppercase tracking-wider text-faint">Retracement (pullback)</p>
              {p.fib.levels
                .filter((l) => l.kind === "ret")
                .map((l) => (
                  <p key={l.r} className={cx("num flex justify-between py-0.5 text-[12px] tabular-nums", l.r === 0.5 || l.r === 0.618 ? "font-bold text-[#7a68b3]" : "text-mute")}>
                    <span>{(l.r * 100).toFixed(1)}%</span>
                    <span>{P(l.p)}</span>
                  </p>
                ))}
            </div>
            <div>
              <p className="num mb-1 text-[9px] uppercase tracking-wider text-faint">Extension (sasaran)</p>
              {p.fib.levels
                .filter((l) => l.kind === "ext")
                .map((l) => (
                  <p key={l.r} className="num flex justify-between py-0.5 text-[12px] tabular-nums text-mute">
                    <span>{(l.r * 100).toFixed(1)}%</span>
                    <span>{P(l.p)}</span>
                  </p>
                ))}
            </div>
          </div>
        </div>

        {/* Gann */}
        <div className="border-b border-hair px-4 py-5 sm:px-6">
          <div className="flex items-baseline justify-between gap-2">
            <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">Gann · pivot {P(p.gann.pivotP)} ({day(p.gann.pivotT)})</p>
            <span className={cx("num rounded-full px-2 py-0.5 text-[10px] font-bold uppercase", g.tone === "up" ? "bg-up/12 text-up" : g.tone === "down" ? "bg-down/12 text-down" : "bg-[var(--glass-hair)] text-mute")}>
              {g.label}
            </span>
          </div>
          <p className="mt-2 text-[12px] leading-relaxed text-ink">{g.read}</p>
          <div className="mt-3 grid grid-cols-5 gap-1">
            {p.gann.angles.map((a) => (
              <div key={a.name} className="rounded-lg border border-hair p-1.5 text-center">
                <p className="num text-[10px] font-bold" style={{ color: GANN_COLOR[a.name] === "#111111" ? "var(--ink)" : GANN_COLOR[a.name] }}>
                  {a.name}
                </p>
                <p className="num text-[11px] tabular-nums text-mute">{a.now > 0 ? P(a.now) : "—"}</p>
              </div>
            ))}
          </div>
          <p className="num mb-1 mt-4 text-[9px] uppercase tracking-wider text-faint">Square of 9 · sokongan / rintangan</p>
          <div className="grid grid-cols-4 gap-1">
            {p.gann.sq9.map((s) => (
              <p key={s.deg} className={cx("num rounded-md px-1.5 py-1 text-center text-[11px] tabular-nums", s.deg > 0 ? "bg-up/8 text-up" : "bg-down/8 text-down")}>
                {s.deg > 0 ? "+" : ""}
                {s.deg}° {P(s.p)}
              </p>
            ))}
          </div>
          {p.gann.cycles && (
            <>
              <p className="num mb-1 mt-4 text-[9px] uppercase tracking-wider text-faint">Kitaran masa Gann dari pivot</p>
              <ul className="flex flex-wrap gap-1.5">
                {p.gann.cycles.map((c) => (
                  <li key={c.days} className={cx("num rounded-full border px-2 py-0.5 text-[10px]", c.passed ? "border-hair text-faint line-through" : "border-ink text-ink")}>
                    {c.days} hari · {dstr(c.date)}
                  </li>
                ))}
              </ul>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap gap-2 px-4 py-4 sm:px-6">
        <a
          href={`https://www.tradingview.com/symbols/${p.tv.replace(":", "-")}/`}
          target="_blank"
          rel="noopener noreferrer"
          className="num inline-flex min-h-[40px] items-center gap-2 rounded-full border border-line px-4 text-[11px] font-bold uppercase tracking-wider text-ink hover:border-ink"
        >
          TradingView <ExternalLink aria-hidden className="h-3.5 w-3.5" />
        </a>
        <a
          href={`https://finance.yahoo.com/quote/${p.yahoo}`}
          target="_blank"
          rel="noopener noreferrer"
          className="num inline-flex min-h-[40px] items-center gap-2 rounded-full border border-line px-4 text-[11px] font-bold uppercase tracking-wider text-ink hover:border-ink"
        >
          Yahoo <ExternalLink aria-hidden className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}

/** How to read Gann (and Fibonacci) — with an illustrative fan diagram. */
function GannGuide() {
  const fan = [
    { n: "4x1", r: 4 },
    { n: "2x1", r: 2 },
    { n: "1x1", r: 1 },
    { n: "1x2", r: 0.5 },
    { n: "1x4", r: 0.25 },
  ];
  const O = { x: 40, y: 250 };
  const L = 300;
  return (
    <div className="grid grid-cols-1 gap-8 border-t border-hair px-4 py-10 sm:px-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
      <div>
        <p className="num text-[10px] uppercase tracking-[0.2em] text-crimson">Panduan · cara baca carta Gann</p>
        <h3 className="hero-type mt-2 text-[clamp(2rem,4vw,3.4rem)] leading-[0.95] text-ink">Harga lawan masa.</h3>
        <p className="mt-3 text-[13px] leading-relaxed text-mute">
          W.D. Gann percaya harga dan masa bergerak dalam nisbah yang seimbang. Kipas Gann dilukis dari satu pivot (paras terendah ayunan). Setiap garis menunjukkan
          kelajuan kenaikan: <b className="text-ink">1x1</b> = satu unit harga bagi setiap satu unit masa (45°) — garis keseimbangan.
        </p>
        <svg viewBox="0 0 380 280" className="mt-5 w-full max-w-[460px]" role="img" aria-label="Rajah ilustrasi kipas Gann dari satu pivot">
          <rect x="0" y="0" width="380" height="280" rx="16" fill="var(--glass-hair)" />
          {fan.map((f, i) => {
            const ang = Math.atan(f.r);
            const x2 = O.x + Math.cos(ang) * L;
            const y2 = O.y - Math.sin(ang) * L;
            return (
              <g key={f.n}>
                <motion.line
                  x1={O.x}
                  y1={O.y}
                  x2={x2}
                  y2={y2}
                  stroke={GANN_COLOR[f.n] === "#111111" ? "var(--ink)" : GANN_COLOR[f.n]}
                  strokeWidth={f.n === "1x1" ? 2.5 : 1.5}
                  initial={{ pathLength: 0 }}
                  whileInView={{ pathLength: 1 }}
                  viewport={{ once: true }}
                  transition={{ duration: 1, delay: i * 0.12, ease: EASE }}
                />
                <text x={Math.min(x2 + 4, 350)} y={Math.max(y2, 16)} fontSize="11" fontFamily="var(--font-jetbrains), monospace" fill="var(--mute)">
                  {f.n}
                </text>
              </g>
            );
          })}
          <circle cx={O.x} cy={O.y} r="5" fill="var(--crimson, #e0574a)" />
          <text x={O.x + 8} y={O.y + 18} fontSize="10" fontFamily="var(--font-jetbrains), monospace" fill="var(--faint)">
            PIVOT (paras rendah)
          </text>
          <text x="300" y="270" fontSize="10" fontFamily="var(--font-jetbrains), monospace" fill="var(--faint)">
            MASA →
          </text>
        </svg>
        <p className="mt-2 text-[11px] text-faint">Rajah ilustrasi. Pada carta sebenar di atas, 1x1 dilaraskan supaya melalui pivot rendah dan puncak ayunan.</p>
      </div>
      <div className="space-y-5">
        {[
          ["Di atas 1x1 — Kuat", "Harga naik lebih laju daripada masa. Trend sihat; 1x1 ialah sokongan utama. Pullback ke 1x1 = peluang beli."],
          ["Antara 1x1 dan 1x2 — Sederhana", "Momentum perlahan tetapi trend masih utuh. 1x2 sokongan seterusnya; jangan kejar harga, tunggu pantulan."],
          ["Antara 1x2 dan 1x4 — Lemah", "Trend hilang tenaga. Kurangkan saiz, ketatkan cut loss. 1x4 ialah sokongan terakhir."],
          ["Di bawah 1x4 — Trend patah", "Kenaikan dari pivot ini sudah gagal. Tunggu pivot rendah baharu sebelum beli lagi."],
          ["Square of 9", "Paras harga ±45°/90°/135°/180° dari harga semasa (dikira dalam sen: (√harga ± n×0.125)²). Gunakan sebagai rintangan (+) dan sokongan (−) yang selari dengan TP & cut loss."],
          ["Kitaran masa", "30, 45, 60, 90, 120, 144, 180 hari dari pivot sering menjadi titik pusingan. Bila tarikh kitaran hampir, berjaga-jaga — trend boleh berbalik atau memecut."],
          ["Gabung dengan Fibonacci", "Zon terkuat ialah apabila retracement 50%–61.8% bertembung dengan garis Gann (cth. 1x1 atau 1x2). Di situlah entry pullback paling bernilai."],
        ].map(([t, d], i) => (
          <motion.div
            key={t}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.5, delay: i * 0.05, ease: EASE }}
            className="border-l-2 border-ink pl-4"
          >
            <p className="text-[14px] font-bold text-ink">{t}</p>
            <p className="mt-1 text-[13px] leading-relaxed text-mute">{d}</p>
          </motion.div>
        ))}
      </div>
    </div>
  );
}

