/**
 * Jana contoh DUNIA SEBENAR untuk Akademi: carta harga sebenar saham patuh
 * Syariah Bursa (Yahoo Finance) dengan anotasi yang dikira secara automatik,
 * serta jadual data sebenar (TradingView) untuk pelajaran bukan carta.
 *
 *   node scripts/lessonExamples.mjs  →  src/data/snapshot/lesson-examples.json
 */
import fs from "fs";

const UA = { "User-Agent": "Mozilla/5.0" };
const snap = JSON.parse(fs.readFileSync(new URL("../src/data/snapshot/shariah.json", import.meta.url), "utf8"));
const SHARIAH = new Set(snap.rows.map((r) => r[2]));
const universe = snap.rows
  .filter((r) => r[5] === "MYX" && r[3] && r[9] >= 0.3)
  .map((r) => ({ code: r[1], num: r[2], sym: r[3], name: r[4], sector: r[7], val: r[9] * r[13] }))
  .sort((a, b) => b.val - a.val)
  .slice(0, 60);

async function yahoo(sym, interval, range, events = "") {
  for (const h of ["query1", "query2"]) {
    try {
      const r = await fetch(`https://${h}.finance.yahoo.com/v8/finance/chart/${sym}?interval=${interval}&range=${range}${events}`, { headers: UA });
      if (!r.ok) continue;
      const x = (await r.json()).chart.result[0];
      const q = x.indicators.quote[0];
      const bars = x.timestamp
        .map((t, i) => [t, q.open[i], q.high[i], q.low[i], q.close[i], q.volume[i] ?? 0])
        .filter((a) => a.slice(1, 5).every((v) => Number.isFinite(v) && v > 0));
      return { bars, divs: Object.values(x.events?.dividends ?? {}) };
    } catch {}
  }
  return { bars: [], divs: [] };
}
async function tv(body) {
  const r = await fetch("https://scanner.tradingview.com/malaysia/scan", { method: "POST", headers: { ...UA, "Content-Type": "application/json" }, body: JSON.stringify(body) });
  return r.json();
}

/* ── indikator ─────────────────────────────────────────────── */
const sma = (a, n) => a.map((_, i) => (i < n - 1 ? null : a.slice(i - n + 1, i + 1).reduce((s, v) => s + v, 0) / n));
const ema = (a, n) => {
  const k = 2 / (n + 1);
  let e = null;
  return a.map((v, i) => (i < n - 1 ? null : (e = e === null ? a.slice(0, n).reduce((s, x) => s + x, 0) / n : v * k + e * (1 - k))));
};
function rsi(c, n = 14) {
  const out = Array(c.length).fill(null);
  let g = 0, l = 0;
  for (let i = 1; i < c.length; i++) {
    const d = c[i] - c[i - 1], up = Math.max(d, 0), dn = Math.max(-d, 0);
    if (i <= n) { g += up / n; l += dn / n; if (i === n) out[i] = 100 - 100 / (1 + g / (l || 1e-9)); continue; }
    g = (g * (n - 1) + up) / n; l = (l * (n - 1) + dn) / n;
    out[i] = 100 - 100 / (1 + g / (l || 1e-9));
  }
  return out;
}
function atr(b, n = 14) {
  const tr = b.map((x, i) => (i ? Math.max(x[2] - x[3], Math.abs(x[2] - b[i - 1][4]), Math.abs(x[3] - b[i - 1][4])) : x[2] - x[3]));
  const out = Array(b.length).fill(null);
  let a = null;
  for (let i = 0; i < b.length; i++) { if (i === n - 1) a = tr.slice(0, n).reduce((s, v) => s + v, 0) / n; else if (i >= n) a = (a * (n - 1) + tr[i]) / n; out[i] = a; }
  return out;
}
function pivots(b, k) {
  const P = [];
  for (let i = k; i < b.length - k; i++) {
    const hs = b.slice(i - k, i + k + 1).map((x) => x[2]), ls = b.slice(i - k, i + k + 1).map((x) => x[3]);
    if (b[i][2] === Math.max(...hs)) P.push({ i, t: "H", p: b[i][2] });
    if (b[i][3] === Math.min(...ls)) P.push({ i, t: "L", p: b[i][3] });
  }
  // selang-seli H/L: simpan yang paling ekstrem bila berturut
  const Z = [];
  for (const x of P) {
    const last = Z.at(-1);
    if (last && last.t === x.t) { if ((x.t === "H" && x.p > last.p) || (x.t === "L" && x.p < last.p)) Z[Z.length - 1] = x; }
    else Z.push(x);
  }
  return Z;
}
const gapIn = (s, i0, i1, t = 0.2) => { for (let k = Math.max(1, i0); k <= Math.min(s.c.length - 1, i1); k++) if (Math.abs(s.c[k] / s.c[k - 1] - 1) > t) return true; return false; };
const maxH = (b, i0, i1) => Math.max(...b.slice(i0, i1 + 1).map((x) => x[2]));
const minL = (b, i0, i1) => Math.min(...b.slice(i0, i1 + 1).map((x) => x[3]));

/* ── format ────────────────────────────────────────────────── */
const BL = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
const dt = (t) => { const d = new Date((t + 8 * 3600) * 1000); return `${d.getUTCDate()} ${BL[d.getUTCMonth()]} ${d.getUTCFullYear()}`; };
const tm = (t) => { const d = new Date((t + 8 * 3600) * 1000); return `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, "0")}`; };
const rm = (p) => `RM${p < 1 ? p.toFixed(3) : p.toFixed(2)}`;
const pc = (x, d = 1) => `${x >= 0 ? "+" : ""}${(x * 100).toFixed(d)}%`;
const r4 = (v) => (v == null ? null : +v.toFixed(v < 1 ? 4 : 3));
const mil = (v) => (v >= 1e6 ? `${(v / 1e6).toFixed(1)} juta` : `${Math.round(v / 1e3)} ribu`);
const tick = (p) => (p < 1 ? 0.005 : p < 10 ? 0.01 : p < 100 ? 0.02 : 0.1);

/* ── pembina spesifikasi carta ─────────────────────────────── */
function chart(s, i0, i1, o) {
  const b = s.d.slice(i0, i1 + 1);
  const R = (i) => i - i0;
  const cut = (a) => a.slice(i0, i1 + 1).map(r4);
  return {
    kind: "chart",
    code: s.code,
    name: s.name,
    tf: o.tf ?? "Harian",
    range: `${dt(b[0][0])} – ${dt(b.at(-1)[0])}`,
    bars: b.map((x) => [x[0], r4(x[1]), r4(x[2]), r4(x[3]), r4(x[4]), x[5]]),
    style: o.style,
    lines: (o.lines ?? []).map((l) => ({ ...l, data: cut(l.data) })),
    hl: (o.hl ?? []).map((h) => ({ ...h, p: r4(h.p), i0: h.i0 != null ? Math.max(0, R(h.i0)) : undefined, i1: h.i1 != null ? R(h.i1) : undefined })),
    zones: (o.zones ?? []).map((z) => ({ ...z, i0: Math.max(0, R(z.i0)), i1: Math.min(b.length - 1, R(z.i1)), top: r4(z.top), bot: r4(z.bot) })),
    segs: (o.segs ?? []).map((g) => ({ ...g, pts: g.pts.map(([i, p]) => [R(i), r4(p)]) })),
    marks: (o.marks ?? []).filter((m) => m.i >= i0 && m.i <= i1).map((m) => ({ ...m, i: R(m.i), p: r4(m.p) })),
    vlines: (o.vlines ?? []).filter((v) => v.i >= i0 && v.i <= i1).map((v) => ({ ...v, i: R(v.i) })),
    vol: o.vol ? { avg: o.vol.avg ? cut(o.vol.avg) : undefined } : undefined,
    pane: o.pane
      ? {
          ...o.pane,
          lines: o.pane.lines.map((l) => ({ ...l, data: l.data.slice(i0, i1 + 1).map((v) => (v == null ? null : +v.toFixed(4))) })),
          hist: o.pane.hist ? o.pane.hist.slice(i0, i1 + 1).map((v) => (v == null ? null : +v.toFixed(4))) : undefined,
          segs: (o.pane.segs ?? []).map((g) => ({ ...g, pts: g.pts.map(([i, p]) => [R(i), +p.toFixed(2)]) })),
        }
      : undefined,
    title: o.title,
    steps: o.steps,
    table: o.table,
  };
}

/* ── muat data ─────────────────────────────────────────────── */
console.log("universe", universe.length);
const S = [];
for (let k = 0; k < universe.length; k += 10) {
  await Promise.all(
    universe.slice(k, k + 10).map(async (u) => {
      const { bars } = await yahoo(u.sym, "1d", "3y");
      if (bars.length < 400) return;
      const c = bars.map((x) => x[4]);
      const med = c.slice(-250).slice().sort((a, b) => a - b)[125];
      if (med < 0.9) return; // elak saham penny: tick kasar, carta tidak jelas
      S.push({ ...u, d: bars, c, rsi: rsi(c), e25: ema(c, 25), e50: ema(c, 50), m200: sma(c, 200), atr: atr(bars), va: sma(bars.map((x) => x[5]), 20) });
    }),
  );
}
console.log("loaded", S.length);
const used = new Map();
const pen = (s) => (used.get(s.code) ?? 0) * 0.08;
function best(cands, label) {
  cands.sort((a, b) => b.score - pen(b.s) - (a.score - pen(a.s)));
  const w = cands[0];
  if (!w) { console.log("!! tiada contoh untuk", label); return null; }
  used.set(w.s.code, (used.get(w.s.code) ?? 0) + 1);
  console.log(label, w.s.code, w.score.toFixed(3), cands.length);
  return w;
}
const rec = (s, i) => (i / s.d.length) * 0.06; // keutamaan kepada contoh terkini
const OUT = {};

