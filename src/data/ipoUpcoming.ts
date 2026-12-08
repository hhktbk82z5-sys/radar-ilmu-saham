import type { Upcoming } from "@/lib/ipo";

/**
 * IPOs not yet listed (as of 8 Dec 2026) — compiled from news reports and prospectus launches.
 * Dates may shift: always confirm with the prospectus / Bursa announcements.
 */
export const UPCOMING_AS_OF = "2026-12-08";

export const UPCOMING: Upcoming[] = [
  {
    name: "SCA Solutions Berhad",
    board: "ACE",
    business: "Penyedia penyelesaian kejuruteraan mekanikal & elektrik (M&E) — HVAC, keselamatan kebakaran, rawatan air; pelanggan pusat data seperti Amazon dan DayOne.",
    offer: 0.28,
    raise: "RM31.92 juta (terbitan awam 114 juta saham baharu + tawaran jualan 56.9 juta saham)",
    mcap: "RM159.5 juta (569.63 juta saham)",
    pe: null,
    close: "Ditutup",
    listing: "2026-12-09",
    adviser: "Malacca Securities (penasihat utama, penaja, penaja jamin)",
    proceeds: "Mengukuhkan keupayaan teknikal, kapasiti operasi & pasaran; RM5.5 juta (17.2%) untuk perbelanjaan penyenaraian.",
    note: "Bahagian awam terlebih langgan 2.67 kali — antara permintaan runcit paling lemah bagi syarikat M&E tahun ini. FY Jun 2026: hasil RM51.33j, untung bersih RM7.95j.",
    sources: [
      { label: "The Star", url: "https://www.thestar.com.my/business/business-news/2026/11/30/sca-solutions-ipo-oversubscribed-by-267-times" },
      { label: "NST", url: "https://www.nst.com.my/amp/business/corporate/2026/11/1589471/sca-solutions-ace-market-ipo-oversubscribed-267-times" },
    ],
  },
  {
    name: "KK Mart Retail Berhad",
    board: "Main",
    business: "Rangkaian kedai serbaneka 24 jam — 1,106 cawangan (31 Okt 2026).",
    offer: 0.53,
    raise: "RM462 juta kasar pada 55 sen; RM115.5 juta untuk syarikat (210 juta saham baharu), selebihnya 630 juta saham dijual pemegang saham sedia ada",
    mcap: "≈ RM1.86 bilion pada 53 sen (3.5 bilion saham)",
    pe: "≈ 18.8× (pada harga awal 55 sen)",
    close: "2 Dis 2026 (runcit)",
    listing: "2026-12-15",
    adviser: "Maybank Investment Bank (penasihat utama, penaja jamin tunggal)",
    proceeds: "RM48.4 juta (41.9%) untuk pusat pengedaran; selebihnya pembukaan kedai baharu (192 kedai sehingga Sept 2027). Sasaran dividen 40–60% keuntungan.",
    note: "Harga dimuktamadkan turun daripada 55 sen ke 53 sen. 75% daripada tawaran ialah saham lama dijual pemilik — semak bahagian 'tawaran untuk jualan' sebelum melanggan.",
    sources: [
      { label: "Business Today (53 sen)", url: "https://www.businesstoday.com.my/2026/12/04/kk-mart-prices-ipo-at-rm0-53-sen-values-company-at-rm1-86-billion/" },
      { label: "The Star", url: "https://www.thestar.com.my/business/business-news/2026/11/26/main-market-bound-kk-mart-aims-to-raise-rm1155mil-from-ipo" },
      { label: "Prospektus (SC)", url: "https://www.sc.com.my/resources/prospectus-exposure/prospectus-exposure-kk-mart-retail-berhad" },
    ],
  },
  {
    name: "EMPG Group Berhad",
    board: "ACE",
    business: "Peruncit pakaian — kaunter konsainan & butik.",
    offer: 0.28,
    raise: "RM34.05 juta",
    mcap: "RM169.68 juta (606 juta saham)",
    pe: null,
    close: "2 Dis 2026",
    listing: "2026-12-21",
    adviser: "Berjaya Securities (penaja jamin)",
    proceeds: "Pengembangan runcit: 100 kaunter konsainan baharu & 15 butik dalam 24 bulan.",
    note: null,
    sources: [
      { label: "The Star", url: "https://www.thestar.com.my/business/business-news/2026/11/23/empg-group-to-raise-rm3405mil-from-ipo-ahead-of-ace-market-listing" },
      { label: "The Sun", url: "https://thesun.my/business/empgs-28-sen-ipo-to-raise-rm34-05m-for-retail-expansion/" },
    ],
  },
  {
    name: "Unioleo Holdings Berhad",
    board: "ACE",
    business: "Kitar semula tayar terpakai, pemprosesan & dagangan bahan yang diperoleh semula.",
    offer: 0.2,
    raise: "RM20 juta untuk syarikat (100 juta saham baharu = 20%) + tawaran jualan sehingga 30 juta saham (6%)",
    mcap: "≈ RM100 juta (500 juta saham)",
    pe: "18.76× (FY2025)",
    close: "9 Dis 2026, 5 petang",
    listing: "2026-12-22",
    adviser: "Berjaya Securities (penasihat utama, penaja, penaja jamin tunggal)",
    proceeds: null,
    note: "Peruntukan saham kepada pemohon berjaya: 18 Dis 2026.",
    sources: [
      { label: "Business Today", url: "https://www.businesstoday.com.my/2026/12/02/unioleo-holding-launches-ipo-at-20-sen-targets-listing-on-december-22/" },
      { label: "The Star", url: "https://www.thestar.com.my/business/business-news/2026/12/03/unioleo-aims-to-raise-rm20mil-from-impending-ipo" },
    ],
  },
];

