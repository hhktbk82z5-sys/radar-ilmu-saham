/**
 * IPO analysis — types and pure maths shared by server and client.
 *
 * Every number comes from real data: TradingView (IPO terms, fundamentals, Shariah status) and
 * Yahoo Finance (daily prices since listing). Where TradingView has no offer price, it is derived
 * as deal amount ÷ offered shares (matches the prospectus price for every IPO we could check).
 */

export type Board = "Main" | "ACE" | "LEAP";

export interface IpoFund {
  revenue: number | null; // RM, TTM or latest FY
  netIncome: number | null;
  revGrowth: number | null; // % YoY
  niGrowth: number | null;
  grossMargin: number | null; // %
  netMargin: number | null;
  roe: number | null;
  roa: number | null;
  de: number | null; // debt / equity (x)
  current: number | null; // current ratio (x)
  cash: number | null;
  debt: number | null;
  equity: number | null;
  assets: number | null;
  fcf: number | null;
  pe: number | null; // now
  pb: number | null;
  ps: number | null;
  divYield: number | null;
  employees: number | null;
}

export interface IpoPerf {
  firstT: number; // ms, first trading day
  day1Open: number | null;
  day1Close: number | null;
  day1High: number | null;
  peak: number | null;
  peakT: number | null;
  trough: number | null;
  troughT: number | null;
  ret1m: number | null; // % vs offer at ~21 sessions
  ret3m: number | null;
  ret6m: number | null;
  aboveOfferPct: number | null; // share of sessions closing ≥ offer
  sessions: number;
  closes: [number, number][]; // [ms, close], down-sampled for charts
}

export interface IpoRow {
  tv: string;
  ticker: string;
  name: string;
  code: string;
  yahoo: string | null;
  board: Board;
  sector: string;
  industry: string;
  shariah: boolean | null;
  listT: number; // ms (TradingView IPO date)
  offer: number | null; // RM
  offerDerived: boolean;
  dealAmount: number | null; // RM raised
  offered: number | null; // shares
  primary: number | null; // new shares
  secondary: number | null; // existing shares sold by owners
  ipoMcap: number | null; // RM, at offer price
  shares: number | null;
  price: number;
  chg: number | null;
  mcap: number | null;
  float: number | null; // % free float
  valueTraded: number | null; // avg RM / day
  fund: IpoFund;
  perf: IpoPerf | null;
}

export interface SectorStat {
  pe: number | null;
  pb: number | null;
  netMargin: number | null;
  roe: number | null;
  n: number;
}

export interface Upcoming {
  name: string;
  board: Board;
  business: string;
  offer: number;
  raise: string;
  mcap: string | null;
  pe: string | null;
  close: string | null; // application close
  listing: string; // ISO date
  adviser: string | null;
  proceeds: string | null;
  note: string | null;
  sources: { label: string; url: string }[];
}

export interface IpoPayload {
  capturedAt: string;
  source: "live" | "snapshot";
  sectors: Record<string, SectorStat>;
  rows: IpoRow[];
}

/* ── derived numbers ─────────────────────────────────────────────── */

export const retSinceIpo = (r: IpoRow) => (r.offer ? (r.price / r.offer - 1) * 100 : null);
export const day1Ret = (r: IpoRow) => (r.offer && r.perf?.day1Close ? (r.perf.day1Close / r.offer - 1) * 100 : null);
export const day1Pop = (r: IpoRow) => (r.offer && r.perf?.day1Open ? (r.perf.day1Open / r.offer - 1) * 100 : null);
export const fromPeak = (r: IpoRow) => (r.perf?.peak ? (r.price / r.perf.peak - 1) * 100 : null);
/** P/E at the offer price on the latest annual profit. */
export const ipoPe = (r: IpoRow) => (r.ipoMcap && r.fund.netIncome && r.fund.netIncome > 0 ? r.ipoMcap / r.fund.netIncome : null);
/** Share of the offer that is new money for the company (rest goes to selling shareholders). */
export const primaryPct = (r: IpoRow) =>
  r.primary !== null && r.offered ? Math.min(100, (r.primary / r.offered) * 100) : r.secondary === null || !r.offered ? null : 100 - (r.secondary / r.offered) * 100;
