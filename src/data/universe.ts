import type { Currency, Market, ShariahStatus } from "@/lib/types";

export interface Instrument {
  symbol: string; // feed symbol: "1155.KL", "NVDA", "^KLSE"
  code: string; // display code: "1155", "NVDA", "FBMKLCI"
  short: string;
  name: string;
  market: Market;
  currency: Currency;
  /** Indicative Shariah status. MYX = SC Malaysia list; US = AAOIFI screen via Zoya/Musaffa. Always verify. */
  shariah: ShariahStatus;
  /** Fallback reference price — NOT live. Shown with a RUJUKAN badge when no feed answers. */
  ref: number;
  /** Fetched via Finnhub REST + WebSocket when a key exists. */
  finnhub?: boolean;
  hero?: boolean;
  /** TradingView symbol, e.g. MYX:MAYBANK or NASDAQ:NVDA. Falls back via tvSymbol(). */
  tv?: string;
}

export const INDEX: Instrument = {
  symbol: "^KLSE",
  code: "FBMKLCI",
  short: "FBMKLCI",
  name: "FTSE Bursa Malaysia KLCI",
  market: "INDEX",
  currency: "PTS",
  shariah: "semak",
  ref: 1610,
  hero: true,
  tv: "FTSEMYX:FBMKLCI",
};

export const BURSA: Instrument[] = [
  { symbol: "1155.KL", code: "1155", short: "MAYBANK", name: "Malayan Banking Bhd", market: "MYX", currency: "MYR", shariah: "tidak", ref: 10.2, tv: "MYX:MAYBANK", hero: true },
  { symbol: "5347.KL", code: "5347", short: "TENAGA", name: "Tenaga Nasional Bhd", market: "MYX", currency: "MYR", shariah: "patuh", ref: 13.4, tv: "MYX:TENAGA", hero: true },
  { symbol: "0166.KL", code: "0166", short: "INARI", name: "Inari Amertron Bhd", market: "MYX", currency: "MYR", shariah: "patuh", ref: 2.55, tv: "MYX:INARI", hero: true },
  { symbol: "5329.KL", code: "5329", short: "AZAMJAYA", name: "Azam Jaya Bhd", market: "MYX", currency: "MYR", shariah: "patuh", ref: 1.05, tv: "MYX:AZAMJAYA", hero: true },
  { symbol: "1023.KL", code: "1023", short: "CIMB", name: "CIMB Group Holdings Bhd", market: "MYX", currency: "MYR", shariah: "tidak", ref: 7.6, tv: "MYX:CIMB" },
  { symbol: "7035.KL", code: "7035", short: "CCK", name: "CCK Consolidated Holdings Bhd", market: "MYX", currency: "MYR", shariah: "patuh", ref: 1.2, tv: "MYX:CCK" },
  { symbol: "6139.KL", code: "6139", short: "TAKAFUL", name: "Syarikat Takaful Malaysia Keluarga Bhd", market: "MYX", currency: "MYR", shariah: "patuh", ref: 3.4, tv: "MYX:TAKAFUL" },
  { symbol: "0482.KL", code: "0482", short: "MYDCD", name: "MyDCD Berhad", market: "MYX", currency: "MYR", shariah: "patuh", ref: 0.47, tv: "MYX:MYDCD" },
];

const us = (symbol: string, name: string, shariah: ShariahStatus, ref: number, extra: Partial<Instrument> = {}): Instrument => ({
  symbol,
  code: symbol,
  short: symbol,
  name,
  market: "US",
  currency: "USD",
  shariah,
  ref,
  ...extra,
});

