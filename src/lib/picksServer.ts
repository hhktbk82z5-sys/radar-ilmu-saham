import { bursaFromIsin } from "./shariahScreen";
import { yahooCandles } from "./yahoo";
import type { Candle } from "./types";
import {
  STYLES,
  STYLE_META,
  VARIANTS,
  backtest,
  fibSwing,
  gann,
  mergeBt,
  plan,
  toRows,
  type Check,
  type Pick,
  type PicksPayload,
  type Style,
  type StyleResult,
  type VariantId,
  type VariantResult,
} from "./picks";

const COLS = [
  "name", "description", "isin", "sector", "open", "high", "low", "close", "change", "change_from_open",
  "volume", "relative_volume_10d_calc", "average_volume_30d_calc", "EMA10", "EMA20", "EMA50", "EMA200",
  "RSI", "MACD.macd", "MACD.signal", "ADX", "ADX+DI", "ADX-DI", "ATR", "VWAP",
  "close|15", "EMA10|15", "EMA20|15", "RSI|15", "MACD.macd|15", "MACD.signal|15",
  "close|60", "EMA20|60", "EMA50|60", "RSI|60",
  "close[1]", "change[1]", "MACD.macd[1]", "MACD.signal[1]", "High.1M",
] as const;
type Col = (typeof COLS)[number];
type TVRow = { s: string; v: Record<Col, number | string | null> };

const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
const f2 = (x: number | null, d = 1) => (x === null ? "—" : x.toFixed(d));

async function scanShariah(): Promise<TVRow[]> {
  const res = await fetch("https://scanner.tradingview.com/malaysia/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (compatible; RadarIlmuSaham/1.0)" },
    body: JSON.stringify({
      columns: COLS,
      filter: [
        { left: "is_shariah_compliant", operation: "equal", right: true },
        { left: "type", operation: "equal", right: "stock" },
        { left: "close", operation: "egreater", right: 0.1 },
      ],
      range: [0, 2000],
      sort: { sortBy: "market_cap_basic", sortOrder: "desc" },
    }),
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`TradingView ${res.status}`);
  const j = (await res.json()) as { data: { s: string; d: unknown[] }[] };
  return j.data.map((r) => ({ s: r.s, v: Object.fromEntries(COLS.map((c, i) => [c, r.d[i] as number | string | null])) as TVRow["v"] }));
}

