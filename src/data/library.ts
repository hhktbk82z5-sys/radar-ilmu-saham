/**
 * Perpustakaan rujukan untuk Akademi A–Z.
 *
 * - BOOKS: buku klasik/rujukan utama. Pautan "perpustakaan digital" ialah carian
 *   di Open Library, Internet Archive (pinjam digital) dan Google Books — bukan
 *   salinan cetak rompak.
 * - VIDEOS: pautan YouTube yang disahkan wujud melalui carian web (Dis 2026).
 *   Ringkasan ialah apa yang video itu ajar menurut tajuk/penerangannya dan
 *   bahan bertulis penulis yang sama — bukan transkrip.
 * - ARTICLES: artikel, kertas kajian dan dokumen rasmi.
 * - DEEP: nota mendalam setiap pelajaran — apa kata buku/kajian + kesilapan biasa.
 */

export type Topic =
  | "Asas"
  | "Carta"
  | "Indikator"
  | "Fibonacci & Setup"
  | "Lanjutan"
  | "Gaya Dagangan"
  | "Fundamental"
  | "Syariah"
  | "IPO"
  | "Risiko"
  | "Psikologi";

export const TOPICS: Topic[] = [
  "Asas",
  "Carta",
  "Indikator",
  "Fibonacci & Setup",
  "Lanjutan",
  "Gaya Dagangan",
  "Fundamental",
  "Syariah",
  "IPO",
  "Risiko",
  "Psikologi",
];

export interface Book {
  id: string;
  title: string;
  author: string;
  year: number;
  topic: Topic;
  level: "Asas" | "Pertengahan" | "Lanjutan";
  /** Warna kulit buku tipografi. */
  color: string;
  summary: string;
  keys: string[];
  lessons: number[];
}

export interface Video {
  title: string;
  by?: string;
  url: string;
  lang: "EN" | "BM";
  topic: Topic;
  note: string;
  lessons: number[];
}

export interface Article {
  title: string;
  site: string;
  url: string;
  kind: "Artikel" | "Kajian" | "Rasmi";
  topic: Topic;
  note: string;
  lessons: number[];
}

export interface Deep {
  /** [id buku, apa yang buku itu ajar tentang topik ini] */
  says: [string, string][];
  mistakes: string[];
  /** Kata carian YouTube untuk tonton lebih. */
  yt: string;
}

const q = (s: string) => encodeURIComponent(s);
export const libLinks = (b: Book) => [
  { label: "Open Library", url: `https://openlibrary.org/search?q=${q(`${b.title} ${b.author}`)}` },
  { label: "Internet Archive", url: `https://archive.org/search?query=${q(b.title)}` },
  { label: "Google Books", url: `https://books.google.com/books?q=${q(`${b.title} ${b.author}`)}` },
];
export const ytSearch = (s: string) => `https://www.youtube.com/results?search_query=${q(s)}`;
export const ytId = (url: string) => url.match(/[?&]v=([\w-]{11})/)?.[1] ?? null;