export const US: Instrument[] = [
  us("NVDA", "NVIDIA Corp", "patuh", 180, { finnhub: true, hero: true }),
  us("AAPL", "Apple Inc", "patuh", 230, { finnhub: true, hero: true }),
  us("TSLA", "Tesla Inc", "patuh", 340, { finnhub: true, hero: true }),
  us("AMD", "Advanced Micro Devices", "patuh", 160, { finnhub: true, hero: true }),
  us("ADBE", "Adobe Inc", "patuh", 380, { finnhub: true, hero: true }),
  us("AVGO", "Broadcom Inc", "semak", 300, { finnhub: true, hero: true }),
  us("MSFT", "Microsoft Corp", "patuh", 500, { finnhub: true }),
  us("META", "Meta Platforms", "semak", 700, { finnhub: true }),
  us("GOOGL", "Alphabet Inc (A)", "patuh", 200),
  us("AMZN", "Amazon.com Inc", "semak", 225),
  us("NFLX", "Netflix Inc", "tidak", 1100),
  us("CRM", "Salesforce Inc", "patuh", 260),
  us("ORCL", "Oracle Corp", "semak", 230),
  us("INTC", "Intel Corp", "semak", 24),
  us("QCOM", "Qualcomm Inc", "patuh", 160),
  us("TXN", "Texas Instruments", "patuh", 190),
  us("MU", "Micron Technology", "patuh", 120),
  us("ASML", "ASML Holding NV", "patuh", 750),
  us("TSM", "Taiwan Semiconductor ADR", "patuh", 230),
  us("SHOP", "Shopify Inc", "patuh", 140),
  us("UBER", "Uber Technologies", "semak", 90),
  us("PLTR", "Palantir Technologies", "patuh", 150),
  us("CRWD", "CrowdStrike Holdings", "patuh", 450),
  us("PANW", "Palo Alto Networks", "patuh", 190),
  us("NOW", "ServiceNow Inc", "patuh", 950),
  us("AMAT", "Applied Materials", "patuh", 170),
  us("LRCX", "Lam Research", "patuh", 95),
  us("COST", "Costco Wholesale", "patuh", 950),
];

export const STOCKS: Instrument[] = [...BURSA, ...US];
export const ALL: Instrument[] = [INDEX, ...STOCKS];
export const HERO: Instrument[] = ALL.filter((i) => i.hero);
export const BY_SYMBOL: Record<string, Instrument> = Object.fromEntries(ALL.map((i) => [i.symbol, i]));

export const SHARIAH_LABEL: Record<ShariahStatus, string> = {
  patuh: "Patuh Syariah",
  tidak: "Tidak Patuh",
  semak: "Perlu Semak",
};

const US_EXCHANGE: Record<string, string> = {"NVDA": "NASDAQ", "AAPL": "NASDAQ", "TSLA": "NASDAQ", "AMD": "NASDAQ", "ADBE": "NASDAQ", "AVGO": "NASDAQ", "MSFT": "NASDAQ", "META": "NASDAQ", "GOOGL": "NASDAQ", "AMZN": "NASDAQ", "NFLX": "NASDAQ", "CRM": "NYSE", "ORCL": "NYSE", "INTC": "NASDAQ", "QCOM": "NASDAQ", "TXN": "NASDAQ", "MU": "NASDAQ", "ASML": "NASDAQ", "TSM": "NYSE", "SHOP": "NYSE", "UBER": "NYSE", "PLTR": "NASDAQ", "CRWD": "NASDAQ", "PANW": "NASDAQ", "NOW": "NYSE", "AMAT": "NASDAQ", "LRCX": "NASDAQ", "COST": "NASDAQ"};

/** Resolve the TradingView symbol for an instrument. */
export function tvSymbol(i: Instrument): string {
  if (i.tv) return i.tv;
  if (i.market === "US") return `${US_EXCHANGE[i.symbol] ?? "NASDAQ"}:${i.symbol}`;
  if (i.market === "INDEX") return "FTSEMYX:FBMKLCI";
  return `MYX:${i.code}`;
}

export function shariahRef(i: Instrument): string {
  return i.market === "US" ? "AAOIFI · Zoya/Musaffa" : i.market === "MYX" ? "SC Malaysia" : "—";
}
