import { bursaFromIsin } from "./shariahScreen";
import { yahooCandles } from "./yahoo";
import type { Candle } from "./types";
import {
  MARKET_STYLES,
  STYLE_META,
  VARIANTS,
  backtest,
  indicators,
  signal,
  liveChecks,
  fibSwing,
  gann,
  mergeBt,
  plan,
  toRows,
  type Check,
  type Pick,
  type PMarket,
  type PicksPayload,
  type Style,
  type StyleResult,
  type VariantId,
  type VariantResult,
  type WCheck,
} from "./picks";

const COLS = [
  "name", "description", "isin", "sector", "open", "high", "low", "close", "change", "change_from_open",
  "volume", "relative_volume_10d_calc", "average_volume_30d_calc", "EMA10", "EMA20", "EMA50", "EMA200",
  "RSI", "MACD.macd", "MACD.signal", "ADX", "ADX+DI", "ADX-DI", "ATR", "VWAP",
  "close|15", "EMA10|15", "EMA20|15", "RSI|15", "MACD.macd|15", "MACD.signal|15",
  "close|60", "EMA20|60", "EMA50|60", "RSI|60",
  "close[1]", "change[1]", "MACD.macd[1]", "MACD.signal[1]", "High.1M", "SMA200", "SMA5",
  // US Shariah screen (AAOIFI financial ratios + business activity)
  "industry", "market_cap_basic", "total_debt", "cash_n_short_term_invest_fq",
  // classic swing setups (stage 1 only; the daily chart confirms each signal)
  "SMA50", "SMA150", "price_52_week_high", "price_52_week_low", "DonchCh20.Upper", "BB.upper",
  "Ichimoku.CLine", "Ichimoku.BLine",
] as const;
type Col = (typeof COLS)[number];
type TVRow = { s: string; v: Record<Col, number | string | null> };

const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
const f2 = (x: number | null, d = 1) => (x === null ? "—" : x.toFixed(d));

