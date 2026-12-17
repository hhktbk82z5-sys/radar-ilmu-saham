# Radar Ilmu Saham → moomoo Paper Trading

Skrip ini menjalankan strategi daripada tab **Cadangan** dalam **akaun simulasi (paper trading) moomoo**. Ia menggunakan duit maya sahaja.

> ⚠️ Untuk pembelajaran sahaja, bukan nasihat pelaburan. Skrip ini **dikunci** kepada `TrdEnv.SIMULATE` dan tidak boleh menghantar order duit sebenar.

## Apa yang skrip buat

1. **Ambil cadangan.** Ia membaca cadangan terkini Radar (`picks.json` di GitHub), yang dikemas kini 7× sehari.
2. **Beli.** Ia membeli kaunter dengan rank tertinggi, 10 minit selepas pasaran dibuka. Order beli ialah had (limit) +0.3% atas harga semasa.
3. **Jual.** Ia menjual mengikut peraturan yang **sama dengan backtest** dalam aplikasi:

| Gaya | Strategi | Keluar |
|---|---|---|
| SWING | Minervini, Turtle, Weinstein, Bollinger, Ichimoku, Pullback, Darvas, MACD | Stop −1.5×ATR14 · Sasaran +2×ATR14 · atau selepas 20 sesi |
| BTST | RSI(2), IBS (Connors) | Tutup > SMA5 · atau selepas 5 sesi |
| BTST | Short-term reversal | Sasaran +0.5×ATR14 sesi esok · jika tidak, jual pada tutup |

   Untuk BTST, ada juga *stop kecemasan* −3×ATR. Ini pelindung modal sahaja dan tiada dalam backtest.

4. **Kawal risiko.** Tetapan lalai, semuanya boleh diubah:
   - Risiko 1% ekuiti setiap dagangan (`--risk-pct`)
   - Satu posisi maksimum 10% ekuiti (`--max-pos-pct`)
   - Paling banyak 8 posisi terbuka (`--max-positions`)
   - Paling banyak 4 pembelian baharu sehari (`--max-new`)
   - Berhenti beli jika ekuiti jatuh 2% dalam sehari (`--daily-loss-pct`)
5. **Simpan jurnal.** Setiap dagangan direkod dalam `paper_journal.csv`. Arahan `report` membandingkan keputusan sebenar dengan backtest.

## Pemasangan (sekali sahaja)

1. Buka app moomoo, kemudian **Paper Trading**. Aktifkan akaun simulasi saham US.
2. Muat turun dan pasang **moomoo OpenD** daripada laman OpenAPI moomoo. Log masuk dengan akaun moomoo awak. Biarkan OpenD berjalan; port lalainya `11111`.
3. Pasang Python 3.10 atau lebih baharu, kemudian:
   ```bash
   cd radar-ilmu-saham/trading
   pip install -r requirements.txt
   ```

## Cara guna

```bash
python moomoo_paper.py plan        # lihat apa yang akan dibeli (tiada order, OpenD tak perlu)
python moomoo_paper.py run --loop  # jalan sepanjang sesi US, semak setiap 5 minit
python moomoo_paper.py status      # posisi terbuka
python moomoo_paper.py report      # prestasi vs backtest
```

- **Waktu pasaran US (waktu Malaysia):** 22:30–05:00 pada musim sejuk, dan 21:30–04:00 pada musim panas. Mulakan `run --loop` sebelum pasaran dibuka dan pastikan komputer tidak tidur.
- **Bursa (eksperimen):** `--market MY --styles SWING`. Kod moomoo untuk Bursa diandaikan `MY.<kod>`. Sahkan dahulu bahawa akaun simulasi awak menyokong Bursa.
- **Contoh lebih konservatif:** `python moomoo_paper.py run --loop --styles SWING --risk-pct 0.5 --max-positions 5`

## Nilai dengan jujur

- Jalankan sekurang-kurangnya **1–3 bulan dan 30+ dagangan** sebelum membuat kesimpulan.
- Paper trading tidak menunjukkan slippage, gap besar atau emosi sebenar. Keputusan duit sebenar biasanya **lebih teruk**.
- Jika purata pulangan sebenar jauh di bawah backtest, strategi itu mungkin sudah tidak berkesan. Jangan teruskan dengan duit sebenar.
