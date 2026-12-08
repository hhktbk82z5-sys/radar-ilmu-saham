"use client";

import { useMemo, useState } from "react";
import { Plus, RefreshCw, Trash2 } from "lucide-react";
import { useNow } from "@/hooks/useNow";
import type { FeedState, SetupTag } from "@/lib/types";
import { averagePosition, compound } from "@/utils/bursaCalculator";
import { money, mytDate, mytTime, num, pct, price, snapTime } from "@/utils/format";
import { bursaSession, hms, usOpenMYT, usSession } from "@/utils/sessions";
import { useApp } from "./AppProvider";
import { useRows } from "./Monitor";
import { Btn, Change, Field, NumInput, Pill, SectionHead, ShariahTag, Stat, cx } from "./ui";

export function ProData() {
  return (
    <section id="pro-data" aria-labelledby="pro-title" className="border-b border-hair">
      <SectionHead
        id="pro-title"
        index="05"
        kicker="#Pro-Data"
        title={
          <>
            Radar setup &<br />
            diagnostik data live.
          </>
        }
      />
      <div className="grid grid-cols-1 lg:grid-cols-[3fr_2fr]">
        <div className="border-b border-hair lg:border-b-0 lg:border-r">
          <Scanner />
          <div className="grid grid-cols-1 md:grid-cols-2">
            <AverageDown />
            <Compounding />
          </div>
        </div>
        <Diagnostics />
      </div>
    </section>
  );
}

const MODES: { id: SetupTag; label: string; desc: string }[] = [
  { id: "SWING", label: "Swing", desc: "EMA25 > EMA50 dan RSI Weekly 60–80" },
  { id: "INTRADAY", label: "Intraday", desc: "ATR ≥ 2.5% harga dan volum ≥ 1.2x" },
  { id: "BTST", label: "BTST", desc: "Tutup di 20% teratas julat, naik ≥ 2%, volum ≥ 1.2x" },
];