/** IPO glossary + process — the education half of the IPO page. */
export const IPO_STEPS: { t: string; d: string }[] = [
  { t: "Kelulusan", d: "Syarikat (dengan penasihat utama / penaja) memohon kepada SC (Pasaran Utama) atau Bursa (ACE). Draf prospektus didedahkan di laman SC untuk umum." },
  { t: "Pelancaran prospektus", d: "Harga tawaran, bilangan saham, jadual, penggunaan dana dan risiko diumumkan. Ini dokumen paling penting — baca bahagian Risiko, Kewangan & Penggunaan Dana." },
  { t: "Permohonan", d: "Orang awam memohon melalui perbankan internet (e-IPO) atau ATM bank peserta menggunakan akaun CDS sendiri. Wang ditolak serta-merta dan dipulangkan jika tidak berjaya." },
  { t: "Undian (balloting)", d: "Jika terlebih langgan, saham diundi secara rawak. Separuh bahagian awam lazimnya dikhaskan untuk pelabur Bumiputera; MITI juga ada peruntukan khas." },
  { t: "Peruntukan", d: "Pemohon berjaya diberitahu dan saham dikreditkan ke akaun CDS sebelum hari penyenaraian." },
  { t: "Hari penyenaraian", d: "Saham mula diniagakan. Harga pembukaan hari pertama ditentukan oleh permintaan sebenar — boleh jauh di atas atau di bawah harga tawaran." },
  { t: "Selepas IPO", d: "Tempoh moratorium (pemegang saham utama tidak boleh menjual, lazimnya 6–12 bulan). Laporan suku tahunan pertama menguji sama ada unjuran prospektus tercapai." },
];