/* 6 · Candlestick: hammer di paras rendah */
{
  const C = [];
  for (const s of S) for (let i = 220; i < s.d.length - 11; i++) {
    const [, o, h, l, c] = s.d[i], body = Math.abs(c - o), rng = h - l, lw = Math.min(o, c) - l, uw = h - Math.max(o, c);
    if (!(rng > 0 && lw >= 2.2 * Math.max(body, rng * 0.06) && uw <= 0.2 * rng && rng >= s.atr[i] && l <= minL(s.d, i - 15, i))) continue;
    const fwd = Math.max(...s.c.slice(i + 1, i + 11)) / c - 1;
    if (fwd >= 0.05 && !gapIn(s, i - 32, i + 10)) C.push({ s, i, fwd, lw, body, score: Math.min(fwd, 0.2) + rec(s, i) });
  }
  const w = best(C, "L6");
  if (w) {
    const { s, i, fwd } = w, [, o, h, l, c] = s.d[i], nx = s.d[i + 1];
    OUT[6] = chart(s, i - 32, i + 10, {
      title: `Hammer sebenar pada ${s.name}`,
      marks: [{ i, p: l, text: "HAMMER", color: "up", pos: "b" }, { i: i + 1, p: nx[2], text: nx[4] > c ? "Pengesahan" : "Tiada pengesahan", color: "amber", pos: "a" }],
      zones: [{ i0: i - 15, i1: i, top: l * 1.01, bot: l * 0.995, color: "up", label: "paras terendah 15 hari" }],
      steps: [
        `${dt(s.d[i][0])}: harga dibuka ${rm(o)}, jatuh ke ${rm(l)} tetapi ditutup ${rm(c)} — penjual tekan, pembeli tolak semula.`,
        `Sumbu bawah ${rm(Math.min(o, c) - l)} ≈ ${((Math.min(o, c) - l) / Math.max(w.body, (h - l) * 0.06)).toFixed(1)}× saiz badan; sumbu atas hampir tiada. Itulah bentuk hammer.`,
        `KONTEKS: ia muncul di paras terendah 15 hari — lokasi yang Steve Nison tekankan. Hammer di tengah julat tidak bermakna.`,
        `Lilin seterusnya ditutup ${rm(nx[4])} (${nx[4] > c ? "lebih tinggi — pengesahan" : "tidak lebih tinggi"}).`,
        `Hasil sebenar: dalam 10 hari harga mencecah penutupan tertinggi ${pc(fwd)} dari harga tutup hammer.`,
      ],
    });
  }
}

/* 7 · Struktur pasaran HH/HL */
const label = (Z) => {
  let lh = null, ll = null;
  return Z.map((z) => {
    let t;
    if (z.t === "H") { t = lh == null ? "H" : z.p > lh ? "HH" : "LH"; lh = z.p; }
    else { t = ll == null ? "L" : z.p > ll ? "HL" : "LL"; ll = z.p; }
    return { ...z, lab: t };
  });
};
{
  const C = [];
  for (const s of S) {
    const Z = pivots(s.d, 5);
    for (let e = 330; e < s.d.length - 5; e += 5) {
      const st = e - 130, z = label(Z.filter((x) => x.i >= st && x.i <= e));
      const n = z.filter((x) => x.lab === "HH" || x.lab === "HL").length, bad = z.filter((x) => x.lab === "LL").length;
      const ret = s.c[e] / s.c[st] - 1;
      if (n >= 6 && ret > 0.2) C.push({ s, st, e, z, score: n * 0.02 - bad * 0.03 + Math.min(ret, 0.6) * 0.3 + rec(s, e) });
    }
  }
  const w = best(C, "L7");
  if (w) {
    const { s, st, e, z } = w, hl = z.filter((x) => x.lab === "HL").at(-1);
    OUT[7] = chart(s, st, e, {
      title: `Uptrend sebenar: ${s.name}`,
      segs: [{ pts: z.map((x) => [x.i, x.p]), color: "ink", dash: "3 2" }],
      marks: z.map((x) => ({ i: x.i, p: x.p, text: x.lab, color: x.t === "H" ? (x.lab === "LH" ? "down" : "up") : x.lab === "LL" ? "down" : "blue", pos: x.t === "H" ? "a" : "b" })),
      hl: hl ? [{ p: hl.p, label: "HL terakhir · pembatalan", color: "red", i0: hl.i }] : [],
      steps: [
        `Dari ${dt(s.d[st][0])} hingga ${dt(s.d[e][0])}, ${s.name} bergerak ${pc(s.c[e] / s.c[st] - 1)}.`,
        `Titik pusingan (pivot 5 bar) dilabel automatik: ${z.filter((x) => x.lab === "HH").length} HH dan ${z.filter((x) => x.lab === "HL").length} HL — siri puncak & lembah yang semakin tinggi.`,
        `Teori Dow: uptrend kekal selagi lembah terakhir (HL) tidak dipecahkan${hl ? ` — di sini ${rm(hl.p)}` : ""}.`,
        `Masa terbaik masuk ialah semasa pullback membentuk HL baharu, bukan semasa harga membuat HH.`,
        ...(hl && s.c[e] < hl.p ? [`Pada hujung carta (${dt(s.d[e][0])}) harga ditutup ${rm(s.c[e])} — DI BAWAH HL ${rm(hl.p)}. Struktur uptrend telah pecah: masa keluar/berhenti membeli, bukan "beli murah".`] : []),
      ],
    });
  }
}

/* 8 · Support & resistance dengan role reversal */
{
  const C = [];
  for (const s of S) {
    const Z = pivots(s.d, 4);
    for (let e = 360; e < s.d.length - 3; e += 10) {
      const st = e - 160, z = Z.filter((x) => x.i >= st && x.i <= e);
      for (const lv of z) {
        const t0 = z.filter((x) => Math.abs(x.p / lv.p - 1) < 0.012), t = [];
        for (const x of t0) if (!t.length || x.i - t.at(-1).i >= 8) t.push(x);
        const H = t.filter((x) => x.t === "H").length, L = t.filter((x) => x.t === "L").length;
        const span = maxH(s.d, st, e) / minL(s.d, st, e) - 1;
        if (t.length >= 4 && t.length <= 8 && H && L && span > 0.25) {
          const p = t.reduce((a, x) => a + x.p, 0) / t.length;
          C.push({ s, st, e, p, t, score: t.length * 0.03 + (H && L ? 0.05 : 0) + rec(s, e) });
        }
      }
    }
  }
  const w = best(C, "L8");
  if (w) {
    const { s, st, e, p, t } = w;
    const firstL = t.find((x) => x.t === "L"), firstH = t.find((x) => x.t === "H");
    OUT[8] = chart(s, st, e, {
      title: `Zon support/resistance sebenar: ${s.name}`,
      zones: [{ i0: st, i1: e, top: p * 1.008, bot: p * 0.992, color: "amber", label: `zon ${rm(p)}` }],
      marks: t.map((x) => ({ i: x.i, p: x.p, text: x.t === "H" ? "R" : "S", color: x.t === "H" ? "down" : "up", pos: x.t === "H" ? "a" : "b" })),
      steps: [
        `Paras sekitar ${rm(p)} disentuh ${t.length} kali antara ${dt(s.d[st][0])} dan ${dt(s.d[e][0])}.`,
        `"R" = harga ditolak turun di situ (resistance). "S" = harga dipegang di situ (support).`,
        `Paras yang sama bertukar peranan: ${firstH && firstL ? (firstH.i < firstL.i ? "mula-mula resistance, kemudian support" : "mula-mula support, kemudian resistance") : ""} — inilah role reversal (John Murphy).`,
        `Lukis sebagai ZON (±0.8%), bukan garisan tepat. Letak stop di luar zon, bukan betul-betul pada ${rm(p)}.`,
      ],
    });
  }
}

/* 9 · Trendline naik dengan 3+ sentuhan */
{
  const C = [];
  for (const s of S) {
    const Z = pivots(s.d, 4).filter((x) => x.t === "L" && x.i > 220);
    for (let a = 0; a < Z.length; a++) for (let b = a + 1; b < Z.length; b++) {
      const A = Z[a], B = Z[b];
      if (B.i - A.i < 15 || B.p <= A.p) continue;
      const m = (B.p - A.p) / (B.i - A.i), at = (i) => A.p + m * (i - A.i);
      const later = Z.filter((x) => x.i > B.i && Math.abs(x.p / at(x.i) - 1) < 0.015);
      if (!later.length) continue;
      const last = later.at(-1);
      let ok = true;
      for (let i = A.i; i <= last.i; i++) if (s.c[i] < at(i) * 0.98) { ok = false; break; }
      if (!ok) continue;
      let brk = null;
      for (let i = last.i + 1; i < Math.min(s.d.length, last.i + 60); i++) if (s.c[i] < at(i) * 0.97) { brk = i; break; }
      C.push({ s, A, B, later, at, brk, score: (later.length + 2) * 0.03 + Math.min((last.i - A.i) / 400, 0.15) + rec(s, last.i) });
    }
  }
  const w = best(C, "L9");
  if (w) {
    const { s, A, B, later, at, brk } = w, end = Math.min(s.d.length - 1, (brk ?? later.at(-1).i) + 15);
    OUT[9] = chart(s, A.i - 15, end, {
      title: `Trendline naik sebenar: ${s.name}`,
      segs: [{ pts: [[A.i, A.p], [end, at(end)]], color: "blue", w: 1.8 }],
      marks: [A, B, ...later].map((x, k) => ({ i: x.i, p: x.p, text: `${k + 1}`, color: "blue", pos: "b" })).concat(brk ? [{ i: brk, p: s.d[brk][3], text: "TEMBUS", color: "down", pos: "b" }] : []),
      steps: [
        `Garis dilukis melalui dua lembah: ${rm(A.p)} (${dt(s.d[A.i][0])}) dan ${rm(B.p)} (${dt(s.d[B.i][0])}).`,
        `Sentuhan ke-3${later.length > 1 ? ` hingga ke-${later.length + 2}` : ""} mengesahkan garis — pembeli konsisten masuk pada cerun yang sama.`,
        brk ? `Pada ${dt(s.d[brk][0])} harga ditutup ${rm(s.c[brk])}, >3% di bawah garis: trend naik kehilangan rentak — masa ketatkan stop atau keluar.` : `Sehingga hujung carta, garis belum ditembusi.`,
        `Jangan paksa garis melalui sumbu; jika perlu 'bengkokkan' garis, itu bukan trendline sah.`,
      ],
    });
  }
}