export const BOOKS: Book[] = [
  {
    id: "graham",
    title: "The Intelligent Investor",
    author: "Benjamin Graham",
    year: 1949,
    topic: "Fundamental",
    level: "Asas",
    color: "#1f3a5f",
    summary:
      "Kitab pelaburan nilai yang Warren Buffett gelar 'buku terbaik tentang pelaburan pernah ditulis'. Graham membezakan pelabur dengan spekulator, dan mengajar cara membeli saham dengan 'margin keselamatan'.",
    keys: [
      "Mr. Market: pasaran ialah rakan kongsi beremosi yang setiap hari menawarkan harga — anda bebas abaikan dia.",
      "Margin keselamatan: beli jauh di bawah nilai intrinsik supaya kesilapan anggaran tidak membinasakan.",
      "Pelabur defensif cukup dengan portfolio pelbagai syarikat besar, kukuh dan membayar dividen.",
    ],
    lessons: [1, 24, 32],
  },
  {
    id: "lynch",
    title: "One Up On Wall Street",
    author: "Peter Lynch",
    year: 1989,
    topic: "Fundamental",
    level: "Asas",
    color: "#2f6b3a",
    summary:
      "Pengurus dana Magellan (purata ~29% setahun, 1977–1990) menunjukkan pelabur runcit boleh menemui saham hebat dari kehidupan harian — asalkan buat kerja rumah fundamental.",
    keys: [
      "Kenal apa yang anda miliki: tulis dalam 2 minit kenapa anda beli saham itu.",
      "Enam kategori syarikat: slow grower, stalwart, fast grower, cyclical, turnaround, asset play.",
      "P/E perlu dibandingkan dengan kadar pertumbuhan (asas nisbah PEG).",
    ],
    lessons: [1, 24, 26],
  },
  {
    id: "malkiel",
    title: "A Random Walk Down Wall Street",
    author: "Burton G. Malkiel",
    year: 1973,
    topic: "Asas",
    level: "Asas",
    color: "#5b4a8a",
    summary:
      "Profesor Princeton yang skeptikal terhadap analisis teknikal dan 'stock picking'. Bacaan wajib untuk memahami kos, kecekapan pasaran dan kenapa kebanyakan pedagang kalah kepada indeks.",
    keys: [
      "Kos dagangan dan yuran adalah musuh senyap pulangan jangka panjang.",
      "Corak carta sering muncul secara rawak — uji dahulu sebelum percaya.",
      "Gelembung (tulip, dot-com) berulang kerana psikologi manusia tidak berubah.",
    ],
    lessons: [1, 4, 21],
  },
  {
    id: "murphy",
    title: "Technical Analysis of the Financial Markets",
    author: "John J. Murphy",
    year: 1999,
    topic: "Carta",
    level: "Pertengahan",
    color: "#7a2e2e",
    summary:
      "'Bible' analisis teknikal yang digunakan untuk peperiksaan CMT. Merangkumi teori Dow, trend, support/resistance, volume, purata bergerak, osilator, Elliott dan Fibonacci.",
    keys: [
      "Teori Dow: trend kekal sehingga ada isyarat jelas ia berakhir (struktur HH/HL dipecahkan).",
      "Support yang pecah bertukar menjadi resistance (role reversal) — lebih kuat jika volume tinggi.",
      "Osilator paling berguna di pasaran mendatar; dalam trend kuat, overbought boleh kekal lama.",
    ],
    lessons: [7, 8, 9, 10, 12, 13, 14],
  },
  {
    id: "nison",
    title: "Japanese Candlestick Charting Techniques",
    author: "Steve Nison",
    year: 1991,
    topic: "Carta",
    level: "Asas",
    color: "#b23a2a",
    summary:
      "Buku yang memperkenalkan candlestick Jepun kepada dunia Barat. Nison menerangkan hammer, engulfing, doji, morning/evening star dan — paling penting — konteks di mana corak itu bermakna.",
    keys: [
      "Corak lilin hanya bermakna pada LOKASI penting (support, resistance, selepas trend panjang).",
      "Doji = keraguan; selepas trend naik panjang ia amaran, bukan isyarat jual automatik.",
      "Gabungkan lilin dengan alat Barat (trendline, MA, volume) — 'East meets West'.",
    ],
    lessons: [6, 19],
  },
  {
    id: "douglas",
    title: "Trading in the Zone",
    author: "Mark Douglas",
    year: 2000,
    topic: "Psikologi",
    level: "Pertengahan",
    color: "#2a2a2a",
    summary:
      "Buku psikologi dagangan paling banyak dirujuk. Douglas menunjukkan bahawa masalah utama pedagang bukan strategi, tetapi cara berfikir tentang kebarangkalian dan risiko.",
    keys: [
      "Lima kebenaran asas: apa sahaja boleh berlaku; setiap trade unik; edge hanya kebarangkalian.",
      "Terima risiko SEBELUM masuk — barulah anda boleh bertindak tanpa takut.",
      "Fikir dalam siri 20+ trade, bukan satu trade — keputusan satu trade adalah rawak.",
    ],
    lessons: [29, 31, 32],
  },
  {
    id: "lefevre",
    title: "Reminiscences of a Stock Operator",
    author: "Edwin Lefèvre",
    year: 1923,
    topic: "Psikologi",
    level: "Asas",
    color: "#6b5a2e",
    summary:
      "Biografi fiksyen Jesse Livermore. Seratus tahun kemudian, pengajarannya tentang trend, kesabaran dan emosi masih tepat.",
    keys: [
      "'Wang besar dibuat dengan duduk diam' — biarkan trend bekerja.",
      "Beli apabila harga menembusi 'pivotal point' — asas setup breakout moden.",
      "Jangan purata turun (average down) pada posisi yang rugi.",
    ],
    lessons: [19, 30, 32],
  },
  {
    id: "oneil",
    title: "How to Make Money in Stocks",
    author: "William J. O'Neil",
    year: 1988,
    topic: "Gaya Dagangan",
    level: "Pertengahan",
    color: "#1a5276",
    summary:
      "Pengasas Investor's Business Daily memperkenalkan CAN SLIM — gabungan pertumbuhan pendapatan, kekuatan harga relatif dan breakout dari 'base' dengan volume tinggi.",
    keys: [
      "C-A-N-S-L-I-M: pendapatan suku semasa & tahunan, sesuatu yang baru, saiz, pemimpin, institusi, arah pasaran.",
      "Beli di titik breakout dengan volume ≥ 40–50% di atas purata.",
      "Potong rugi pada 7–8% tanpa pengecualian.",
    ],
    lessons: [10, 19, 26, 27],
  },
  {
    id: "minervini",
    title: "Trade Like a Stock Market Wizard",
    author: "Mark Minervini",
    year: 2013,
    topic: "Gaya Dagangan",
    level: "Lanjutan",
    color: "#0e6655",
    summary:
      "Juara US Investing Championship menerangkan SEPA: Trend Template (harga > MA50 > MA150 > MA200), VCP (Volatility Contraction Pattern) dan pengurusan risiko ketat.",
    keys: [
      "Trend Template: hanya beli saham peringkat 2 (uptrend) — harga di atas MA200 yang naik.",
      "VCP: setiap pullback semakin kecil dan volume semakin kering sebelum breakout.",
      "Purata rugi mesti jauh lebih kecil daripada purata untung — potong cepat.",
    ],
    lessons: [12, 26, 27, 30],
  },
  {
    id: "schwager",
    title: "Market Wizards",
    author: "Jack D. Schwager",
    year: 1989,
    topic: "Psikologi",
    level: "Asas",
    color: "#7d3c98",
    summary:
      "Temubual dengan pedagang legenda (Paul Tudor Jones, Ed Seykota, Bruce Kovner, Larry Hite). Pelbagai gaya, tetapi semuanya taksub dengan pengurusan risiko.",
    keys: [
      "Paul Tudor Jones: 'Peraturan paling penting ialah bermain pertahanan, bukan serangan.'",
      "Larry Hite: jangan risiko lebih 1% ekuiti setiap trade.",
      "Tiada satu sistem 'betul' — yang penting sistem sesuai dengan personaliti anda.",
    ],
    lessons: [27, 32],
  },
  {
    id: "elder",
    title: "The New Trading for a Living",
    author: "Dr. Alexander Elder",
    year: 2014,
    topic: "Risiko",
    level: "Pertengahan",
    color: "#9a3412",
    summary:
      "Pakar psikiatri yang menjadi pedagang. Gabungan 3M — Mind (psikologi), Method (Triple Screen, MACD, Force Index) dan Money (peraturan 2% dan 6%).",
    keys: [
      "Peraturan 2%: risiko maksimum setiap trade. Peraturan 6%: berhenti berdagang bulan itu jika rugi 6%.",
      "Triple Screen: trend dari timeframe besar, masuk pada timeframe kecil.",
      "Divergence MACD-histogram antara isyarat terkuat dalam analisis teknikal.",
      "Simpan jurnal dengan gred setiap trade — masuk, keluar dan keseluruhan.",
    ],
    lessons: [13, 14, 15, 27, 31],
  },
  {
    id: "tharp",
    title: "Trade Your Way to Financial Freedom",
    author: "Van K. Tharp",
    year: 1998,
    topic: "Risiko",
    level: "Pertengahan",
    color: "#154360",
    summary:
      "Memperkenalkan konsep R-multiple dan expectancy. Tharp berhujah position sizing lebih penting daripada titik masuk.",
    keys: [
      "1R = jumlah yang anda risiko. Ukur setiap keputusan dalam R (+2R, −1R).",
      "Expectancy = purata R setiap trade — sistem positif jika > 0 selepas kos.",
      "Position sizing ialah 'tombol' yang menentukan sama ada anda capai objektif.",
    ],
    lessons: [27, 28, 29],
  },
  {
    id: "connors",
    title: "Short Term Trading Strategies That Work",
    author: "Larry Connors & Cesar Alvarez",
    year: 2008,
    topic: "Gaya Dagangan",
    level: "Pertengahan",
    color: "#1b4f72",
    summary:
      "Strategi jangka pendek yang diuji secara kuantitatif — termasuk RSI(2) yang digunakan Radar untuk BTST: beli saham di atas MA200 yang RSI(2) < 5, jual apabila tutup di atas MA5.",
    keys: [
      "Beli pullback dalam uptrend, bukan breakout — untuk tempoh 1–5 hari.",
      "Stop loss sempit sering MENJEJASKAN strategi mean-reversion jangka pendek.",
      "Hanya berdagang di atas MA200 — penapis trend paling ringkas dan berkesan.",
    ],
    lessons: [13, 22],
  },
  {
    id: "aziz",
    title: "How to Day Trade for a Living",
    author: "Andrew Aziz",
    year: 2016,
    topic: "Gaya Dagangan",
    level: "Asas",
    color: "#a04000",
    summary:
      "Panduan intraday paling popular untuk pemula. Menerangkan saham 'in play', relative volume, Opening Range Breakout, VWAP dan peraturan risiko harian.",
    keys: [
      "Hanya berdagang saham 'in play' — ada berita/gap dan relative volume tinggi.",
      "ORB: tunggu julat 5/15/30 minit pertama, beli apabila tembus paras tinggi julat.",
      "VWAP ialah paras institusi; di atas VWAP = pembeli kawal.",
    ],
    lessons: [5, 16, 22],
  },
  {
    id: "carter",
    title: "Mastering the Trade",
    author: "John F. Carter",
    year: 2005,
    topic: "Gaya Dagangan",
    level: "Lanjutan",
    color: "#4a235a",
    summary:
      "Setup intraday dan swing (TTM Squeeze, gap play, pivot) serta bab panjang tentang kesilapan psikologi pedagang runcit.",
    keys: [
      "Pembukaan pasaran ialah waktu paling volatil — jangan kejar 15 minit pertama tanpa pelan.",
      "Squeeze: Bollinger Band menguncup di dalam Keltner = tenaga terkumpul sebelum pergerakan besar.",
      "Kebanyakan pedagang gagal kerana terlalu banyak berdagang, bukan kerana kekurangan setup.",
    ],
    lessons: [5, 22],
  },
  {
    id: "prechter",
    title: "Elliott Wave Principle",
    author: "A. J. Frost & Robert R. Prechter Jr.",
    year: 1978,
    topic: "Lanjutan",
    level: "Lanjutan",
    color: "#21618c",
    summary:
      "Teks asal teori gelombang Elliott: 5 gelombang impuls + 3 gelombang pembetulan, dengan nisbah Fibonacci antara gelombang.",
    keys: [
      "Gelombang 2 tidak boleh melepasi permulaan gelombang 1; gelombang 3 tidak boleh paling pendek.",
      "Gelombang 4 tidak bertindih dengan wilayah gelombang 1 (dalam impuls).",
      "Kiraan gelombang subjektif — sentiasa ada kiraan alternatif.",
    ],
    lessons: [21],
  },
  {
    id: "boroden",
    title: "Fibonacci Trading: How to Master the Time and Price Advantage",
    author: "Carolyn Boroden",
    year: 2008,
    topic: "Fibonacci & Setup",
    level: "Pertengahan",
    color: "#b7950b",
    summary:
      "Mengajar 'kluster' Fibonacci — apabila beberapa retracement dan extension dari swing berlainan bertemu pada zon yang sama, zon itu lebih bermakna.",
    keys: [
      "Satu paras Fibonacci lemah; kluster 2–3 paras dari swing berbeza jauh lebih kuat.",
      "Gunakan extension 127.2% dan 161.8% sebagai sasaran untung.",
      "Sentiasa tunggu isyarat pencetus di zon Fibonacci — paras itu sahaja bukan sebab masuk.",
    ],
    lessons: [17, 18],
  },
  {
    id: "weis",
    title: "Trades About to Happen",
    author: "David H. Weis",
    year: 2013,
    topic: "Carta",
    level: "Lanjutan",
    color: "#5d6d7e",
    summary:
      "Kaedah Wyckoff moden: membaca hubungan harga–volume untuk mengesan akumulasi (demand) dan distribusi (supply) sebelum pergerakan besar.",
    keys: [
      "Usaha vs hasil: volume besar tetapi harga tidak bergerak = penyerapan oleh pihak lawan.",
      "Spring/upthrust: tembusan palsu di sempadan julat sering mendahului pergerakan arah bertentangan.",
      "Baca setiap bar: julat, kedudukan tutup dan volume.",
    ],
    lessons: [10, 11, 19],
  },
  {
    id: "damodaran",
    title: "The Little Book of Valuation",
    author: "Aswath Damodaran",
    year: 2011,
    topic: "Fundamental",
    level: "Pertengahan",
    color: "#117864",
    summary:
      "Profesor NYU yang digelar 'Dekan Penilaian' meringkaskan cara menilai syarikat — intrinsik (DCF) dan relatif (P/E, P/B, EV/EBITDA) — termasuk syarikat muda dan IPO.",
    keys: [
      "Setiap gandaan (P/E, P/B) membawa andaian tersirat tentang pertumbuhan dan risiko.",
      "Bandingkan dengan syarikat setara, bukan dengan seluruh pasaran.",
      "Syarikat muda (seperti kebanyakan IPO ACE) paling sukar dinilai — naratif mesti disokong nombor.",
    ],
    lessons: [24],
  },
  {
    id: "espinasse",
    title: "IPO: A Global Guide",
    author: "Philippe Espinasse",
    year: 2011,
    topic: "IPO",
    level: "Pertengahan",
    color: "#922b21",
    summary:
      "Bekas jurubank pelaburan menerangkan proses IPO dari dalam — pemilihan penaja jamin, penilaian, book-building, harga tawaran, peruntukan dan prestasi selepas penyenaraian.",
    keys: [
      "Harga IPO sengaja ditetapkan sedikit di bawah nilai saksama (underpricing) untuk menarik pelabur.",
      "Pemegang saham sedia ada yang menjual (tawaran sekunder) bukan wang untuk syarikat.",
      "Tempoh moratorium/lock-up mengawal bila pemegang besar boleh menjual.",
    ],
    lessons: [24],
  },
  {
    id: "elgamal",
    title: "Islamic Finance: Law, Economics, and Practice",
    author: "Mahmoud A. El-Gamal",
    year: 2006,
    topic: "Syariah",
    level: "Lanjutan",
    color: "#196f3d",
    summary:
      "Kajian akademik tentang asas fiqh muamalat (riba, gharar, maysir) dan bagaimana ia diterjemahkan kepada produk serta saringan pelaburan moden.",
    keys: [
      "Larangan riba dan gharar menjadi asas saringan aktiviti dan nisbah kewangan.",
      "Saringan ekuiti menggunakan had toleransi kerana hampir semua syarikat ada pendapatan faedah kecil.",
      "Pembersihan (purification) pendapatan tidak patuh adalah sebahagian amalan.",
    ],
    lessons: [25],
  },
  {
    id: "kahneman",
    title: "Thinking, Fast and Slow",
    author: "Daniel Kahneman",
    year: 2011,
    topic: "Psikologi",
    level: "Pertengahan",
    color: "#7b241c",
    summary:
      "Pemenang Nobel menerangkan dua sistem berfikir dan bias kognitif — loss aversion, overconfidence, anchoring — yang menjelaskan kenapa pedagang membuat keputusan buruk.",
    keys: [
      "Loss aversion: rugi terasa ~2 kali lebih sakit daripada untung yang sama — punca 'tahan rugi, jual untung awal'.",
      "Anchoring: harga beli anda tidak relevan kepada pasaran.",
      "Overconfidence: pedagang yang paling yakin selalunya paling kerap berdagang dan paling teruk prestasinya.",
    ],
    lessons: [31, 32],
  },
  {
    id: "taleb",
    title: "Fooled by Randomness",
    author: "Nassim Nicholas Taleb",
    year: 2001,
    topic: "Risiko",
    level: "Pertengahan",
    color: "#283747",
    summary:
      "Tentang peranan nasib dalam pasaran. Rekod untung pendek boleh datang dari nasib; risiko kejadian jarang (black swan) memusnahkan mereka yang tidak bersedia.",
    keys: [
      "Jangan menilai keputusan dari hasil sahaja — nilai prosesnya.",
      "Strategi yang 'menang kecil kerap, kalah besar jarang' kelihatan hebat sehingga hari ia meletup.",
      "Sampel kecil menipu: 10 trade menang berturut-turut belum membuktikan apa-apa.",
    ],
    lessons: [29, 31],
  },
  {
    id: "grimes",
    title: "The Art and Science of Technical Analysis",
    author: "Adam Grimes",
    year: 2012,
    topic: "Carta",
    level: "Lanjutan",
    color: "#4d5656",
    summary:
      "Pendekatan teknikal berasaskan statistik. Grimes menguji corak klasik dan menerangkan struktur pasaran, pullback dan kegagalan setup secara jujur.",
    keys: [
      "Kebanyakan edge teknikal kecil — kos dan disiplin menentukan sama ada ia boleh dieksploitasi.",
      "Pullback dalam trend (bukan meneka puncak/dasar) ialah setup paling konsisten.",
      "Tentukan pembatalan sebelum masuk: di mana idea anda terbukti salah?",
    ],
    lessons: [7, 19, 20, 23],
  },
  {
    id: "bulkowski",
    title: "Encyclopedia of Chart Patterns",
    author: "Thomas N. Bulkowski",
    year: 2005,
    topic: "Carta",
    level: "Pertengahan",
    color: "#6e2c00",
    summary:
      "Statistik prestasi lebih 50 corak carta daripada ribuan contoh sebenar — kadar kegagalan, purata pergerakan dan kekerapan throwback/pullback selepas breakout.",
    keys: [
      "Kebanyakan breakout melakukan pullback ke paras breakout (lebih kurang separuh atau lebih kerap).",
      "Corak dengan volume breakout tinggi berprestasi lebih baik.",
      "Tiada corak dengan kadar kejayaan 100% — sentiasa ada stop.",
    ],
    lessons: [9, 19],
  },
];

