import { bursaFromIsin } from "./shariahScreen";
import { median, type Board, type IpoPayload, type IpoPerf, type IpoRow, type SectorStat } from "./ipo";

const SINCE = Date.UTC(2024, 0, 1) / 1000;

const COLS = [
  "name", "description", "isin", "sector", "industry", "type",
  "ipo_offer_date", "ipo_offer_price", "ipo_deal_amount", "ipo_offered_shares", "ipo_offered_shares_primary", "ipo_offered_shares_secondary", "ipo_market_cap",
  "close", "change", "market_cap_basic", "total_shares_outstanding", "float_shares_percent_current", "average_volume_30d_calc", "is_shariah_compliant",
  "total_revenue_ttm", "total_revenue_fy", "net_income_ttm", "net_income_fy", "total_revenue_yoy_growth_fy", "net_income_yoy_growth_fy",
  "gross_margin_ttm", "gross_margin_fy", "net_margin_ttm", "net_margin_fy", "return_on_equity_fq", "return_on_equity_fy", "return_on_assets_fq",
  "debt_to_equity_fq", "current_ratio_fq", "cash_n_short_term_invest_fq", "total_debt_fq", "total_equity_fq", "total_assets_fq",
  "free_cash_flow_ttm", "free_cash_flow_fy", "price_earnings_ttm", "price_book_fq", "price_sales_current", "dividends_yield_current", "number_of_employees",
] as const;
type Col = (typeof COLS)[number];

const n = (x: unknown) => (typeof x === "number" && Number.isFinite(x) ? x : null);
const r4 = (x: number | null, dp = 4) => (x === null ? null : Number(x.toFixed(dp)));

