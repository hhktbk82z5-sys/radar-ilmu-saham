export type CalcMarket = "MYX" | "US";

export interface CostConfig {
  market: CalcMarket;
  brokeragePct: number; // e.g. 0.08 (%)
  minBrokerage: number; // RM8 / USD
  sstPct: number; // service tax on brokerage + clearing, e.g. 8 (%)
  clearingPct: number; // 0.03 (%)
  clearingCap: number; // RM1,000 cap on Bursa clearing fee
  stampPer1000: number; // RM1.50 per RM1,000 or part thereof (MYX); 0 for US
  stampCap: number; // RM1,000 cap
}

export const DEFAULT_MYX: CostConfig = {
  market: "MYX",
  brokeragePct: 0.08,
  minBrokerage: 8,
  sstPct: 8,
  clearingPct: 0.03,
  clearingCap: 1000,
  stampPer1000: 1.5,
  stampCap: 1000,
};

export const DEFAULT_US: CostConfig = {
  market: "US",
  brokeragePct: 0.1,
  minBrokerage: 1,
  sstPct: 0,
  clearingPct: 0,
  clearingCap: 0,
  stampPer1000: 0,
  stampCap: 0,
};

export const LOT_SIZE = 100;

/** Bursa Malaysia tick size by price band (sen). US: USD 0.01. */
export function tickSize(price: number, market: CalcMarket): number {
  if (market === "US") return 0.01;
  if (price < 1) return 0.005;
  if (price < 10) return 0.01;
  if (price < 100) return 0.02;
  return 0.1;
}

export function roundToTick(price: number, market: CalcMarket, mode: "up" | "down" | "near" = "near"): number {
  const t = tickSize(price, market);
  const f = mode === "up" ? Math.ceil : mode === "down" ? Math.floor : Math.round;
  return +(f(price / t - 1e-9 * (mode === "up" ? 1 : -1)) * t).toFixed(4);
}

export interface Costs {
  brokerage: number;
  clearing: number;
  stamp: number;
  sst: number;
  total: number;
}

/** Cost of one side (buy or sell) of a contract with gross value `value`. */
export function contractCosts(value: number, cfg: CostConfig): Costs {
  if (value <= 0) return { brokerage: 0, clearing: 0, stamp: 0, sst: 0, total: 0 };
  const brokerage = Math.max((value * cfg.brokeragePct) / 100, cfg.minBrokerage);
  const clearingRaw = (value * cfg.clearingPct) / 100;
  const clearing = cfg.clearingCap > 0 ? Math.min(clearingRaw, cfg.clearingCap) : clearingRaw;
  const stampRaw = cfg.stampPer1000 > 0 ? Math.ceil(value / 1000) * cfg.stampPer1000 : 0;
  const stamp = cfg.stampCap > 0 ? Math.min(stampRaw, cfg.stampCap) : stampRaw;
  const sst = ((brokerage + clearing) * cfg.sstPct) / 100;
  return { brokerage, clearing, stamp, sst, total: brokerage + clearing + stamp + sst };
}