export const BOOK = Object.fromEntries(BOOKS.map((b) => [b.id, b])) as Record<string, Book>;

export const VIDEOS: Video[] = [
  // Modul 1 — Asas (BM)
  { title: "Apa Itu CDS?", url: "https://www.youtube.com/watch?v=741fyagrieI", lang: "BM", topic: "Asas", note: "Fungsi akaun CDS sebagai 'peti simpanan' saham anda di Bursa.", lessons: [2] },
  { title: "Bagaimana nak buka akaun saham (CDS)", url: "https://www.youtube.com/watch?v=UGdxZwzy0xk", lang: "BM", topic: "Asas", note: "Langkah membuka akaun CDS dan akaun dagangan dengan broker.", lessons: [2] },
  { title: "Akaun Direct vs Akaun Nominee", url: "https://www.youtube.com/watch?v=W2jOnHgyECU", lang: "BM", topic: "Asas", note: "Beza CDS atas nama sendiri dengan akaun nominee (kustodian).", lessons: [2] },
  { title: "3 Simple Steps to Start Stock Investing on Bursa Malaysia", url: "https://www.youtube.com/watch?v=1XtmsaLtUFM", lang: "EN", topic: "Asas", note: "Gambaran keseluruhan: akaun, dana dan pesanan pertama.", lessons: [1, 2, 3] },
  { title: "Aplikasi Simulasi Pelaburan Saham Bursa (Paper Trade)", url: "https://www.youtube.com/watch?v=YhJ3P4EMFGU", lang: "BM", topic: "Asas", note: "Berlatih bid/ask dan lot tanpa wang sebenar.", lessons: [3, 5] },
  // Carta
  { title: "Candlestick Charts For Beginners (The Ultimate Trading Guide)", by: "Rayner Teo", url: "https://www.youtube.com/watch?v=PLmSd5g45Dw", lang: "EN", topic: "Carta", note: "Anatomi lilin, sumbu, dan cara membaca tekanan beli/jual.", lessons: [6] },
  { title: "Candlestick Course #1", by: "Rayner Teo", url: "https://www.youtube.com/watch?v=sAXJJ5zOCMw", lang: "EN", topic: "Carta", note: "Siri kursus candlestick — bahagian pertama.", lessons: [6] },
  { title: "Candlestick Course #14", by: "Rayner Teo", url: "https://www.youtube.com/watch?v=Ww8TE3_Vo5I", lang: "EN", topic: "Carta", note: "Menggabungkan corak lilin dengan konteks pasaran.", lessons: [6, 19] },
  { title: "Candlestick Webinar", by: "Steve Nison", url: "https://www.youtube.com/watch?v=6ogh0AufOOM", lang: "EN", topic: "Carta", note: "Daripada pengarang buku candlestick asal — corak + lokasi.", lessons: [6] },
  { title: "Day Trading with Candlesticks", by: "Steve Nison", url: "https://www.youtube.com/watch?v=v7EymnTj-vw", lang: "EN", topic: "Carta", note: "Candlestick pada timeframe intraday.", lessons: [6, 22] },
  { title: "Market Structure Explained: HH, HL, LH, LL", url: "https://www.youtube.com/watch?v=j4Vq5Rppe0w", lang: "EN", topic: "Carta", note: "Mengenal pasti uptrend dan downtrend dari puncak/lembah.", lessons: [7, 20] },
  { title: "Market Structure for Beginners – A Simple Tutorial", url: "https://www.youtube.com/watch?v=kwTUJ2KtiWo", lang: "EN", topic: "Carta", note: "Tutorial ringkas struktur pasaran.", lessons: [7] },
  { title: "Learn Market Structure in Just 13 Minutes", url: "https://www.youtube.com/watch?v=ljIFgsgfeLQ", lang: "EN", topic: "Carta", note: "Struktur, BOS dan perubahan arah dalam 13 minit.", lessons: [7, 20] },
  { title: "How To Identify Trends in Markets", url: "https://www.youtube.com/watch?v=n095Zn6Rh-k", lang: "EN", topic: "Carta", note: "Trend, trendline dan saluran harga.", lessons: [7, 9] },
  { title: "A Complete Guide to Support and Resistance", url: "https://www.youtube.com/watch?v=eeCICeNjyxY", lang: "EN", topic: "Carta", note: "Melukis zon S/R dan role reversal.", lessons: [8] },
  { title: "Price Action Volume Analysis", url: "https://www.youtube.com/watch?v=NK-UsQyceOA", lang: "EN", topic: "Carta", note: "Menggabungkan price action dengan volume.", lessons: [10, 11] },
  { title: "Volume Analysis: How to Read What Price Can't Tell You", url: "https://www.youtube.com/watch?v=142WmaiwxVY", lang: "EN", topic: "Carta", note: "Volume sebagai pengesahan breakout dan pullback.", lessons: [10] },
  // Indikator
  { title: "Understanding the Golden Cross – A Simple But Powerful Strategy", url: "https://www.youtube.com/watch?v=6py75lM5wi0", lang: "EN", topic: "Indikator", note: "MA50 melintasi MA200 dan cara menggunakannya.", lessons: [12] },
  { title: "Moving Averages: SMA vs EMA, Crossovers & Trading Signals", url: "https://www.youtube.com/watch?v=9ENvOIXsJU4", lang: "EN", topic: "Indikator", note: "Beza SMA/EMA dan MA sebagai support dinamik.", lessons: [12] },
  { title: "Technical Indicators for Beginners – Moving Average, RSI and MACD", url: "https://www.youtube.com/watch?v=PhzO7iTBoMs", lang: "EN", topic: "Indikator", note: "Pengenalan tiga indikator paling popular.", lessons: [12, 13, 14] },
  { title: "How to Buy Low and Sell High using RSI and MACD", url: "https://www.youtube.com/watch?v=Gs7cjnuByFA", lang: "EN", topic: "Indikator", note: "Menggabungkan RSI dan MACD untuk masa masuk.", lessons: [13, 14] },
  { title: "Divergence: RSI vs MACD vs MFI", url: "https://www.youtube.com/watch?v=PpAiyJ5lW5M", lang: "EN", topic: "Indikator", note: "Perbandingan divergence pada tiga indikator.", lessons: [15] },
  { title: "What Is Anchored VWAP?", by: "Brian Shannon", url: "https://www.youtube.com/watch?v=htcQ2q_x9F4", lang: "EN", topic: "Indikator", note: "Pencipta popular AVWAP menerangkan definisi dan penggunaan.", lessons: [16] },
  { title: "How Anchored VWAP Helps Put The Odds In Your Favor", url: "https://www.youtube.com/watch?v=je7SHFSEvGk", lang: "EN", topic: "Indikator", note: "Memilih titik sauh (anchor) yang bermakna.", lessons: [16] },
  { title: "Anchored VWAP: Price, Time & Volume", url: "https://www.youtube.com/watch?v=d7gibfl0pEU", lang: "EN", topic: "Indikator", note: "AVWAP dari peristiwa: earnings, gap, swing low.", lessons: [16] },
  { title: "Understanding & Using the VWAP", url: "https://www.youtube.com/watch?v=6ysMcwiHCZY", lang: "EN", topic: "Indikator", note: "VWAP harian untuk intraday.", lessons: [16, 22] },
  // Fibonacci & setup
  { title: "Fibonacci Retracement Made Simple", url: "https://www.youtube.com/watch?v=DZHBEuFo7Ro", lang: "EN", topic: "Fibonacci & Setup", note: "Cara melukis dari swing low ke swing high.", lessons: [17] },
  { title: "Fibonacci Trading Strategy Full Course", url: "https://www.youtube.com/watch?v=mOSuaJONpXI", lang: "EN", topic: "Fibonacci & Setup", note: "Retracement + extension untuk sasaran.", lessons: [17, 18] },
  { title: "How to Trade Fibonacci in 2 minutes", url: "https://www.youtube.com/watch?v=uC_Iimhvwiw", lang: "EN", topic: "Fibonacci & Setup", note: "Ringkasan pantas.", lessons: [17] },
  // Lanjutan
  { title: "Elliott Wave Theory Explained for Beginners (Step-by-Step)", url: "https://www.youtube.com/watch?v=3vWj0824EFc", lang: "EN", topic: "Lanjutan", note: "Gelombang impuls 1–5 dan pembetulan A–B–C.", lessons: [21] },
  { title: "Elliott Wave Guide: Impulse, Corrective, and Triangle", url: "https://www.youtube.com/watch?v=agXqfdtby-w", lang: "EN", topic: "Lanjutan", note: "Jenis-jenis gelombang dan peraturannya.", lessons: [21] },
  { title: "Harmonic Patterns, Elliott Waves & Price Action", url: "https://www.youtube.com/watch?v=7aEb-SJcZ-Y", lang: "EN", topic: "Lanjutan", note: "Hubungan antara harmonic, Elliott dan price action.", lessons: [21] },
  // Risiko
  { title: "Understanding the 1% Risk Rule in Trading", url: "https://www.youtube.com/watch?v=tgazikLDq_w", lang: "EN", topic: "Risiko", note: "Kenapa 1% (atau 0.5%/2%) dan bagaimana ia melindungi modal.", lessons: [27] },
  { title: "The 1% Rule: How to Size Every Trade", url: "https://www.youtube.com/watch?v=RXQxAxMkPHo", lang: "EN", topic: "Risiko", note: "Menukar 1% risiko kepada saiz posisi.", lessons: [27, 28] },
  { title: "The 1% Rule That Decides Which Traders Survive", url: "https://www.youtube.com/watch?v=CpVjfiecqKg", lang: "EN", topic: "Risiko", note: "Matematik survival: drawdown dan pemulihan.", lessons: [27, 29] },
  { title: "Keeping a Trading Journal for Performance Evaluation", url: "https://www.youtube.com/watch?v=QafBKtZ_ugY", lang: "EN", topic: "Risiko", note: "Apa yang perlu direkod dan cara menilai prestasi.", lessons: [31] },
  { title: "Trade Journal Complete Guide (Step-by-Step)", url: "https://www.youtube.com/watch?v=OESmnGK4PWI", lang: "EN", topic: "Risiko", note: "Membina jurnal dan membaca statistiknya.", lessons: [31] },
  // Psikologi
  { title: "Trading Psychology Seminar (1 of 2)", by: "Mark Douglas", url: "https://www.youtube.com/watch?v=sp2i4Xd1tKA", lang: "EN", topic: "Psikologi", note: "Pemikiran kebarangkalian, pelaksanaan berdisiplin dan rasa takut.", lessons: [32] },
  { title: "Trading Psychology Seminar – Full 7 Parts", by: "Mark Douglas", url: "https://www.youtube.com/watch?v=SsOmwKwUuCQ", lang: "EN", topic: "Psikologi", note: "Seminar penuh (muat naik pihak ketiga).", lessons: [32] },
  { title: "50 Lessons From Mark Douglas – Trading in the Zone Explained", url: "https://www.youtube.com/watch?v=bYq3QC5uvg0", lang: "EN", topic: "Psikologi", note: "Ringkasan pengajaran buku Trading in the Zone.", lessons: [29, 32] },
  // Fundamental
  { title: "The Price To Earnings Ratio – Trailing PE vs Forward PE", url: "https://www.youtube.com/watch?v=0WfwBAnhADs", lang: "EN", topic: "Fundamental", note: "Beza P/E sejarah dan P/E hadapan.", lessons: [24] },
  { title: "P/E Ratio Explained: Is a Stock Cheap or Expensive?", url: "https://www.youtube.com/watch?v=g8Fnbtk5QhA", lang: "EN", topic: "Fundamental", note: "P/E, PEG, P/S, P/B dan EV/EBITDA dengan contoh.", lessons: [24] },
  // Syariah
  { title: "Webinar on New Disclosure Requirements for Shariah Screening", by: "Bursa Malaysia & SC", url: "https://www.youtube.com/watch?v=BsnqsiEktqo", lang: "EN", topic: "Syariah", note: "Keperluan pendedahan baharu untuk saringan Syariah.", lessons: [25] },
  // IPO
  { title: "How an Initial Public Offering (IPO) Works", url: "https://www.youtube.com/watch?v=11dsrhWmvaQ", lang: "EN", topic: "IPO", note: "Proses IPO dari penaja jamin hingga hari penyenaraian.", lessons: [24] },
  { title: "What Is an IPO? How IPOs Work, Day One and the Risks", url: "https://www.youtube.com/watch?v=uT2sClqgAlY", lang: "EN", topic: "IPO", note: "Apa yang berlaku pada hari pertama dan risikonya.", lessons: [24] },
  { title: "IPO Explained: Process, Types, Benefits, and Risks", url: "https://www.youtube.com/watch?v=vgOau7xbtmg", lang: "EN", topic: "IPO", note: "Jenis tawaran, kebaikan dan risiko kepada pelabur.", lessons: [24] },
];