async function tvScan(market: "malaysia" | "america", filter: object[]): Promise<TVRow[]> {
  const res = await fetch(`https://scanner.tradingview.com/${market}/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (compatible; RadarIlmuSaham/1.0)" },
    body: JSON.stringify({ columns: COLS, filter, range: [0, 3000], sort: { sortBy: "market_cap_basic", sortOrder: "desc" } }),
    signal: AbortSignal.timeout(20000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`TradingView ${res.status}`);
  const j = (await res.json()) as { data: { s: string; d: unknown[] }[] };
  return j.data.map((r) => ({ s: r.s, v: Object.fromEntries(COLS.map((c, i) => [c, r.d[i] as number | string | null])) as TVRow["v"] }));
}

/** Bursa: every counter on the SC Malaysia Shariah list (TradingView's `is_shariah_compliant`). */
const scanShariah = () =>
  tvScan("malaysia", [
    { left: "is_shariah_compliant", operation: "equal", right: true },
    { left: "type", operation: "equal", right: "stock" },
    { left: "close", operation: "egreater", right: 0.1 },
  ]);

/** Business activities AAOIFI Standard 21 rules out (TradingView industry names). */
const US_HARAM = new Set([
  "Beverages: Alcoholic", "Tobacco", "Casinos/Gaming", "Movies/Entertainment", "Broadcasting", "Cable/Satellite TV",
  "Media Conglomerates", "Aerospace & Defense", "Hotels/Resorts/Cruise lines", "Restaurants", "Food: Meat/Fish/Dairy",
  "Investment Trusts/Mutual Funds",
]);
export const US_RULE =
  "Saringan indikatif AAOIFI: bukan bank, insurans, REIT, arak, tembakau, judi, hiburan, pertahanan, hotel, restoran; hutang < 30% & tunai + pelaburan < 30% daripada permodalan pasaran. Saham ≥ USD 2 bilion, harga ≥ USD 5.";

/** US: liquid NYSE/NASDAQ stocks, then the AAOIFI business + 30% debt / cash screens (indicative — TradingView has no US Shariah flag). */
async function scanUS(): Promise<{ rows: TVRow[]; listed: number }> {
  const all = await tvScan("america", [
    { left: "type", operation: "equal", right: "stock" },
    { left: "exchange", operation: "in_range", right: ["NASDAQ", "NYSE", "AMEX"] },
    { left: "market_cap_basic", operation: "egreater", right: 2e9 },
    { left: "close", operation: "egreater", right: 5 },
  ]);
  const rows = all.filter((r) => {
    const sector = String(r.v.sector ?? ""), industry = String(r.v.industry ?? "");
    if (sector === "Finance" && industry !== "Real Estate Development") return false;
    if (US_HARAM.has(industry)) return false;
    const mcap = n(r.v.market_cap_basic), debt = n(r.v.total_debt), cash = n(r.v.cash_n_short_term_invest_fq);
    if (!mcap || debt === null || cash === null) return false;
    return debt / mcap < 0.3 && cash / mcap < 0.3;
  });
  return { rows, listed: all.length };
}

/** Stage-1 confluence for one strategy variant, from TradingView's live values. Null when a required condition fails. */
function screen(id: VariantId, r: TVRow): { score: number; checks: WCheck[] } | null {
  const v = (c: Col) => n(r.v[c]);
  const close = v("close");
  if (close === null) return null;
  const e10 = v("EMA10"), e20 = v("EMA20"), e50 = v("EMA50"), e200 = v("EMA200"), rs = v("RSI");
  const relv = v("relative_volume_10d_calc") ?? 0;
  const vwap = v("VWAP");
  const checks: WCheck[] = [];
  const add = (label: string, ok: boolean, value: string, w: number, req = false) => checks.push({ label, ok, value, w, req });
  const adx = () => add("ADX ≥ 20 & +DI > −DI", (v("ADX") ?? 0) >= 20 && (v("ADX+DI") ?? 0) > (v("ADX-DI") ?? 0), `ADX ${f2(v("ADX"))}`, 1);

  switch (id) {
    case "S_PULL": {
      add("Trend: harga > EMA50 > EMA200", !!(e50 && e200 && close > e50 && e50 > e200), `EMA50 ${f2(e50, 3)} · EMA200 ${f2(e200, 3)}`, 2, true);
      add("EMA20 > EMA50", !!(e20 && e50 && e20 > e50), `EMA20 ${f2(e20, 3)}`, 1);
      const d = e20 ? (close / e20 - 1) * 100 : null;
      add("Pullback dekat EMA20 (−1% hingga +4%)", d !== null && d >= -1 && d <= 4, `${f2(d)}% dari EMA20`, 1.5);
      add("RSI(14) 45–65", rs !== null && rs >= 45 && rs <= 65, `RSI ${f2(rs)}`, 1);
      add("MACD > garis isyarat", (v("MACD.macd") ?? 0) > (v("MACD.signal") ?? 0), `MACD ${f2(v("MACD.macd"), 4)}`, 1);
      adx();
      break;
    }
    case "S_BRK": {
      const h1m = v("High.1M");
      add("Tutup ≥ 98% paras tinggi 1 bulan", !!h1m && close >= h1m * 0.98, `Tinggi 1B ${f2(h1m, 3)}`, 2, true);
      add("Naik dari semalam", close > (v("close[1]") ?? Infinity), `Semalam ${f2(v("close[1]"), 3)}`, 1, true);
      add("Volum ≥ 1.5× purata", relv >= 1.5, `${f2(relv)}× purata`, 1.5);
      add("Harga > EMA50", !!e50 && close > e50, `EMA50 ${f2(e50, 3)}`, 1);
      add("RSI(14) < 75 (belum terlebih beli)", rs !== null && rs < 75, `RSI ${f2(rs)}`, 0.5);
      adx();
      break;
    }
    case "S_MACD": {
      const m = v("MACD.macd"), sg = v("MACD.signal"), m1 = v("MACD.macd[1]"), s1 = v("MACD.signal[1]");
      add("MACD baru silang atas isyarat", m !== null && sg !== null && m1 !== null && s1 !== null && m > sg && m1 <= s1, `MACD ${f2(m, 4)}`, 2, true);
      add("Harga > EMA50", !!e50 && close > e50, `EMA50 ${f2(e50, 3)}`, 1.5, true);
      add("RSI(14) > 50", rs !== null && rs > 50, `RSI ${f2(rs)}`, 1);
      add("EMA20 > EMA50", !!(e20 && e50 && e20 > e50), `EMA20 ${f2(e20, 3)}`, 1);
      add("Volum ≥ 1× purata", relv >= 1, `${f2(relv)}×`, 0.5);
      adx();
      break;
    }
    case "S_TT": {
      const a = v("SMA50"), b = v("SMA150"), c2 = v("SMA200"), hi = v("price_52_week_high"), lo = v("price_52_week_low");
      add("Peringkat 2: harga > SMA50 > SMA150 > SMA200", !!(a && b && c2 && close > a && a > b && b > c2), `SMA50 ${f2(a, 3)} · SMA200 ${f2(c2, 3)}`, 2, true);
      add("≥ 30% atas paras rendah 52 minggu", !!lo && close >= lo * 1.3, `Rendah 52M ${f2(lo, 3)}`, 1, true);
      add("≤ 25% dari paras tinggi 52 minggu", !!hi && close >= hi * 0.75, `Tinggi 52M ${f2(hi, 3)}`, 1, true);
      add("Volum ≥ 1.4× purata (hari pecah)", relv >= 1.4, `${f2(relv)}× purata`, 1);
      add("RSI(14) > 60 (kekuatan relatif)", rs !== null && rs > 60, `RSI ${f2(rs)}`, 1);
      break;
    }
    case "S_TURTLE": {
      const dc = v("DonchCh20.Upper");
      add("Harga di paras tertinggi 20 hari", !!dc && close >= dc * 0.995, `Donchian ${f2(dc, 3)}`, 2, true);
      add("Naik dari semalam", close > (v("close[1]") ?? Infinity), `Semalam ${f2(v("close[1]"), 3)}`, 1, true);
      add("Harga > EMA200 (trend besar naik)", !!e200 && close > e200, `EMA200 ${f2(e200, 3)}`, 1);
      add("Volum ≥ 1.2× purata", relv >= 1.2, `${f2(relv)}×`, 1);
      adx();
      break;
    }
    case "S_WEIN": {
      const m = v("SMA150");
      add("Harga baru di atas SMA150 (≤ 8%)", !!m && close > m && close <= m * 1.08, `SMA150 ${f2(m, 3)}`, 2, true);
      add("Naik dari semalam", close > (v("close[1]") ?? Infinity), `Semalam ${f2(v("close[1]"), 3)}`, 1, true);
      add("Volum ≥ 1.5× purata", relv >= 1.5, `${f2(relv)}× purata`, 1.5);
      break;
    }
    case "S_BB": {
      const u = v("BB.upper");
      add("Tutup atas jalur Bollinger atas", !!u && close > u, `Jalur atas ${f2(u, 3)}`, 2, true);
      add("Harga > EMA50", !!e50 && close > e50, `EMA50 ${f2(e50, 3)}`, 1);
      add("Volum ≥ 1.2× purata", relv >= 1.2, `${f2(relv)}×`, 1);
      break;
    }
    case "S_ICHI": {
      const t = v("Ichimoku.CLine"), k = v("Ichimoku.BLine");
      add("Tenkan > Kijun", !!(t && k && t > k), `Tenkan ${f2(t, 3)} · Kijun ${f2(k, 3)}`, 2, true);
      add("Harga > Kijun", !!k && close > k, `Kijun ${f2(k, 3)}`, 1, true);
      add("Harga > EMA50", !!e50 && close > e50, `EMA50 ${f2(e50, 3)}`, 1);
      break;
    }
    case "B_RSI2": {
      const s200 = v("SMA200"), s5 = v("SMA5");
      add("Trend naik: harga > SMA200", !!s200 && close > s200, `SMA200 ${f2(s200, 3)}`, 2, true);
      add("Harga < SMA5 (sedang jatuh)", !!s5 && close < s5, `SMA5 ${f2(s5, 3)}`, 1, true);
      add("Turun hari ini", (v("change") ?? 0) < 0, `${f2(v("change"), 2)}%`, 1);
      break;
    }
    case "B_IBS": {
      const s200 = v("SMA200"), hi = v("high"), lo = v("low");
      const ibs = hi !== null && lo !== null && hi > lo ? (close - lo) / (hi - lo) : null;
      add("Trend naik: harga > SMA200", !!s200 && close > s200, `SMA200 ${f2(s200, 3)}`, 2, true);
      add("IBS < 0.2 (tutup dekat paras terendah)", ibs !== null && ibs < 0.2, ibs === null ? "—" : `IBS ${ibs.toFixed(2)}`, 2, true);
      break;
    }
    case "B_STR": {
      const hi = v("high"), lo = v("low");
      const pos = hi !== null && lo !== null && hi > lo ? (close - lo) / (hi - lo) : null;
      add("Naik ≥ 1.5% hari ini", (v("change") ?? 0) >= 1.5, `${f2(v("change"), 2)}%`, 1.5, true);
      add("Tutup di 25% teratas julat hari", pos !== null && pos >= 0.75, pos === null ? "—" : `${Math.round(pos * 100)}% julat`, 1.5);
      add("Volum ≥ 1.5× purata", relv >= 1.5, `${f2(relv)}× purata`, 1.5);
      add("RSI(14) 55–75", rs !== null && rs >= 55 && rs <= 75, `RSI ${f2(rs)}`, 1);
      add("Harga > EMA20 > EMA50", !!(e20 && e50 && close > e20 && e20 > e50), `EMA20 ${f2(e20, 3)}`, 1, true);
      add("Harga > VWAP", (vwap ?? Infinity) < close, `VWAP ${f2(vwap, 3)}`, 1);
      break;
    }
    case "I_ORB": {
      add("Naik dari harga buka", (v("change_from_open") ?? 0) > 0, `${f2(v("change_from_open"), 2)}%`, 1, true);
      add("Volum relatif hari ini ≥ 1.5", relv >= 1.5, `${f2(relv)}×`, 1);
      add("Harga > VWAP", (vwap ?? Infinity) < close, `VWAP ${f2(vwap, 3)}`, 1);
      break;
    }
    case "I_VWAP": {
      const gap = vwap ? (close / vwap - 1) * 100 : null;
      add("Harga di atas VWAP", gap !== null && gap > 0, `${f2(gap, 2)}% atas VWAP`, 2, true);
      add("Naik dari harga buka", (v("change_from_open") ?? 0) > 0, `${f2(v("change_from_open"), 2)}%`, 1);
      add("Volum relatif ≥ 1", relv >= 1, `${f2(relv)}×`, 1);
      break;
    }
    case "I_LW": {
      add("Naik dari harga buka", (v("change_from_open") ?? 0) > 0, `${f2(v("change_from_open"), 2)}%`, 1, true);
      add("Volum relatif ≥ 1", relv >= 1, `${f2(relv)}×`, 1);
      break;
    }
  }
  return finish(checks);
}

function finish(checks: WCheck[]): { score: number; checks: WCheck[] } | null {
  if (checks.some((c) => c.req && !c.ok)) return null;
  const total = checks.reduce((s, c) => s + c.w, 0);
  const got = checks.reduce((s, c) => s + (c.ok ? c.w : 0), 0);
  return { score: total ? (got / total) * 100 : 0, checks };
}

/** How many screened stocks get their candles checked (stage 2 decides for BTST / intraday). */
const CANDIDATES: Record<Style, number> = { SWING: 300, BTST: 300, INTRADAY: 300 };
/** Every verified stock is shown. The top FULL keep the long chart; the rest a shorter one to keep the payload light. */
const FULL = 20;
const SHORT_BARS = 50;
/** Trim float noise from Yahoo prices (4 dp) and volumes (integers) to keep the snapshot light. */
const slim = (rows: ReturnType<typeof toRows>) => rows.map(([t, o, h, l, c, v]) => [t, +o.toFixed(4), +h.toFixed(4), +l.toFixed(4), +c.toFixed(4), Math.round(v)] as ReturnType<typeof toRows>[number]);
const BASKET = 30;
const TRIM: Record<Style, number> = { SWING: 160, BTST: 60, INTRADAY: 120 };

/** Candle cache for one run: daily and 1-hour bars, 2 years each, per Yahoo symbol. */
type Hist = (sym: string, tf: "1d" | "1h") => Promise<Candle[]>;
function histCache(): Hist {
  const m = new Map<string, Promise<Candle[]>>();
  return (sym, tf) => {
    const k = `${sym}|${tf}`;
    let p = m.get(k);
    if (!p) {
      p = yahooCandles(sym, tf, "2y").catch(() => []);
      m.set(k, p);
    }
    return p;
  };
}

const yahooOf = (r: TVRow, m: PMarket = "MYX") =>
  m === "US" ? { code: String(r.v.name), yahoo: String(r.v.name).replace(/\./g, "-") } : bursaFromIsin(r.v.isin as string, String(r.v.name));
const btTf = (style: Style): "1d" | "1h" => (style === "INTRADAY" ? "1h" : "1d");

/** Back-test every variant of a style on the most liquid Shariah stocks; best expectancy wins. */
async function compare(style: Style, m: PMarket, basket: TVRow[], hist: Hist): Promise<VariantResult[]> {
  const series = await Promise.all(basket.map((r) => hist(yahooOf(r, m)!.yahoo!, btTf(style))));
  return VARIANTS[style].map((v) => ({ ...v, bt: mergeBt(series.filter((c) => c.length > 80).map((c) => backtest(style, v.id, c, m))) }));
}

function best(list: VariantResult[]): VariantId {
  const score = (x: VariantResult) => (x.bt.trades >= 15 ? (x.bt.avgRet ?? -99) : -100 + x.bt.trades);
  return [...list].sort((a, b) => score(b) - score(a) || (b.bt.winRate ?? 0) - (a.bt.winRate ?? 0))[0].id;
}

/** Stage-1 floor: the original weighted swing screens need a decent confluence; the chart-confirmed ones are decided in stage 2. */
const FLOOR: Partial<Record<VariantId, number>> = { S_PULL: 55, S_BRK: 55, S_MACD: 55 };
const DAILY_CONFIRM = new Set<VariantId>(["S_TT", "S_TURTLE", "S_WEIN", "S_BB", "S_ICHI"]);

async function runStyle(style: Style, m: PMarket, rows: TVRow[], basket: TVRow[], hist: Hist): Promise<StyleResult> {
  const meta = STYLE_META[style];
  const cmp = await compare(style, m, basket, hist);
  const variant = best(cmp);
  // Every strategy that made money after costs on this market's basket is used; if none did, only the least-bad one.
  const avg = (id: VariantId) => cmp.find((x) => x.id === id)?.bt.avgRet ?? -99;
  const proven = cmp.filter((x) => x.bt.trades >= 15 && (x.bt.avgRet ?? -1) > 0).sort((a, b) => (b.bt.avgRet ?? 0) - (a.bt.avgRet ?? 0)).map((x) => x.id);
  const used = proven.length ? proven : [variant];
  // Minimum average daily turnover: RM for Bursa, USD for the US.
  const minValue = m === "US" ? (style === "SWING" ? 20e6 : 50e6) : style === "SWING" ? 300_000 : 1_000_000;
  const liquid = rows.filter((r) => (n(r.v.average_volume_30d_calc) ?? 0) * (n(r.v.close) ?? 0) >= minValue);
  type Hit = { id: VariantId; s: NonNullable<ReturnType<typeof screen>> };
  const passed = liquid
    .map((r) => ({
      r,
      hits: used
        .map((id) => ({ id, s: screen(id, r) }))
        .filter((h): h is Hit => !!h.s && h.s.score >= (style === "SWING" ? (FLOOR[h.id] ?? 0) : 0)),
    }))
    .filter((x) => x.hits.length > 0)
    .sort((a, b) => Math.max(...b.hits.map((h) => h.s.score)) - Math.max(...a.hits.map((h) => h.s.score)) || (n(b.r.v.volume) ?? 0) * (n(b.r.v.close) ?? 0) - (n(a.r.v.volume) ?? 0) * (n(a.r.v.close) ?? 0));
  const others = VARIANTS[style].map((v) => v.id).filter((id) => !used.includes(id));

  const verified = await Promise.all(
    passed.slice(0, CANDIDATES[style]).map(async ({ r, hits }): Promise<Pick | null> => {
      const b = yahooOf(r, m);
      if (!b?.yahoo) return null;
      const [cBt, cChart] = await Promise.all([hist(b.yahoo, btTf(style)), hist(b.yahoo, meta.tf)]);
      if (cBt.length < 60 || cChart.length < 30) return null;
      const c = [...cChart];
      // TradingView's live close is fresher than Yahoo's last bar.
      const tvClose = n(r.v.close)!;
      const last = c[c.length - 1];
      c[c.length - 1] = { ...last, c: tvClose, h: Math.max(last.h, tvClose), l: Math.min(last.l, tvClose) };
      // Stage 2: rules TradingView cannot screen (RSI(2), first hour, session VWAP, chart-confirmed setups) on the real candles.
      const cLive = [...cBt];
      const lb = cLive[cLive.length - 1];
      if (style !== "INTRADAY") cLive[cLive.length - 1] = { ...lb, c: tvClose, h: Math.max(lb.h, tvClose), l: Math.min(lb.l, tvClose) };
      const fired = hits
        .map((h) => {
          const live = liveChecks(h.id, cLive, tvClose);
          const fs = finish([...h.s.checks, ...live.checks]);
          return fs ? { id: h.id, s: fs, live } : null;
        })
        .filter((x): x is { id: VariantId; s: { score: number; checks: WCheck[] }; live: ReturnType<typeof liveChecks> } => !!x)
        .sort((a, b) => avg(b.id) - avg(a.id) || b.s.score - a.s.score);
      if (!fired.length) return null;
      const top = fired[0];
      const s = top.s;
      const live = top.live;
      const fib = fibSwing(c, meta.lookback);
      const pl = plan(style, c, fib, { vwap: n(r.v.VWAP), dayLow: n(r.v.low), atrDaily: n(r.v.ATR), variant: top.id, orb: live.orb, exitTarget: live.exitTarget, market: m });
      if (!pl) return null;
      const bt = backtest(style, top.id, cBt, m);
      const g = gann(c, fib, meta.tf === "1d");
      const wr = bt.trades >= 3 && bt.winRate !== null ? bt.winRate : 50;
      // Other famous setups of this style that fire on the chart too (daily styles only).
      let also: VariantId[] = [];
      if (style !== "INTRADAY") {
        const d = indicators(cLive, false);
        also = others.filter((id) => signal(id, d, cLive.length - 1));
      }
      const agree = fired.length - 1 + also.length;
      const { loIdx: _a, hiIdx: _b, ...fibOut } = fib;
      return {
        market: m,
        tv: r.s,
        ticker: String(r.v.name),
        code: b.code,
        yahoo: b.yahoo,
        name: String(r.v.description),
        sector: String(r.v.sector ?? "—"),
        price: tvClose,
        chg: n(r.v.change) ?? 0,
        valueTraded: (n(r.v.average_volume_30d_calc) ?? 0) * tvClose,
        score: s.score,
        // Confluence now (60%) + this rule's own record on the stock (40%), + agreement between setups, − a Gann trend penalty.
        rank: s.score * 0.6 + wr * 0.4 + Math.min(agree, 4) * 4 - (g.status === "patah" ? 12 : g.status === "lemah" ? 5 : 0),
        checks: s.checks.map(({ label, ok, value }) => ({ label, ok, value })),
        plan: pl,
        fib: fibOut,
        // Gann angles are straight lines in bar space: the two end points draw the same line.
        // Keep the start, the point at the last candle and the projected (future) points — the chart needs one slot per future bar.
        gann: {
          ...g,
          angles: g.angles.map((x) => {
            const lastT = c[c.length - 1].t;
            const past = x.pts.filter((q) => q[0] <= lastT);
            const fut = x.pts.filter((q) => q[0] > lastT);
            const keep = past.length > 2 ? [past[0], past[past.length - 1]] : past;
            return { ...x, pts: [...keep, ...fut].map(([t, v]) => [t, +v.toFixed(4)] as [number, number]) };
          }),
        },
        bt,
        tf: meta.tf,
        candles: slim(toRows(c.slice(-TRIM[style]))),
        by: fired.map((x) => x.id),
        also,
      };
    }),
  );
  const ok = verified.filter((x): x is Pick => !!x).sort((a, b) => b.rank - a.rank);
  return {
    market: m,
    liquid: liquid.length,
    used,
    variant: used[0],
    compare: cmp,
    basket: basket.length,
    scanned: rows.length,
    passed: passed.length,
    verified: ok.length,
    agg: mergeBt(ok.map((p) => p.bt)),
    picks: ok.map((p, i) => (i < FULL ? p : { ...p, candles: p.candles.slice(-SHORT_BARS) })),
  };
}

const basketOf = (rows: TVRow[], m: PMarket) =>
  [...rows]
    .filter((r) => yahooOf(r, m)?.yahoo)
    .sort((a, b) => (n(b.v.average_volume_30d_calc) ?? 0) * (n(b.v.close) ?? 0) - (n(a.v.average_volume_30d_calc) ?? 0) * (n(a.v.close) ?? 0))
    .slice(0, BASKET);

async function runMarket(m: PMarket, rows: TVRow[], hist: Hist): Promise<Partial<Record<Style, StyleResult>>> {
  const basket = basketOf(rows, m);
  const out: Partial<Record<Style, StyleResult>> = {};
  for (const s of MARKET_STYLES[m]) out[s] = await runStyle(s, m, rows, basket, hist); // sequential: shares the candle cache
  return out;
}

export async function computePicks(): Promise<PicksPayload> {
  const hist = histCache();
  const [rows, us] = await Promise.all([scanShariah(), scanUS().catch(() => null)]);
  const styles = (await runMarket("MYX", rows, hist)) as Record<Style, StyleResult>;
  const usRes = us ? await runMarket("US", us.rows, hist).catch(() => undefined) : undefined;
  return {
    capturedAt: new Date().toISOString(),
    source: "live",
    styles,
    ...(usRes && us ? { us: usRes, usUniverse: { listed: us.listed, passed: us.rows.length, rule: US_RULE } } : {}),
  };
}