/* 10 · Volume breakout  +  30 · Trailing stop (peristiwa kedua) */
const volBreaks = [];
for (const s of S) for (let i = 240; i < s.d.length - 26; i++) {
  const res = maxH(s.d, i - 40, i - 1), vr = s.d[i][5] / (s.va[i - 1] || 1);
  if (s.c[i] > res && vr >= 2.5) {
    const fwd = Math.max(...s.c.slice(i + 1, i + 26)) / s.c[i] - 1;
    if (fwd >= 0.08 && !gapIn(s, i - 60, i + 25)) volBreaks.push({ s, i, res, vr, fwd, score: Math.min(vr, 6) * 0.02 + Math.min(fwd, 0.3) + rec(s, i) });
  }
}
{
  const w = best([...volBreaks], "L10");
  if (w) {
    const { s, i, res, vr, fwd } = w;
    OUT[10] = chart(s, i - 60, i + 25, {
      title: `Breakout dengan volume luar biasa: ${s.name}`,
      hl: [{ p: res, label: `resistance 40 hari ${rm(res)}`, color: "down", i0: i - 40, i1: i + 25 }],
      marks: [{ i, p: s.d[i][2], text: `VOLUME ${vr.toFixed(1)}×`, color: "up", pos: "a" }],
      vol: { avg: s.va },
      steps: [
        `${dt(s.d[i][0])}: harga ditutup ${rm(s.c[i])}, menembusi paras tertinggi 40 hari ${rm(res)}.`,
        `Volume hari itu ${mil(s.d[i][5])} unit berbanding purata 20 hari ${mil(s.va[i - 1])} — ${vr.toFixed(1)} kali ganda. Institusi sedang membeli.`,
        `William O'Neil: breakout sah perlukan volume sekurang-kurangnya 40–50% melebihi purata. Ini jauh melebihinya.`,
        `Dalam 25 hari berikutnya, harga mencecah penutupan ${pc(fwd)} dari hari breakout.`,
        `Perhatikan bar volume semasa pullback selepas itu — lebih rendah daripada hari breakout (penjual lemah).`,
      ],
    });
    // 30 · trailing stop: peristiwa lain (stok lain jika boleh)
    const w2 = best(volBreaks.filter((x) => x.s.code !== s.code), "L30");
    if (w2) {
      const { s: s2, i: e } = w2;
      let stop = s2.c[e] - 3 * s2.atr[e], hiC = s2.c[e], exit = null;
      const tr = Array(s2.d.length).fill(null);
      for (let k = e; k < s2.d.length; k++) {
        hiC = Math.max(hiC, s2.c[k]);
        stop = Math.max(stop, hiC - 3 * s2.atr[k]);
        tr[k] = stop;
        if (k > e && s2.c[k] < tr[k - 1]) { exit = k; break; }
      }
      const x = exit ?? s2.d.length - 1, init = s2.c[e] - 3 * s2.atr[e], peak = Math.max(...s2.c.slice(e, x + 1));
      OUT[30] = chart(s2, e - 30, Math.min(s2.d.length - 1, x + 12), {
        title: `Trailing stop (Chandelier 3×ATR) sebenar: ${s2.name}`,
        lines: [{ name: "Trailing stop", color: "red", data: tr, step: true }],
        hl: [{ p: s2.c[e], label: `masuk ${rm(s2.c[e])}`, color: "mute", i0: e }],
        marks: [{ i: e, p: s2.d[e][3], text: "MASUK", color: "up", pos: "b" }].concat(exit ? [{ i: x, p: s2.d[x][3], text: `KELUAR ${pc(s2.c[x] / s2.c[e] - 1)}`, color: "red", pos: "b" }] : []),
        steps: [
          `Masuk semasa breakout ${dt(s2.d[e][0])} pada ${rm(s2.c[e])}. Stop awal = harga − 3×ATR = ${rm(init)} (risiko ${pc(init / s2.c[e] - 1)}).`,
          `Setiap hari stop dinaikkan ke (penutupan tertinggi sejak masuk − 3×ATR). Ia TIDAK pernah diturunkan — garis merah bertangga.`,
          `Penutupan tertinggi semasa trade: ${rm(peak)} (${pc(peak / s2.c[e] - 1)}).`,
          exit
            ? `${dt(s2.d[x][0])}: harga ditutup ${rm(s2.c[x])} di bawah stop → keluar dengan ${pc(s2.c[x] / s2.c[e] - 1)}. Untung dikunci walaupun tidak jual di puncak.`
            : `Trade masih berjalan pada hujung carta; stop kini ${rm(tr[x])}.`,
        ],
      });
    }
  }
}

/* 11 · Demand zone + Fair Value Gap */
{
  const C = [];
  for (const s of S) for (let i = 220; i < s.d.length - 45; i++) {
    const g0 = s.d[i - 1][2], g1 = s.d[i + 1][3];
    if (!(g1 > g0 && (g1 - g0) / s.c[i] >= 0.012 && s.c[i] > s.d[i][1])) continue;
    let j = null;
    for (let k = i + 2; k < i + 40; k++) { if (s.d[k][3] < g0 * 0.99) break; if (s.d[k][3] <= g1) { j = k; break; } }
    if (j == null) continue;
    const fwd = Math.max(...s.c.slice(j + 1, j + 16)) / s.c[j] - 1;
    if (fwd >= 0.06 && !gapIn(s, i - 30, j + 18)) C.push({ s, i, j, g0, g1, fwd, score: Math.min(fwd, 0.25) + rec(s, i) + ((g1 - g0) / s.c[i]) });
  }
  const w = best(C, "L11");
  if (w) {
    const { s, i, j, g0, g1, fwd } = w, b = s.d[i - 1];
    OUT[11] = chart(s, i - 30, Math.min(s.d.length - 1, j + 18), {
      title: `Fair Value Gap & demand sebenar: ${s.name}`,
      zones: [
        { i0: i - 1, i1: j + 6, top: g1, bot: g0, color: "amber", label: "FVG" },
        { i0: i - 1, i1: j + 6, top: Math.min(b[1], b[4], g0), bot: b[3], color: "up", label: "demand" },
      ],
      marks: [{ i, p: s.d[i][2], text: "IMPULS", color: "up", pos: "a" }, { i: j, p: s.d[j][3], text: "ISI FVG", color: "amber", pos: "b" }],
      steps: [
        `${dt(s.d[i][0])}: lilin hijau besar menolak harga begitu laju sehingga meninggalkan "jurang" antara tinggi lilin sebelumnya (${rm(g0)}) dan rendah lilin selepasnya (${rm(g1)}). Itulah FVG.`,
        `Kawasan asas sebelum impuls (hijau) ialah zon demand — pesanan beli besar bermula di situ.`,
        `${dt(s.d[j][0])}: harga kembali "mengisi" FVG tetapi tidak menembusi zon di bawahnya — pembeli masuk semula.`,
        `Selepas itu harga naik sehingga ${pc(fwd)} dalam 15 hari. Tidak semua FVG diisi — dan tidak semua yang diisi akan melantun.`,
      ],
    });
  }
}

/* 12 · Purata bergerak & golden cross */
{
  const C = [];
  for (const s of S) for (let i = 320; i < s.d.length - 50; i++) {
    if (s.e50[i - 1] < s.m200[i - 1] && s.e50[i] >= s.m200[i]) {
      const fwd = s.c[Math.min(s.d.length - 1, i + 60)] / s.c[i] - 1;
      if (fwd > 0.05) C.push({ s, i, fwd, score: Math.min(fwd, 0.4) + rec(s, i) });
    }
  }
  const w = best(C, "L12");
  if (w) {
    const { s, i, fwd } = w, e = Math.min(s.d.length - 1, i + 60);
    let touch = 0;
    for (let k = i; k <= e; k++) if (s.d[k][3] <= s.e25[k] * 1.01 && s.c[k] > s.e25[k]) touch++;
    OUT[12] = chart(s, i - 110, e, {
      title: `EMA25 / EMA50 / MA200 sebenar: ${s.name}`,
      lines: [
        { name: "EMA25", color: "amber", data: s.e25 },
        { name: "EMA50", color: "blue", data: s.e50 },
        { name: "MA200", color: "red", data: s.m200 },
      ],
      marks: [{ i, p: s.m200[i], text: "GOLDEN CROSS", color: "up", pos: "b" }],
      steps: [
        `${dt(s.d[i][0])}: EMA50 melintasi ke atas MA200 (golden cross) pada sekitar ${rm(s.m200[i])}.`,
        `Ia isyarat LEWAT — harga sudah naik dari dasar sebelum lintasan berlaku. Gunakannya untuk menapis trend, bukan untuk masa masuk.`,
        `Selepas itu harga menyentuh EMA25 dan melantun ${touch} kali — EMA25 bertindak sebagai support dinamik.`,
        `60 hari selepas golden cross, harga berubah ${pc(fwd)}. Trend Template Minervini: harga > EMA50 > MA200, dan MA200 menaik.`,
      ],
    });
  }
}

/* 13 · RSI(14) */
{
  const C = [];
  for (const s of S) for (let i = 240; i < s.d.length - 30; i++) {
    if (!(s.rsi[i] < 30 && s.rsi[i - 1] >= 30)) continue;
    for (let j = i + 5; j < Math.min(s.d.length - 5, i + 90); j++) if (s.rsi[j] > 70) {
      const g = s.c[j] / s.c[i] - 1;
      if (g > 0.1) C.push({ s, i, j, g, score: Math.min(g, 0.4) + rec(s, i) });
      break;
    }
  }
  const w = best(C, "L13");
  if (w) {
    const { s, i, j, g } = w, e = Math.min(s.d.length - 1, j + 30);
    const stay = s.rsi.slice(j, e + 1).filter((v) => v > 70).length;
    OUT[13] = chart(s, i - 40, e, {
      title: `RSI(14) dari oversold ke overbought: ${s.name}`,
      marks: [{ i, p: s.d[i][3], text: `RSI ${s.rsi[i].toFixed(0)}`, color: "up", pos: "b" }, { i: j, p: s.d[j][2], text: `RSI ${s.rsi[j].toFixed(0)}`, color: "down", pos: "a" }],
      pane: { title: "RSI(14)", min: 0, max: 100, lines: [{ name: "RSI", color: "violet", data: s.rsi }], hl: [{ p: 70, label: "70", color: "down" }, { p: 30, label: "30", color: "up" }] },
      steps: [
        `${dt(s.d[i][0])}: RSI jatuh ke ${s.rsi[i].toFixed(1)} (< 30, oversold) dengan harga ${rm(s.c[i])}.`,
        `${dt(s.d[j][0])}: RSI naik ke ${s.rsi[j].toFixed(1)} (> 70, overbought); harga ${rm(s.c[j])} (${pc(g)}).`,
        `Selepas menjadi overbought, RSI kekal di atas 70 selama ${stay} hari — dalam trend kuat, "overbought" bukan isyarat jual automatik.`,
        `Penapis Radar: RSI mingguan 60–80 = momentum sihat untuk swing; RSI(2) < 5 di atas MA200 = peluang BTST.`,
      ],
    });
  }
}