export const ARTICLES: Article[] = [
  { title: "Support & resistance dalam purata bergerak", site: "StockCharts ChartSchool", url: "https://chartschool.stockcharts.com/table-of-contents/trading-strategies-and-models/trading-strategies/moving-average-trading-strategies/finding-support-and-resistance-in-moving-averages", kind: "Artikel", topic: "Indikator", note: "MA50/MA200 sebagai support dinamik dan kedudukan 'full sail'.", lessons: [8, 12] },
  { title: "Price-to-moving average crossovers", site: "StockCharts ChartSchool", url: "https://chartschool.stockcharts.com/table-of-contents/trading-strategies-and-models/trading-strategies/moving-average-trading-strategies/how-to-trade-price-to-moving-average-crossovers", kind: "Artikel", topic: "Indikator", note: "Memilih tempoh MA dan mengesahkan dengan indikator lain.", lessons: [12] },
  { title: "Fibonacci Retracements", site: "StockCharts ChartSchool", url: "https://chartschool.stockcharts.com/table-of-contents/chart-analysis/chart-annotation-tools/fibonacci-retracements", kind: "Artikel", topic: "Fibonacci & Setup", note: "23.6/38.2/50/61.8% sebagai zon amaran — perlukan pengesahan.", lessons: [17, 18] },
  { title: "Candlestick Bullish Reversal Patterns", site: "StockCharts ChartSchool", url: "https://chartschool.stockcharts.com/table-of-contents/chart-analysis/candlestick-charts/candlestick-bullish-reversal-patterns", kind: "Artikel", topic: "Carta", note: "Reversal lebih dipercayai di support dan dengan divergence.", lessons: [6, 19] },
  { title: "Introduction to Technical Indicators and Oscillators", site: "StockCharts ChartSchool", url: "https://chartschool.stockcharts.com/table-of-contents/technical-indicators-and-overlays/introduction-to-technical-indicators-and-oscillators", kind: "Artikel", topic: "Indikator", note: "Leading vs lagging, osilator berpusat vs berjalur.", lessons: [13, 14, 15] },
  { title: "Pivot Points", site: "StockCharts ChartSchool", url: "https://chartschool.stockcharts.com/table-of-contents/technical-indicators-and-overlays/technical-overlays/pivot-points", kind: "Artikel", topic: "Gaya Dagangan", note: "Paras pivot harian untuk intraday.", lessons: [5, 22] },
  { title: "John Murphy's Charting Made Easy (eBook)", site: "StockCharts ChartSchool", url: "https://chartschool.stockcharts.com/table-of-contents/overview/john-murphys-charting-made-easy-ebook", kind: "Artikel", topic: "Carta", note: "E-buku ringkas percuma oleh John Murphy.", lessons: [7, 8, 9, 13] },
  { title: "RSI(2) Strategy", site: "StockCharts ChartSchool", url: "https://chartschool.stockcharts.com/table-of-contents/trading-strategies-and-models/trading-strategies/rsi-2", kind: "Artikel", topic: "Gaya Dagangan", note: "Strategi Connors yang digunakan untuk BTST Radar.", lessons: [13, 22] },
  { title: "A Profitable Day Trading Strategy For The U.S. Equity Market (ORB)", site: "SSRN · Zarattini, Barbon & Aziz", url: "https://papers.ssrn.com/abstract=4416622", kind: "Kajian", topic: "Gaya Dagangan", note: "Opening Range Breakout 5-minit pada saham 'in play' (relative volume tinggi).", lessons: [5, 22] },
  { title: "VWAP: The Holy Grail for Day Trading Systems?", site: "Concretum Group", url: "https://concretumgroup.com/volume-weighted-average-price-vwap-the-holy-grail-for-day-trading-systems/", kind: "Kajian", topic: "Indikator", note: "Ujian kuantitatif strategi VWAP intraday.", lessons: [16] },
  { title: "Andrew Aziz — Day Trading Strategies (slaid sesi 4)", site: "Bear Bull Traders", url: "https://bearbulltraders.com/wp-content/uploads/2018/01/Session-4.pdf", kind: "Artikel", topic: "Gaya Dagangan", note: "ORB, VWAP, bull flag dan peraturan saham in play.", lessons: [22] },
  { title: "Volatility Breakout", site: "LuxAlgo Library", url: "https://www.luxalgo.com/library/concept/volatility-breakout/", kind: "Artikel", topic: "Gaya Dagangan", note: "Konsep breakout julat (Larry Williams).", lessons: [19, 22] },
  { title: "Episodic Pivot — Qullamaggie", site: "Financial Wisdom", url: "https://www.financialwisdomtv.com/post/the-episodic-pivot-strategy-qullamaggie-s-high-momentum-setup-explained", kind: "Artikel", topic: "Gaya Dagangan", note: "Gap berita besar + volume luar biasa.", lessons: [19, 22] },
  { title: "Holy Grail (Linda Raschke) — skrip", site: "TradingView", url: "https://www.tradingview.com/script/1HQtlUIa/", kind: "Artikel", topic: "Gaya Dagangan", note: "Pullback ke EMA20 apabila ADX kuat.", lessons: [12, 22] },
  { title: "Caj dagangan Bursa 2026", site: "BursaEdge", url: "https://bursaedge-marketing.pages.dev/blog/bursa-trading-fees-2026", kind: "Artikel", topic: "Asas", note: "Brokeraj, yuran penjelasan, duti setem — asas titik pulang modal.", lessons: [4] },
  { title: "Senarai Sekuriti Patuh Syariah (SAC, SC Malaysia)", site: "Suruhanjaya Sekuriti Malaysia", url: "https://www.sc.com.my/api/documentms/download.ashx?id=e6cffd45-ccdc-42f5-ac1c-d10d670e86bd", kind: "Rasmi", topic: "Syariah", note: "Senarai rasmi yang dikemas kini dua kali setahun (Mei & Nov).", lessons: [25] },
  { title: "Revised Shariah Screening Methodology", site: "Suruhanjaya Sekuriti Malaysia", url: "https://www.sc.com.my/api/documentms/download.ashx?id=5ab4dad8-bf31-4ea8-b6c3-dfda3383abdf", kind: "Rasmi", topic: "Syariah", note: "Penanda aras aktiviti perniagaan dan nisbah kewangan (<33%).", lessons: [25] },
  { title: "CDS account Malaysia — panduan", site: "AskTraders", url: "https://www.asktraders.com/learn-to-trade/stock-trading/cds-account-malaysia/", kind: "Artikel", topic: "Asas", note: "Syarat umur, direct vs nominee, Bursa Anywhere.", lessons: [2] },
  { title: "How to Start Trading on the Malaysian Stock Market", site: "iMoney", url: "https://www.imoney.my/articles/how-to-start-trading-on-the-malaysian-stock-market", kind: "Artikel", topic: "Asas", note: "Langkah membuka akaun hingga pesanan pertama.", lessons: [2, 3] },
  { title: "Navigating the M'sian stock market for beginners (part 2)", site: "Free Malaysia Today", url: "https://www.freemalaysiatoday.com/category/leisure/2024/10/24/navigating-the-msian-stock-market-for-beginners-part-2", kind: "Artikel", topic: "Asas", note: "Lot 100 unit, akaun tunai vs margin.", lessons: [3] },
  { title: "IPO Statistics", site: "Jay Ritter, Univ. of Florida", url: "https://site.warrington.ufl.edu/ritter/files/IPO-Statistics.pdf", kind: "Kajian", topic: "IPO", note: "Data underpricing dan prestasi jangka panjang IPO.", lessons: [24] },
  { title: "A Review of IPO Activity, Pricing and Allocations", site: "NBER · Ritter & Welch (2002)", url: "https://www.nber.org/papers/w8805.pdf", kind: "Kajian", topic: "IPO", note: "Kenapa IPO underpriced dan berprestasi lemah jangka panjang." , lessons: [24] },
  { title: "Kajian prestasi IPO Bursa 2008–2016", site: "IJBF, UUM (2024)", url: "https://repo.uum.edu.my/31245/1/IJBF%2019%2002%202024%20211-240.pdf", kind: "Kajian", topic: "IPO", note: "Bukti tempatan: pulangan awal tinggi, prestasi jangka panjang lemah.", lessons: [24] },
  { title: "Pasaran ACE", site: "Bursa Malaysia", url: "https://www.bursamalaysia.com/trade/market/securities_market/ace_market", kind: "Rasmi", topic: "IPO", note: "Pasaran syarikat pertumbuhan — ditaja oleh sponsor.", lessons: [24] },
];