/** Indicator confluence for one strategy variant, from TradingView's live values. Null when a required condition fails. */
function screen(id: VariantId, r: TVRow): { score: number; checks: Check[] } | null {
  const v = (c: Col) => n(r.v[c]);
  const close = v("close");
  if (close === null) return null;
  const e10 = v("EMA10"), e20 = v("EMA20"), e50 = v("EMA50"), e200 = v("EMA200"), rs = v("RSI");
  const relv = v("relative_volume_10d_calc") ?? 0;
  const vwap = v("VWAP");
  const checks: (Check & { w: number; req?: boolean })[] = [];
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
    case "B_BRK": {
      const h1m = v("High.1M");
      add("Tutup di paras tinggi 1 bulan", !!h1m && close >= h1m * 0.995, `Tinggi 1B ${f2(h1m, 3)}`, 2, true);
      add("Naik ≥ 1% hari ini", (v("change") ?? 0) >= 1, `${f2(v("change"), 2)}%`, 1.5, true);
      add("Volum ≥ 1.2× purata", relv >= 1.2, `${f2(relv)}× purata`, 1.5);
      add("Harga > VWAP", (vwap ?? Infinity) < close, `VWAP ${f2(vwap, 3)}`, 1);
      add("RSI(14) < 80", rs !== null && rs < 80, `RSI ${f2(rs)}`, 0.5);
      break;
    }
    case "B_MOM": {
      add("Naik 2 hari berturut", (v("change") ?? 0) > 0 && (v("change[1]") ?? 0) > 0, `${f2(v("change[1]"), 2)}% · ${f2(v("change"), 2)}%`, 2, true);
      add("RSI(14) 60–80", rs !== null && rs >= 60 && rs <= 80, `RSI ${f2(rs)}`, 1.5, true);
      add("Harga > EMA10", !!e10 && close > e10, `EMA10 ${f2(e10, 3)}`, 1);
      add("Volum ≥ 1× purata", relv >= 1, `${f2(relv)}×`, 1);
      add("Harga > VWAP", (vwap ?? Infinity) < close, `VWAP ${f2(vwap, 3)}`, 1);
      break;
    }
    case "I_EMA": {
      const c15 = v("close|15"), a15 = v("EMA20|15"), b15 = v("EMA10|15"), r15 = v("RSI|15");
      add("15m: harga > EMA20 & EMA10 > EMA20", !!(c15 && a15 && b15 && c15 > a15 && b15 > a15), `EMA20(15m) ${f2(a15, 3)}`, 1.5, true);
      add("15m: RSI 50–70", r15 !== null && r15 >= 50 && r15 <= 70, `RSI ${f2(r15)}`, 1);
      add("15m: MACD > isyarat", (v("MACD.macd|15") ?? 0) > (v("MACD.signal|15") ?? 0), `MACD ${f2(v("MACD.macd|15"), 4)}`, 1);
      add("Harga > VWAP", (vwap ?? Infinity) < close, `VWAP ${f2(vwap, 3)}`, 1.5, true);
      add("Volum relatif ≥ 1.2", relv >= 1.2, `${f2(relv)}×`, 1);
      add("Naik dari harga buka", (v("change_from_open") ?? 0) > 0, `${f2(v("change_from_open"), 2)}%`, 0.5);
      break;
    }
    case "I_VWAP": {
      const gap = vwap ? (close / vwap - 1) * 100 : null;
      add("Harga di atas VWAP (≤ 0.8%)", gap !== null && gap > 0 && gap <= 0.8, `${f2(gap, 2)}% atas VWAP`, 2, true);
      add("Naik dari harga buka", (v("change_from_open") ?? 0) > 0, `${f2(v("change_from_open"), 2)}%`, 1);
      add("15m: RSI > 50", (v("RSI|15") ?? 0) > 50, `RSI ${f2(v("RSI|15"))}`, 1);
      add("15m: harga > EMA20", (v("close|15") ?? 0) > (v("EMA20|15") ?? Infinity), `EMA20(15m) ${f2(v("EMA20|15"), 3)}`, 1);
      add("Volum relatif ≥ 1", relv >= 1, `${f2(relv)}×`, 1);
      break;
    }
    case "I_MOM": {
      const c60 = v("close|60"), a60 = v("EMA20|60"), b60 = v("EMA50|60"), r60 = v("RSI|60");
      add("1j: harga > EMA20 > EMA50", !!(c60 && a60 && b60 && c60 > a60 && a60 > b60), `EMA20(1j) ${f2(a60, 3)}`, 2, true);
      add("1j: RSI 55–75", r60 !== null && r60 >= 55 && r60 <= 75, `RSI ${f2(r60)}`, 1.5);
      add("Volum ≥ 1.5× purata", relv >= 1.5, `${f2(relv)}×`, 1.5);
      add("Harga > VWAP", (vwap ?? Infinity) < close, `VWAP ${f2(vwap, 3)}`, 1);
      break;
    }
  }
  if (checks.some((c) => c.req && !c.ok)) return null;
  const total = checks.reduce((s, c) => s + c.w, 0);
  const got = checks.reduce((s, c) => s + (c.ok ? c.w : 0), 0);
  return { score: (got / total) * 100, checks: checks.map(({ label, ok, value }) => ({ label, ok, value })) };
}

const CANDIDATES = 10;
const PICKS = 6;
const BASKET = 24;
const TRIM: Record<Style, number> = { SWING: 160, BTST: 60, INTRADAY: 120 };

/** Candle cache for one run: daily (2 years) and 1-hour (3 months) per Yahoo symbol. */
type Hist = (sym: string, tf: "1d" | "1h") => Promise<Candle[]>;
function histCache(): Hist {
  const m = new Map<string, Promise<Candle[]>>();
  return (sym, tf) => {
    const k = `${sym}|${tf}`;
    let p = m.get(k);
    if (!p) {
      p = yahooCandles(sym, tf, tf === "1d" ? "2y" : "3mo").catch(() => []);
      m.set(k, p);
    }
    return p;
  };
}

const yahooOf = (r: TVRow) => bursaFromIsin(r.v.isin as string, String(r.v.name));
const btTf = (style: Style): "1d" | "1h" => (style === "INTRADAY" ? "1h" : "1d");

/** Back-test every variant of a style on the most liquid Shariah stocks; best expectancy wins. */
async function compare(style: Style, basket: TVRow[], hist: Hist): Promise<VariantResult[]> {
  const series = await Promise.all(basket.map((r) => hist(yahooOf(r)!.yahoo!, btTf(style))));
  return VARIANTS[style].map((v) => ({ ...v, bt: mergeBt(series.filter((c) => c.length > 80).map((c) => backtest(style, v.id, c))) }));
}