/* 14 · MACD */
{
  const C = [];
  for (const s of S) {
    const e12 = ema(s.c, 12), e26 = ema(s.c, 26), m = s.c.map((_, k) => (e12[k] != null && e26[k] != null ? e12[k] - e26[k] : null));
    const first = m.findIndex((v) => v != null), sig = Array(m.length).fill(null);
    ema(m.slice(first), 9).forEach((v, k) => (sig[first + k] = v));
    s.macd = m; s.sig = sig; s.hist = m.map((v, k) => (v != null && sig[k] != null ? v - sig[k] : null));
    for (let i = 240; i < s.d.length - 40; i++) {
      if (m[i] < 0 && m[i - 1] < sig[i - 1] && m[i] >= sig[i]) {
        const fwd = Math.max(...s.c.slice(i + 1, i + 31)) / s.c[i] - 1;
        if (fwd >= 0.1) C.push({ s, i, fwd, score: Math.min(fwd, 0.35) + rec(s, i) });
      }
    }
  }
  const w = best(C, "L14");
  if (w) {
    const { s, i, fwd } = w;
    OUT[14] = chart(s, i - 70, Math.min(s.d.length - 1, i + 45), {
      title: `Lintasan MACD di bawah paras sifar: ${s.name}`,
      marks: [{ i, p: s.d[i][3], text: "MACD > SIGNAL", color: "up", pos: "b" }],
      pane: { title: "MACD (12,26,9)", lines: [{ name: "MACD", color: "blue", data: s.macd }, { name: "Signal", color: "amber", data: s.sig }], hist: s.hist, hl: [{ p: 0, label: "0", color: "mute" }] },
      steps: [
        `${dt(s.d[i][0])}: garis MACD melintas ke atas garis signal SEMASA masih di bawah sifar — momentum jualan mula pudar.`,
        `Histogram (bar) bertukar dari negatif ke positif — Alexander Elder: kecerunan histogram lebih penting daripada lintasan.`,
        `Dalam 30 hari, harga mencecah penutupan ${pc(fwd)} dari hari lintasan.`,
        `MACD berasaskan EMA, jadi ia lewat — di pasaran mendatar ia akan memberi banyak lintasan palsu.`,
      ],
    });
  }
}

/* 15 · Bullish divergence RSI */
{
  const C = [];
  for (const s of S) {
    const Z = pivots(s.d, 4).filter((x) => x.t === "L" && x.i > 220);
    for (let a = 0; a < Z.length - 1; a++) {
      const A = Z[a], B = Z[a + 1];
      if (B.i - A.i < 8 || B.i - A.i > 50 || B.p >= A.p || s.rsi[A.i] > 40 || s.rsi[B.i] < s.rsi[A.i] + 4 || B.i > s.d.length - 22) continue;
      const fwd = Math.max(...s.c.slice(B.i + 1, B.i + 21)) / s.c[B.i] - 1;
      if (fwd >= 0.08) C.push({ s, A, B, fwd, score: (s.rsi[B.i] - s.rsi[A.i]) * 0.005 + Math.min(fwd, 0.3) + rec(s, B.i) });
    }
  }
  const w = best(C, "L15");
  if (w) {
    const { s, A, B, fwd } = w;
    OUT[15] = chart(s, A.i - 30, Math.min(s.d.length - 1, B.i + 22), {
      title: `Bullish divergence sebenar: ${s.name}`,
      segs: [{ pts: [[A.i, A.p], [B.i, B.p]], color: "down", w: 2, label: "harga: lembah lebih rendah" }],
      marks: [{ i: A.i, p: A.p, text: "1", color: "down", pos: "b" }, { i: B.i, p: B.p, text: "2", color: "down", pos: "b" }],
      pane: {
        title: "RSI(14)", min: 0, max: 100,
        lines: [{ name: "RSI", color: "violet", data: s.rsi }],
        hl: [{ p: 30, label: "30", color: "up" }, { p: 70, label: "70", color: "down" }],
        segs: [{ pts: [[A.i, s.rsi[A.i]], [B.i, s.rsi[B.i]]], color: "up", w: 2, label: "RSI: lembah lebih tinggi" }],
      },
      steps: [
        `Lembah 1 (${dt(s.d[A.i][0])}): harga ${rm(A.p)}, RSI ${s.rsi[A.i].toFixed(1)}.`,
        `Lembah 2 (${dt(s.d[B.i][0])}): harga LEBIH RENDAH ${rm(B.p)}, tetapi RSI LEBIH TINGGI ${s.rsi[B.i].toFixed(1)}.`,
        `Maksudnya: harga masih jatuh, tetapi tekanan jualan semakin lemah — bullish divergence.`,
        `Hasil: dalam 20 hari harga naik sehingga ${pc(fwd)} dari lembah 2. Divergence ialah amaran; tunggu harga mengesahkan (contoh: tutup di atas tinggi lilin sebelumnya).`,
      ],
    });
  }
}

/* 17/18/23 · Fibonacci */
{
  const C17 = [], C23 = [];
  for (const s of S) {
    const Z = pivots(s.d, 6);
    for (let k = 0; k < Z.length - 1; k++) {
      const A = Z[k], B = Z[k + 1];
      if (A.t !== "L" || B.i < 220 || B.i - A.i < 10 || B.p / A.p - 1 < 0.18) continue;
      const R = B.p - A.p, lv = (r) => B.p - R * r;
      let p = null, brk = null, inv = null;
      for (let i = B.i + 1; i < Math.min(s.d.length, B.i + 60); i++) {
        if (s.c[i] < lv(0.786)) { inv = i; break; }
        if (p == null || s.d[i][3] < s.d[p][3]) p = i;
        if (s.c[i] > B.p) { brk = i; break; }
      }
      if (inv != null) {
        const after = Math.min(...s.d.slice(inv, inv + 25).map((x) => x[3]));
        if (after < lv(1) && inv > 240 && !gapIn(s, A.i - 10, inv + 25, 0.15)) C23.push({ s, A, B, inv, after, lv, score: (lv(0.786) - after) / lv(0.786) + rec(s, inv) });
        continue;
      }
      if (brk == null || p == null) continue;
      const retr = (B.p - s.d[p][3]) / R;
      if (retr < 0.35 || retr > 0.68) continue;
      const ext = (r) => A.p + R * r;
      let h127 = null, h161 = null;
      for (let i = brk; i < Math.min(s.d.length, brk + 80); i++) {
        if (h127 == null && s.d[i][2] >= ext(1.272)) h127 = i;
        if (h161 == null && s.d[i][2] >= ext(1.618)) { h161 = i; break; }
      }
      C17.push({ s, A, B, p, brk, retr, ext, h127, h161, score: 0.2 - Math.abs(retr - 0.55) * 0.4 + (h127 ? 0.1 : 0) + (h161 ? 0.1 : 0) + rec(s, B.i) });
    }
  }
  const w = best(C17, "L17");
  if (w) {
    const { s, A, B, p, brk, retr, ext, h127, h161 } = w, R = B.p - A.p;
    const lev = [[0, "100%"], [0.236, "23.6%"], [0.382, "38.2%"], [0.5, "50%"], [0.618, "61.8%"], [0.786, "78.6%"], [1, "0%"]];
    OUT[17] = chart(s, A.i - 12, Math.min(s.d.length - 1, brk + 12), {
      title: `Fibonacci retracement sebenar: ${s.name}`,
      hl: lev.map(([r, l]) => ({ p: B.p - R * r, label: l, color: r === 0.618 ? "up" : r === 0.786 ? "down" : "mute", i0: A.i, dash: true })),
      zones: [{ i0: B.i, i1: brk, top: B.p - R * 0.382, bot: B.p - R * 0.618, color: "up", label: "zon 38.2–61.8%" }],
      segs: [{ pts: [[A.i, A.p], [B.i, B.p]], color: "red", w: 1.5, dash: "4 3" }],
      marks: [
        { i: A.i, p: A.p, text: "SWING LOW", color: "ink", pos: "b" },
        { i: B.i, p: B.p, text: "SWING HIGH", color: "ink", pos: "a" },
        { i: p, p: s.d[p][3], text: `UNDUR ${(retr * 100).toFixed(1)}%`, color: "up", pos: "b" },
        { i: brk, p: s.d[brk][2], text: "TEMBUS PUNCAK", color: "up", pos: "a" },
      ],
      steps: [
        `Tarik dari swing low ${rm(A.p)} (${dt(s.d[A.i][0])}) ke swing high ${rm(B.p)} (${dt(s.d[B.i][0])}) — kenaikan ${pc(B.p / A.p - 1)}.`,
        `Harga kemudian undur ke ${rm(s.d[p][3])} pada ${dt(s.d[p][0])} = ${(retr * 100).toFixed(1)}% retracement, dalam zon 38.2%–61.8%.`,
        `Garis pembatalan: tutup di bawah 78.6% (${rm(B.p - R * 0.786)}). Ia tidak berlaku — setup kekal sah.`,
        `${dt(s.d[brk][0])}: harga ditutup di atas puncak lama ${rm(B.p)}; trend bersambung.`,
      ],
    });
    const end18 = Math.min(s.d.length - 1, (h161 ?? h127 ?? brk + 40) + 10);
    OUT[18] = chart(s, A.i - 5, end18, {
      title: `Sasaran Fibonacci extension sebenar: ${s.name}`,
      hl: [[1, "100% (swing high)", "mute"], [1.272, "127.2% · TP1", "amber"], [1.618, "161.8% · TP2", "up"], [2, "200% · TP3", "up"]].map(([r, l, c]) => ({ p: ext(r), label: `${l} ${rm(ext(r))}`, color: c, i0: A.i, dash: true })),
      segs: [{ pts: [[A.i, A.p], [B.i, B.p]], color: "red", w: 1.5, dash: "4 3" }],
      marks: [
        { i: A.i, p: A.p, text: "0%", color: "ink", pos: "b" },
        ...(h127 ? [{ i: h127, p: s.d[h127][2], text: "TP1 ✓", color: "amber", pos: "a" }] : []),
        ...(h161 ? [{ i: h161, p: s.d[h161][2], text: "TP2 ✓", color: "up", pos: "a" }] : []),
      ],
      steps: [
        `Swing yang sama: ${rm(A.p)} → ${rm(B.p)}. Julat = ${rm(R)}.`,
        `TP1 127.2% = ${rm(ext(1.272))}; TP2 161.8% = ${rm(ext(1.618))}; TP3 200% = ${rm(ext(2))}.`,
        h127 ? `TP1 dicapai pada ${dt(s.d[h127][0])}.` : `TP1 belum dicapai dalam 80 hari.`,
        h161 ? `TP2 dicapai pada ${dt(s.d[h161][0])}.` : `TP2 tidak dicapai — sebab itu jual sebahagian di TP1 dan naikkan stop.`,
        `Amalan: jual ⅓ di TP1, ⅓ di TP2, biarkan baki dengan trailing stop.`,
      ],
    });
  }
  const w23 = best(C23, "L23");
  if (w23) {
    const { s, A, B, inv, after, lv } = w23;
    const e = Math.min(s.d.length - 1, inv + 25);
    OUT[23] = chart(s, A.i - 10, e, {
      title: `Setup yang BATAL (dan stop menyelamatkan): ${s.name}`,
      hl: [[0.618, "61.8% · zon masuk", "up"], [0.786, "78.6% · PEMBATALAN", "down"], [1, "swing low", "mute"]].map(([r, l, c]) => ({ p: lv(r), label: `${l} ${rm(lv(r))}`, color: c, i0: A.i, dash: true })),
      segs: [{ pts: [[A.i, A.p], [B.i, B.p]], color: "red", w: 1.5, dash: "4 3" }],
      marks: [{ i: inv, p: s.d[inv][3], text: "TUTUP < 78.6% → KELUAR", color: "down", pos: "b" }],
      steps: [
        `Swing naik ${rm(A.p)} → ${rm(B.p)}. Pedagang menunggu pullback ke zon 61.8% (${rm(lv(0.618))}).`,
        `Peraturan bertulis SEBELUM masuk: "Idea ini salah jika harga TUTUP di bawah 78.6% (${rm(lv(0.786))})."`,
        `${dt(s.d[inv][0])}: harga ditutup ${rm(s.c[inv])} — setup batal. Keluar tanpa tawar-menawar.`,
        `Dalam 25 hari berikutnya harga jatuh sehingga ${rm(after)} (${pc(after / lv(0.786) - 1)} dari paras pembatalan). Disiplin keluar awal mengelakkan kerugian besar.`,
      ],
    });
  }
}

