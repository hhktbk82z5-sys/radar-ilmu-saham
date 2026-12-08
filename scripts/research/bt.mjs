// Research back-test: BTST & intraday strategies from books / papers, on liquid Bursa Shariah stocks.
import fs from "fs";
const D = JSON.parse(fs.readFileSync(new URL("./data.json", import.meta.url)));
const FEE_ON = 0.0042; // overnight round trip: brokerage 0.08%x2 + clearing 0.03%x2 + stamp 0.1%x2
const FEE_ID = 0.0036; // intraday brokerage 0.05%x2
const tick = (p) => (p < 1 ? 0.005 : p < 10 ? 0.01 : p < 100 ? 0.02 : 0.1);
const bars = (a) => a.map(([t, o, h, l, c, v]) => ({ t, o, h, l, c, v: v || 0, day: new Date((t + 8 * 3600) * 1000).toISOString().slice(0, 10) }));

const sma = (a, n) => a.map((_, i) => (i < n - 1 ? NaN : a.slice(i - n + 1, i + 1).reduce((s, x) => s + x, 0) / n));
const ema = (a, n) => { const k = 2 / (n + 1); let e = a[0]; return a.map((x, i) => (e = i ? x * k + e * (1 - k) : x)); };
function rsi(c, n) {
  const out = Array(c.length).fill(NaN); let g = 0, l = 0;
  for (let i = 1; i < c.length; i++) {
    const d = c[i] - c[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (i <= n) { g += up / n; l += dn / n; if (i === n) out[i] = 100 - 100 / (1 + g / (l || 1e-9)); }
    else { g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n; out[i] = 100 - 100 / (1 + g / (l || 1e-9)); }
  }
  return out;
}
function atr(b, n = 14) {
  const tr = b.map((x, i) => (i ? Math.max(x.h - x.l, Math.abs(x.h - b[i - 1].c), Math.abs(x.l - b[i - 1].c)) : x.h - x.l));
  const out = []; let a = tr[0]; tr.forEach((x, i) => { a = i < n ? (a * i + x) / (i + 1) : (a * (n - 1) + x) / n; out.push(a); }); return out;
}
function adx(b, n = 14) {
  const out = [], pdi = [], mdi = []; let tr = 0, p = 0, m = 0, ad = 0;
  for (let i = 0; i < b.length; i++) {
    if (!i) { out.push(NaN); pdi.push(NaN); mdi.push(NaN); continue; }
    const up = b[i].h - b[i - 1].h, dn = b[i - 1].l - b[i].l;
    const pm = up > dn && up > 0 ? up : 0, mm = dn > up && dn > 0 ? dn : 0;
    const t = Math.max(b[i].h - b[i].l, Math.abs(b[i].h - b[i - 1].c), Math.abs(b[i].l - b[i - 1].c));
    tr = tr - tr / n + t; p = p - p / n + pm; m = m - m / n + mm;
    const P = (100 * p) / (tr || 1e-9), M = (100 * m) / (tr || 1e-9), dx = (100 * Math.abs(P - M)) / (P + M || 1e-9);
    ad = i < 2 * n ? (ad * (i - 1) + dx) / i : (ad * (n - 1) + dx) / n;
    out.push(i < 2 * n ? NaN : ad); pdi.push(P); mdi.push(M);
  }
  return { adx: out, pdi, mdi };
}

// trade record: {r: gross return, cost, half: 0|1, tk}
const R = {};
const add = (name, tk, entry, exit, fee, when) => {
  if (!(entry > 0 && exit > 0)) return;
  (R[name] ??= []).push({ tk, g: exit / entry - 1, fee, spr: tick(entry) / entry, when, px: entry });
};

// ---------------- daily data: BTST + daily-exact intraday ----------------
for (const [tk, raw] of Object.entries(D.d)) {
  const b = bars(raw); if (b.length < 260) continue;
  const c = b.map((x) => x.c), s200 = sma(c, 200), s50 = sma(c, 50), s20 = sma(c, 20), s5 = sma(c, 5), e20 = ema(c, 20);
  const r2 = rsi(c, 2), A = atr(b), vavg = sma(b.map((x) => x.v), 20);
  const on = b.map((x, i) => (i ? x.o / b[i - 1].c - 1 : 0)), on20 = sma(on, 20);
  for (let i = 200; i < b.length - 1; i++) {
    const x = b[i], n1 = b[i + 1], rng = x.h - x.l, ibs = rng > 0 ? (x.c - x.l) / rng : 0.5;
    const val = x.c * vavg[i]; if (!(val >= 1e6)) continue; // RM1M/day liquidity
    const T = x.t;
    const hi20 = Math.max(...b.slice(i - 20, i).map((y) => y.h));
    const sig = {
      // Malaysian retail BTST: strong close, up >=2%, volume, uptrend
      B_STRONG: x.c / b[i - 1].c - 1 >= 0.02 && ibs >= 0.8 && x.v >= 1.5 * vavg[i] && x.c > e20[i],
      // Breakout of 20-day high with volume (what the app used)
      B_BRK20: x.c > hi20 && x.v >= 1.5 * vavg[i],
      // Pagonidis IBS effect (mean reversion) with Connors 200MA filter
      B_IBS: ibs < 0.2 && x.c > s200[i],
      // Connors RSI(2)
      B_RSI2: r2[i] < 10 && x.c > s200[i],
      B_RSI2x5: r2[i] < 5 && x.c > s200[i],
      // Lou-Polk-Skouras overnight continuation
      B_ONMOM: on20[i] > 0.002 && x.c > s50[i],
      // Baseline: every day
      B_ALL: true,
    };
    for (const [k, on_] of Object.entries(sig)) {
      if (!on_) continue;
      add(k + "|open", tk, x.c, n1.o, FEE_ON, T);
      add(k + "|close", tk, x.c, n1.c, FEE_ON, T);
      const tgt = x.c + 0.5 * A[i]; // limit sell at +0.5 ATR else sell at close
      add(k + "|tgt", tk, x.c, n1.o >= tgt ? n1.o : n1.h >= tgt ? tgt : n1.c, FEE_ON, T);
      if (k.startsWith("B_RSI2") || k === "B_IBS") { // Connors exit: first close above 5-day SMA, max 5 days
        let j = i + 1; while (j < Math.min(b.length - 1, i + 5) && !(b[j].c > s5[j])) j++;
        add(k + "|ma5", tk, x.c, b[j].c, FEE_ON, T);
      }
    }
    // ----- intraday on daily bars (exact: entry trigger, exit at close) -----
    const pr = x.h - x.l; // n1 is the trading day; x is yesterday
    for (const k of [0.3, 0.5]) { // Larry Williams volatility breakout
      const trig = n1.o + k * pr;
      if (n1.h >= trig && x.c > s20[i]) add(`I_LW${k}`, tk, trig, n1.c, FEE_ID, n1.t);
    }
    const gap = n1.o / x.c - 1;
    if (gap >= 0.02 && n1.o > x.h) add("I_GAPGO", tk, n1.o, n1.c, FEE_ID, n1.t); // gap-and-go / EP-lite
    if (gap <= -0.02 && x.c > s200[i]) add("I_GAPDN_REV", tk, n1.o, n1.c, FEE_ID, n1.t); // intraday reversal (tug of war)
    add("I_ALL_open2close", tk, n1.o, n1.c, FEE_ID, n1.t);
    // NR7 breakout next day (Crabel)
    const nr7 = b.slice(i - 6, i + 1).every((y) => y.h - y.l >= pr) && x.c > s50[i];
    if (nr7 && n1.h > x.h) add("I_NR7", tk, Math.max(x.h + tick(x.h), n1.o), n1.c, FEE_ID, n1.t);
  }
}

// ---------------- intraday bars: ORB / VWAP / Holy Grail ----------------
function intraday(set, label, barMin) {
  for (const [tk, raw] of Object.entries(D[set])) {
    const b = bars(raw); if (b.length < 200) continue;
    const days = []; let cur = null;
    for (const x of b) { if (!cur || cur.day !== x.day) days.push((cur = { day: x.day, b: [] })); cur.b.push(x); }
    const closes = b.map((x) => x.c), e20 = ema(closes, 20), { adx: AD, pdi, mdi } = adx(b);
    const idx = new Map(b.map((x, i) => [x.t, i]));
    for (let d = 15; d < days.length; d++) {
      const B = days[d].b; if (B.length < 4) continue;
      const dayVal = B.reduce((s, x) => s + x.c * x.v, 0);
      const or = B[0];
      // relative volume of the opening bar vs previous 14 days' opening bars
      const rv = or.v / (days.slice(d - 14, d).reduce((s, x) => s + x.b[0].v, 0) / 14 || 1e9);
      const prevVal = days.slice(d - 14, d).reduce((s, x) => s + x.b.reduce((t, y) => t + y.c * y.v, 0), 0) / 14;
      if (!(prevVal >= 1e6)) continue;
      // ORB (Crabel / Zarattini-Aziz): opening bar up, buy break of its high, stop its low, exit at close
      if (or.c > or.o) {
        for (const filt of ["", "_RVOL2", "_RVOL3"]) {
          if (filt && rv < +filt.slice(5)) continue;
          const trig = or.h + tick(or.h);
          for (let j = 1; j < B.length; j++) {
            if (B[j].h >= trig) {
              const ent = Math.max(trig, B[j].o); let ex = B[B.length - 1].c;
              if (B[j].l <= or.l) ex = or.l; // same-bar stop: conservative
              else for (let k = j + 1; k < B.length; k++) if (B[k].l <= or.l) { ex = Math.min(or.l, B[k].o); break; }
              add(`I_ORB${filt}@${label}`, tk, ent, ex, FEE_ID, B[j].t); break;
            }
          }
        }
      }
      // VWAP trend (Zarattini-Aziz, long only): hold while bar closes above session VWAP
      let pv = 0, vv = 0, pos = null;
      for (let j = 0; j < B.length; j++) {
        const x = B[j]; pv += ((x.h + x.l + x.c) / 3) * x.v; vv += x.v; const vw = vv ? pv / vv : x.c;
        if (pos === null && j >= 1 && j < B.length - 1 && x.c > vw * 1.001) pos = B[j + 1].o;
        else if (pos !== null && (x.c < vw || j === B.length - 1)) { add(`I_VWAP@${label}`, tk, pos, j === B.length - 1 ? x.c : B[j + 1].o, FEE_ID, x.t); pos = null; }
      }
      // Holy Grail (Raschke): ADX>30 & +DI>-DI, pullback touches EMA20, buy break of that bar's high
      for (let j = 1; j < B.length - 1; j++) {
        const i = idx.get(B[j].t);
        if (AD[i] > 30 && pdi[i] > mdi[i] && B[j].l <= e20[i] && B[j].c >= e20[i] * 0.995) {
          const trig = B[j].h + tick(B[j].h), stop = B[j].l - tick(B[j].l), k = j + 1;
          if (B[k].h >= trig) {
            const ent = Math.max(trig, B[k].o); let ex = B[B.length - 1].c;
            const hiN = Math.max(...b.slice(Math.max(0, i - 20), i).map((y) => y.h));
            const tgt = Math.max(hiN, ent + 2 * (ent - stop));
            for (let m = k; m < B.length; m++) {
              if (B[m].l <= stop) { ex = Math.min(stop, m === k ? stop : B[m].o); break; }
              if (B[m].h >= tgt) { ex = Math.max(tgt, B[m].o); break; }
            }
            add(`I_HOLYGRAIL@${label}`, tk, ent, ex, FEE_ID, B[k].t); j = B.length; // one per day
          }
        }
      }
      void dayVal;
    }
  }
}
intraday("h", "1j", 60);
intraday("m15", "15m", 15);
intraday("m5", "5m", 5);

// ---------------- report ----------------
const fmt = (x) => (isFinite(x) ? (x * 100).toFixed(2) : "-").padStart(6);
const st = (t, f) => { const a = t.map(f); const n = a.length; if (!n) return [NaN, NaN, 0]; const m = a.reduce((s, x) => s + x, 0) / n; const sd = Math.sqrt(a.reduce((s, x) => s + (x - m) ** 2, 0) / n); return [m, (m / (sd || 1)) * Math.sqrt(n), n]; };
const rows = Object.entries(R).map(([k, t]) => {
  const [mg, tg] = st(t, (x) => x.g), [mf] = st(t, (x) => x.g - x.fee), [mn] = st(t, (x) => x.g - x.fee - x.spr);
  const big = t.filter((x) => x.px >= 2); const [mb, , nb] = st(big, (x) => x.g - x.fee - x.spr); const [mbf] = st(big, (x) => x.g - x.fee);
  return { k, n: t.length, mg, tg, winG: t.filter((x) => x.g > 0).length / t.length, mf, mn, nb, mbf, mb };
});
rows.sort((a, b) => a.k.localeCompare(b.k));
console.log("strategy".padEnd(26), "   N  gross%  t(g)  win(g) netFee  netAll |  N>=RM2 netFee netAll");
for (const r of rows) console.log(r.k.padEnd(26), String(r.n).padStart(5), fmt(r.mg), r.tg.toFixed(1).padStart(5), fmt(r.winG), fmt(r.mf), fmt(r.mn), "|", String(r.nb).padStart(6), fmt(r.mbf), fmt(r.mb));
fs.writeFileSync(new URL("./results.json", import.meta.url), JSON.stringify(rows, null, 1));
const KEYS = ["B_RSI2x5|ma5", "B_RSI2|ma5", "B_IBS|ma5", "B_STRONG|close", "I_ORB_RVOL2@1j", "I_ORB@1j", "I_LW0.3"];
for (const k of KEYS) {
  const t = R[k]; const by = {};
  for (const x of t) { const y = new Date(x.when * 1000).getUTCFullYear(); (by[y] ??= []).push(x); }
  const line = Object.entries(by).map(([y, a]) => `${y}:${fmt(a.reduce((s, x) => s + x.g - x.fee, 0) / a.length)}(${a.length})`).join(" ");
  const bk = [[0, 1], [1, 2], [2, 5], [5, 1e9]].map(([lo, hi]) => { const a = t.filter((x) => x.px >= lo && x.px < hi); return `RM${lo}+:${fmt(a.reduce((s, x) => s + x.g - x.fee - x.spr, 0) / (a.length || 1))}(${a.length})`; }).join(" ");
  console.log(k.padEnd(18), "netFee by year", line, "\n", " ".repeat(17), "netAll by price", bk);
}