function best(list: VariantResult[]): VariantId {
  const score = (x: VariantResult) => (x.bt.trades >= 15 ? (x.bt.avgRet ?? -99) : -100 + x.bt.trades);
  return [...list].sort((a, b) => score(b) - score(a) || (b.bt.winRate ?? 0) - (a.bt.winRate ?? 0))[0].id;
}

async function runStyle(style: Style, rows: TVRow[], basket: TVRow[], hist: Hist): Promise<StyleResult> {
  const meta = STYLE_META[style];
  const cmp = await compare(style, basket, hist);
  const variant = best(cmp);
  const minValue = style === "SWING" ? 300_000 : 1_000_000;
  const liquid = rows.filter((r) => (n(r.v.average_volume_30d_calc) ?? 0) * (n(r.v.close) ?? 0) >= minValue);
  const passed = liquid
    .map((r) => ({ r, s: screen(variant, r) }))
    .filter((x): x is { r: TVRow; s: NonNullable<ReturnType<typeof screen>> } => !!x.s && x.s.score >= 55)
    .sort((a, b) => b.s.score - a.s.score || (n(b.r.v.volume) ?? 0) * (n(b.r.v.close) ?? 0) - (n(a.r.v.volume) ?? 0) * (n(a.r.v.close) ?? 0));

  const verified = await Promise.all(
    passed.slice(0, CANDIDATES).map(async ({ r, s }): Promise<Pick | null> => {
      const b = yahooOf(r);
      if (!b?.yahoo) return null;
      const [cBt, cChart] = await Promise.all([hist(b.yahoo, btTf(style)), hist(b.yahoo, meta.tf)]);
      if (cBt.length < 60 || cChart.length < 30) return null;
      const c = [...cChart];
      // TradingView's live close is fresher than Yahoo's last bar.
      const tvClose = n(r.v.close)!;
      const last = c[c.length - 1];
      c[c.length - 1] = { ...last, c: tvClose, h: Math.max(last.h, tvClose), l: Math.min(last.l, tvClose) };
      const fib = fibSwing(c, meta.lookback);
      const pl = plan(style, c, fib, { vwap: n(r.v.VWAP), dayLow: n(r.v.low), atrDaily: n(r.v.ATR) });
      if (!pl) return null;
      const bt = backtest(style, variant, cBt);
      const g = gann(c, fib, meta.tf === "1d");
      const wr = bt.trades >= 3 && bt.winRate !== null ? bt.winRate : 50;
      const { loIdx: _a, hiIdx: _b, ...fibOut } = fib;
      return {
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
        // Confluence now (60%) + this rule's own record on the stock (40%), minus a Gann trend penalty.
        rank: s.score * 0.6 + wr * 0.4 - (g.status === "patah" ? 12 : g.status === "lemah" ? 5 : 0),
        checks: s.checks,
        plan: pl,
        fib: fibOut,
        gann: g,
        bt,
        tf: meta.tf,
        candles: toRows(c.slice(-TRIM[style])),
      };
    }),
  );
  const ok = verified.filter((x): x is Pick => !!x).sort((a, b) => b.rank - a.rank);
  return {
    variant,
    compare: cmp,
    basket: basket.length,
    scanned: rows.length,
    passed: passed.length,
    verified: ok.length,
    agg: mergeBt(ok.map((p) => p.bt)),
    picks: ok.slice(0, PICKS),
  };
}

export async function computePicks(): Promise<PicksPayload> {
  const rows = await scanShariah();
  const hist = histCache();
  const basket = [...rows]
    .filter((r) => yahooOf(r)?.yahoo)
    .sort((a, b) => (n(b.v.average_volume_30d_calc) ?? 0) * (n(b.v.close) ?? 0) - (n(a.v.average_volume_30d_calc) ?? 0) * (n(a.v.close) ?? 0))
    .slice(0, BASKET);
  const results: StyleResult[] = [];
  for (const s of STYLES) results.push(await runStyle(s, rows, basket, hist)); // sequential: shares the candle cache
  return {
    capturedAt: new Date().toISOString(),
    source: "live",
    styles: Object.fromEntries(STYLES.map((s, i) => [s, results[i]])) as Record<Style, StyleResult>,
  };
}