/* 19 · Breakout dari base + retest  →  27/28 · pelan trade sebenar */
{
  const C = [];
  for (const s of S) for (let i = 250; i < s.d.length - 30; i++) {
    const top = maxH(s.d, i - 25, i - 1), bot = minL(s.d, i - 25, i - 1);
    if ((top - bot) / bot > 0.15 || s.c[i] <= top || s.d[i][5] < 1.8 * s.va[i - 1]) continue;
    let rt = null;
    for (let k = i + 1; k < i + 15; k++) if (s.d[k][3] <= top * 1.02 && s.c[k] >= top * 0.98) { rt = k; break; }
    if (rt == null) continue;
    const fwd = Math.max(...s.c.slice(rt, rt + 25)) / top - 1;
    if (fwd >= 0.1 && !gapIn(s, i - 45, rt + 25)) C.push({ s, i, top, bot, rt, fwd, score: Math.min(fwd, 0.35) + rec(s, i) });
  }
  const w = best(C, "L19");
  if (w) {
    const { s, i, top, bot, rt, fwd } = w;
    OUT[19] = chart(s, i - 45, Math.min(s.d.length - 1, rt + 25), {
      title: `Breakout dari "base" + retest sebenar: ${s.name}`,
      zones: [{ i0: i - 25, i1: i - 1, top, bot, color: "blue", label: `base ${pc((top - bot) / bot, 0)}` }],
      hl: [{ p: top, label: `paras breakout ${rm(top)}`, color: "amber", i0: i - 25 }],
      marks: [{ i, p: s.d[i][2], text: "BREAKOUT", color: "up", pos: "a" }, { i: rt, p: s.d[rt][3], text: "RETEST", color: "amber", pos: "b" }],
      vol: { avg: s.va },
      steps: [
        `Selama 25 hari harga bergerak dalam julat sempit ${rm(bot)}–${rm(top)} (${pc((top - bot) / bot, 0)}) — tenaga terkumpul.`,
        `${dt(s.d[i][0])}: tutup ${rm(s.c[i])} di atas julat dengan volume ${(s.d[i][5] / s.va[i - 1]).toFixed(1)}× purata.`,
        `${dt(s.d[rt][0])}: harga kembali menguji paras breakout (bekas resistance kini support) — Bulkowski: kebanyakan breakout melakukan retest begini.`,
        `Selepas retest harga naik sehingga ${pc(fwd)} di atas paras breakout. Jangan kejar harga jauh dari paras breakout; tunggu retest jika terlepas.`,
      ],
    });
    // pelan trade sebenar: masuk penutupan breakout, stop bawah separuh base
    const entry = s.c[i], stop = Math.max(bot, top - 1.5 * s.atr[i]) - tick(entry), risk = entry - stop, tp = entry + 2 * risk;
    let res = null, x = null;
    for (let k = i + 1; k < s.d.length; k++) { if (s.d[k][3] <= stop) { res = "stop"; x = k; break; } if (s.d[k][2] >= tp) { res = "tp"; x = k; break; } }
    const units = Math.floor(100 / risk / 100) * 100, cost = units * entry, cap = Math.min(units, Math.floor(10000 / entry / 100) * 100);
    const xe = x ?? s.d.length - 1;
    const base = {
      hl: [
        { p: entry, label: `masuk ${rm(entry)}`, color: "ink", i0: i },
        { p: stop, label: `stop ${rm(stop)}`, color: "down", i0: i },
        { p: tp, label: `TP 2R ${rm(tp)}`, color: "up", i0: i },
      ],
      zones: [{ i0: i, i1: xe, top: entry, bot: stop, color: "down" }, { i0: i, i1: xe, top: tp, bot: entry, color: "up" }],
      marks: [{ i, p: s.d[i][3], text: "MASUK", color: "ink", pos: "b" }].concat(x ? [{ i: x, p: res === "tp" ? s.d[x][2] : s.d[x][3], text: res === "tp" ? "TP +2R" : "STOP −1R", color: res === "tp" ? "up" : "down", pos: res === "tp" ? "a" : "b" }] : []),
    };
    const outcome = x ? (res === "tp" ? `${dt(s.d[x][0])}: TP ${rm(tp)} dicapai → +2R = +RM${(2 * cap * risk).toFixed(0)}.` : `${dt(s.d[x][0])}: stop ${rm(stop)} kena → −1R = −RM${(cap * risk).toFixed(0)} (sama seperti dirancang).`) : `Trade belum selesai pada hujung data.`;
    OUT[27] = chart(s, i - 30, Math.min(s.d.length - 1, xe + 8), {
      ...base,
      title: `Risiko 1% pada trade sebenar: ${s.name}`,
      steps: [
        `Modal contoh RM10,000. Risiko 1% = RM100 — jumlah MAKSIMUM yang sanggup hilang jika salah.`,
        `Masuk ${rm(entry)} (${dt(s.d[i][0])}), stop ${rm(stop)} di bawah base. Risiko seunit = ${rm(risk)} (${pc(-risk / entry)}).`,
        `Zon merah = wang yang dipertaruhkan; zon hijau = ganjaran yang disasarkan (2R).`,
        outcome,
        `Dengan 1% risiko, 10 kerugian berturut-turut hanya menjatuhkan akaun ~9.6% — anda masih boleh berdagang esok.`,
      ],
    });
    OUT[28] = chart(s, i - 30, Math.min(s.d.length - 1, xe + 8), {
      ...base,
      title: `Kiraan lot sebenar: ${s.name}`,
      steps: [
        `Unit = (Modal × %risiko) ÷ (Masuk − Stop) = (RM10,000 × 1%) ÷ ${rm(risk)} = ${Math.floor(100 / risk)} unit.`,
        `Bundar ke BAWAH kepada lot 100 unit → ${units} unit = ${units / 100} lot (nilai RM${cost.toFixed(0)}).`,
        cap < units ? `Nilai itu melebihi modal, jadi had kepada ${cap / 100} lot (RM${(cap * entry).toFixed(0)}) — risiko sebenar menjadi RM${(cap * risk).toFixed(0)}.` : `Nilai posisi ${((cost / 10000) * 100).toFixed(0)}% daripada modal, tetapi risiko tetap RM${(units * risk).toFixed(0)} sahaja.`,
        `Stop lebih jauh = lot lebih kecil; stop lebih dekat = lot lebih besar. Risiko RM kekal sama.`,
        outcome,
      ],
    });
  }
}

/* 20 · CHoCH & BOS */
{
  const C = [];
  for (const s of S) {
    const Z = pivots(s.d, 4), H = Z.filter((x) => x.t === "H");
    for (let k = 1; k < H.length - 1; k++) {
      const ph = H[k], pph = H[k - 1];
      if (ph.i < 230 || ph.p >= pph.p) continue; // LH
      let x = null;
      for (let i = ph.i + 1; i < Math.min(s.d.length, ph.i + 40); i++) if (s.c[i] > ph.p) { x = i; break; }
      if (x == null) continue;
      const q = H.find((h) => h.i > x);
      if (!q) continue;
      let y = null;
      for (let i = q.i + 1; i < Math.min(s.d.length, q.i + 40); i++) if (s.c[i] > q.p) { y = i; break; }
      if (y == null) continue;
      const ll = Z.filter((z) => z.t === "L" && z.i > pph.i && z.i < x).sort((a, b) => a.p - b.p)[0];
      const fwd = s.c[Math.min(s.d.length - 1, y + 20)] / s.c[x] - 1;
      if (fwd > 0.08 && ll) C.push({ s, pph, ph, x, q, y, ll, fwd, score: Math.min(fwd, 0.4) + rec(s, y) });
    }
  }
  const w = best(C, "L20");
  if (w) {
    const { s, pph, ph, x, q, y, ll } = w;
    OUT[20] = chart(s, pph.i - 15, Math.min(s.d.length - 1, y + 20), {
      title: `CHoCH lalu BOS sebenar: ${s.name}`,
      segs: [
        { pts: [[ph.i, ph.p], [x, ph.p]], color: "amber", w: 1.6, label: "CHoCH" },
        { pts: [[q.i, q.p], [y, q.p]], color: "up", w: 1.6, label: "BOS" },
      ],
      marks: [
        { i: pph.i, p: pph.p, text: "H", color: "down", pos: "a" },
        { i: ph.i, p: ph.p, text: "LH", color: "down", pos: "a" },
        { i: ll.i, p: ll.p, text: "LL", color: "down", pos: "b" },
        { i: x, p: s.d[x][2], text: "CHoCH", color: "amber", pos: "a" },
        { i: y, p: s.d[y][2], text: "BOS", color: "up", pos: "a" },
      ],
      steps: [
        `Asalnya downtrend: puncak lebih rendah (LH ${rm(ph.p)}) dan lembah lebih rendah (LL ${rm(ll.p)}).`,
        `${dt(s.d[x][0])}: harga ditutup di atas LH terakhir ${rm(ph.p)} → CHoCH (Change of Character). Tanda pertama penjual hilang kawalan — belum uptrend.`,
        `Harga kemudian membuat puncak baharu ${rm(q.p)} dan pullback (HL).`,
        `${dt(s.d[y][0])}: tutup di atas ${rm(q.p)} → BOS (Break of Structure). Kini struktur HH/HL disahkan.`,
      ],
    });
  }
}