export const netCash = (r: IpoRow) => (r.fund.cash !== null && r.fund.debt !== null ? r.fund.cash - r.fund.debt : null);

export const median = (a: number[]) => {
  const s = a.filter((x) => Number.isFinite(x)).sort((x, y) => x - y);
  if (!s.length) return null;
  const m = s.length >> 1;
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};

/* ── A–Z scorecard ───────────────────────────────────────────────── */

export type Verdict = "baik" | "sederhana" | "lemah" | "tiada";

export interface ScoreItem {
  key: string;
  label: string;
  verdict: Verdict;
  value: string;
  why: string;
  w: number;
}

const pctS = (x: number | null, dp = 1) => (x === null ? "—" : `${x > 0 ? "+" : ""}${x.toFixed(dp)}%`);
const xS = (x: number | null, dp = 1) => (x === null ? "—" : `${x.toFixed(dp)}×`);

/** Rule-based scorecard: each item states what it measures and why it matters for an IPO. */
export function scorecard(r: IpoRow, sec: SectorStat | undefined): { items: ScoreItem[]; score: number | null; grade: string } {
  const f = r.fund;
  const items: ScoreItem[] = [];
  const add = (key: string, label: string, verdict: Verdict, value: string, why: string, w = 1) => items.push({ key, label, verdict, value, why, w });
  const v3 = (good: boolean, ok: boolean): Verdict => (good ? "baik" : ok ? "sederhana" : "lemah");

  // 1. Valuation at IPO vs sector
  const pe0 = ipoPe(r);
  const sPe = sec?.pe ?? null;
  if (pe0 === null) add("val", "Penilaian semasa IPO (P/E)", f.netIncome !== null && f.netIncome <= 0 ? "lemah" : "tiada", f.netIncome !== null && f.netIncome <= 0 ? "Rugi" : "—", "P/E = nilai pasaran pada harga tawaran ÷ untung bersih tahunan. Syarikat yang rugi tidak ada P/E — anda membayar untuk harapan.", 1.5);
  else add("val", "Penilaian semasa IPO (P/E)", v3(sPe !== null ? pe0 <= sPe * 0.9 : pe0 <= 15, sPe !== null ? pe0 <= sPe * 1.3 : pe0 <= 25), `${xS(pe0)}${sPe ? ` · sektor ${xS(sPe)}` : ""}`, "Bandingkan P/E harga tawaran dengan median sektor yang sama di Bursa. IPO yang ditawarkan lebih mahal daripada rakan sektor memberi ruang kenaikan yang lebih kecil.", 1.5);

  // 2. Profitability
  if (f.netMargin !== null) add("margin", "Margin untung bersih", v3(f.netMargin >= 10, f.netMargin >= 5), pctS(f.netMargin), "Berapa sen untung bagi setiap RM1 jualan. Margin tinggi = kuasa harga atau kos rendah; margin nipis mudah terhakis.");
  else add("margin", "Margin untung bersih", "tiada", "—", "Data margin belum tersedia (syarikat baharu tersenarai).", 0);
  if (f.roe !== null) add("roe", "ROE (pulangan ekuiti)", v3(f.roe >= 15, f.roe >= 8), pctS(f.roe), "Untung bersih ÷ ekuiti pemegang saham. ROE ≥ 15% bermakna modal pemegang saham digunakan dengan cekap.");
  else add("roe", "ROE (pulangan ekuiti)", "tiada", "—", "Data ROE belum tersedia.", 0);

  // 3. Growth
  const g = f.niGrowth ?? f.revGrowth;
  if (g !== null) add("growth", "Pertumbuhan (tahun ke tahun)", v3(g >= 15, g >= 0), `${f.revGrowth !== null ? `Hasil ${pctS(f.revGrowth)}` : ""}${f.niGrowth !== null ? ` · Untung ${pctS(f.niGrowth)}` : ""}`, "IPO sering dijual pada tahun keuntungan memuncak. Pertumbuhan selepas IPO membuktikan untung itu bukan 'dihias' untuk prospektus.");
  else add("growth", "Pertumbuhan (tahun ke tahun)", "tiada", "—", "Perlu sekurang-kurangnya dua tahun kewangan selepas penyenaraian untuk dibandingkan.", 0);

  // 4. Balance sheet
  if (f.de !== null) add("de", "Hutang ÷ ekuiti", v3(f.de <= 0.5, f.de <= 1), xS(f.de, 2), "Hutang tinggi menjadikan syarikat rapuh bila kadar faedah naik atau jualan jatuh. Bawah 0.5× dianggap konservatif.");
  else add("de", "Hutang ÷ ekuiti", "tiada", "—", "Data hutang tidak tersedia.", 0);
  if (f.current !== null) add("cur", "Nisbah semasa", v3(f.current >= 1.5, f.current >= 1), xS(f.current, 2), "Aset semasa ÷ liabiliti semasa. Di bawah 1× bermakna hutang jangka pendek melebihi aset cair.");
  const nc = netCash(r);
  if (nc !== null) add("cash", "Tunai bersih", nc > 0 ? "baik" : "sederhana", rmShort(nc), "Tunai − jumlah hutang. Tunai bersih positif (selalunya selepas wang IPO masuk) memberi kebebasan untuk berkembang tanpa meminjam.", 0.5);

  // 5. Cash flow
  if (f.fcf !== null) add("fcf", "Aliran tunai bebas", f.fcf > 0 ? "baik" : "lemah", rmShort(f.fcf), "Tunai daripada operasi selepas belanja modal. Untung di atas kertas tanpa tunai sebenar ialah tanda amaran.");

  // 6. Offer structure
  const pp = primaryPct(r);
  if (pp !== null) add("struct", "Wang baharu untuk syarikat", v3(pp >= 70, pp >= 40), `${pp.toFixed(0)}% terbitan baharu`, "Terbitan awam (saham baharu) membawa wang untuk syarikat berkembang. Tawaran untuk jualan (saham lama) bermakna pemilik sedia ada menunai keluar — semakin besar bahagian ini, semakin perlu bertanya mengapa mereka menjual.", 1);

  // 7. Liquidity & float
  if (r.valueTraded !== null) add("liq", "Kecairan (nilai dagangan harian)", v3(r.valueTraded >= 1_000_000, r.valueTraded >= 200_000), rmShort(r.valueTraded), "Saham yang jarang didagangkan sukar dijual tanpa menjatuhkan harga sendiri.", 0.5);
  if (r.float !== null) add("float", "Saham bebas apungan", v3(r.float >= 25, r.float >= 15), pctS(r.float, 0).replace("+", ""), "Bahagian saham yang boleh didagangkan orang awam. Apungan sangat kecil mudah dimanipulasi dan turun-naik melampau.", 0.5);

  // 8. Market verdict
  const rs = retSinceIpo(r);
  if (rs !== null) add("mkt", "Prestasi sejak IPO", v3(rs >= 10, rs >= -10), pctS(rs), "Harga semasa berbanding harga tawaran: 'undian' pasaran selepas semua maklumat baharu diketahui.", 1);

  // 9. Shariah
  add("shariah", "Status Syariah (SC Malaysia)", r.shariah ? "baik" : r.shariah === false ? "lemah" : "tiada", r.shariah ? "Patuh" : r.shariah === false ? "Tidak patuh" : "Belum disenaraikan", "Diambil daripada senarai Majlis Penasihat Syariah SC melalui TradingView. IPO baharu kadang-kadang belum dinilai.", 0);

  const scored = items.filter((i) => i.verdict !== "tiada" && i.w > 0);
  const tot = scored.reduce((s, i) => s + i.w, 0);
  const pts = scored.reduce((s, i) => s + i.w * (i.verdict === "baik" ? 1 : i.verdict === "sederhana" ? 0.5 : 0), 0);
  const score = tot >= 3 ? Math.round((pts / tot) * 100) : null;
  const grade = score === null ? "—" : score >= 75 ? "A" : score >= 60 ? "B" : score >= 45 ? "C" : score >= 30 ? "D" : "E";
  return { items, score, grade };
}