function Scanner() {
  const { market } = useApp();
  const { rows, loading } = useRows();
  const [mode, setMode] = useState<SetupTag>("SWING");
  const [syariahOnly, setSyariahOnly] = useState(false);
  const hits = rows.filter((r) => r.snap.setups.includes(mode) && (!syariahOnly || r.inst.shariah === "patuh"));
  const ilustrasi = rows.filter((r) => r.source === "ilustrasi").length;

  return (
    <div className="border-b border-hair">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-hair px-4 py-4 sm:px-8">
        <h3 className="display text-2xl text-ink">Pengimbas Setup Automatik</h3>
        <div className="flex flex-wrap gap-2" role="group" aria-label="Mod pengimbas">
          {MODES.map((m) => (
            <Pill key={m.id} active={mode === m.id} onClick={() => setMode(m.id)}>
              {m.label}
            </Pill>
          ))}
          <Pill active={syariahOnly} onClick={() => setSyariahOnly((s) => !s)}>
            Patuh Syariah
          </Pill>
        </div>
      </div>
      <p className="px-4 pt-3 text-[12px] text-mute sm:px-8">
        Kriteria: {MODES.find((m) => m.id === mode)?.desc}.{" "}
        {ilustrasi > 0 && <span className="text-faint">{ilustrasi} kaunter menggunakan carta ilustrasi kerana sejarah harga tidak dapat dimuat — keputusan mereka bukan isyarat sebenar.</span>}
      </p>
      <div className="overflow-x-auto px-4 pb-4 pt-2 scroll-thin sm:px-8">
        <table className="w-full min-w-[560px] text-left">
          <caption className="sr-only">Kaunter yang lulus pengimbas {mode}</caption>
          <thead>
            <tr className="num border-b border-hair text-[10px] uppercase tracking-wider text-faint">
              <th scope="col" className="py-2 font-normal">Kaunter</th>
              <th scope="col" className="py-2 text-right font-normal">Harga</th>
              <th scope="col" className="py-2 text-right font-normal">%</th>
              <th scope="col" className="py-2 text-right font-normal">RSI D / W</th>
              <th scope="col" className="py-2 text-right font-normal">Volum</th>
              <th scope="col" className="py-2 text-right font-normal">Syariah</th>
            </tr>
          </thead>
          <tbody>
            {hits.map((r) => {
              const q = market.quotes[r.inst.symbol];
              return (
                <tr key={r.inst.symbol} className="num border-b border-hair text-[13px] tabular-nums">
                  <th scope="row" className="py-2 font-bold text-ink">
                    {r.inst.short}
                    <span className="ml-1 text-[10px] font-normal text-faint">
                      {r.inst.market}
                      {r.source === "ilustrasi" ? " · ilustrasi" : ""}
                    </span>
                  </th>
                  <td className="py-2 text-right text-ink">{q ? price(q.price, r.inst.currency) : "—"}</td>
                  <td className="py-2 text-right">{q ? <Change value={q.changePct} /> : "—"}</td>
                  <td className="py-2 text-right text-ink">
                    {num(r.snap.rsi14, 0)} / {num(r.snap.rsiWeekly, 0)}
                  </td>
                  <td className={cx("py-2 text-right", (r.snap.volRatio ?? 0) >= 1.5 ? "text-up" : "text-ink")}>{r.snap.volRatio ? `${r.snap.volRatio.toFixed(1)}x` : "—"}</td>
                  <td className="py-2 text-right">
                    <ShariahTag status={r.inst.shariah} />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        {!hits.length && <p className="py-6 text-[13px] text-mute">{loading ? "Mengimbas…" : "Tiada kaunter lulus kriteria ini sekarang."}</p>}
      </div>
    </div>
  );
}

function AverageDown() {
  const [rows, setRows] = useState([
    { price: 1.2, units: 1000 },
    { price: 1.05, units: 1000 },
  ]);
  const [target, setTarget] = useState(1.1);
  const r = averagePosition(rows);

  return (
    <div className="border-b border-hair p-4 sm:p-6 md:border-b-0 md:border-r">
      <h3 className="display text-xl text-ink">Kalkulator Average Down / Pyramiding</h3>
      <p className="mt-1 text-[12px] text-mute">Gabungkan tranche untuk melihat harga purata baharu. Pyramiding = tambah ketika untung, bukan ketika rugi.</p>
      <div className="mt-4 space-y-2">
        {rows.map((row, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_auto] items-end gap-2">
            <Field label={`Harga #${i + 1}`} id={`avg-p-${i}`}>
              <NumInput id={`avg-p-${i}`} value={row.price} onChange={(v) => setRows((p) => p.map((x, j) => (j === i ? { ...x, price: v } : x)))} step="0.005" />
            </Field>
            <Field label="Unit" id={`avg-u-${i}`}>
              <NumInput id={`avg-u-${i}`} value={row.units} onChange={(v) => setRows((p) => p.map((x, j) => (j === i ? { ...x, units: v } : x)))} step="100" />
            </Field>
            <button
              type="button"
              onClick={() => setRows((p) => p.filter((_, j) => j !== i))}
              disabled={rows.length <= 1}
              aria-label={`Padam tranche ${i + 1}`}
              className="grid h-10 w-10 cursor-pointer place-items-center rounded-[2px] border border-line text-faint hover:text-down disabled:cursor-not-allowed disabled:opacity-30"
            >
              <Trash2 aria-hidden className="h-4 w-4" />
            </button>
          </div>
        ))}
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <Btn variant="ghost" onClick={() => setRows((p) => [...p, { price: NaN, units: NaN }])}>
          <Plus aria-hidden className="h-4 w-4" /> Tranche
        </Btn>
        <div className="w-32">
          <Field label="Harga semasa" id="avg-now">
            <NumInput id="avg-now" value={target} onChange={setTarget} step="0.005" />
          </Field>
        </div>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-x-4">
        <Stat big label="Harga Purata" value={r.avg ? r.avg.toFixed(4) : "—"} tone="crimson" />
        <Stat big label="Jumlah Unit" value={num(r.units)} />
        <Stat label="Jumlah Kos (kasar)" value={money(r.cost, "MYR")} />
        <Stat
          label="P&L kasar @ harga semasa"
          value={r.units && target > 0 ? `${money((target - r.avg) * r.units, "MYR")} (${pct(((target - r.avg) / r.avg) * 100)})` : "—"}
          tone={target >= r.avg ? "up" : "down"}
        />
      </div>
      <p className="mt-3 text-[11px] text-faint">Amaran: average down tanpa pelan pembatalan meningkatkan risiko. Kira semula saiz supaya jumlah risiko kekal ≤ 2% modal.</p>
    </div>
  );
}

function Compounding() {
  const [start, setStart] = useState(10000);
  const [monthly, setMonthly] = useState(2);
  const [months, setMonths] = useState(24);
  const [add, setAdd] = useState(500);
  const rows = useMemo(() => (start >= 0 && months > 0 && months <= 600 ? compound(start, monthly || 0, Math.floor(months), add || 0) : []), [start, monthly, months, add]);
  const last = rows[rows.length - 1];
  const max = Math.max(...rows.map((r) => r.balance), 1);

  return (
    <div className="p-4 sm:p-6">
      <h3 className="display text-xl text-ink">Kalkulator Compounding Portfolio</h3>
      <p className="mt-1 text-[12px] text-mute">Unjuran pertumbuhan dengan pulangan bulanan tetap. Pulangan pasaran sebenar tidak tetap.</p>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Field label="Modal Awal RM" id="cp-start">
          <NumInput id="cp-start" value={start} onChange={setStart} />
        </Field>
        <Field label="Pulangan / bulan %" id="cp-ret">
          <NumInput id="cp-ret" value={monthly} onChange={setMonthly} step="0.1" />
        </Field>
        <Field label="Tempoh (bulan)" id="cp-m">
          <NumInput id="cp-m" value={months} onChange={setMonths} step="1" />
        </Field>
        <Field label="Tambahan / bulan RM" id="cp-add">
          <NumInput id="cp-add" value={add} onChange={setAdd} />
        </Field>
      </div>
      {last && (
        <>
          <svg viewBox="0 0 300 90" className="mt-4 block h-auto w-full" role="img" aria-label={`Unjuran baki bulanan hingga ${money(last.balance)}`}>
            {rows.map((r, i) => {
              const w = 300 / rows.length;
              const h = (r.balance / max) * 86;
              const hc = (r.contributed / max) * 86;
              return (
                <g key={r.month}>
                  <rect x={i * w + 0.5} width={Math.max(1, w - 1)} y={90 - h} height={h} fill="#e0574a" />
                  <rect x={i * w + 0.5} width={Math.max(1, w - 1)} y={90 - hc} height={hc} fill="var(--line)" />
                </g>
              );
            })}
          </svg>
          <p className="num mt-1 flex gap-4 text-[10px] uppercase text-mute">
            <span>
              <span className="mr-1 inline-block h-2 w-2 bg-line" aria-hidden />
              Modal disumbang
            </span>
            <span>
              <span className="mr-1 inline-block h-2 w-2 bg-crimson" aria-hidden />
              Pertumbuhan
            </span>
          </p>
          <div className="mt-3 grid grid-cols-2 gap-x-4">
            <Stat big label="Baki Akhir" value={money(last.balance)} tone="crimson" />
            <Stat big label="Pertumbuhan" value={money(last.gain)} tone="up" />
            <Stat label="Jumlah Disumbang" value={money(last.contributed)} />
            <Stat label="Gandaan" value={`${(last.balance / Math.max(1, last.contributed)).toFixed(2)}x`} />
          </div>
        </>
      )}
    </div>
  );
}

function stateLabel(s: FeedState | undefined): { text: string; live: boolean } {
  switch (s) {
    case "live":
      return { text: "● LIVE", live: true };
    case "partial":
      return { text: "● SEPARA", live: true };
    case "no-key":
      return { text: "● TIADA KUNCI", live: false };
    default:
      return { text: "● AUTO-FALLBACK", live: false };
  }
}

function Diagnostics() {
  const { market } = useApp();
  const now = useNow();
  const f = market.feeds;
  const anyLive = (f?.liveCount ?? 0) > 0;
  const fin = stateLabel(f?.finnhub);
  const yah = stateLabel(f?.yahoo);
  const bursa = now ? bursaSession(now) : null;
  const us = now ? usSession(now) : null;

  const counts = useMemo(() => {
    const c = { finnhub: 0, ws: 0, yahoo: 0, snapshot: 0, rujukan: 0 };
    for (const q of Object.values(market.quotes)) {
      if (q.source === "finnhub") c.finnhub++;
      else if (q.source === "finnhub-ws") c.ws++;
      else if (q.source === "yahoo") c.yahoo++;
      else if (q.source === "snapshot") c.snapshot++;
      else c.rujukan++;
    }
    return c;
  }, [market.quotes]);

  const wsText: Record<typeof market.ws, string> = {
    "tiada-kunci": "Tiada NEXT_PUBLIC_FINNHUB_API_KEY",
    menyambung: "Menyambung…",
    langsung: `Langsung · ${num(market.wsTrades)} dagangan diterima`,
    terputus: "Terputus — cuba semula automatik",
  };

  return (
    <div className="flex flex-col">
      <div className="flex items-center justify-between border-b border-hair px-4 py-4 sm:px-6">
        <h3 className="display text-2xl text-ink">Status Data & Kualiti Suapan</h3>
        <span className={cx("num rounded-[2px] px-2 py-1 text-[11px] font-bold", anyLive || market.snapshotAt ? "bg-bull text-black" : "bg-crimson text-white")}>{anyLive ? "● LIVE" : market.snapshotAt ? "● SNAPSHOT SEBENAR" : "● AUTO-FALLBACK"}</span>
      </div>
      <dl className="divide-y divide-hair">
        {[
          ["Finnhub REST (US)", fin.text, fin.live, `${counts.finnhub} kaunter`],
          ["Finnhub WebSocket (US)", market.ws === "langsung" ? "● LIVE" : market.ws === "tiada-kunci" ? "● TIADA KUNCI" : "● " + market.ws.toUpperCase(), market.ws === "langsung", wsText[market.ws]],
          ["Bursa .KL · polling 15s", yah.text, yah.live, `${counts.yahoo} kaunter melalui Yahoo Finance`],
          ["Snapshot sebenar Yahoo", counts.snapshot ? `${counts.snapshot} kaunter` : "Tidak digunakan", true, market.snapshotAt ? `Harga tutup ditangkap ${snapTime(market.snapshotAt)}` : "Suapan langsung aktif"],
          ["Harga rujukan statik", counts.rujukan ? `${counts.rujukan} kaunter` : "Tiada", counts.rujukan === 0, "Dipaparkan dengan label RUJUKAN bila suapan gagal"],
        ].map(([k, v, live, sub]) => (
          <div key={k as string} className="px-4 py-3 sm:px-6">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-[13px] text-ink">{k}</dt>
              <dd className={cx("num text-[11px] font-bold", live ? "text-up" : "text-down")}>{v}</dd>
            </div>
            <dd className="num mt-0.5 text-[11px] text-faint">{sub}</dd>
          </div>
        ))}
        <div className="px-4 py-3 sm:px-6">
          <dt className="text-[13px] text-ink">Masa pelayan · Asia/Kuala_Lumpur (MYT)</dt>
          <dd className="num mt-1 text-[13px] tabular-nums text-ink">
            {market.serverTime ? `${mytDate(new Date(market.serverTime))} ${mytTime(new Date(market.serverTime))}` : market.pollError ? `Ralat: ${market.pollError}` : "Menunggu…"}
          </dd>
          <dd className="num text-[11px] text-faint">Tinjauan terakhir: {market.lastPoll ? mytTime(new Date(market.lastPoll)) : "—"}</dd>
        </div>
      </dl>

      <div className="grid grid-cols-2 border-y border-hair">
        {[
          ["Bursa Malaysia", bursa, "09:00–12:30 · 14:30–17:00 MYT"],
          ["US (NYSE/NASDAQ)", us, now ? usOpenMYT(now) : ""],
        ].map(([name, s, hours], i) => {
          const st = s as ReturnType<typeof bursaSession> | null;
          return (
            <div key={name as string} className={cx("p-4 sm:p-6", i === 0 && "border-r border-hair")}>
              <p className="num text-[10px] uppercase tracking-wider text-mute">{name as string}</p>
              <p className={cx("num mt-2 text-[12px] font-bold uppercase", st?.open ? "text-up" : "text-down")}>{st ? (st.open ? `● ${st.label}` : `● ${st.label}`) : "—"}</p>
              <p className="num mt-2 text-2xl font-bold tabular-nums text-ink">{st ? hms(st.secondsToNext) : "--:--:--"}</p>
              <p className="num text-[11px] text-mute">{st?.next}</p>
              <p className="num mt-2 text-[10px] text-faint">{hours as string}</p>
            </div>
          );
        })}
      </div>

      <div className="p-4 sm:p-6">
        <Btn variant="ghost" onClick={market.refresh}>
          <RefreshCw aria-hidden className="h-4 w-4" /> Tinjau sekarang
        </Btn>
        <h4 className="num mt-6 text-[11px] font-bold uppercase tracking-wider text-ink">Pendedahan</h4>
        <ul className="mt-2 space-y-2 text-[12px] leading-relaxed text-mute">
          <li>
            <b className="text-ink">Live:</b> harga Finnhub (REST/WebSocket) untuk kaunter US apabila kunci API dikonfigurasi.
          </li>
          <li>
            <b className="text-ink">Tertunda:</b> data Yahoo Finance untuk Bursa (.KL) dan US lain boleh tertunda sehingga ~15 minit dan dicache 15 saat di pelayan.
          </li>
          <li>
            <b className="text-ink">Rujukan:</b> jika semua suapan gagal, harga statik dipaparkan dengan label RUJUKAN — bukan harga pasaran.
          </li>
          <li>
            <b className="text-ink">Syariah:</b> status indikatif berdasarkan senarai SC Malaysia dan saringan AAOIFI (Zoya/Musaffa). Sahkan pada sumber rasmi.
          </li>
          <li>Kiraan sesi tidak mengambil kira cuti umum bursa. Kandungan ini untuk pendidikan, bukan nasihat pelaburan.</li>
        </ul>
      </div>
    </div>
  );
}