/* 21 · Gann fan dari swing low */
{
  const C = [];
  for (const s of S) {
    const Z = pivots(s.d, 8).filter((x) => x.t === "L" && x.i > 230 && x.i < s.d.length - 80);
    for (const A of Z) {
      const bI = A.i + 40, hi = maxH(s.d, A.i, bI);
      const hiI = s.d.findIndex((x, k) => k >= A.i && k <= bI && x[2] === hi);
      if (hi / A.p - 1 < 0.15) continue;
      const unit = (hi - A.p) / Math.max(1, hiI - A.i), at = (r, k) => A.p + unit * r * (k - A.i);
      let held = 0;
      for (let k = A.i + 1; k <= Math.min(s.d.length - 1, A.i + 100); k++) if (s.c[k] >= at(0.5, k)) held++;
      C.push({ s, A, unit, hiI, hi, at, score: held / 100 * 0.2 + rec(s, A.i) });
    }
  }
  const w = best(C, "L21");
  if (w) {
    const { s, A, at } = w, e = Math.min(s.d.length - 1, A.i + 100);
    let brk = null;
    for (let k = A.i + 5; k <= e; k++) if (s.c[k] < at(1, k) * 0.99) { brk = k; break; }
    const top = maxH(s.d, A.i - 20, e) * 1.08;
    const seg = (r) => { let k1 = e; for (let k = A.i; k <= e; k++) if (at(r, k) > top) { k1 = k; break; } return [[A.i, A.p], [k1, at(r, k1)]]; };
    OUT[21] = chart(s, A.i - 20, e, {
      title: `Gann Fan dari swing low sebenar: ${s.name}`,
      segs: [[4, "4x1"], [2, "2x1"], [1, "1x1"], [0.5, "1x2"], [0.25, "1x4"]].map(([r, n]) => ({ pts: seg(r), color: r === 1 ? "red" : "mute", w: r === 1 ? 1.8 : 1, label: n, dash: r === 1 ? undefined : "3 3" })),
      marks: [{ i: A.i, p: A.p, text: "SAUH", color: "ink", pos: "b" }].concat(brk ? [{ i: brk, p: s.d[brk][3], text: "BAWAH 1x1", color: "down", pos: "b" }] : []),
      steps: [
        `Kipas Gann disauh pada swing low ${rm(A.p)} (${dt(s.d[A.i][0])}). Garis 1x1 (merah) mengikut kadar kenaikan awal: ${rm(w.unit)} sehari.`,
        `Harga di atas 1x1 = trend kuat; antara 1x1 dan 1x2 = sederhana; bawah 1x4 = trend patah.`,
        brk ? `${dt(s.d[brk][0])}: harga ditutup di bawah 1x1 — rentak kenaikan perlahan; harga cenderung mencari garis seterusnya (1x2).` : `Dalam 100 hari, harga kekal di atas 1x1.`,
        `Gann subjektif: sudut berubah dengan skala. Radar menetapkan skala secara konsisten dari swing sebenar supaya boleh diulang.`,
      ],
    });
  }
}

/* 1 · Pemilikan + dividen sebenar (TENAGA, mingguan 5 tahun) */
{
  const u = snap.rows.find((r) => r[1] === "TENAGA");
  const { bars, divs } = await yahoo(u[3], "1wk", "5y", "&events=div");
  if (bars.length) {
    const s = { code: u[1], name: u[4], d: bars, c: bars.map((x) => x[4]) };
    const p0 = s.c[0], p1 = s.c.at(-1), dsum = divs.reduce((a, d) => a + d.amount, 0);
    const marks = divs.map((d) => { const i = bars.findIndex((b) => b[0] >= d.date - 3 * 86400); return i < 0 ? null : { i, p: bars[i][3], text: "D", color: "violet", pos: "b", tip: `Dividen RM${d.amount.toFixed(3)}` }; }).filter(Boolean);
    OUT[1] = chart(s, 0, bars.length - 1, {
      tf: "Mingguan",
      style: "line",
      title: `Pulangan sebenar pemegang saham ${s.name} (5 tahun)`,
      marks,
      hl: [{ p: p0, label: `harga 5 tahun lalu ${rm(p0)}`, color: "mute" }],
      steps: [
        `Jika anda beli 1 lot (100 unit) ${s.code} pada ${dt(bars[0][0])} pada ${rm(p0)} = RM${(p0 * 100).toFixed(0)}.`,
        `Kini ${rm(p1)} → nilai RM${(p1 * 100).toFixed(0)}: capital gain ${pc(p1 / p0 - 1)}.`,
        `Sepanjang tempoh itu syarikat membayar ${divs.length} kali dividen berjumlah RM${dsum.toFixed(2)} seunit = RM${(dsum * 100).toFixed(0)} untuk 1 lot (tanda "D").`,
        `Jumlah pulangan ≈ ${pc((p1 - p0 + dsum) / p0)} sebelum caj — dua sumber pulangan saham: capital gain + dividen.`,
        `Perhatikan juga penurunan sementara di sepanjang jalan: pemilik saham mesti sanggup menahan turun-naik.`,
      ],
    });
  }
}

/* 5 · Sesi Bursa pada carta 15 minit  +  16 · VWAP  +  22 · ORB */
{
  const top = S.slice().sort((a, b) => b.val - a.val).slice(0, 12);
  const intr = [];
  for (const s of top) {
    const { bars: raw } = await yahoo(s.sym, "15m", "60d");
    // buang bar lelongan pra-tutup (≥16:45 MYT) — volume luar biasa yang mengelirukan
    const bars = raw.filter((b) => { const d = new Date((b[0] + 8 * 3600) * 1000); return d.getUTCHours() * 60 + d.getUTCMinutes() < 16 * 60 + 45; });
    if (bars.length < 200) continue;
    const day = (t) => new Date((t + 8 * 3600) * 1000).toISOString().slice(0, 10);
    const days = [];
    for (let k = 0; k < bars.length; k++) { const d = day(bars[k][0]); if (!days.length || days.at(-1).d !== d) days.push({ d, i0: k, i1: k }); else days.at(-1).i1 = k; }
    let pv = 0, vv = 0, cur = null;
    const vw = bars.map((b, k) => { const d = day(b[0]); if (d !== cur) { cur = d; pv = 0; vv = 0; } const tp = (b[2] + b[3] + b[4]) / 3; pv += tp * b[5]; vv += b[5]; return vv ? pv / vv : tp; });
    intr.push({ ...s, d: bars, c: bars.map((x) => x[4]), days, vw, va: sma(bars.map((x) => x[5]), 20) });
  }
  // 5 · satu hari penuh
  const s5 = intr[0];
  if (s5) {
    const D = s5.days.at(-2) ?? s5.days.at(-1);
    const lunch = (() => { for (let k = D.i0 + 1; k <= D.i1; k++) if (s5.d[k][0] - s5.d[k - 1][0] > 3600) return k; return null; })();
    const hi = maxH(s5.d, D.i0, D.i1), lo = minL(s5.d, D.i0, D.i1);
    const hiI = s5.d.findIndex((x, k) => k >= D.i0 && x[2] === hi), loI = s5.d.findIndex((x, k) => k >= D.i0 && x[3] === lo);
    const vols = s5.d.slice(D.i0, D.i1 + 1).map((x) => x[5]), first = vols.slice(0, 4).reduce((a, b) => a + b, 0), all = vols.reduce((a, b) => a + b, 0);
    OUT[5] = chart(s5, D.i0, D.i1, {
      tf: "15 minit",
      title: `Satu hari dagangan sebenar: ${s5.name}, ${dt(s5.d[D.i0][0])}`,
      vol: {},
      vlines: [{ i: D.i0, label: `BUKA ${tm(s5.d[D.i0][0])}` }].concat(lunch ? [{ i: lunch, label: `SESI PETANG ${tm(s5.d[lunch][0])}` }] : []),
      marks: [{ i: hiI, p: hi, text: `TINGGI ${tm(s5.d[hiI][0])}`, color: "up", pos: "a" }, { i: loI, p: lo, text: `RENDAH ${tm(s5.d[loI][0])}`, color: "down", pos: "b" }],
      steps: [
        `Setiap lilin = 15 minit. Hari ini ada ${D.i1 - D.i0 + 1} lilin: sesi pagi dari ${tm(s5.d[D.i0][0])}${lunch ? `, rehat tengah hari, sesi petang dari ${tm(s5.d[lunch][0])}` : ""}.`,
        `Jurang antara lilin ${lunch ? `${tm(s5.d[lunch - 1][0])} dan ${tm(s5.d[lunch][0])}` : ""} ialah rehat tengah hari Bursa (12:30–14:30) — tiada dagangan.`,
        (() => { const vi = vols.indexOf(Math.max(...vols)); return `Bar volume tertinggi hari itu pada ${tm(s5.d[D.i0 + vi][0])}; jam pertama (4 lilin) menyumbang ${((first / all) * 100).toFixed(0)}% volume sehari. Secara umum pembukaan & penutupan paling aktif — sentiasa semak volume sebelum masuk.`; })(),
        `Harga tertinggi ${rm(hi)} pada ${tm(s5.d[hiI][0])}, terendah ${rm(lo)} pada ${tm(s5.d[loI][0])}. Pedagang intraday guna 5m/15m; swing guna carta harian.`,
      ],
    });
  }
  // 16 · VWAP: hari dengan pullback ke VWAP lalu naik
  const C16 = [];
  for (const s of intr) for (let di = 1; di < s.days.length; di++) {
    const D = s.days[di];
    if (D.i1 - D.i0 < 15) continue;
    const ret = s.c[D.i1] / s.d[D.i0][1] - 1, above = s.c.slice(D.i0, D.i1 + 1).filter((v, k) => v > s.vw[D.i0 + k]).length / (D.i1 - D.i0 + 1);
    let pb = null;
    for (let k = D.i0 + 3; k < D.i1 - 2; k++) if (s.d[k][3] <= s.vw[k] * 1.002 && s.c[k] > s.vw[k] && s.c[k - 2] > s.vw[k - 2] * 1.004) { pb = k; break; }
    if (pb && ret > 0.015 && above > 0.7) C16.push({ s, di, pb, ret, score: ret + above * 0.02 + di * 0.0005 });
  }
  const w16 = best(C16, "L16");
  if (w16) {
    const { s, di, pb, ret } = w16, D = s.days[di], P = s.days[di - 1];
    const vwl = s.vw.map((v, k) => (k >= P.i0 && k <= D.i1 ? v : null));
    // putuskan garis di sempadan hari
    const brk = vwl.map((v, k) => (k === D.i0 ? null : v));
    OUT[16] = chart(s, P.i0, D.i1, {
      tf: "15 minit",
      title: `VWAP harian sebenar: ${s.name}`,
      lines: [{ name: "VWAP", color: "violet", data: brk }],
      vlines: [{ i: D.i0, label: dt(s.d[D.i0][0]) }],
      marks: [{ i: pb, p: s.d[pb][3], text: "PULLBACK KE VWAP", color: "up", pos: "b" }],
      vol: {},
      steps: [
        `VWAP = purata harga ditimbang dengan volume sejak pembukaan; ia "set semula" setiap hari (garis terputus di sempadan hari).`,
        `${dt(s.d[D.i0][0])}: harga kekal di atas VWAP hampir sepanjang hari — pembeli mengawal.`,
        `${tm(s.d[pb][0])}: harga turun menyentuh VWAP (${rm(s.vw[pb])}) tetapi ditutup di atasnya — setup "pullback ke VWAP" (Andrew Aziz).`,
        `Hari itu ditutup ${pc(ret)} dari harga buka. Nota: backtest Radar mendapati strategi VWAP intraday tulen negatif selepas kos di Bursa — guna VWAP sebagai penapis, bukan isyarat tunggal.`,
      ],
    });
  }
  // 22 · ORB
  const C22 = [];
  for (const s of intr) for (let di = 1; di < s.days.length; di++) {
    const D = s.days[di];
    if (D.i1 - D.i0 < 15) continue;
    const orH = Math.max(s.d[D.i0][2], s.d[D.i0 + 1][2]), orL = Math.min(s.d[D.i0][3], s.d[D.i0 + 1][3]);
    let e = null;
    for (let k = D.i0 + 2; k < D.i0 + 10; k++) if (s.c[k] > orH && s.d[k][5] > 1.3 * (s.va[k - 1] || 0)) { e = k; break; }
    if (e == null) continue;
    const entry = s.c[e], risk = entry - orL, close = s.c[D.i1];
    if (risk <= 0) continue;
    const r = (close - entry) / risk;
    if (r > 1) C22.push({ s, di, orH, orL, e, entry, risk, close, r, score: Math.min(r, 4) * 0.05 + di * 0.001 });
  }
  const w22 = best(C22, "L22");
  if (w22) {
    const { s, di, orH, orL, e, entry, close, r } = w22, D = s.days[di];
    OUT[22] = chart(s, D.i0, D.i1, {
      tf: "15 minit",
      title: `Opening Range Breakout (intraday) sebenar: ${s.name}`,
      zones: [{ i0: D.i0, i1: D.i0 + 1, top: orH, bot: orL, color: "blue", label: "julat 30 min" }],
      hl: [{ p: orH, label: `OR tinggi ${rm(orH)}`, color: "up", i0: D.i0 }, { p: orL, label: `OR rendah · stop ${rm(orL)}`, color: "down", i0: D.i0 }],
      marks: [{ i: e, p: s.d[e][2], text: `MASUK ${tm(s.d[e][0])}`, color: "up", pos: "a" }, { i: D.i1, p: s.d[D.i1][2], text: `TUTUP +${r.toFixed(1)}R`, color: "up", pos: "a" }],
      vol: { avg: s.va },
      steps: [
        `${dt(s.d[D.i0][0])}: julat 30 minit pertama (2 lilin 15m) = ${rm(orL)}–${rm(orH)}.`,
        `${tm(s.d[e][0])}: lilin ditutup ${rm(entry)} di atas julat dengan volume melebihi purata → masuk. Stop di bawah julat (${rm(orL)}).`,
        `Hari itu ditutup ${rm(close)} = ${r.toFixed(1)}R. Pedagang intraday keluar sebelum tutup pasaran — tiada risiko semalaman.`,
        `Gaya lain pada saham sama: SWING = carta harian, pegang hari–minggu; BTST = beli petang, jual esok (RSI(2) Connors); SCALPING = minit, kos Bursa sering memakan untung.`,
      ],
    });
  }
}

