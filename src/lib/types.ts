export type Market = "MYX" | "US" | "INDEX";
export type Currency = "MYR" | "USD" | "PTS";
export type ShariahStatus = "patuh" | "tidak" | "semak";
export type QuoteSource = "finnhub" | "finnhub-ws" | "yahoo" | "snapshot" | "rujukan";
export type Timeframe = "15m" | "1h" | "4h" | "1d" | "1wk";

export interface Candle {
  t: number; // epoch ms
  o: number;
  h: number;
  l: number;
  c: number;
  v: number;
}

export interface Quote {
  symbol: string;
  price: number;
  prevClose: number;
  change: number;
  changePct: number;
  open?: number;
  high?: number;
  low?: number;
  volume?: number;
  name?: string;
  source: QuoteSource;
  ts: number;
}

export type FeedState = "live" | "partial" | "no-key" | "error";

export interface LiveResponse {
  quotes: Quote[];
  feeds: {
    finnhub: FeedState;
    yahoo: FeedState;
    liveCount: number;
    total: number;
  };
  serverTime: string; // ISO
  serverTimeMYT: string;
}

export interface CandlesResponse {
  tf: Timeframe;
  series: { symbol: string; candles: Candle[]; source: "yahoo" | "none" }[];
}

export type SetupTag = "BREAKOUT" | "PULLBACK" | "VOLUM ≥ 1.5X" | "BTST" | "SWING" | "INTRADAY";
