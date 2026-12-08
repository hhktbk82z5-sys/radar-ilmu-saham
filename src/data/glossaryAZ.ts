export interface Term {
  term: string;
  def: string;
  ex: string;
}

export const GLOSSARY: Record<string, Term[]> = {
  A: [
    { term: "Ask", def: "Harga terendah yang penjual sanggup terima pada satu-satu masa.", ex: "INARI Ask RM3.01 — beli segera akan dipadankan pada RM3.01." },
    { term: "Accumulation", def: "Fasa pengumpulan senyap oleh pemain besar, biasanya dalam julat sempit dengan volum stabil.", ex: "Harga mendatar RM0.80–RM0.86 selama 6 minggu sebelum breakout." },
    { term: "AAOIFI", def: "Piawaian Syariah antarabangsa yang digunakan penapis seperti Zoya/Musaffa untuk saham US.", ex: "Semak status AAOIFI NVDA sebelum membeli." },
  ],
  B: [
    { term: "Bid", def: "Harga tertinggi yang pembeli sanggup bayar pada satu-satu masa.", ex: "Bid RM3.00 — jual segera akan dipadankan pada RM3.00." },
    { term: "Blue Chip", def: "Syarikat besar, mantap dan cair, biasanya komponen indeks utama seperti FBMKLCI.", ex: "TENAGA dan MAYBANK ialah saham blue chip Bursa." },
    { term: "Breakout", def: "Tutupan harga melepasi paras resistance dengan volum tinggi.", ex: "Tutup RM2.05 di atas resistance RM2.00 dengan volum 2x purata." },
    { term: "BTST", def: "Buy Today Sell Tomorrow — beli hari ini, jual sesi esok.", ex: "Beli 16:50, jual pada gap up 09:15 esok." },
  ],
  C: [
    { term: "CDS", def: "Central Depository System — akaun simpanan digital saham Bursa atas nama pelabur.", ex: "Semua saham Bursa anda direkod dalam akaun CDS." },
    { term: "Cut Loss", def: "Paras harga di mana anda keluar untuk menghadkan kerugian (Stop Loss).", ex: "Entry RM1.00, cut loss RM0.95." },
    { term: "Catalyst", def: "Peristiwa yang boleh menggerakkan harga: keputusan suku tahun, kontrak baharu, dasar.", ex: "Anugerah kontrak RM500 juta menjadi katalis breakout." },
    { term: "CHoCH", def: "Change of Character — penembusan pertama melawan struktur trend.", ex: "Tutupan di atas LH terakhir dalam downtrend." },
  ],
  D: [
    { term: "Dividend", def: "Agihan keuntungan syarikat kepada pemegang saham.", ex: "Dividen RM0.10 sesaham × 5,000 unit = RM500." },
    { term: "Downtrend", def: "Trend menurun dengan Lower High dan Lower Low.", ex: "RM2.00 → RM1.70 → RM1.85 → RM1.55." },
    { term: "Divergence", def: "Harga dan indikator bergerak tidak selari.", ex: "Harga LL baharu tetapi RSI HL." },
  ],
  E: [
    { term: "EMA", def: "Exponential Moving Average — purata bergerak berwajaran lebih pada harga terkini.", ex: "Harga melantun dari EMA25 dalam uptrend." },
    { term: "EPS", def: "Earnings Per Share — untung bersih ÷ bilangan saham.", ex: "Untung RM100 juta ÷ 500 juta saham = EPS RM0.20." },
    { term: "Entry", def: "Harga anda membuka posisi.", ex: "Entry pada tutupan RM1.52 di atas resistance." },
  ],
  F: [
    { term: "Fibonacci", def: "Nisbah (23.6%, 38.2%, 50%, 61.8%, 78.6%) untuk mengukur unduran dan sasaran.", ex: "Swing RM1–RM2 → 61.8% = RM1.38." },
    { term: "FOMO", def: "Fear Of Missing Out — dorongan emosi mengejar harga yang sudah naik.", ex: "Beli selepas +15% tanpa pelan kerana takut ketinggalan." },
    { term: "FVG", def: "Fair Value Gap — jurang 3 lilin tanpa pertindihan wick lilin 1 dan 3.", ex: "Zon RM1.50–RM1.58." },
  ],
  G: [
    { term: "Gap Up", def: "Harga buka lebih tinggi daripada High hari sebelumnya.", ex: "Tutup RM1.20 semalam, buka RM1.26 hari ini." },
    { term: "Golden Cross", def: "Purata bergerak pendek memotong ke atas purata bergerak panjang.", ex: "EMA25 memotong ke atas EMA50." },
    { term: "Golden Pocket", def: "Zon Fibonacci 61.8%–65% — kawasan unduran popular.", ex: "Swing RM1–RM2 → zon RM1.35–RM1.38." },
  ],
  H: [
    { term: "Higher High (HH)", def: "Puncak baharu yang lebih tinggi daripada puncak sebelumnya.", ex: "RM1.20 → RM1.35." },
    { term: "Higher Low (HL)", def: "Lembah baharu yang lebih tinggi daripada lembah sebelumnya.", ex: "RM1.00 → RM1.10." },
    { term: "Hedging", def: "Mengambil posisi bertentangan untuk mengurangkan risiko portfolio.", ex: "Beli put indeks untuk melindungi portfolio saham." },
  ],
  I: [
    { term: "IPO", def: "Initial Public Offering — tawaran awam permulaan saham syarikat.", ex: "Syarikat menyenaraikan di Pasaran ACE pada RM0.30 sesaham." },
    { term: "Intraday", def: "Dagangan dibuka dan ditutup pada hari yang sama.", ex: "Beli 10:15, jual 15:40." },
    { term: "Invalidation", def: "Paras yang membuktikan idea dagangan salah.", ex: "Setup batal jika tutup di bawah RM1.42." },
  ],
  J: [{ term: "Jurnal Dagangan", def: "Rekod sistematik setiap dagangan untuk audit prestasi.", ex: "Tarikh, kaunter, setup, entry, SL, TP, keputusan, emosi." }],
  K: [
    { term: "Kaunter", def: "Istilah tempatan bagi saham yang disenaraikan.", ex: "Kaunter 5347 ialah TENAGA." },
    { term: "Kapitalisasi Pasaran", def: "Harga saham × jumlah saham terbitan.", ex: "RM2.00 × 1 bilion saham = RM2 bilion." },
  ],
  L: [
    { term: "Lot", def: "Unit dagangan Bursa Malaysia: 1 lot = 100 unit.", ex: "20 lot = 2,000 unit." },
    { term: "Liquidity", def: "Kecairan — kemudahan membeli/menjual tanpa menggerakkan harga.", ex: "Spread 1 tick dengan barisan bid/ask tebal." },
    { term: "Limit Order", def: "Pesanan pada harga tertentu atau lebih baik.", ex: "Beli limit RM1.50 — hanya dipadankan pada RM1.50 atau lebih rendah." },
    { term: "Lower Low (LL)", def: "Lembah baharu lebih rendah daripada lembah sebelumnya.", ex: "RM0.95 → RM0.88." },
  ],
  M: [
    { term: "MACD", def: "Indikator momentum: EMA12 − EMA26, dengan garis Signal EMA9.", ex: "MACD memotong Signal di bawah 0 = pemulihan awal." },
    { term: "Market Order", def: "Pesanan dipadankan segera pada harga terbaik tersedia.", ex: "Beli market — dipadankan pada Ask semasa." },
    { term: "MA200", def: "Purata bergerak 200 hari — penanda trend jangka panjang.", ex: "Harga di atas MA200 = trend jangka panjang menaik." },
  ],
  N: [
    { term: "NTA", def: "Net Tangible Assets — aset ketara bersih sesaham.", ex: "NTA RM1.20, harga RM0.90 → didagangkan di bawah NTA." },
    { term: "Nominee", def: "Akaun yang memegang saham bagi pihak pelabur sebenar.", ex: "Saham US dipegang kustodian broker sebagai nominee." },
  ],
  O: [
    { term: "OHLC", def: "Open, High, Low, Close — empat harga setiap lilin.", ex: "O 1.00, H 1.10, L 0.95, C 1.08." },
    { term: "Overbought", def: "Momentum terlampau tinggi (RSI > 70).", ex: "RSI 78 selepas 6 hari naik berturut-turut." },
    { term: "Oversold", def: "Momentum terlampau rendah (RSI < 30).", ex: "RSI 24 selepas jualan panik." },
  ],
  P: [
    { term: "Pullback", def: "Unduran sementara dalam trend sebelum trend bersambung.", ex: "Uptrend undur ke EMA25 sebelum naik semula." },
    { term: "P/E", def: "Price-to-Earnings ratio = Harga ÷ EPS.", ex: "RM2.00 ÷ RM0.20 = 10x." },
    { term: "Position Sizing", def: "Pengiraan bilangan unit berdasarkan risiko dan jarak cut loss.", ex: "RM100 ÷ RM0.05 = 2,000 unit (20 lot)." },
  ],
  Q: [
    { term: "Queue", def: "Barisan pesanan pada setiap paras bid/ask.", ex: "5,000 lot beratur di Bid RM1.00." },
    { term: "Quarter Report", def: "Laporan kewangan suku tahun syarikat.", ex: "Keputusan suku ketiga menunjukkan untung naik 35%." },
  ],
  R: [
    { term: "Resistance", def: "Zon siling di mana penawaran menghentikan kenaikan.", ex: "Gagal lepasi RM2.00 tiga kali." },
    { term: "RSI", def: "Relative Strength Index (0–100) — indikator momentum.", ex: "RSI Weekly 66 = momentum kuat." },
    { term: "RRR", def: "Risk-to-Reward Ratio — jarak TP ÷ jarak SL.", ex: "SL 5 sen, TP 15 sen = 1:3." },
  ],
  S: [
    { term: "Support", def: "Zon lantai di mana permintaan menghentikan kejatuhan.", ex: "Melantun pada RM1.00 tiga kali." },
    { term: "Stop Loss", def: "Pesanan atau paras keluar untuk menghadkan kerugian.", ex: "SL RM0.95 bagi entry RM1.00." },
    { term: "Syariah", def: "Status patuh Syariah mengikut senarai SC (Bursa) atau AAOIFI (US).", ex: "Semak senarai SC setiap Mei & November." },
    { term: "Spread", def: "Jurang antara Ask dan Bid.", ex: "Bid RM3.00 / Ask RM3.01 = spread 1 sen." },
  ],
  T: [
    { term: "Take Profit", def: "Paras sasaran untuk mengambil untung.", ex: "TP1 pada Fibonacci 127.2%." },
    { term: "Trailing Stop", def: "Stop loss yang dinaikkan mengikut pergerakan harga.", ex: "Alih SL ke RM1.03 bila harga RM1.15." },
    { term: "Tick", def: "Pergerakan harga minimum.", ex: "Bursa: 0.5 sen bawah RM1, 1 sen RM1–RM9.99." },
  ],
  U: [
    { term: "Uptrend", def: "Trend menaik dengan Higher High dan Higher Low.", ex: "RM1.00 → 1.20 → 1.10 → 1.35." },
    { term: "Undervalued", def: "Dinilai rendah berbanding nilai intrinsik (P/E, NTA, aliran tunai).", ex: "P/E 6x berbanding purata industri 14x." },
  ],
  V: [
    { term: "Volume", def: "Jumlah unit didagangkan dalam satu tempoh.", ex: "Volum 30 juta unit berbanding purata 10 juta (3x)." },
    { term: "Volatility", def: "Kadar turun naik harga, sering diukur dengan ATR atau sisihan piawai.", ex: "ATR 14 = 4% harga — volatiliti tinggi." },
    { term: "VWAP", def: "Volume Weighted Average Price — harga purata berwajaran volum.", ex: "Harga di atas VWAP = pembeli harian mengawal." },
  ],
  W: [
    { term: "Watchlist", def: "Senarai pendek kaunter fokus dengan pelan lengkap.", ex: "6 kaunter lulus screener malam ini." },
    { term: "Warrant", def: "Waran — hak (bukan kewajipan) membeli saham induk pada harga laksana sebelum tamat tempoh.", ex: "TENAGA-C## — leverage tinggi, nilai masa susut." },
    { term: "Wick", def: "Ekor lilin — harga yang dicuba tetapi ditolak.", ex: "Ekor bawah panjang = penolakan harga rendah." },
  ],
  X: [{ term: "X-Date (Ex-Date)", def: "Tarikh pertama saham didagangkan tanpa hak dividen.", ex: "Beli pada X-Date — anda tidak layak dividen kali ini." }],
  Y: [
    { term: "Yield", def: "Dividend Yield = Dividen ÷ Harga × 100%.", ex: "RM0.10 ÷ RM2.00 = 5%." },
    { term: "YTD", def: "Year-To-Date — prestasi sejak awal tahun.", ex: "FBMKLCI +4.2% YTD." },
  ],
  Z: [{ term: "Zon Supply & Demand", def: "Kawasan pesanan besar yang belum dipenuhi — punca pusingan harga.", ex: "Base RM0.80–RM0.84 sebelum lonjakan ke RM1.10." }],
};

export const LETTERS = Object.keys(GLOSSARY);