const L_ok = (T) => T.filter((t) => t.ret <= 0).length >= 2;
/* 29 · RRR & win rate + 31 · jurnal: dagangan RSI(2) sebenar pada satu saham */
{
  const C = [];
  for (const s of S) {
    const s5 = sma(s.c, 5), r2 = rsi(s.c, 2), T = [];
    for (let i = 220; i < s.d.length - 1; i++) {
      if (!(s.c[i] > s.m200[i] && r2[i] < 5)) continue;
      const entry = s.c[i], stop = entry - 1.5 * s.atr[i];
      let x = null, why = null;
      for (let k = i + 1; k < Math.min(s.d.length, i + 6); k++) {
        if (s.d[k][3] <= stop) { x = k; why = "Stop 1.5×ATR"; break; }
        if (s.c[k] > s5[k]) { x = k; why = "Tutup > SMA5"; break; }
      }
      if (x == null) { x = Math.min(s.d.length - 1, i + 5); why = "Had 5 hari"; }
      const exitP = why.startsWith("Stop") ? stop : s.c[x];
      const ret = exitP / entry - 1 - 0.0042;
      T.push({ i, x, entry, exitP, ret, R: (exitP - entry) / (entry - stop), why });
      i = x;
    }
    const last = T.filter((t) => t.i > s.d.length - 260);
    if (last.length >= 8) {
      const win = last.filter((t) => t.ret > 0).length / last.length, ex = last.reduce((a, t) => a + t.ret, 0) / last.length;
      if (ex > 0 && L_ok(last)) C.push({ s, T: last, win, score: last.length * 0.01 + Math.min(ex, 0.02) * 3 });
    }
  }
  const w = best(C, "L29");
  if (w) {
    const { s, T, win } = w;
    const W = T.filter((t) => t.ret > 0), L = T.filter((t) => t.ret <= 0);
    const aw = W.reduce((a, t) => a + t.ret, 0) / (W.length || 1), al = L.reduce((a, t) => a + t.ret, 0) / (L.length || 1);
    const exp = T.reduce((a, t) => a + t.ret, 0) / T.length;
    const i0 = Math.max(0, T[0].i - 15), i1 = s.d.length - 1;
    const marks = T.flatMap((t, k) => [{ i: t.i, p: s.d[t.i][3], text: "B", color: "up", pos: "b", tip: `#${k + 1} beli ${rm(t.entry)}` }, { i: t.x, p: s.d[t.x][2], text: "S", color: t.ret > 0 ? "up" : "down", pos: "a", tip: `#${k + 1} jual ${rm(t.exitP)} (${pc(t.ret)})` }]);
    const common = { style: "line", lines: [{ name: "MA200", color: "red", data: s.m200 }], marks };
    OUT[29] = chart(s, i0, i1, {
      ...common,
      title: `${T.length} dagangan BTST RSI(2) sebenar: ${s.name} (12 bulan)`,
      steps: [
        `Peraturan: beli apabila harga > MA200 dan RSI(2) < 5; jual apabila tutup > SMA5 atau stop 1.5×ATR (maks 5 hari). Kos 0.42% ditolak.`,
        `Kadar menang: ${(win * 100).toFixed(0)}% (${W.length} menang, ${L.length} kalah).`,
        `Purata menang ${pc(aw, 2)} · purata kalah ${pc(al, 2)} → nisbah ganjaran:risiko ≈ ${(aw / Math.abs(al || 1e-9)).toFixed(2)}.`,
        `Expectancy = (Win% × purata menang) + (Loss% × purata kalah) = ${pc(exp, 2)} setiap trade selepas kos.`,
        aw / Math.abs(al || 1e-9) < 1 ? `RRR di bawah 1 tetapi masih untung kerana kadar menang tinggi — inilah sifat strategi mean-reversion seperti RSI(2).` : `RRR melebihi 1 — walaupun kalah beberapa kali, setiap kemenangan menampung lebih daripada satu kerugian.`,
        `Jujur: ini satu saham terpilih. Dalam ujian Radar ke atas 80 saham Syariah, purata RSI(2) ialah +0.38%/trade — ada saham yang negatif. Satu sampel kecil tidak membuktikan edge (Taleb).`,
        `Formula pulang modal: Win% minimum = 1 ÷ (1 + RRR) = ${((1 / (1 + aw / Math.abs(al || 1e-9))) * 100).toFixed(0)}% untuk RRR ini.`,
      ],
    });
    let eq = 0;
    OUT[31] = chart(s, i0, i1, {
      ...common,
      title: `Jurnal dagangan sebenar: ${s.name}`,
      table: {
        cols: ["#", "Masuk", "Harga", "Keluar", "Harga", "Sebab keluar", "Hasil", "Kumulatif"],
        rows: T.map((t, k) => { eq += t.ret; return [k + 1, dt(s.d[t.i][0]), rm(t.entry), dt(s.d[t.x][0]), rm(t.exitP), t.why, pc(t.ret, 2), pc(eq, 1)]; }),
      },
      steps: [
        `Setiap trade direkod: tarikh, harga masuk/keluar, SEBAB keluar dan hasil selepas kos.`,
        `Semakan jurnal mendedahkan corak: ${T.filter((t) => t.why.startsWith("Stop")).length} keluar melalui stop, ${T.filter((t) => t.why.startsWith("Tutup")).length} melalui isyarat SMA5, ${T.filter((t) => t.why.startsWith("Had")).length} kerana had masa.`,
        `Jumlah kumulatif ${pc(T.reduce((a, t) => a + t.ret, 0), 1)} dalam 12 bulan pada satu saham sahaja.`,
        `Tambah lajur sendiri: emosi semasa masuk, gred pelaksanaan (A–E), tangkapan skrin carta. Itulah amalan Dr. Alexander Elder.`,
      ],
    });
  }
}

/* 32 · Emosi: kos "average down" pada kejatuhan sebenar */
{
  const C = [];
  for (const s of S) {
    let pk = 0;
    for (let i = 0; i < s.d.length; i++) {
      if (s.c[i] > s.c[pk]) pk = i;
      const dd = s.c[i] / s.c[pk] - 1;
      if (dd < -0.5 && pk > 100) {
        let gap = false;
        for (let k = pk + 1; k < s.c.length; k++) if (Math.abs(s.c[k] / s.c[k - 1] - 1) > 0.18) gap = true;
        if (gap) break; // kemungkinan tindakan korporat — bukan contoh adil
        const P = s.c[pk], b = [0, 0.15, 0.3, 0.45].map((x) => s.c.findIndex((v, k) => k >= pk && v <= P * (1 - x))).filter((k) => k >= 0);
        const avg = b.reduce((a, k) => a + s.c[k], 0) / b.length;
        C.push({ s, pk, score: -(s.c.at(-1) / avg - 1) });
        break;
      }
    }
  }
  const w = best(C, "L32");
  if (w) {
    const { s, pk } = w, P = s.c[pk];
    const buys = [0, 0.15, 0.3, 0.45].map((x) => s.c.findIndex((v, k) => k >= pk && v <= P * (1 - x))).filter((k) => k >= 0);
    const avg = buys.reduce((a, k) => a + s.c[k], 0) / buys.length, now = s.c.at(-1), low = Math.min(...s.c.slice(pk));
    OUT[32] = chart(s, Math.max(0, pk - 60), s.d.length - 1, {
      style: "line",
      title: `Bila "tunggu naik balik" menjadi mahal: ${s.name}`,
      hl: [{ p: avg, label: `purata kos selepas 4× average down ${rm(avg)}`, color: "amber", i0: buys[0] }, { p: P * 0.92, label: "stop 8% (O'Neil) sepatutnya di sini", color: "down", i0: pk }],
      marks: buys.map((k, n) => ({ i: k, p: s.c[k], text: n === 0 ? "BELI" : `+${n}`, color: "down", pos: "b" })).concat([{ i: pk, p: s.d[pk][2], text: "PUNCAK", color: "ink", pos: "a" }]),
      steps: [
        `${s.name} memuncak ${rm(P)} pada ${dt(s.d[pk][0])}, kemudian jatuh sehingga ${rm(low)} (${pc(low / P - 1)}).`,
        `Pedagang yang tidak menerima kerugian kecil membeli lagi pada −15%, −30%, −45% ("average down"). Purata kos menjadi ${rm(avg)}.`,
        `Kini harga ${rm(now)} → posisi itu ${pc(now / avg - 1)} dengan modal 4 kali ganda terikat.`,
        `Dengan stop 8% di ${rm(P * 0.92)}, kerugian terhad −8% pada satu unit modal. Loss aversion (Kahneman) membuatkan kita menolak kerugian kecil dan akhirnya menerima kerugian besar.`,
      ],
    });
  }
}