export const IPO_TERMS: { t: string; d: string }[] = [
  { t: "Terbitan awam (public issue)", d: "Saham BAHARU dicipta dan dijual — wang masuk ke syarikat untuk berkembang." },
  { t: "Tawaran untuk jualan (offer for sale)", d: "Saham LAMA milik pemegang saham sedia ada dijual — wang masuk ke poket penjual, bukan syarikat." },
  { t: "Terlebih langgan (oversubscription)", d: "Permohonan melebihi saham yang ditawarkan. 50× bermakna peluang anda berjaya kira-kira 1 dalam 50 — dan sering membawa 'lonjakan hari pertama'." },
  { t: "Penaja (sponsor)", d: "Wajib untuk Pasaran ACE: firma yang menilai kesesuaian syarikat dan memantau selama sekurang-kurangnya 3 tahun." },
  { t: "Penaja jamin (underwriter)", d: "Firma yang berjanji membeli saham yang tidak dilanggan — memastikan syarikat tetap mendapat dana." },
  { t: "Pelabur asas (cornerstone)", d: "Institusi yang komited membeli sebahagian besar saham sebelum IPO, lazimnya dengan tempoh pegangan." },
  { t: "Book-building", d: "Harga ditentukan daripada permintaan institusi (lazim di Pasaran Utama). Harga tetap lebih lazim di ACE." },
  { t: "Moratorium", d: "Tempoh pemegang saham utama dilarang menjual. Bila tamat, tekanan jualan boleh meningkat — tandakan tarikhnya." },
  { t: "Underpricing", d: "Harga tawaran sengaja di bawah nilai pasaran supaya IPO 'laku'. Ini punca lonjakan hari pertama — kajian Malaysia mencatat purata lebih 50% bagi 2020–2024." },
  { t: "Prestasi jangka panjang", d: "Kajian di Malaysia dan AS (Jay Ritter) mendapati IPO cenderung berprestasi lebih rendah daripada pasaran selepas 3 tahun, terutama IPO kecil dan yang melonjak tinggi hari pertama." },
];

export const IPO_CHECKLIST: string[] = [
  "Apa perniagaan teras & siapa pesaingnya? Adakah pasaran ini sedang berkembang?",
  "Rekod kewangan 3–4 tahun: hasil & untung meningkat konsisten, atau melonjak hanya pada tahun sebelum IPO?",
  "P/E harga tawaran berbanding syarikat tersenarai dalam sektor sama.",
  "Berapa % wang IPO masuk ke syarikat (terbitan awam) dan berapa % ke penjual (tawaran untuk jualan)?",
  "Penggunaan dana: untuk berkembang (kilang, kedai, R&D) atau untuk bayar hutang / perbelanjaan penyenaraian?",
  "Kebergantungan pada beberapa pelanggan atau pembekal utama (risiko tumpuan).",
  "Hutang, aliran tunai operasi dan modal kerja — untung mesti disertai tunai.",
  "Siapa pemegang saham utama, pengarah, dan adakah urus niaga pihak berkaitan besar?",
  "Dasar dividen (jika ada) dan tempoh moratorium.",
  "Status Syariah — semak senarai SC selepas penyenaraian (biasanya dalam kemas kini Mei / November).",
];

export const IPO_SOURCES = [
  { label: "Jay Ritter — IPO statistics (University of Florida)", url: "https://site.warrington.ufl.edu/ritter/files/IPO-Statistics.pdf" },
  { label: "Ritter & Welch (2002) — A Review of IPO Activity, Pricing and Allocations (NBER)", url: "https://www.nber.org/papers/w8805.pdf" },
  { label: "Kajian prestasi IPO Bursa 2008–2016 (IJBF, UUM)", url: "https://repo.uum.edu.my/31245/1/IJBF%2019%2002%202024%20211-240.pdf" },
  { label: "Kajian underpricing IPO Malaysia 2020–2024 (AAMJAF, USM)", url: "https://ejournal.usm.my/aamjaf/article/download/aamjaf_vol22-no1-2026_7/pdf/11647" },
  { label: "Prestasi IPO & sentimen pasaran — Malaysia (Univ. of Nottingham)", url: "https://eprints.nottingham.ac.uk/81708/1/IPO%20Market%20Performance%20and%20Multi-Dimensional%20Market%20Sentiment%20-%20Evidence%20from%20Malaysia%27s%20Short-Run%2C%20Long-Run%2C%20and%20Regulatory%20Changes.pdf" },
  { label: "Deloitte — Initial Public Offering in Malaysia", url: "https://www2.deloitte.com/content/dam/Deloitte/my/Documents/risk/my-risk-initial-public-offering-in-malaysia.pdf" },
  { label: "SC — Keperluan ekuiti Bumiputera", url: "https://www.sc.com.my/regulation/regulatory-faqs/bumiputera-equity-requirement-for-public-listed-companies" },
  { label: "Bursa Malaysia — Pasaran ACE", url: "https://www.bursamalaysia.com/trade/market/securities_market/ace_market" },
];
