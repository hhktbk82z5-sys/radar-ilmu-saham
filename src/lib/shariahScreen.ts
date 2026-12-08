/**
 * Shariah universe from TradingView's public stock screener.
 *
 * - Bursa Malaysia: every counter TradingView flags `is_shariah_compliant`
 *   (the SC Malaysia Shariah Advisory Council list).
 * - US: TradingView has no Shariah flag, so only this app's indicative AAOIFI
 *   list (Zoya/Musaffa screens) is included, clearly labelled as such.
 *
 * Wire format is compact rows (≈900 counters) shared by /api/shariah and the
 * baked snapshot in src/data/snapshot/shariah.json.
 */
import { US, tvSymbol } from "@/data/universe";

export const TV_COLUMNS = [
  "name",
  "description",
  "isin",
  "type",
  "sector",
  "industry",
  "close",
  "change",
  "change_abs",
  "volume",
  "average_volume_10d_calc",
  "market_cap_basic",
  "RSI",
  "EMA20",
  "EMA50",
  "ATR",
  "Recommend.All",
  "price_52_week_high",
  "price_52_week_low",
  "Perf.W",
  "Perf.1M",
  "Perf.3M",
  "Perf.YTD",
  "price_earnings_ttm",
  "dividends_yield_current",
] as const;

export type ShMarket = "MYX" | "US";
export type ShKind = "Saham" | "REIT" | "ETF";

export interface ShStock {
  tv: string; // MYX:TENAGA
  ticker: string; // TENAGA
  code: string; // 5347 (MYX) / NVDA (US)
  yahoo: string | null; // 5347.KL — for Yahoo candles
  name: string;
  market: ShMarket;
  kind: ShKind;
  sector: string;
  industry: string;
  price: number | null;
  chg: number | null; // %
  chgAbs: number | null;
  vol: number | null;
  avgVol: number | null;
  mcap: number | null;
  rsi: number | null;
  ema20: number | null;
  ema50: number | null;
  atr: number | null;
  rec: number | null; // TradingView technical rating, -1..1
  hi52: number | null;
  lo52: number | null;
  perfW: number | null;
  perf1M: number | null;
  perf3M: number | null;
  perfYTD: number | null;
  pe: number | null;
  dy: number | null;
  /** Who says it is Shariah-compliant. */
  shariahBy: "SC" | "AAOIFI";
}

/** Compact row: [tv, ticker, code, yahoo, name, market, kind, sector, industry, ...numbers]. */
export type ShRow = [string, string, string, string | null, string, ShMarket, ShKind, string, string, ...(number | null)[]];

export interface ShUniverse {
  capturedAt: string;
  source: "tradingview" | "snapshot";
  rows: ShRow[];
}

const NUM_KEYS = [
  "price", "chg", "chgAbs", "vol", "avgVol", "mcap", "rsi", "ema20", "ema50", "atr", "rec",
  "hi52", "lo52", "perfW", "perf1M", "perf3M", "perfYTD", "pe", "dy",
] as const;

export function decodeRow(r: ShRow): ShStock {
  const [tv, ticker, code, yahoo, name, market, kind, sector, industry, ...nums] = r;
  const s = { tv, ticker, code, yahoo, name, market, kind, sector, industry, shariahBy: market === "MYX" ? "SC" : "AAOIFI" } as ShStock;
  NUM_KEYS.forEach((k, i) => {
    (s as unknown as Record<string, number | null>)[k] = (nums[i] as number | null | undefined) ?? null;
  });
  return s;
}

/** Foreign-incorporated Bursa counters (non-MY ISIN): Bursa code as listed on Yahoo Finance. */
const FOREIGN: Record<string, string> = { MEDIAC: "5090", UMSINT: "5340", INCKEN: "2607", SINARAN: "5172" };

/**
 * Bursa ISIN → stock code + Yahoo symbol (checked against Yahoo, Dec 2026).
 * MY + board letter + code + class + digits:
 *   MYL5347OO009 → 5347.KL (ordinary)      MYL5106TO008 → 5106.KL (REIT units)
 *   MYL5235SS008 → 5235SS.KL (stapled)     MYL0839EA000 → 0839EA.KL (ETF)
 *   MYL03017O000 → 03017, LEAP/new 5-digit code — not on Yahoo (TradingView data only)
 */
export function bursaFromIsin(isin: string | null | undefined, ticker = ""): { code: string; yahoo: string | null } | null {
  const f = FOREIGN[ticker];
  if (f) return { code: f, yahoo: `${f}.KL` };
  const four = isin?.match(/^MY[A-Z](\d{4})(OO|TO|SS|EA|EB)\d{3}$/);
  if (four) {
    const [, code, cls] = four;
    if (cls === "OO" || cls === "TO") return { code, yahoo: `${code}.KL` };
    if (cls === "EB") return { code, yahoo: null };
    return { code, yahoo: `${code}${cls}.KL` };
  }
  const five = isin?.match(/^MY[A-Z](\d{5})O\d{3}$/);
  if (five) return { code: five[1], yahoo: null };
  return null;
}