/* ── Jadual data sebenar (TradingView) ─────────────────────── */
const scanAll = await tv({
  columns: ["name", "description", "close", "SMA200", "RSI", "average_volume_30d_calc", "earnings_per_share_diluted_ttm", "price_earnings_ttm", "return_on_equity_fq", "debt_to_equity_fq", "dividends_yield_current", "sector", "market_cap_basic"],
  filter: [{ left: "type", operation: "equal", right: "stock" }],
  range: [0, 2000],
});
const TV = Object.fromEntries(scanAll.data.map((x) => [x.d[0], x.d]));
console.log("tv rows", scanAll.totalCount);

/* 3 · harga, lot & tick sebenar */
{
  const picks = ["TENAGA", "PCHEM", "INARI", "SUNWAY", "VELESTO"].map((c) => TV[c]).filter(Boolean);
  OUT[3] = {
    kind: "table",
    title: "Harga sebenar, nilai 1 lot dan saiz tick",
    table: {
      cols: ["Saham", "Harga", "1 lot (100 unit)", "Tick", "1 tick = % harga"],
      rows: picks.map((d) => [d[0], rm(d[2]), `RM${(d[2] * 100).toLocaleString("en", { maximumFractionDigits: 2 })}`, rm(tick(d[2])), `${((tick(d[2]) / d[2]) * 100).toFixed(2)}%`]),
    },
    steps: [
      `Bursa menjual dalam LOT: 1 lot = 100 unit. Harga × 100 = modal minimum untuk satu lot.`,
      `Tick = langkah harga terkecil: RM0.005 (bawah RM1), RM0.01 (RM1–9.99), RM0.02 (RM10–99.99).`,
      `Saham murah mempunyai tick yang besar berbanding harganya — spread 1 tick sudah ${picks.length ? ((tick(picks.at(-1)[2]) / picks.at(-1)[2]) * 100).toFixed(1) : "?"}% pada ${picks.at(-1)?.[0]}. Itu kos tersembunyi untuk masuk-keluar.`,
    ],
  };
}

/* 4 · kos & titik pulang modal sebenar */
{
  const fee = (v) => {
    const b = Math.max(8, v * 0.0008), cl = Math.min(1000, v * 0.0003), st = Math.min(1000, Math.ceil(v / 1000) * 1.5), sst = (b + cl) * 0.08;
    return { b, cl, st, sst, t: b + cl + st + sst };
  };
  const rows = [];
  const ex = [];
  for (const [c, lots] of [["TENAGA", 10], ["VELESTO", 20]]) {
    const d = TV[c];
    if (!d) continue;
    const p = d[2], u = lots * 100, v = p * u, f = fee(v);
    let be = p;
    while (be * u - fee(be * u).t - (v + f.t) < 0) be += tick(p);
    rows.push([c, `${lots} lot @ ${rm(p)}`, `RM${v.toFixed(2)}`, `RM${f.b.toFixed(2)}`, `RM${f.cl.toFixed(2)}`, `RM${f.st.toFixed(2)}`, `RM${f.sst.toFixed(2)}`, `RM${(2 * f.t).toFixed(2)}`, `${rm(be)} (+${Math.round((be - p) / tick(p))} tick)`]);
    ex.push({ c, p, be, f, v });
  }
  OUT[4] = {
    kind: "table",
    title: "Kiraan caj & titik pulang modal pada harga sebenar hari ini",
    table: { cols: ["Saham", "Pesanan", "Nilai", "Brokeraj", "Penjelasan", "Duti setem", "SST 8%", "Jumlah beli+jual", "Pulang modal"], rows },
    steps: [
      `Andaian kadar broker dalam talian biasa: brokeraj 0.08% (min RM8), penjelasan 0.03%, duti setem RM1.50 setiap RM1,000, SST 8% atas brokeraj+penjelasan. Semak kadar sebenar broker anda.`,
      ...ex.map((e) => `${e.c}: harga mesti naik dari ${rm(e.p)} ke ${rm(e.be)} (${pc(e.be / e.p - 1, 2)}) hanya untuk pulang modal.`),
      `Modal kecil terkena caj minimum RM8 — peratus kos menjadi lebih tinggi. Inilah sebab scalping kecil-kecilan jarang untung di Bursa.`,
    ],
  };
}

/* 24 · fundamental sebenar */
{
  const list = ["TENAGA", "PCHEM", "IHH", "INARI", "MRDIY", "GAMUDA"].map((c) => TV[c]).filter(Boolean);
  const f = (v, d = 1, s = "") => (v == null ? "—" : `${v.toFixed(d)}${s}`);
  OUT[24] = {
    kind: "table",
    title: "Nisbah fundamental sebenar saham patuh Syariah besar",
    table: {
      cols: ["Saham", "Harga", "EPS (TTM)", "P/E", "ROE", "Hutang/Ekuiti", "Hasil dividen", "Sektor"],
      rows: list.map((d) => [d[0], rm(d[2]), d[6] == null ? "—" : `RM${d[6].toFixed(3)}`, f(d[7]), f(d[8], 1, "%"), f(d[9], 2), f(d[10], 2, "%"), d[11] ?? ""]),
    },
    steps: [
      `EPS = untung bersih ÷ bilangan saham. P/E = harga ÷ EPS: berapa tahun keuntungan semasa yang anda "bayar".`,
      `Bandingkan P/E dengan syarikat SEKTOR YANG SAMA (Damodaran) — utiliti dan teknologi mempunyai julat P/E berbeza.`,
      `ROE tinggi bagus, tetapi semak Hutang/Ekuiti: ROE yang dibesarkan oleh hutang lebih berisiko.`,
      `P/E yang sangat tinggi tidak semestinya "mahal" — ia boleh bermakna untung sedang jatuh sementara (contoh syarikat kitaran seperti petrokimia). Lihat trend EPS, bukan satu nombor.`,
      `Data TradingView, ${dt(Math.floor(Date.now() / 1000))}. Nombor berubah setiap suku tahun — sentiasa semak laporan terkini.`,
    ],
  };
}

/* 25 · status Syariah sebenar */
{
  const cand = [
    ["TENAGA", "Utiliti elektrik"],
    ["PCHEM", "Petrokimia"],
    ["BIMB", "Perbankan Islam"],
    ["MAYBANK", "Perbankan konvensional (riba)"],
    ["PBBANK", "Perbankan konvensional (riba)"],
    ["GENTING", "Perjudian / kasino"],
    ["CARLSBG", "Minuman beralkohol"],
    ["BAT", "Tembakau"],
  ];
  const rows = [];
  for (const [c, why] of cand) {
    const d = TV[c];
    if (!d) continue;
    const num = snap.rows.find((r) => r[1] === c)?.[2];
    const ok = num ? SHARIAH.has(num) : false;
    rows.push([c, d[1] ?? "", why, ok ? "PATUH" : "TIDAK PATUH"]);
  }
  OUT[25] = {
    kind: "table",
    title: "Contoh status Syariah sebenar (senarai SAC SC terkini dalam Radar)",
    table: { cols: ["Kod", "Syarikat", "Aktiviti utama", "Status"], rows },
    steps: [
      `Saringan 1 — aktiviti: perbankan konvensional, perjudian, arak dan tembakau melebihi penanda aras → tidak patuh, walaupun syarikat itu untung besar.`,
      `Saringan 2 — kewangan: tunai dalam akaun konvensional dan hutang berfaedah mesti < 33% jumlah aset.`,
      `Senarai dikemas kini setiap Mei dan November. Status boleh berubah — semak semula sebelum membeli.`,
      `${snap.rows.length} kaunter dalam pangkalan data Syariah Radar.`,
    ],
  };
}

/* 26 · corong screener sebenar hari ini */
{
  const all = scanAll.data.map((x) => x.d);
  const sh = all.filter((d) => snap.rows.some((r) => r[1] === d[0]));
  const liq = sh.filter((d) => d[2] * (d[5] ?? 0) >= 1e6);
  const up = liq.filter((d) => d[3] && d[2] > d[3]);
  const pb = up.filter((d) => d[4] != null && d[4] >= 40 && d[4] <= 55);
  const names = pb.sort((a, b) => b[2] * b[5] - a[2] * a[5]).slice(0, 10).map((d) => d[0]);
  OUT[26] = {
    kind: "funnel",
    title: `Corong screener sebenar — ${dt(Math.floor(Date.now() / 1000))}`,
    funnel: [
      ["Semua saham Bursa", scanAll.totalCount],
      ["Patuh Syariah", sh.length],
      ["Cair: nilai dagangan ≥ RM1 juta/hari", liq.length],
      ["Uptrend: harga > MA200", up.length],
      ["Pullback sihat: RSI(14) 40–55", pb.length],
    ],
    names,
    steps: [
      `Bermula dengan ${scanAll.totalCount} saham, empat penapis ringkas meninggalkan ${pb.length} calon sahaja.`,
      `Calon teratas mengikut kecairan: ${names.slice(0, 6).join(", ")}${names.length > 6 ? " …" : ""}.`,
      `Ini BUKAN cadangan beli — ia senarai untuk dikaji: semak struktur, zon Fibonacci, dan tulis pelan masuk/stop/TP.`,
      `Watchlist yang baik: 5–15 saham yang dipantau rapi (Minervini), bukan 200 saham dilihat sekali imbas.`,
    ],
  };
}

const out = { capturedAt: new Date().toISOString(), source: "Yahoo Finance (harga), TradingView (fundamental/saringan)", ex: OUT };
fs.writeFileSync(new URL("../src/data/snapshot/lesson-examples.json", import.meta.url), JSON.stringify(out));
console.log("lessons:", Object.keys(OUT).join(","), "size", JSON.stringify(out).length);
