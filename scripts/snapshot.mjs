#!/usr/bin/env node
/**
 * Captures a REAL market snapshot (Yahoo Finance via this app's own API routes)
 * into src/data/snapshot/*.json. The static build (no server) ships this data
 * instead of placeholder prices, labelled with the time it was captured.
 *
 *   npm run dev            # in another terminal
 *   npm run snapshot       # or: node scripts/snapshot.mjs http://localhost:3000
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

const BASE = process.argv[2] ?? "http://localhost:3000";
const OUT = path.join(process.cwd(), "src", "data", "snapshot");
const TFS = ["15m", "1h", "4h", "1d", "1wk"];

const round = (x) => (Math.abs(x) >= 100 ? Math.round(x * 100) / 100 : Math.round(x * 10000) / 10000);

async function json(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

await mkdir(OUT, { recursive: true });

const live = await json(`${BASE}/api/stocks/live`);
const real = live.quotes.filter((q) => q.source === "yahoo" || q.source === "finnhub");
if (!real.length) throw new Error("Tiada harga sebenar diterima — semak sambungan ke Yahoo Finance.");

const capturedAt = new Date().toISOString();
await writeFile(
  path.join(OUT, "quotes.json"),
  JSON.stringify({ capturedAt, quotes: real.map((q) => ({ ...q, source: "snapshot" })) }),
);
console.log(`quotes: ${real.length}/${live.quotes.length} sebenar`);

const symbols = live.quotes.map((q) => q.symbol);
for (const tf of TFS) {
  const series = {};
  for (let i = 0; i < symbols.length; i += 20) {
    const batch = symbols.slice(i, i + 20);
    const j = await json(`${BASE}/api/stocks/candles?tf=${tf}&symbols=${encodeURIComponent(batch.join(","))}`);
    for (const s of j.series) {
      if (s.candles.length) series[s.symbol] = s.candles.map((c) => [c.t, round(c.o), round(c.h), round(c.l), round(c.c), c.v]);
    }
  }
  await writeFile(path.join(OUT, `candles-${tf}.json`), JSON.stringify({ capturedAt, tf, series }));
  console.log(`candles ${tf}: ${Object.keys(series).length} kaunter`);
}
console.log(`Snapshot disimpan ${capturedAt}`);

// ── Shariah universe (TradingView screener) + 6-month daily closes (Yahoo) ──
const sh = await json(`${BASE}/api/shariah`);
await writeFile(path.join(OUT, "shariah.json"), JSON.stringify({ ...sh, source: "snapshot" }));
console.log(`syariah: ${sh.rows.length} kaunter (TradingView)`);

const ysyms = [...new Set(sh.rows.map((r) => r[3]).filter(Boolean))];
const closes = {};
for (let i = 0; i < ysyms.length; i += 25) {
  const batch = ysyms.slice(i, i + 25);
  try {
    const j = await json(`${BASE}/api/stocks/candles?tf=1d&symbols=${encodeURIComponent(batch.join(","))}`);
    for (const s of j.series) {
      const c = s.candles.slice(-126);
      if (c.length > 5) closes[s.symbol] = [c[0].t, ...c.map((x) => round(x.c))];
    }
  } catch (e) {
    console.warn(`  batch ${i}: ${e.message}`);
  }
  await new Promise((r) => setTimeout(r, 400));
}
await writeFile(path.join(OUT, "shariah-closes.json"), JSON.stringify({ capturedAt: sh.capturedAt, closes }));
console.log(`syariah closes: ${Object.keys(closes).length}/${ysyms.length}`);

// ── Picks: SWING / BTST / INTRADAY with Fibonacci, Gann and back-tests ──
const picks = await json(`${BASE}/api/picks`);
await writeFile(path.join(OUT, "picks.json"), JSON.stringify({ ...picks, source: "snapshot" }));
console.log(`picks: ${Object.entries(picks.styles).map(([k, v]) => `${k} ${v.picks.length} (${v.variant})`).join(" · ")}`);

const ipo = await json(`${BASE}/api/ipo`);
await writeFile(path.join(OUT, "ipo.json"), JSON.stringify({ ...ipo, source: "snapshot" }));
console.log(`ipo: ${ipo.rows.length} IPO · ${ipo.rows.filter((r) => r.perf).length} dengan harga Yahoo`);
