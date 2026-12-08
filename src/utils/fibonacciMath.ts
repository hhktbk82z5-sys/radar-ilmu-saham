export type FibTrend = "up" | "down";

export const RETRACEMENTS = [0, 0.236, 0.382, 0.5, 0.618, 0.786, 1] as const;
export const EXTENSIONS = [1.272, 1.618, 2, 2.618] as const;

export interface FibLevel {
  ratio: number;
  label: string;
  price: number;
  kind: "retracement" | "extension";
  golden: boolean; // inside 38.2% – 61.8% zone
}

/**
 * Uptrend pullback: swing drawn Low → High, retracements measured down from the high,
 * extensions projected above the low.  Downtrend bounce mirrors it.
 */
export function fibLevels(swingLow: number, swingHigh: number, trend: FibTrend): FibLevel[] {
  const lo = Math.min(swingLow, swingHigh);
  const hi = Math.max(swingLow, swingHigh);
  const range = hi - lo;
  const ret: FibLevel[] = RETRACEMENTS.map((r) => ({
    ratio: r,
    label: r === 0.618 ? "61.8% (Golden Pocket)" : `${(r * 100).toFixed(1)}%`,
    price: trend === "up" ? hi - range * r : lo + range * r,
    kind: "retracement",
    golden: r >= 0.382 && r <= 0.618,
  }));
  const ext: FibLevel[] = EXTENSIONS.map((e) => ({
    ratio: e,
    label: `${(e * 100).toFixed(1)}%`,
    price: trend === "up" ? lo + range * e : hi - range * e,
    kind: "extension",
    golden: false,
  }));
  return [...ret, ...ext];
}

export function goldenZone(swingLow: number, swingHigh: number, trend: FibTrend) {
  const lv = fibLevels(swingLow, swingHigh, trend);
  const a = lv.find((l) => l.ratio === 0.382)!.price;
  const b = lv.find((l) => l.ratio === 0.618)!.price;
  return { top: Math.max(a, b), bottom: Math.min(a, b) };
}

/** Suggested plan from a fib grid: entry 61.8%, stop just beyond 78.6%, TPs at 127.2 / 161.8 / 200. */
export function fibPlan(swingLow: number, swingHigh: number, trend: FibTrend) {
  const lv = fibLevels(swingLow, swingHigh, trend);
  const p = (r: number, k: FibLevel["kind"]) => lv.find((l) => l.ratio === r && l.kind === k)!.price;
  const entry = p(0.618, "retracement");
  const stop = p(0.786, "retracement");
  return {
    entry,
    stop,
    tp1: p(1.272, "extension"),
    tp2: p(1.618, "extension"),
    tp3: p(2, "extension"),
  };
}