export function rmShort(x: number | null): string {
  if (x === null || !Number.isFinite(x)) return "—";
  const a = Math.abs(x);
  const s = x < 0 ? "−" : "";
  if (a >= 1e9) return `${s}RM${(a / 1e9).toFixed(2)}b`;
  if (a >= 1e6) return `${s}RM${(a / 1e6).toFixed(1)}j`;
  if (a >= 1e3) return `${s}RM${(a / 1e3).toFixed(0)}k`;
  return `${s}RM${a.toFixed(0)}`;
}

/** Plain-language summary for one IPO, built only from its numbers. */
export function summary(r: IpoRow, sec: SectorStat | undefined): string[] {
  const out: string[] = [];
  const rs = retSinceIpo(r);
  const d1 = day1Ret(r);
  const pe0 = ipoPe(r);
  const pp = primaryPct(r);
  if (r.offer)
    out.push(
      `${r.ticker} disenaraikan di Pasaran ${r.board} pada harga tawaran RM${r.offer.toFixed(3).replace(/0$/, "")}${r.dealAmount ? `, mengumpul ${rmShort(r.dealAmount)}` : ""}${r.ipoMcap ? ` dengan nilai pasaran ${rmShort(r.ipoMcap)}` : ""}.`,
    );
  if (pe0 !== null) out.push(`Pada harga tawaran, P/E ialah ${pe0.toFixed(1)}×${sec?.pe ? ` berbanding median sektor ${r.sector} ${sec.pe.toFixed(1)}× — ${pe0 < sec.pe ? "lebih murah" : "lebih mahal"} daripada rakan sektor` : ""}.`);
  if (pp !== null) out.push(pp >= 70 ? `${pp.toFixed(0)}% saham yang ditawarkan ialah saham baharu — kebanyakan wang IPO masuk ke syarikat.` : `Hanya ${pp.toFixed(0)}% saham yang ditawarkan ialah saham baharu; selebihnya dijual oleh pemegang saham sedia ada.`);
  if (d1 !== null) out.push(`Hari pertama ditutup ${d1 >= 0 ? "naik" : "turun"} ${Math.abs(d1).toFixed(1)}% daripada harga tawaran.`);
  if (rs !== null) out.push(`Kini ${rs >= 0 ? "di atas" : "di bawah"} harga tawaran sebanyak ${Math.abs(rs).toFixed(1)}%${r.perf?.peak ? `, ${Math.abs(fromPeak(r) ?? 0).toFixed(0)}% dari paras tertinggi selepas IPO` : ""}.`);
  if (r.fund.netMargin !== null && r.fund.roe !== null) out.push(`Margin bersih ${r.fund.netMargin.toFixed(1)}% dan ROE ${r.fund.roe.toFixed(1)}%.`);
  return out;
}

export const BOARD_INFO: Record<Board, string> = {
  Main: "Pasaran Utama — syarikat besar & mantap; syarat untung atau permodalan minimum.",
  ACE: "Pasaran ACE — syarikat pertumbuhan; tiada syarat untung minimum tetapi wajib ada Penaja (Sponsor).",
  LEAP: "Pasaran LEAP — untuk pelabur sofistikated sahaja; tidak boleh dilanggan orang awam biasa.",
};
