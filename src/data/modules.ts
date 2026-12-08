export type Level = "Asas" | "Pertengahan" | "Lanjutan";

export interface ModuleMeta {
  n: number;
  title: string;
  level: Level;
  accent: string; // CSS color driving the per-module accent
  icon: string; // lucide icon name
  blurb: string;
}

export const MODULE_META: Record<number, ModuleMeta> = {
  1: { n: 1, title: "Asas Pasaran Saham", level: "Asas", accent: "#10b981", icon: "Sprout", blurb: "Apa itu saham, broker, lot, caj dan sesi pasaran." },
  2: { n: 2, title: "Membaca Carta", level: "Asas", accent: "#38bdf8", icon: "CandlestickChart", blurb: "Candlestick, struktur trend, support/resistance, trendline." },
  3: { n: 3, title: "Lokasi Harga", level: "Pertengahan", accent: "#a78bfa", icon: "Crosshair", blurb: "Volume, supply & demand, FVG dan purata bergerak." },
  4: { n: 4, title: "Momentum & Harga Purata", level: "Pertengahan", accent: "#f59e0b", icon: "Activity", blurb: "RSI, MACD, divergence dan VWAP." },
  5: { n: 5, title: "Fibonacci & Setup", level: "Pertengahan", accent: "#e62e2d", icon: "Ruler", blurb: "Retracement, extension, breakout, BOS & CHoCH." },
  6: { n: 6, title: "Teknik Lanjutan & Gaya", level: "Lanjutan", accent: "#f472b6", icon: "Waves", blurb: "Elliott, harmonic, Gann dan gaya dagangan." },
  7: { n: 7, title: "Syariah, Screener & Risiko", level: "Lanjutan", accent: "#34d399", icon: "ShieldCheck", blurb: "Fundamental, saringan Syariah, watchlist, risiko 1–2%." },
  8: { n: 8, title: "Pelan, Jurnal & Disiplin", level: "Lanjutan", accent: "#60a5fa", icon: "Target", blurb: "Position sizing, RRR, trailing stop, jurnal, emosi." },
};

export const LEVEL_TONE: Record<Level, string> = {
  Asas: "text-up border-up/50",
  Pertengahan: "text-amber-400 border-amber-400/50",
  Lanjutan: "text-crimson border-crimson/60",
};

/** Est. minutes to read + try the lab, per lesson. */
export const LESSON_MINUTES = 6;

/** One-line key takeaway ("Poin Penting") per lesson. */
export const TAKEAWAYS: Record<number, string> = {
  1: "Saham = pemilikan sebenar syarikat; untung dari kenaikan harga + dividen, bukan pulangan tetap.",
  2: "Broker menghantar pesanan; akaun CDS menyimpan saham Bursa atas nama anda sendiri.",
  3: "1 lot Bursa = 100 unit; anda beli pada Ask, jual pada Bid — spread ialah kos tersembunyi.",
  4: "Untung bermula hanya selepas harga melepasi titik pulang modal (caj beli + caj jual).",
  5: "Pilih timeframe mengikut masa anda; sahkan trend pada carta tinggi, cari entry pada carta rendah.",
  6: "Badan lilin tunjuk siapa menang; ekor panjang tunjuk harga yang ditolak.",
  7: "Uptrend = HH + HL. Jika HL terakhir pecah, struktur trend rosak — itu amaran pertama.",
  8: "S&R ialah zon, bukan garisan. Resistance yang pecah sering bertukar jadi support (RBS).",
  9: "Trendline sah selepas 2–3 sentuhan; patah trendline + volum ialah isyarat awal perubahan.",
  10: "Kenaikan sihat disokong volum ≥ 1.5x purata; kenaikan volum nipis mudah gagal.",
  11: "FVG ialah jurang 3 lilin yang pasaran sering kembali isi sebelum menyambung arah.",
  12: "Susunan harga > EMA25 > EMA50 > MA200 ialah konteks terbaik untuk setup beli.",
  13: "RSI Weekly 60–80 menapis pemimpin momentum; cari pullback ke EMA25 pada carta harian.",
  14: "Momentum (MACD/Stochastic) ialah pengesah, bukan sebab tunggal untuk masuk.",
  15: "Divergence (harga LL, RSI HL) ialah amaran awal — tunggu pengesahan struktur dulu.",
  16: "Harga di atas VWAP bermakna pembeli hari itu dalam untung dan mengawal.",
  17: "Zon 38.2%–61.8% (Golden Pocket di 61.8%) ialah kawasan unduran paling kerap dihormati.",
  18: "Extension 127.2% / 161.8% / 200% memberi peta sasaran untung sebelum anda masuk.",
  19: "Tunggu lilin TUTUP di atas resistance dengan volum — jangan kejar cucukan palsu.",
  20: "CHoCH ialah penembusan pertama melawan trend; BOS mengesahkan arah baharu.",
  21: "Teknik lanjutan (Elliott/Harmonic/Gann) ialah konteks, bukan pencetus tunggal.",
  22: "Pilih gaya ikut masa & personaliti anda; BTST opsyen jauh lebih berisiko (theta & IV).",
  23: "Setiap setup perlu 4 perkara: Konteks, Pencetus, Pembatalan, Saiz Posisi.",
  24: "Carta beritahu 'bila', fundamental (EPS/P/E/ROE) beritahu 'apa' — gabungkan.",
  25: "Semak status Syariah pada SC Malaysia / AAOIFI sebelum beli; status boleh berubah.",
  26: "Tapis ribuan kaunter kepada 5–10 fokus yang setiap satu ada pelan lengkap.",
  27: "Hadkan rugi 1–2% modal per trade supaya siri kekalahan tidak memusnahkan akaun.",
  28: "Unit = Risiko ÷ (Entry − Cut loss); risiko ringgit kekal sama walau jarak SL berubah.",
  29: "Dengan RRR 1:3 anda boleh kalah lebih kerap daripada menang dan masih untung.",
  30: "Naikkan stop ke breakeven selepas TP1 — jangan biar dagangan menang jadi kalah.",
  31: "Tanpa jurnal, kesilapan nampak seperti nasib malang; dengan jurnal, ia jadi corak boleh dibaiki.",
  32: "Nilai diri dengan disiplin ikut pelan, bukan hasil satu dagangan. Ikut Pelan 90 Hari.",
};
