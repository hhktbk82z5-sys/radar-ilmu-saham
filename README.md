# RADAR ILMU SAHAM

Platform ilmu & data saham langsung untuk Bursa Malaysia (MYX) dan US — Next.js (App Router), TypeScript, Tailwind CSS v4, Lucide React.

## Mula

```bash
npm install
cp .env.example .env.local   # isi kunci Finnhub (pilihan)
npm run dev                  # http://localhost:3000
```

Semakan: `npx tsc --noEmit` dan `npm run build`.

## Data langsung

| Sumber | Kegunaan | Konfigurasi |
| --- | --- | --- |
| Finnhub REST `/api/v1/quote` | NVDA, AAPL, AMD, TSLA, ADBE, AVGO, MSFT, META | `FINNHUB_API_KEY` (pelayan) |
| Finnhub WebSocket `wss://ws.finnhub.io` | Dagangan US masa nyata di pelayar | `NEXT_PUBLIC_FINNHUB_API_KEY` (kelihatan kepada pengguna) |
| Yahoo Finance `v8/finance/chart` | Bursa `.KL`, `^KLSE`, 20 saham US lain, dan sejarah lilin | tiada kunci; `revalidate: 15` |
| Harga rujukan statik | Fallback automatik bila semua suapan gagal | `src/data/universe.ts` (label **RUJUKAN**) |

- `GET /api/stocks/live` — snapshot semua kaunter + status suapan + masa pelayan MYT.
- `GET /api/stocks/candles?tf=1d&symbols=5347.KL,NVDA` — sejarah OHLCV (15m, 1h, 4h, 1d, 1wk). Bila tiada data, UI memaparkan carta **ilustrasi** berlabel.
- `src/hooks/useLiveMarketData.ts` — tinjauan setiap 15s + WebSocket Finnhub dengan sambung semula automatik.

## Struktur

```
src/app/api/stocks/{live,candles}/route.ts
src/data/academy32.ts      32 pelajaran (kisah, penerangan, formula, contoh MY/US, konfigurasi makmal)
src/data/knowledge33.tsx   33 kad Pusat Ilmu + rajah SVG + rangka 4 langkah
src/data/glossaryAZ.ts     Kamus istilah A–Z
src/data/universe.ts       Senarai kaunter, status Syariah indikatif, harga rujukan
src/utils/bursaCalculator.ts  Caj Bursa/US, saiz lot, titik pulang modal, RRR, average down, compounding
src/utils/fibonacciMath.ts    Paras retracement/extension + pelan Fibonacci
src/utils/indicators.ts       EMA, SMA, RSI, MACD, ATR, FVG, analisis setup automatik
src/components/*              Seksyen 01–05, laci, modal, carta SVG
```

## Nota

- Status Syariah dalam `universe.ts` adalah **indikatif**; sahkan dengan senarai SC Malaysia dan penapis AAOIFI (Zoya/Musaffa). Kaunter 6139, 7035 dan 0482 belum dilabel nama/status — nama diambil dari suapan bila tersedia.
- Kemajuan pelajaran, kalkulator, jurnal dan SOP disimpan dalam `localStorage` pelayar.
- Kandungan untuk pendidikan sahaja — bukan nasihat pelaburan.