export interface PlanInput {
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

export interface PlanOutput {
  valid: boolean;
  error?: string;
  direction: "long";
  effEntry: number;
  effStop: number;
  units: number;
  lots: number; // MYX only
  positionValue: number;
  buyCosts: Costs;
  capitalRequired: number;
  breakeven: number;
  riskBudget: number;
  maxRisk: number; // actual loss if stopped incl. both sides' costs
  limitedBy: "risiko" | "peruntukan" | "modal";
  targets: { label: string; price: number; netProfit: number; rrr: number }[];
  rrrWarning: boolean;
}

/** Net P&L of a long position closed at `exitPrice`. */
export function netPnL(units: number, entry: number, exitPrice: number, cfg: CostConfig): number {
  const buyVal = units * entry;
  const sellVal = units * exitPrice;
  return sellVal - buyVal - contractCosts(buyVal, cfg).total - contractCosts(sellVal, cfg).total;
}

/** Lowest exit price (rounded up to tick) where net P&L >= 0. */
export function breakevenPrice(units: number, entry: number, cfg: CostConfig): number {
  if (units <= 0) return entry;
  const buyVal = units * entry;
  const totalBuy = buyVal + contractCosts(buyVal, cfg).total;
  let p = totalBuy / units;
  for (let i = 0; i < 8; i++) {
    const sellCosts = contractCosts(units * p, cfg).total;
    p = (totalBuy + sellCosts) / units;
  }
  return roundToTick(p, cfg.market, "up");
}

export function computePlan(inp: PlanInput): PlanOutput {
  const { cfg } = inp;
  const tick = tickSize(inp.entry, cfg.market);
  const effEntry = inp.entry + inp.slippageTicks * tick;
  const effStop = inp.stop - inp.slippageTicks * tickSize(inp.stop, cfg.market);
  const empty: PlanOutput = {
    valid: false,
    direction: "long",
    effEntry,
    effStop,
    units: 0,
    lots: 0,
    positionValue: 0,
    buyCosts: contractCosts(0, cfg),
    capitalRequired: 0,
    breakeven: 0,
    riskBudget: 0,
    maxRisk: 0,
    limitedBy: "risiko",
    targets: [],
    rrrWarning: false,
  };
  if (!(inp.capital > 0 && inp.entry > 0 && inp.stop > 0)) return { ...empty, error: "Isi modal, harga masuk dan cut loss." };
  if (inp.stop >= inp.entry) return { ...empty, error: "Cut loss mesti di bawah harga masuk (posisi beli)." };

  const riskBudget = (inp.capital * inp.riskPct) / 100;
  const perUnitRisk = effEntry - effStop;
  const step = cfg.market === "MYX" ? LOT_SIZE : 1;
  const floorStep = (n: number) => Math.max(0, Math.floor(n / step) * step);

  let byRisk = floorStep(riskBudget / perUnitRisk);
  // Shrink until total loss at stop incl. both sides' costs is within the budget
  while (byRisk > 0 && -netPnL(byRisk, effEntry, effStop, cfg) > riskBudget) byRisk -= step;
  const byAlloc = floorStep((inp.capital * (inp.allocationPct / 100)) / effEntry);
  let byCapital = floorStep(inp.capital / effEntry);
  while (byCapital > 0 && byCapital * effEntry + contractCosts(byCapital * effEntry, cfg).total > inp.capital) byCapital -= step;

  const units = Math.min(byRisk, byAlloc, byCapital);
  const limitedBy: PlanOutput["limitedBy"] = units === byRisk ? "risiko" : units === byAlloc ? "peruntukan" : "modal";
  if (units <= 0) {
    return {
      ...empty,
      riskBudget,
      error: cfg.market === "MYX" ? "Risiko terlalu kecil untuk 1 lot (100 unit). Besarkan risiko % atau rapatkan cut loss." : "Risiko terlalu kecil untuk 1 saham.",
    };
  }

  const positionValue = units * effEntry;
  const buyCosts = contractCosts(positionValue, cfg);
  const maxRisk = -netPnL(units, effEntry, effStop, cfg);
  const targets = [
    { label: "TP1", price: inp.tp1 },
    { label: "TP2", price: inp.tp2 },
    { label: "TP3", price: inp.tp3 },
  ]
    .filter((t) => t.price > 0)
    .map((t) => {
      const netProfit = netPnL(units, effEntry, t.price, cfg);
      return { ...t, netProfit, rrr: maxRisk > 0 ? netProfit / maxRisk : 0 };
    });

  return {
    valid: true,
    direction: "long",
    effEntry,
    effStop,
    units,
    lots: cfg.market === "MYX" ? units / LOT_SIZE : 0,
    positionValue,
    buyCosts,
    capitalRequired: positionValue + buyCosts.total,
    breakeven: breakevenPrice(units, effEntry, cfg),
    riskBudget,
    maxRisk,
    limitedBy,
    targets,
    rrrWarning: targets.length > 0 && targets[0].rrr < 1.5,
  };
}

/** Average down / pyramiding: combine existing position with additional tranches. */
export function averagePosition(tranches: { price: number; units: number }[]) {
  const units = tranches.reduce((s, t) => s + (t.units > 0 ? t.units : 0), 0);
  const cost = tranches.reduce((s, t) => s + (t.units > 0 && t.price > 0 ? t.units * t.price : 0), 0);
  return { units, cost, avg: units > 0 ? cost / units : 0 };
}

export function compound(start: number, monthlyPct: number, months: number, monthlyAdd: number) {
  const rows: { month: number; balance: number; contributed: number; gain: number }[] = [];
  let bal = start;
  let contributed = start;
  for (let m = 1; m <= months; m++) {
    bal = bal * (1 + monthlyPct / 100) + monthlyAdd;
    contributed += monthlyAdd;
    rows.push({ month: m, balance: bal, contributed, gain: bal - contributed });
  }
  return rows;
}