/** Nota mendalam setiap pelajaran (1–32). */
export const DEEP: Record<number, Deep> = {
  1: {
    says: [
      ["graham", "Saham ialah pemilikan dalam perniagaan sebenar, bukan tiket loteri. Tanya: 'Adakah saya sanggup memiliki syarikat ini jika pasaran ditutup 5 tahun?'"],
      ["lynch", "Mulakan dengan apa yang anda faham — produk yang anda guna, kedai yang sentiasa penuh — kemudian semak nombornya."],
      ["malkiel", "Dalam jangka panjang, kebanyakan pedagang aktif kalah kepada indeks selepas kos. Itu bukan sebab untuk tidak belajar, tetapi sebab untuk berdisiplin."],
    ],
    mistakes: [
      "Menganggap saham seperti simpanan tetap dengan pulangan dijamin.",
      "Membeli kerana 'tip' kumpulan WhatsApp tanpa tahu apa perniagaan syarikat.",
      "Melabur wang kecemasan atau wang pinjaman.",
    ],
    yt: "apa itu saham bursa malaysia untuk pemula",
  },
  2: {
    says: [
      ["malkiel", "Pilih broker berdasarkan kos dan kebolehpercayaan — perbezaan 0.1% setiap trade menjadi besar selepas ratusan trade."],
      ["graham", "Elakkan akaun margin sebagai pemula; hutang membesarkan kerugian sama seperti keuntungan."],
    ],
    mistakes: [
      "Tidak menyemak sama ada broker berlesen dengan Suruhanjaya Sekuriti.",
      "Keliru antara akaun CDS (simpanan saham) dan akaun dagangan (hantar pesanan).",
      "Memilih akaun nominee tanpa sedar hak mengundi dan notis korporat diurus kustodian.",
    ],
    yt: "cara buka akaun CDS bursa malaysia",
  },
  3: {
    says: [
      ["aziz", "Spread antara bid dan ask ialah kos tersembunyi — saham kurang cair boleh 'makan' 1–2% hanya untuk masuk dan keluar."],
      ["oneil", "Utamakan saham yang cair; pemain institusi hanya masuk saham yang mempunyai volume harian mencukupi."],
    ],
    mistakes: [
      "Menghantar market order pada saham nipis — dibeli jauh di atas harga dijangka.",
      "Lupa 1 lot Bursa = 100 unit, lalu salah kira modal.",
      "Beratur di bid yang tidak pernah disentuh dan mengejar harga apabila ia lari.",
    ],
    yt: "bid ask lot saham bursa malaysia",
  },
  4: {
    says: [
      ["malkiel", "Kos dagangan berulang adalah 'cukai' pada aktiviti — semakin kerap berdagang, semakin tinggi edge yang diperlukan."],
      ["tharp", "Sistem hanya positif jika expectancy kekal > 0 SELEPAS kos dan slippage. Radar menolak ~0.36–0.42% setiap pusingan dalam backtest."],
    ],
    mistakes: [
      "Mengira untung kasar tanpa brokeraj, yuran penjelasan dan duti setem.",
      "Scalping 1–2 tick pada saham bawah RM0.20 di mana caj minimum memakan semua untung.",
      "Lupa caj dikenakan pada beli DAN jual.",
    ],
    yt: "kira caj broker saham bursa malaysia breakeven",
  },
  5: {
    says: [
      ["aziz", "Jam pertama selepas pembukaan mempunyai volume dan volatiliti tertinggi — peluang dan risiko terbesar."],
      ["carter", "Jangan berdagang hanya kerana pasaran dibuka; tunggu setup anda muncul dalam timeframe pilihan."],
      ["elder", "Triple Screen: pilih timeframe 'induk' (contoh harian) untuk arah, dan satu tahap lebih kecil (contoh 1 jam) untuk masuk."],
    ],
    mistakes: [
      "Melompat antara timeframe sehingga mendapat jawapan yang anda mahu.",
      "Berdagang semasa rehat tengah hari Bursa (12:30–14:30) — likuiditi rendah.",
      "Mengabaikan sesi pra-pembukaan dan harga keseimbangan.",
    ],
    yt: "sesi dagangan bursa malaysia timeframe",
  },
  6: {
    says: [
      ["nison", "Bentuk badan dan sumbu memberitahu siapa menang pertarungan — tetapi lokasi menentukan sama ada ia penting."],
      ["nison", "Hammer di support selepas penurunan panjang ≠ hammer di tengah julat. Konteks dahulu, corak kemudian."],
      ["bulkowski", "Statistik menunjukkan banyak corak lilin tunggal hampir seperti duit syiling — perlukan pengesahan lilin seterusnya."],
    ],
    mistakes: [
      "Menghafal 50 nama corak tanpa faham psikologi di sebaliknya.",
      "Bertindak pada lilin yang belum tutup.",
      "Mengabaikan volume pada lilin pembalikan.",
    ],
    yt: "cara baca candlestick saham untuk pemula",
  },
  7: {
    says: [
      ["murphy", "Teori Dow: uptrend ialah siri puncak dan lembah yang semakin tinggi. Ia kekal sehingga terbukti sebaliknya."],
      ["grimes", "Trend ialah ketidakseimbangan yang berterusan; pullback dalam trend ialah tempat risiko paling rendah untuk masuk."],
    ],
    mistakes: [
      "Melabel setiap goyangan kecil sebagai HH/HL — gunakan swing yang jelas sahaja.",
      "Cuba meneka puncak dalam uptrend yang kuat.",
      "Tidak menyelaraskan struktur timeframe besar dan kecil.",
    ],
    yt: "market structure higher high higher low explained",
  },
  8: {
    says: [
      ["murphy", "Semakin lama harga berlegar di satu paras dan semakin tinggi volumenya, semakin penting paras itu."],
      ["murphy", "Role reversal: support yang ditembusi menjadi resistance, dan sebaliknya."],
      ["grimes", "S/R ialah ZON, bukan garisan tepat — letakkan stop di luar zon, bukan pada garisan."],
    ],
    mistakes: [
      "Melukis terlalu banyak garisan sehingga carta tidak boleh dibaca.",
      "Meletak stop tepat pada support bulat (RM1.00) di mana stop orang lain berkumpul.",
      "Menganggap paras yang telah diuji 5 kali semakin kuat — selalunya semakin lemah.",
    ],
    yt: "support and resistance complete guide",
  },
  9: {
    says: [
      ["murphy", "Trendline sah memerlukan sekurang-kurangnya dua titik sentuh; titik ketiga mengesahkannya."],
      ["bulkowski", "Penembusan trendline belum tentu pembalikan — sering hanya perubahan rentak ke julat mendatar."],
    ],
    mistakes: [
      "Memaksa trendline melalui sumbu supaya 'cantik'.",
      "Menggunakan trendline terlalu curam yang pasti ditembusi.",
      "Mengabaikan skala log untuk pergerakan harga besar.",
    ],
    yt: "how to draw trendlines and channels correctly",
  },
  10: {
    says: [
      ["weis", "Usaha (volume) mesti sepadan dengan hasil (julat harga). Volume besar tanpa pergerakan = penyerapan."],
      ["oneil", "Breakout yang sah datang dengan volume sekurang-kurangnya 40–50% melebihi purata."],
      ["murphy", "Dalam uptrend sihat, volume meningkat pada hari naik dan menurun pada pullback."],
    ],
    mistakes: [
      "Membeli breakout bervolume rendah.",
      "Tidak membandingkan volume dengan purata 20 hari (relative volume).",
      "Mengabaikan volume pada hari laporan suku tahunan.",
    ],
    yt: "volume price analysis trading explained",
  },
  11: {
    says: [
      ["weis", "Zon demand terbentuk apabila harga meninggalkan julat dengan pantas dan volume tinggi — pesanan yang belum diisi mungkin masih menunggu."],
      ["grimes", "Zon terbaik ialah yang belum diuji semula; setiap ujian 'menghabiskan' pesanan yang tinggal."],
    ],
    mistakes: [
      "Melukis zon demand di setiap lembah kecil.",
      "Menganggap FVG mesti diisi segera — ia boleh kekal terbuka berminggu-minggu.",
      "Masuk di zon tanpa isyarat pengesahan.",
    ],
    yt: "supply and demand zones fair value gap explained",
  },
  12: {
    says: [
      ["minervini", "Trend Template: harga > MA50 > MA150 > MA200, dan MA200 menaik sekurang-kurangnya sebulan."],
      ["murphy", "MA ialah indikator mengikut trend — ia lewat dan akan memberi isyarat palsu di pasaran mendatar."],
      ["connors", "Penapis paling ringkas: berdagang long hanya apabila harga di atas MA200."],
    ],
    mistakes: [
      "Menggunakan crossover MA di pasaran mendatar (whipsaw).",
      "Menukar tempoh MA setiap kali ia gagal.",
      "Menganggap golden cross sebagai isyarat beli serta-merta — ia lewat.",
    ],
    yt: "moving average SMA EMA 50 200 explained",
  },
  13: {
    says: [
      ["elder", "RSI paling berguna untuk divergence dan dalam julat; dalam trend kuat, RSI boleh kekal 'overbought' berminggu-minggu."],
      ["connors", "RSI(2) — tempoh sangat pendek — mengesan pullback melampau dalam uptrend. Backtest Radar di Bursa: +0.38% purata setiap trade selepas kos."],
      ["murphy", "Dalam uptrend, julat RSI beralih ke 40–80; dalam downtrend ke 20–60."],
    ],
    mistakes: [
      "Menjual hanya kerana RSI > 70 dalam uptrend kuat.",
      "Membeli kerana RSI < 30 dalam downtrend (menangkap pisau jatuh).",
      "Menggunakan RSI tanpa melihat struktur harga.",
    ],
    yt: "RSI indicator explained how to use",
  },
  14: {
    says: [
      ["elder", "Histogram MACD mengukur perubahan momentum; kemiringannya lebih penting daripada persilangan garisan."],
      ["murphy", "Stochastic sesuai untuk pasaran julat; gunakan arah trend timeframe besar sebagai penapis."],
    ],
    mistakes: [
      "Menggunakan MACD dan Stochastic serentak — kedua-duanya mengukur perkara hampir sama.",
      "Bertindak pada setiap persilangan MACD tanpa konteks trend.",
      "Lupa MACD berasaskan EMA — ia lewat.",
    ],
    yt: "MACD stochastic explained trading",
  },
  15: {
    says: [
      ["elder", "Divergence histogram MACD antara isyarat terkuat — tetapi tunggu harga mengesahkan (contoh: tembus paras lilin sebelum)."],
      ["murphy", "Divergence adalah amaran, bukan pencetus. Trend boleh berterusan walaupun divergence berlaku beberapa kali."],
    ],
    mistakes: [
      "Masuk sebaik sahaja divergence kelihatan tanpa pengesahan harga.",
      "Melihat divergence pada timeframe terlalu kecil.",
      "Membandingkan puncak yang bukan swing sebenar.",
    ],
    yt: "RSI MACD divergence explained",
  },
  16: {
    says: [
      ["aziz", "VWAP ialah harga purata wajaran volume hari ini — rujukan institusi. Di atas VWAP, pembeli mengawal."],
      ["aziz", "Pullback ke VWAP dalam saham 'in play' ialah salah satu setup intraday utama."],
      ["grimes", "Anchored VWAP dari peristiwa penting (gap, earnings, IPO) menunjukkan harga purata semua pembeli sejak peristiwa itu."],
    ],
    mistakes: [
      "Menggunakan VWAP harian untuk swing berhari-hari — ia set semula setiap hari.",
      "Menganggap VWAP sebagai dinding mutlak — ia magnet, bukan dinding.",
      "Backtest Radar: strategi VWAP intraday tulen NEGATIF selepas kos di Bursa.",
    ],
    yt: "VWAP anchored VWAP explained Brian Shannon",
  },
  17: {
    says: [
      ["boroden", "Paras 38.2%, 50% dan 61.8% paling kerap bertindak balas; kluster dari beberapa swing lebih bermakna."],
      ["murphy", "50% bukan nombor Fibonacci, tetapi telah digunakan sejak teori Dow sebagai pembetulan biasa."],
      ["grimes", "Uji statistiknya sendiri: harga 'berhenti' di hampir mana-mana paras sekali-sekala. Fib berguna sebagai rangka, bukan ramalan."],
    ],
    mistakes: [
      "Melukis dari sumbu yang salah atau swing yang tidak jelas.",
      "Masuk hanya kerana harga mencecah 61.8% tanpa pencetus.",
      "Melukis semula Fib selepas harga bergerak untuk 'membuktikan' ia betul.",
    ],
    yt: "fibonacci retracement explained how to draw",
  },
  18: {
    says: [
      ["boroden", "127.2% dan 161.8% ialah sasaran untung biasa; 161.8% kerap bertepatan dengan akhir gelombang 3 Elliott."],
      ["prechter", "Gelombang 3 biasanya 1.618 × gelombang 1; gelombang 5 kerap sama panjang dengan gelombang 1."],
    ],
    mistakes: [
      "Memegang semua posisi sehingga 200% dan melihat untung hilang.",
      "Tidak menjual separuh di TP1 untuk mengurangkan risiko.",
      "Sasaran melebihi resistance utama yang jelas.",
    ],
    yt: "fibonacci extension take profit targets",
  },
  19: {
    says: [
      ["oneil", "Breakout terbaik keluar dari 'base' yang ketat dengan volume tinggi, dalam pasaran yang menaik."],
      ["bulkowski", "Kebanyakan breakout kembali menguji paras breakout — merancang masuk semula atau stop yang memberi ruang."],
      ["lefevre", "Livermore menunggu 'pivotal point' — paras di mana pergerakan sebenar bermula."],
      ["weis", "False breakout (spring/upthrust) adalah isyarat kuat ke arah bertentangan."],
    ],
    mistakes: [
      "Membeli breakout di tengah hari tanpa volume.",
      "Stop terlalu ketat di bawah paras breakout sehingga terkena oleh retest biasa.",
      "Mengejar harga 5–10% di atas titik breakout.",
    ],
    yt: "breakout trading false breakout explained",
  },
  20: {
    says: [
      ["grimes", "BOS mengesahkan trend berterusan; CHoCH ialah tanda pertama struktur bertukar — tetapi belum trend baharu."],
      ["murphy", "Teori Dow menyatakan perkara sama: pembalikan disahkan apabila lembah sebelum ditembusi selepas puncak lebih rendah."],
    ],
    mistakes: [
      "Melabel setiap tembusan kecil sebagai BOS.",
      "Menganggap CHoCH = trend baharu tanpa menunggu struktur lengkap.",
      "Mencampur timeframe: CHoCH 5-minit tidak mengubah trend harian.",
    ],
    yt: "break of structure change of character explained",
  },
  21: {
    says: [
      ["prechter", "Tiga peraturan mutlak: gelombang 2 tidak melepasi permulaan 1; gelombang 3 bukan yang paling pendek; gelombang 4 tidak bertindih gelombang 1."],
      ["malkiel", "Teori seperti Elliott dan Gann sukar diuji dan mudah 'dipadankan' selepas berlaku — gunakan dengan skeptisisme."],
      ["murphy", "Gann fan 1×1 (45°) mewakili keseimbangan masa dan harga; di atasnya = trend kuat."],
    ],
    mistakes: [
      "Mengira semula gelombang setiap hari supaya sepadan.",
      "Menggunakan Gann tanpa skala yang konsisten — sudut berubah mengikut zoom carta.",
      "Memberi keutamaan kepada alat lanjutan berbanding struktur dan risiko asas.",
    ],
    yt: "elliott wave harmonic patterns gann fan explained",
  },
  22: {
    says: [
      ["connors", "BTST/jangka pendek: beli pullback dalam uptrend (RSI(2) < 5 di atas MA200), keluar apabila tutup > MA5."],
      ["aziz", "Intraday: hanya saham 'in play'; ORB dengan relative volume tinggi. Kajian Zarattini–Aziz menyokongnya pada saham US."],
      ["carter", "Pilih gaya yang sesuai dengan masa dan personaliti anda — pekerja sepenuh masa lebih sesuai swing daripada scalping."],
    ],
    mistakes: [
      "Menukar trade intraday rugi menjadi 'pelaburan jangka panjang'.",
      "Scalping dengan kos tinggi di Bursa — edge kecil hilang kepada caj.",
      "BTST 'strong close' tempatan: backtest Radar −0.45% selepas kos.",
    ],
    yt: "swing trading vs day trading which is better",
  },
  23: {
    says: [
      ["grimes", "Tulis pembatalan SEBELUM masuk: 'Idea ini salah jika harga tutup di bawah X.'"],
      ["douglas", "Pedagang yang menerima risiko terlebih dahulu tidak teragak-agak untuk keluar."],
    ],
    mistakes: [
      "Memindahkan stop ke bawah apabila harga hampir mencecahnya.",
      "Tiada pembatalan berasaskan masa (setup yang tidak bergerak dalam 5–10 hari).",
      "Mencari alasan baharu untuk kekal selepas idea asal batal.",
    ],
    yt: "trade invalidation stop loss placement",
  },
  24: {
    says: [
      ["graham", "Margin keselamatan: beli apabila harga jauh di bawah nilai — P/E rendah sahaja tidak cukup jika syarikat merosot."],
      ["lynch", "P/E yang adil kira-kira sama dengan kadar pertumbuhan pendapatan (PEG ≈ 1)."],
      ["damodaran", "Setiap nisbah perlu dibandingkan dengan syarikat setara dalam sektor yang sama."],
      ["espinasse", "Untuk IPO: semak berapa peratus wang untuk syarikat (primer) berbanding pemegang lama yang menjual (sekunder)."],
    ],
    mistakes: [
      "Membeli kerana P/E rendah tanpa melihat hutang dan aliran tunai.",
      "Mengabaikan ROE yang dibesarkan oleh hutang tinggi.",
      "Mengejar dividen tinggi yang dibayar daripada hutang (dividend trap).",
    ],
    yt: "P/E ratio ROE EPS explained fundamental analysis",
  },
  25: {
    says: [
      ["elgamal", "Saringan ekuiti Syariah menggunakan had toleransi kerana hampir semua syarikat moden ada pendapatan faedah kecil."],
      ["elgamal", "Tiga larangan asas — riba, gharar, maysir — menjadi asas saringan aktiviti dan kewangan."],
    ],
    mistakes: [
      "Menganggap status Syariah kekal — ia disemak setiap Mei dan November.",
      "Menggunakan screener asing untuk Bursa — gunakan senarai SAC SC Malaysia.",
      "Lupa membersihkan dividen jika saham bertukar status tidak patuh.",
    ],
    yt: "saham patuh syariah suruhanjaya sekuriti cara semak",
  },
  26: {
    says: [
      ["oneil", "Tapis saham dengan pertumbuhan pendapatan kukuh DAN kekuatan harga relatif — pemimpin, bukan ketinggalan."],
      ["minervini", "Watchlist pendek (10–20 saham) yang dipantau rapi lebih baik daripada 200 saham yang dilihat sekali imbas."],
      ["lynch", "Tulis 'cerita 2 minit' bagi setiap saham dalam watchlist."],
    ],
    mistakes: [
      "Watchlist terlalu besar sehingga tiada fokus.",
      "Screener tanpa penapis kecairan.",
      "Tidak membuang saham yang telah merosakkan setup.",
    ],
    yt: "how to build a stock watchlist screener daily routine",
  },
  27: {
    says: [
      ["schwager", "Hampir semua 'Market Wizard' menekankan pertahanan dahulu. Larry Hite: jangan risiko lebih 1% setiap trade."],
      ["elder", "Peraturan 2% (setiap trade) dan 6% (setiap bulan) — 'jerung' dan 'piranha' yang membunuh akaun."],
      ["tharp", "Saiz posisi yang betul lebih menentukan hasil daripada titik masuk."],
    ],
    mistakes: [
      "Risiko 10% sekali gus kerana 'yakin'.",
      "Menambah posisi selepas rugi untuk 'balas dendam'.",
      "Tiada had rugi harian/bulanan.",
    ],
    yt: "1% risk rule position sizing explained",
  },
  28: {
    says: [
      ["tharp", "Unit = (Modal × %risiko) ÷ (Harga masuk − Stop). Di Bursa, bundarkan ke bawah kepada lot 100 unit."],
      ["elder", "Jika jarak stop terlalu jauh sehingga saiz menjadi sangat kecil, setup itu mungkin tidak berbaloi."],
    ],
    mistakes: [
      "Membeli jumlah RM tetap tanpa mengira jarak stop.",
      "Lupa kadar tukaran dan caj FX untuk saham US.",
      "Membundarkan lot ke atas dan melebihi risiko.",
    ],
    yt: "position sizing calculator lot size stop loss",
  },
  29: {
    says: [
      ["tharp", "Expectancy = (Win% × purata menang) − (Loss% × purata kalah). Fikir dalam R-multiple."],
      ["douglas", "Satu trade tidak bermakna; 20+ trade menunjukkan sama ada edge anda wujud."],
      ["taleb", "Kadar menang tinggi boleh menipu — strategi yang kalah besar sekali-sekala boleh memusnahkan akaun."],
    ],
    mistakes: [
      "Mengejar win rate 90% dengan RRR 1:0.3.",
      "Menilai sistem selepas 5 trade.",
      "Lupa: RRR 1:2 memerlukan hanya ~34% kadar menang untuk pulang modal (sebelum kos).",
    ],
    yt: "risk reward ratio win rate expectancy explained",
  },
  30: {
    says: [
      ["minervini", "Alihkan stop ke titik pulang modal apabila untung mencapai 2–3 kali risiko awal."],
      ["lefevre", "Wang besar dibuat dengan memegang trend — trailing stop membolehkan anda 'duduk diam' dengan selamat."],
    ],
    mistakes: [
      "Trailing terlalu ketat sehingga terkeluar pada pullback biasa.",
      "Mengalihkan stop ke breakeven terlalu awal.",
      "Tiada pelan keluar separa (TP1/TP2/TP3).",
    ],
    yt: "trailing stop loss strategy lock in profits",
  },
  31: {
    says: [
      ["elder", "Rekod setiap trade dengan tangkapan skrin dan gred — jurnal ialah guru terbaik pedagang."],
      ["kahneman", "Ingatan kita bias — jurnal bertulis mendedahkan corak sebenar, bukan cerita yang kita suka."],
      ["taleb", "Nilai keputusan dari proses, bukan hasil — trade baik boleh rugi, trade buruk boleh untung."],
    ],
    mistakes: [
      "Hanya merekod trade menang.",
      "Tidak merekod emosi dan sebab masuk.",
      "Tidak pernah menyemak semula jurnal setiap minggu/bulan.",
    ],
    yt: "how to keep a trading journal review",
  },
  32: {
    says: [
      ["douglas", "Lima kebenaran: apa sahaja boleh berlaku; anda tidak perlu tahu apa yang berlaku seterusnya untuk untung; setiap saat unik; edge = kebarangkalian; setiap trade unik."],
      ["kahneman", "Loss aversion membuat kita tahan rugi dan jual untung awal — lawan dengan peraturan bertulis."],
      ["schwager", "Hampir semua pedagang hebat pernah hampir muflis sekali — mereka bertahan kerana mengecilkan saiz."],
    ],
    mistakes: [
      "Revenge trading selepas rugi.",
      "Menaikkan saiz selepas beberapa kemenangan (overconfidence).",
      "Tiada rutin: berdagang ketika letih, marah atau tergesa-gesa.",
    ],
    yt: "trading psychology Mark Douglas trading in the zone",
  },
};

export const videosFor = (n: number) => VIDEOS.filter((v) => v.lessons.includes(n));
export const articlesFor = (n: number) => ARTICLES.filter((a) => a.lessons.includes(n));
export const booksFor = (n: number) => BOOKS.filter((b) => b.lessons.includes(n));