async function tv(body: object): Promise<{ s: string; d: unknown[] }[]> {
  const res = await fetch("https://scanner.tradingview.com/malaysia/scan", {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (compatible; RadarIlmuSaham/1.0)" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`TradingView ${res.status}`);
  return ((await res.json()) as { data: { s: string; d: unknown[] }[] }).data;
}

function boardOf(isin: string): Board {
  if (/^MYQ/.test(isin)) return "ACE";
  if (/^MY[A-Z]\d{5}/.test(isin)) return "LEAP";
  return "Main";
}

/** Daily bars since listing, from Yahoo. */
async function since(symbol: string, fromSec: number): Promise<{ t: number; o: number; h: number; l: number; c: number }[]> {
  for (const host of ["query1", "query2"]) {
    try {
      const url = `https://${host}.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&period1=${fromSec - 86400 * 3}&period2=${Math.floor(Date.now() / 1000)}`;
      const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0 (compatible; RadarIlmuSaham/1.0)" }, signal: AbortSignal.timeout(8000), cache: "no-store" });
      if (!res.ok) continue;
      const j = (await res.json()) as { chart?: { result?: { timestamp?: number[]; indicators: { quote: { open: number[]; high: number[]; low: number[]; close: number[] }[] } }[] } };
      const r = j.chart?.result?.[0];
      const q = r?.indicators.quote[0];
      if (!r?.timestamp || !q) continue;
      return r.timestamp
        .map((t, i) => ({ t: t * 1000, o: q.open[i], h: q.high[i], l: q.low[i], c: q.close[i] }))
        .filter((x) => [x.o, x.h, x.l, x.c].every((v) => typeof v === "number" && Number.isFinite(v) && v > 0));
    } catch {
      /* next host */
    }
  }
  return [];
}

function perf(bars: Awaited<ReturnType<typeof since>>, offer: number | null): IpoPerf | null {
  if (!bars.length) return null;
  const at = (k: number) => (offer && bars.length > k ? (bars[k].c / offer - 1) * 100 : null);
  let pk = 0;
  let tr = 0;
  bars.forEach((b, i) => {
    if (b.h > bars[pk].h) pk = i;
    if (b.l < bars[tr].l) tr = i;
  });
  const step = Math.max(1, Math.ceil(bars.length / 100));
  const closes: [number, number][] = bars.filter((_, i) => i % step === 0 || i === bars.length - 1).map((b) => [b.t, r4(b.c)!]);
  return {
    firstT: bars[0].t,
    day1Open: r4(bars[0].o),
    day1Close: r4(bars[0].c),
    day1High: r4(bars[0].h),
    peak: r4(bars[pk].h),
    peakT: bars[pk].t,
    trough: r4(bars[tr].l),
    troughT: bars[tr].t,
    ret1m: r4(at(21), 2),
    ret3m: r4(at(63), 2),
    ret6m: r4(at(126), 2),
    aboveOfferPct: offer ? r4((bars.filter((b) => b.c >= offer).length / bars.length) * 100, 1) : null,
    sessions: bars.length,
    closes,
  };
}

/** Median P/E, P/B, margin and ROE per sector across every Bursa stock: the yardstick for IPO valuations. */
async function sectorStats(): Promise<Record<string, SectorStat>> {
  const rows = await tv({
    columns: ["sector", "price_earnings_ttm", "price_book_fq", "net_margin_ttm", "return_on_equity_fq"],
    filter: [{ left: "type", operation: "equal", right: "stock" }, { left: "market_cap_basic", operation: "greater", right: 50_000_000 }],
    range: [0, 2000],
  });
  const by: Record<string, number[][]> = {};
  for (const r of rows) {
    const [s, pe, pb, nm, roe] = r.d as [string, number, number, number, number];
    if (!s) continue;
    (by[s] ??= [[], [], [], []]);
    if (n(pe) !== null && pe > 0 && pe < 200) by[s][0].push(pe);
    if (n(pb) !== null && pb > 0) by[s][1].push(pb);
    if (n(nm) !== null) by[s][2].push(nm);
    if (n(roe) !== null) by[s][3].push(roe);
  }
  return Object.fromEntries(
    Object.entries(by).map(([s, [pe, pb, nm, roe]]) => [s, { pe: r4(median(pe), 2), pb: r4(median(pb), 2), netMargin: r4(median(nm), 2), roe: r4(median(roe), 2), n: pe.length }]),
  );
}

export async function computeIpo(): Promise<IpoPayload> {
  const [rows, sectors] = await Promise.all([
    tv({ columns: COLS, filter: [{ left: "ipo_offer_date", operation: "egreater", right: SINCE }], range: [0, 500], sort: { sortBy: "ipo_offer_date", sortOrder: "desc" } }),
    sectorStats(),
  ]);
  const base = rows.map((r) => {
    const v = Object.fromEntries(COLS.map((c, i) => [c, r.d[i]])) as Record<Col, unknown>;
    const isin = String(v.isin ?? "");
    const b = bursaFromIsin(isin, String(v.name));
    const deal = n(v.ipo_deal_amount);
    const offered = n(v.ipo_offered_shares);
    const derived = n(v.ipo_offer_price) === null && deal !== null && offered ? deal / offered : null;
    const offer = n(v.ipo_offer_price) ?? (derived !== null ? Math.round(derived * 200) / 200 : null); // half-sen grid
    const ipoMcap = n(v.ipo_market_cap) ?? (offer && n(v.total_shares_outstanding) ? offer * (n(v.total_shares_outstanding) as number) : null);
    const price = n(v.close) ?? 0;
    const row: IpoRow = {
      tv: r.s,
      ticker: String(v.name),
      name: String(v.description ?? v.name),
      code: b?.code ?? "",
      yahoo: b?.yahoo ?? null,
      board: boardOf(isin),
      sector: String(v.sector ?? "—"),
      industry: String(v.industry ?? "—"),
      shariah: v.is_shariah_compliant === true ? true : v.is_shariah_compliant === false ? false : null,
      listT: (n(v.ipo_offer_date) ?? 0) * 1000,
      offer: r4(offer),
      offerDerived: derived !== null,
      dealAmount: r4(deal, 0),
      offered: r4(offered, 0),
      primary: r4(n(v.ipo_offered_shares_primary), 0),
      secondary: r4(n(v.ipo_offered_shares_secondary), 0),
      ipoMcap: r4(ipoMcap, 0),
      shares: r4(n(v.total_shares_outstanding), 0),
      price,
      chg: r4(n(v.change), 2),
      mcap: r4(n(v.market_cap_basic), 0),
      float: r4(n(v.float_shares_percent_current), 1),
      valueTraded: n(v.average_volume_30d_calc) !== null ? r4((n(v.average_volume_30d_calc) as number) * price, 0) : null,
      fund: {
        revenue: n(v.total_revenue_ttm) ?? n(v.total_revenue_fy),
        netIncome: n(v.net_income_fy) ?? n(v.net_income_ttm),
        revGrowth: r4(n(v.total_revenue_yoy_growth_fy), 1),
        niGrowth: r4(n(v.net_income_yoy_growth_fy), 1),
        grossMargin: r4(n(v.gross_margin_ttm) ?? n(v.gross_margin_fy), 1),
        netMargin: r4(n(v.net_margin_ttm) ?? n(v.net_margin_fy), 1),
        roe: r4(n(v.return_on_equity_fq) ?? n(v.return_on_equity_fy), 1),
        roa: r4(n(v.return_on_assets_fq), 1),
        de: r4(n(v.debt_to_equity_fq), 2),
        current: r4(n(v.current_ratio_fq), 2),
        cash: n(v.cash_n_short_term_invest_fq),
        debt: n(v.total_debt_fq),
        equity: n(v.total_equity_fq),
        assets: n(v.total_assets_fq),
        fcf: n(v.free_cash_flow_ttm) ?? n(v.free_cash_flow_fy),
        pe: r4(n(v.price_earnings_ttm), 1),
        pb: r4(n(v.price_book_fq), 2),
        ps: r4(n(v.price_sales_current), 2),
        divYield: r4(n(v.dividends_yield_current), 2),
        employees: n(v.number_of_employees),
      },
      perf: null,
    };
    return row;
  });

  // Yahoo since listing, 12 at a time.
  for (let i = 0; i < base.length; i += 12) {
    await Promise.all(
      base.slice(i, i + 12).map(async (r) => {
        if (!r.yahoo) return;
        r.perf = perf(await since(r.yahoo, Math.floor(r.listT / 1000)), r.offer);
      }),
    );
  }
  return { capturedAt: new Date().toISOString(), source: "live", sectors, rows: base };
}