const round = (x: unknown, dp = 4) => (typeof x === "number" && Number.isFinite(x) ? Number(x.toFixed(dp)) : null);

function kindOf(type: string, industry: string): ShKind {
  if (type === "fund" || type === "etf" || /exchange traded/i.test(industry)) return "ETF";
  if (/real estate investment trust/i.test(industry)) return "REIT";
  return "Saham";
}

type TVScan = { totalCount: number; data: { s: string; d: unknown[] }[] };

async function scan(market: "malaysia" | "america", body: object): Promise<TVScan> {
  const res = await fetch(`https://scanner.tradingview.com/${market}/scan`, {
    method: "POST",
    headers: { "Content-Type": "application/json", "User-Agent": "Mozilla/5.0 (compatible; RadarIlmuSaham/1.0)" },
    body: JSON.stringify({ columns: TV_COLUMNS, ...body }),
    signal: AbortSignal.timeout(12000),
    cache: "no-store",
  });
  if (!res.ok) throw new Error(`TradingView ${market} ${res.status}`);
  return (await res.json()) as TVScan;
}

function toRow(s: string, d: unknown[], market: ShMarket): ShRow | null {
  const v = Object.fromEntries(TV_COLUMNS.map((c, i) => [c, d[i]])) as Record<(typeof TV_COLUMNS)[number], unknown>;
  const ticker = String(v.name ?? s.split(":")[1] ?? "");
  let code = ticker;
  let yahoo: string | null = ticker;
  if (market === "MYX") {
    const b = bursaFromIsin(v.isin as string, ticker);
    if (!b) return null; // no ISIN → can't map to a Bursa code; skip rather than guess
    code = b.code;
    yahoo = b.yahoo;
  }
  const price = v.close as number;
  return [
    s,
    ticker,
    code,
    yahoo,
    String(v.description ?? ticker),
    market,
    kindOf(String(v.type ?? ""), String(v.industry ?? "")),
    String(v.sector ?? "—"),
    String(v.industry ?? "—"),
    round(price),
    round(v.change, 2),
    round(v.change_abs),
    round(v.volume, 0),
    round(v.average_volume_10d_calc, 0),
    round(v.market_cap_basic, 0),
    round(v.RSI, 1),
    round(v.EMA20),
    round(v.EMA50),
    round(v.ATR),
    round(v["Recommend.All"], 3),
    round(v.price_52_week_high),
    round(v.price_52_week_low),
    round(v["Perf.W"], 2),
    round(v["Perf.1M"], 2),
    round(v["Perf.3M"], 2),
    round(v["Perf.YTD"], 2),
    round(v.price_earnings_ttm, 2),
    round(v.dividends_yield_current, 2),
  ];
}

/** Fetch the full Shariah universe live from TradingView (server side). */
export async function fetchShariahUniverse(): Promise<ShUniverse> {
  const [my, us] = await Promise.all([
    scan("malaysia", {
      filter: [{ left: "is_shariah_compliant", operation: "equal", right: true }],
      range: [0, 2000],
      sort: { sortBy: "market_cap_basic", sortOrder: "desc" },
    }),
    scan("america", {
      symbols: { tickers: US.filter((i) => i.shariah === "patuh").map(tvSymbol) },
    }).catch(() => ({ totalCount: 0, data: [] }) as TVScan),
  ]);
  const rows: ShRow[] = [];
  for (const r of my.data) {
    const row = toRow(r.s, r.d, "MYX");
    if (row) rows.push(row);
  }
  for (const r of us.data) {
    const row = toRow(r.s, r.d, "US");
    if (row) rows.push(row);
  }
  if (!rows.length) throw new Error("TradingView tidak memulangkan data");
  return { capturedAt: new Date().toISOString(), source: "tradingview", rows };
}

/** TradingView's technical rating bands. */
export function ratingLabel(rec: number | null): { label: string; tone: "up" | "down" | "flat" } {
  if (rec === null) return { label: "—", tone: "flat" };
  if (rec >= 0.5) return { label: "Beli kuat", tone: "up" };
  if (rec >= 0.1) return { label: "Beli", tone: "up" };
  if (rec > -0.1) return { label: "Neutral", tone: "flat" };
  if (rec > -0.5) return { label: "Jual", tone: "down" };
  return { label: "Jual kuat", tone: "down" };
}

/** Accent-, case- and punctuation-insensitive search key. */
export function searchKey(s: ShStock): string {
  return norm(`${s.ticker} ${s.code} ${s.name} ${s.sector} ${s.industry}`);
}
export function norm(x: string): string {
  return x
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\b(bhd|berhad|holdings?|group|corp(oration)?|inc|ltd)\b/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}
