"use client";

import { useMemo, useState, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { AlertTriangle, ExternalLink, Search, X } from "lucide-react";
import { useIpo } from "@/hooks/useIpo";
import {
  BOARD_INFO,
  day1Pop,
  day1Ret,
  fromPeak,
  ipoPe,
  median,
  netCash,
  primaryPct,
  retSinceIpo,
  rmShort,
  scorecard,
  summary,
  type Board,
  type IpoPayload,
  type IpoRow,
  type SectorStat,
  type Verdict,
} from "@/lib/ipo";
import { IPO_CHECKLIST, IPO_SOURCES, IPO_STEPS, IPO_TERMS, UPCOMING, UPCOMING_AS_OF } from "@/data/ipoUpcoming";
import { snapTime } from "@/utils/format";
import { SectionHead, cx } from "./ui";

const EASE = [0.22, 1, 0.36, 1] as const;
const day = (t: number) => new Date(t).toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kuala_Lumpur" });
const dIso = (iso: string) => new Date(iso + "T00:00:00+08:00").toLocaleDateString("ms-MY", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kuala_Lumpur" });
const rm = (x: number | null | undefined) => (x === null || x === undefined ? "—" : `RM${x < 1 ? x.toFixed(3) : x.toFixed(2)}`);
const pc = (x: number | null | undefined, dp = 1) => (x === null || x === undefined || !Number.isFinite(x) ? "—" : `${x > 0 ? "+" : ""}${x.toFixed(dp)}%`);
const tone = (x: number | null | undefined) => (x === null || x === undefined ? "text-mute" : x > 0 ? "text-up" : x < 0 ? "text-down" : "text-ink");
const BOARD_COLOR: Record<Board, string> = { Main: "#2f6fde", ACE: "#e8463a", LEAP: "#8e7cc3" };

type Sort = "baru" | "prestasi" | "hari1" | "skor" | "saiz";

export function IpoView() {
  const { data, loading } = useIpo();
  return (
    <section id="ipo" aria-labelledby="ipo-title" className="border-b border-hair">
      <SectionHead
        id="ipo-title"
        index="04"
        kicker="IPO Bursa Malaysia"
        title={
          <>
            Setiap IPO.
            <br />
            Dari A hingga Z.
          </>
        }
        aside={
          <div className="num max-w-[34ch] text-right">
            <p className="text-[10px] uppercase tracking-wider text-mute">Data terakhir</p>
            <p className="mt-1 text-[15px] font-bold text-ink">{data ? snapTime(data.capturedAt) : loading ? "Memuat…" : "—"}</p>
            <p className="mt-1 text-[11px] text-mute">{data ? `${data.rows.length} IPO sejak Jan 2024 · TradingView + Yahoo` : ""}</p>
            <p className="mt-2 text-[10px] uppercase tracking-wider text-faint">{data?.source === "live" ? "● Live" : "Snapshot data sebenar"}</p>
          </div>
        }
      />
      {!data ? (
        <p className="px-4 py-16 text-center text-sm text-mute sm:px-8">{loading ? "Memuat data IPO…" : "Data IPO tidak tersedia."}</p>
      ) : (
        <>
          <Stats data={data} />
          <Upcoming />
          <Explorer data={data} />
        </>
      )}
      <Guide />
    </section>
  );
}

/* ── 1. What the data says ─────────────────────────────────────────── */

function Stats({ data }: { data: IpoPayload }) {
  const s = useMemo(() => {
    const R = data.rows.filter((r) => r.offer && r.perf);
    const d1 = R.map((r) => day1Ret(r)!).filter((x) => x !== null);
    const now = R.map((r) => retSinceIpo(r)!);
    const hold = R.map((r) => (r.perf!.day1Close ? (r.price / r.perf!.day1Close - 1) * 100 : NaN)).filter(Number.isFinite);
    const by = (b: Board) => {
      const x = R.filter((r) => r.board === b).map((r) => retSinceIpo(r)!);
      return { n: x.length, med: median(x), up: x.length ? (x.filter((v) => v > 0).length / x.length) * 100 : null };
    };
    return {
      n: R.length,
      d1Up: (d1.filter((x) => x > 0).length / d1.length) * 100,
      d1Med: median(d1),
      nowUp: (now.filter((x) => x > 0).length / now.length) * 100,
      nowMed: median(now),
      peakMed: median(R.map((r) => fromPeak(r)!).filter(Number.isFinite)),
      holdLoss: (hold.filter((x) => x < 0).length / hold.length) * 100,
      main: by("Main"),
      ace: by("ACE"),
      R,
    };
  }, [data]);

  const tiles: [string, string, string, string?][] = [
    ["IPO dianalisis", String(s.n), "Bursa Malaysia, Jan 2024 – kini", "text-ink"],
    ["Naik hari pertama", `${s.d1Up.toFixed(0)}%`, `median tutupan hari 1: ${pc(s.d1Med)}`, "text-up"],
    ["Kini atas harga tawaran", `${s.nowUp.toFixed(0)}%`, `median sejak IPO: ${pc(s.nowMed)}`, s.nowUp >= 50 ? "text-up" : "text-down"],
    ["Median jatuh dari puncak", pc(s.peakMed, 0), "harga kini berbanding paras tertinggi selepas IPO", "text-down"],
  ];
  return (
    <div className="border-b border-hair">
      <div className="grid grid-cols-2 border-b border-hair lg:grid-cols-4">
        {tiles.map(([k, v, d, t], i) => (
          <motion.div
            key={k}
            initial={{ opacity: 0, y: 18 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: i * 0.08, ease: EASE }}
            className="border-b border-r border-hair px-4 py-6 last:border-r-0 sm:px-8 lg:border-b-0"
          >
            <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">{k}</p>
            <p className={cx("display mt-2 text-5xl tabular-nums", t)}>{v}</p>
            <p className="mt-2 text-[12px] text-mute">{d}</p>
          </motion.div>
        ))}
      </div>
      <div className="grid grid-cols-1 gap-8 px-4 py-8 sm:px-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div>
          <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">Hari pertama vs sekarang · setiap titik satu IPO</p>
          <Scatter rows={s.R} />
        </div>
        <div className="space-y-4">
          <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">Apa yang data beritahu</p>
          <Lesson n="01" title={`${s.d1Up.toFixed(0)}% IPO naik pada hari pertama`}>
            Harga tawaran lazimnya ditetapkan di bawah nilai pasaran (underpricing) supaya IPO laku. Itu sebabnya ramai berebut melanggan — dan kenapa undian sangat sukar dimenangi.
          </Lesson>
          <Lesson n="02" title={`Tetapi ${s.holdLoss.toFixed(0)}% rugi jika beli pada tutupan hari pertama`}>
            Membeli selepas lonjakan hari pertama dan memegangnya sehingga kini memberi kerugian bagi kebanyakan IPO. Ini selari dengan kajian Jay Ritter (AS) dan kajian Bursa: IPO cenderung berprestasi rendah dalam jangka panjang.
          </Lesson>
          <Lesson n="03" title="Pasaran Utama vs ACE">
            Pasaran Utama: median {pc(s.main.med)}, {s.main.up?.toFixed(0)}% atas harga tawaran ({s.main.n} IPO). Pasaran ACE: median {pc(s.ace.med)}, {s.ace.up?.toFixed(0)}% atas harga tawaran ({s.ace.n} IPO). Syarikat ACE lebih kecil dan berisiko — pilih dengan lebih ketat.
          </Lesson>
          <Lesson n="04" title="Fundamental membezakan pemenang">
            Gunakan kad skor A–Z di bawah: penilaian berbanding sektor, margin, ROE, hutang, aliran tunai dan berapa banyak wang IPO benar-benar masuk ke syarikat.
          </Lesson>
        </div>
      </div>
    </div>
  );
}

function Lesson({ n, title, children }: { n: string; title: string; children: ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0, x: 16 }} whileInView={{ opacity: 1, x: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, ease: EASE }} className="flex gap-3">
      <span className="num pt-0.5 text-[11px] text-crimson">{n}</span>
      <div>
        <p className="text-[14px] font-bold text-ink">{title}</p>
        <p className="mt-1 text-[13px] leading-relaxed text-mute">{children}</p>
      </div>
    </motion.div>
  );
}

function Scatter({ rows }: { rows: IpoRow[] }) {
  const [hover, setHover] = useState<IpoRow | null>(null);
  const W = 560, H = 340, L = 44, B = 30, T = 12, Rr = 12;
  const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));
  const X0 = -60, X1 = 200, Y0 = -100, Y1 = 300;
  const sx = (v: number) => L + ((clamp(v, X0, X1) - X0) / (X1 - X0)) * (W - L - Rr);
  const sy = (v: number) => T + (1 - (clamp(v, Y0, Y1) - Y0) / (Y1 - Y0)) * (H - T - B);
  const pts = rows.map((r) => ({ r, x: day1Ret(r), y: retSinceIpo(r) })).filter((p) => p.x !== null && p.y !== null) as { r: IpoRow; x: number; y: number }[];
  return (
    <div className="relative mt-3">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Carta serakan: pulangan hari pertama berbanding pulangan sejak IPO">
        <rect x={sx(0)} y={T} width={W - Rr - sx(0)} height={sy(0) - T} fill="var(--up)" opacity={0.05} />
        <rect x={L} y={sy(0)} width={W - L - Rr} height={H - B - sy(0)} fill="var(--down)" opacity={0.05} />
        {[-50, 0, 50, 100, 150, 200].map((v) => (
          <g key={`x${v}`}>
            <line x1={sx(v)} x2={sx(v)} y1={T} y2={H - B} stroke="var(--hair)" strokeWidth={v === 0 ? 1.5 : 1} />
            <text x={sx(v)} y={H - 10} textAnchor="middle" className="num" fontSize={10} fill="var(--mute)">{v}%</text>
          </g>
        ))}
        {[-100, 0, 100, 200, 300].map((v) => (
          <g key={`y${v}`}>
            <line x1={L} x2={W - Rr} y1={sy(v)} y2={sy(v)} stroke="var(--hair)" strokeWidth={v === 0 ? 1.5 : 1} />
            <text x={L - 6} y={sy(v) + 3} textAnchor="end" className="num" fontSize={10} fill="var(--mute)">{v}%</text>
          </g>
        ))}
        <text x={W - Rr} y={T + 12} textAnchor="end" fontSize={10} fill="var(--up)">di atas harga tawaran</text>
        <text x={W - Rr} y={H - B - 6} textAnchor="end" fontSize={10} fill="var(--down)">di bawah harga tawaran</text>
        {pts.map((p, i) => (
          <motion.circle
            key={p.r.tv}
            cx={sx(p.x)}
            cy={sy(p.y)}
            r={hover?.tv === p.r.tv ? 7 : 4.5}
            fill={BOARD_COLOR[p.r.board]}
            fillOpacity={0.75}
            stroke="var(--canvas)"
            strokeWidth={1}
            initial={{ opacity: 0, scale: 0 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.4, delay: Math.min(1.2, i * 0.006) }}
            onMouseEnter={() => setHover(p.r)}
            onMouseLeave={() => setHover(null)}
            style={{ cursor: "pointer" }}
          />
        ))}
      </svg>
      <div className="mt-1 flex flex-wrap items-center justify-between gap-2 text-[11px] text-mute">
        <span>
          Paksi X: tutupan hari pertama vs harga tawaran · Paksi Y: harga kini vs harga tawaran
        </span>
        <span className="flex gap-3">
          {(["Main", "ACE"] as Board[]).map((b) => (
            <span key={b} className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full" style={{ background: BOARD_COLOR[b] }} />
              {b === "Main" ? "Utama" : b}
            </span>
          ))}
        </span>
      </div>
      {hover && (
        <div className="glass pointer-events-none absolute left-14 top-4 rounded-xl px-3 py-2 text-[12px]">
          <p className="font-bold text-ink">{hover.ticker}</p>
          <p className="num text-mute">
            Hari 1 {pc(day1Ret(hover))} · Kini {pc(retSinceIpo(hover))}
          </p>
        </div>
      )}
    </div>
  );
}

/* ── 2. Upcoming ──────────────────────────────────────────────────── */

function Upcoming() {
  return (
    <div className="border-b border-hair px-4 py-8 sm:px-8">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="display text-3xl text-ink">IPO akan datang</p>
        <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">Dikumpul daripada prospektus & berita · setakat {dIso(UPCOMING_AS_OF)}</p>
      </div>
      <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
        {UPCOMING.map((u, i) => (
          <motion.article
            key={u.name}
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5, delay: i * 0.06, ease: EASE }}
            className="rounded-2xl border border-hair p-5"
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="num text-[10px] uppercase tracking-[0.2em]" style={{ color: BOARD_COLOR[u.board] }}>
                  Pasaran {u.board === "Main" ? "Utama" : u.board} · senarai {dIso(u.listing)}
                </p>
                <p className="mt-1 text-[17px] font-bold text-ink">{u.name}</p>
              </div>
              <p className="display shrink-0 text-3xl tabular-nums text-ink">{rm(u.offer)}</p>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-mute">{u.business}</p>
            <dl className="mt-3 grid grid-cols-[110px_minmax(0,1fr)] gap-x-3 gap-y-1.5 text-[12px]">
              {(
                [
                  ["Dana", u.raise],
                  ["Nilai pasaran", u.mcap],
                  ["P/E IPO", u.pe],
                  ["Tutup mohon", u.close],
                  ["Penasihat", u.adviser],
                  ["Guna dana", u.proceeds],
                ] as [string, string | null][]
              )
                .filter(([, v]) => v)
                .map(([k, v]) => (
                  <div key={k} className="contents">
                    <dt className="num text-[10px] uppercase tracking-wider text-faint">{k}</dt>
                    <dd className="text-ink">{v}</dd>
                  </div>
                ))}
            </dl>
            {u.note && <p className="mt-3 rounded-xl bg-[var(--glass-hair)] p-3 text-[12px] leading-relaxed text-ink">{u.note}</p>}
            <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
              {u.sources.map((s) => (
                <a key={s.url} href={s.url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-mute underline-offset-2 hover:text-ink hover:underline">
                  {s.label} <ExternalLink aria-hidden className="h-3 w-3" />
                </a>
              ))}
            </p>
          </motion.article>
        ))}
      </div>
    </div>
  );
}

/* ── 3. Explorer: list + A–Z detail ───────────────────────────────── */

function Explorer({ data }: { data: IpoPayload }) {
  const [q, setQ] = useState("");
  const [board, setBoard] = useState<"Semua" | Board>("Semua");
  const [shariah, setShariah] = useState(false);
  const [year, setYear] = useState<"Semua" | string>("Semua");
  const [sort, setSort] = useState<Sort>("baru");
  const [sel, setSel] = useState<string | null>(null);

  const scored = useMemo(() => new Map(data.rows.map((r) => [r.tv, scorecard(r, data.sectors[r.sector])])), [data]);
  const years = useMemo(() => [...new Set(data.rows.map((r) => new Date(r.listT).getFullYear().toString()))].sort().reverse(), [data]);
  const list = useMemo(() => {
    const k = q.trim().toLowerCase();
    const out = data.rows.filter(
      (r) =>
        (board === "Semua" || r.board === board) &&
        (!shariah || r.shariah) &&
        (year === "Semua" || new Date(r.listT).getFullYear().toString() === year) &&
        (!k || `${r.ticker} ${r.name} ${r.code} ${r.sector} ${r.industry}`.toLowerCase().includes(k)),
    );
    const val = (r: IpoRow): number =>
      sort === "baru" ? r.listT : sort === "prestasi" ? (retSinceIpo(r) ?? -999) : sort === "hari1" ? (day1Ret(r) ?? -999) : sort === "skor" ? (scored.get(r.tv)?.score ?? -1) : (r.dealAmount ?? 0);
    return out.sort((a, b) => val(b) - val(a));
  }, [data, q, board, shariah, year, sort, scored]);
  const cur = list.find((r) => r.tv === sel) ?? list[0] ?? null;

  return (
    <div className="border-b border-hair">
      <div className="sticky top-[56px] z-20 flex flex-wrap items-center gap-2 border-b border-hair bg-[var(--glass-strong)] px-4 py-3 backdrop-blur-md sm:px-8">
        <label className="glass flex min-h-[40px] min-w-[220px] flex-1 items-center gap-2 rounded-full px-4 sm:flex-none">
          <Search aria-hidden className="h-4 w-4 text-mute" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Cari IPO, kod, sektor…" aria-label="Cari IPO" className="w-full bg-transparent text-[13px] text-ink outline-none placeholder:text-faint" />
          {q && (
            <button type="button" onClick={() => setQ("")} aria-label="Kosongkan" className="cursor-pointer text-mute hover:text-ink">
              <X className="h-4 w-4" />
            </button>
          )}
        </label>
        <Seg value={board} set={setBoard} opts={["Semua", "Main", "ACE"]} label={(b) => (b === "Main" ? "Utama" : b)} />
        <Seg value={year} set={setYear} opts={["Semua", ...years]} />
        <button
          type="button"
          onClick={() => setShariah((v) => !v)}
          aria-pressed={shariah}
          className={cx("min-h-[40px] cursor-pointer rounded-full border px-4 text-[12px] font-bold transition-colors", shariah ? "border-up bg-up/10 text-up" : "border-line text-mute hover:text-ink")}
        >
          Patuh Syariah
        </button>
        <label className="ml-auto flex items-center gap-2 text-[12px] text-mute">
          Susun
          <select value={sort} onChange={(e) => setSort(e.target.value as Sort)} className="glass min-h-[40px] cursor-pointer rounded-full px-3 text-[12px] text-ink">
            <option value="baru">Terbaru</option>
            <option value="prestasi">Prestasi sejak IPO</option>
            <option value="hari1">Hari pertama</option>
            <option value="skor">Skor A–Z</option>
            <option value="saiz">Saiz dana</option>
          </select>
        </label>
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-[400px_minmax(0,1fr)]">
        <div className="border-b border-hair lg:border-b-0 lg:border-r">
          <p className="num border-b border-hair px-4 py-2 text-[10px] uppercase tracking-[0.2em] text-mute sm:px-6">{list.length} IPO</p>
          <ol className="max-h-[1100px] overflow-y-auto scroll-thin" aria-label="Senarai IPO">
            {list.map((r) => (
              <Row key={r.tv} r={r} score={scored.get(r.tv)!.grade} active={cur?.tv === r.tv} onClick={() => setSel(r.tv)} />
            ))}
          </ol>
        </div>
        <AnimatePresence mode="wait">
          {cur && (
            <motion.div key={cur.tv} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: 0.4, ease: EASE }}>
              <Detail r={cur} sec={data.sectors[cur.sector]} />
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function Seg<T extends string>({ value, set, opts, label }: { value: T; set: (v: T) => void; opts: T[]; label?: (v: T) => string }) {
  return (
    <div className="glass flex rounded-full p-1">
      {opts.map((o) => (
        <button
          key={o}
          type="button"
          onClick={() => set(o)}
          aria-pressed={value === o}
          className={cx("min-h-[32px] cursor-pointer rounded-full px-3 text-[12px] font-bold transition-colors", value === o ? "bg-ink text-canvas" : "text-mute hover:text-ink")}
        >
          {label ? label(o) : o}
        </button>
      ))}
    </div>
  );
}

const GRADE_TONE: Record<string, string> = { A: "bg-up text-white", B: "bg-up/70 text-white", C: "bg-amber-400 text-black", D: "bg-down/70 text-white", E: "bg-down text-white", "—": "bg-line text-mute" };

function Row({ r, score, active, onClick }: { r: IpoRow; score: string; active: boolean; onClick: () => void }) {
  const rs = retSinceIpo(r);
  return (
    <li className="border-b border-hair last:border-b-0">
      <button
        type="button"
        onClick={onClick}
        aria-current={active || undefined}
        className={cx("relative grid w-full cursor-pointer grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-4 py-3 text-left transition-colors sm:px-6", active ? "bg-[var(--glass-hair)]" : "hover:bg-[var(--glass-hair)]")}
      >
        {active && <motion.span layoutId="ipo-active" className="absolute inset-y-0 left-0 w-[3px] bg-crimson" />}
        <span className={cx("num flex h-8 w-8 items-center justify-center rounded-lg text-[13px] font-bold", GRADE_TONE[score])} title="Skor A–Z">
          {score}
        </span>
        <span className="min-w-0">
          <span className="flex items-baseline gap-2">
            <span className="num text-[14px] font-bold text-ink">{r.ticker}</span>
            <span className="num text-[10px] text-faint">{r.code}</span>
            <span className="num rounded-full px-1.5 text-[9px] font-bold uppercase text-white" style={{ background: BOARD_COLOR[r.board] }}>
              {r.board === "Main" ? "Utama" : r.board}
            </span>
            {r.shariah && <span className="num text-[9px] font-bold uppercase text-up">Syariah</span>}
          </span>
          <span className="block truncate text-[11px] text-mute">
            {day(r.listT)} · {r.sector}
          </span>
        </span>
        <span className="text-right">
          <span className="num block text-[13px] font-bold tabular-nums text-ink">{rm(r.price)}</span>
          <span className={cx("num block text-[11px] tabular-nums", tone(rs))}>{pc(rs)}</span>
        </span>
      </button>
    </li>
  );
}

/* ── A–Z detail ───────────────────────────────────────────────────── */

const VERDICT: Record<Verdict, { label: string; cls: string }> = {
  baik: { label: "Baik", cls: "bg-up/12 text-up border-up/40" },
  sederhana: { label: "Sederhana", cls: "bg-amber-400/15 text-amber-500 border-amber-400/40" },
  lemah: { label: "Lemah", cls: "bg-down/10 text-down border-down/40" },
  tiada: { label: "Tiada data", cls: "text-faint border-line" },
};

function Detail({ r, sec }: { r: IpoRow; sec: SectorStat | undefined }) {
  const sc = scorecard(r, sec);
  const f = r.fund;
  const pp = primaryPct(r);
  const pe0 = ipoPe(r);
  const tvUrl = `https://www.tradingview.com/symbols/${r.tv.replace(":", "-")}/`;
  return (
    <div className="divide-y divide-hair">
      {/* header */}
      <div className="px-4 py-6 sm:px-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">
              {r.code} · Pasaran {r.board === "Main" ? "Utama" : r.board} · disenaraikan {day(r.listT)}
            </p>
            <h3 className="display mt-1 text-4xl text-ink">{r.ticker}</h3>
            <p className="text-[14px] text-mute">{r.name}</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="text-right">
              <p className="num text-[10px] uppercase tracking-wider text-mute">Skor A–Z</p>
              <p className="num text-[13px] text-mute">{sc.score === null ? "data belum cukup" : `${sc.score}/100`}</p>
            </div>
            <span className={cx("display flex h-16 w-16 items-center justify-center rounded-2xl text-4xl", GRADE_TONE[sc.grade])}>{sc.grade}</span>
          </div>
        </div>
        <ul className="mt-4 space-y-1.5">
          {summary(r, sec).map((s) => (
            <li key={s} className="flex gap-2 text-[13px] leading-relaxed text-ink">
              <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-crimson" />
              {s}
            </li>
          ))}
        </ul>
      </div>

      <Sec letter="A" title="Profil syarikat">
        <KV long k="Sektor · industri" v={`${r.sector} · ${r.industry}`} />
        <KV long k="Pasaran" v={BOARD_INFO[r.board]} />
        <KV k="Status Syariah" v={r.shariah ? "Patuh Syariah (SC)" : r.shariah === false ? "Tidak patuh Syariah" : "Belum dinilai"} cls={r.shariah ? "text-up" : r.shariah === false ? "text-down" : undefined} />
        <KV k="Pekerja" v={f.employees ? f.employees.toLocaleString("ms-MY") : "—"} />
        <KV k="Nilai pasaran kini" v={rmShort(r.mcap)} />
      </Sec>

      <Sec letter="B" title="Struktur tawaran IPO">
        <KV k="Harga tawaran" v={`${rm(r.offer)}${r.offerDerived ? " (dikira: dana ÷ saham ditawar)" : ""}`} />
        <KV k="Dana dikumpul" v={rmShort(r.dealAmount)} />
        <KV k="Saham ditawarkan" v={r.offered ? `${(r.offered / 1e6).toFixed(1)} juta` : "—"} />
        <KV k="Nilai pasaran pada IPO" v={rmShort(r.ipoMcap)} />
        {pp !== null && (
          <div className="col-span-full mt-1">
            <div className="flex h-3 overflow-hidden rounded-full">
              <motion.span className="bg-up" initial={{ width: 0 }} whileInView={{ width: `${pp}%` }} viewport={{ once: true }} transition={{ duration: 0.9, ease: EASE }} />
              <span className="flex-1 bg-amber-400" />
            </div>
            <div className="mt-1 flex justify-between text-[11px]">
              <span className="text-up">Saham baharu (wang ke syarikat) {pp.toFixed(0)}%</span>
              <span className="text-amber-500">Saham lama dijual pemilik {(100 - pp).toFixed(0)}%</span>
            </div>
          </div>
        )}
      </Sec>

      <Sec letter="C" title="Penilaian berbanding sektor">
        <Compare k="P/E pada harga tawaran" v={pe0} s={sec?.pe ?? null} fmt={(x) => `${x.toFixed(1)}×`} lowGood />
        <Compare k="P/E kini" v={f.pe} s={sec?.pe ?? null} fmt={(x) => `${x.toFixed(1)}×`} lowGood />
        <Compare k="P/B (harga ÷ nilai buku)" v={f.pb} s={sec?.pb ?? null} fmt={(x) => `${x.toFixed(2)}×`} lowGood />
        <KV k="P/S (harga ÷ jualan)" v={f.ps !== null ? `${f.ps.toFixed(2)}×` : "—"} />
        <p className="col-span-full text-[11px] text-faint">Median sektor {r.sector} dikira daripada {sec?.n ?? 0} syarikat Bursa yang untung.</p>
      </Sec>

      <Sec letter="D" title="Keuntungan">
        <KV k="Hasil (jualan)" v={rmShort(f.revenue)} />
        <KV k="Untung bersih" v={rmShort(f.netIncome)} cls={f.netIncome !== null && f.netIncome < 0 ? "text-down" : undefined} />
        <Compare k="Margin kasar" v={f.grossMargin} s={null} fmt={(x) => `${x.toFixed(1)}%`} />
        <Compare k="Margin bersih" v={f.netMargin} s={sec?.netMargin ?? null} fmt={(x) => `${x.toFixed(1)}%`} />
        <Compare k="ROE" v={f.roe} s={sec?.roe ?? null} fmt={(x) => `${x.toFixed(1)}%`} />
        <KV k="ROA" v={f.roa !== null ? `${f.roa.toFixed(1)}%` : "—"} />
      </Sec>

      <Sec letter="E" title="Pertumbuhan">
        <KV k="Hasil (tahun ke tahun)" v={pc(f.revGrowth)} cls={tone(f.revGrowth)} />
        <KV k="Untung bersih (tahun ke tahun)" v={pc(f.niGrowth)} cls={tone(f.niGrowth)} />
        <p className="col-span-full text-[11px] text-faint">Untuk IPO yang sangat baharu, pertumbuhan hanya boleh dinilai selepas laporan tahunan pertama sebagai syarikat tersenarai.</p>
      </Sec>

      <Sec letter="F" title="Kunci kira-kira">
        <KV k="Tunai & pelaburan jangka pendek" v={rmShort(f.cash)} />
        <KV k="Jumlah hutang" v={rmShort(f.debt)} />
        <KV k="Tunai bersih" v={rmShort(netCash(r))} cls={tone(netCash(r))} />
        <KV k="Hutang ÷ ekuiti" v={f.de !== null ? `${f.de.toFixed(2)}×` : "—"} />
        <KV k="Nisbah semasa" v={f.current !== null ? `${f.current.toFixed(2)}×` : "—"} />
        <KV k="Ekuiti · aset" v={`${rmShort(f.equity)} · ${rmShort(f.assets)}`} />
      </Sec>

      <Sec letter="G" title="Aliran tunai & dividen">
        <KV k="Aliran tunai bebas" v={rmShort(f.fcf)} cls={tone(f.fcf)} />
        <KV k="Hasil dividen" v={f.divYield ? `${f.divYield.toFixed(2)}%` : "Tiada / belum"} />
      </Sec>

      <Sec letter="H" title="Prestasi pasaran sejak IPO">
        {r.perf ? (
          <>
            <div className="col-span-full">
              <PriceChart r={r} />
            </div>
            <KV k="Buka hari pertama" v={`${rm(r.perf.day1Open)} (${pc(day1Pop(r))})`} />
            <KV k="Tutup hari pertama" v={`${rm(r.perf.day1Close)} (${pc(day1Ret(r))})`} cls={tone(day1Ret(r))} />
            <KV k="Selepas 1 · 3 · 6 bulan" v={`${pc(r.perf.ret1m)} · ${pc(r.perf.ret3m)} · ${pc(r.perf.ret6m)}`} />
            <KV k="Tertinggi selepas IPO" v={`${rm(r.perf.peak)} · ${r.perf.peakT ? day(r.perf.peakT) : ""}`} />
            <KV k="Terendah selepas IPO" v={`${rm(r.perf.trough)} · ${r.perf.troughT ? day(r.perf.troughT) : ""}`} />
            <KV k="Hari tutup ≥ harga tawaran" v={r.perf.aboveOfferPct !== null ? `${r.perf.aboveOfferPct.toFixed(0)}% daripada ${r.perf.sessions} sesi` : "—"} />
          </>
        ) : (
          <p className="col-span-full text-[13px] text-mute">Harga harian Yahoo tidak tersedia untuk kaunter ini.</p>
        )}
      </Sec>

      <Sec letter="I" title="Kecairan & apungan">
        <KV k="Nilai dagangan harian" v={rmShort(r.valueTraded)} />
        <KV k="Saham bebas apungan" v={r.float !== null ? `${r.float.toFixed(0)}%` : "—"} />
        <KV k="Jumlah saham" v={r.shares ? `${(r.shares / 1e6).toFixed(0)} juta` : "—"} />
      </Sec>

      <Sec letter="J" title="Kad skor A–Z">
        <ul className="col-span-full divide-y divide-hair rounded-2xl border border-hair">
          {sc.items.map((it) => (
            <li key={it.key} className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-4 gap-y-1 px-4 py-3">
              <p className="text-[13px] font-bold text-ink">{it.label}</p>
              <span className={cx("num row-span-2 self-center rounded-full border px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider", VERDICT[it.verdict].cls)}>{VERDICT[it.verdict].label}</span>
              <p className="text-[12px] leading-relaxed text-mute">
                <span className="num font-bold text-ink">{it.value}</span> — {it.why}
              </p>
            </li>
          ))}
        </ul>
      </Sec>

      <Sec letter="K" title="Semak sendiri dalam prospektus">
        <ol className="col-span-full list-decimal space-y-1.5 pl-5 text-[13px] leading-relaxed text-ink marker:text-crimson">
          {IPO_CHECKLIST.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ol>
        <p className="col-span-full flex flex-wrap gap-x-4 gap-y-1 text-[12px]">
          <A href={tvUrl}>TradingView</A>
          {r.yahoo && <A href={`https://finance.yahoo.com/quote/${r.yahoo}`}>Yahoo Finance</A>}
          <A href={`https://www.bursamalaysia.com/market_information/announcements/company_announcement?company=${r.code}`}>Pengumuman Bursa</A>
          <A href="https://www.sc.com.my/resources/prospectuses">Prospektus (SC)</A>
        </p>
      </Sec>
    </div>
  );
}

function A({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-mute underline-offset-2 hover:text-ink hover:underline">
      {children} <ExternalLink aria-hidden className="h-3 w-3" />
    </a>
  );
}

function Sec({ letter, title, children }: { letter: string; title: string; children: ReactNode }) {
  return (
    <motion.section initial={{ opacity: 0, y: 14 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: "-40px" }} transition={{ duration: 0.45, ease: EASE }} className="px-4 py-5 sm:px-8">
      <h4 className="flex items-baseline gap-3">
        <span className="display text-3xl text-crimson">{letter}</span>
        <span className="num text-[11px] uppercase tracking-[0.2em] text-ink">{title}</span>
      </h4>
      <div className="mt-3 grid grid-cols-1 gap-x-8 gap-y-2 sm:grid-cols-2">{children}</div>
    </motion.section>
  );
}

function KV({ k, v, cls, long }: { k: string; v: ReactNode; cls?: string; long?: boolean }) {
  if (long)
    return (
      <div className={cx("border-b border-dashed border-hair pb-1.5", "sm:col-span-2")}>
        <span className="text-[12px] text-mute">{k}</span>
        <p className={cx("mt-0.5 text-[13px] text-ink", cls)}>{v}</p>
      </div>
    );
  return (
    <div className="flex items-baseline justify-between gap-3 border-b border-dashed border-hair pb-1.5">
      <span className="shrink-0 text-[12px] text-mute">{k}</span>
      <span className={cx("num text-right text-[13px] font-bold tabular-nums text-ink", cls)}>{v}</span>
    </div>
  );
}

/** Value vs sector median with a mini bar. */
function Compare({ k, v, s, fmt, lowGood }: { k: string; v: number | null; s: number | null; fmt: (x: number) => string; lowGood?: boolean }) {
  const better = v !== null && s !== null ? (lowGood ? v <= s : v >= s) : null;
  const max = Math.max(Math.abs(v ?? 0), Math.abs(s ?? 0), 1e-9);
  return (
    <div className="border-b border-dashed border-hair pb-1.5">
      <div className="flex items-baseline justify-between gap-3">
        <span className="text-[12px] text-mute">{k}</span>
        <span className={cx("num text-[13px] font-bold tabular-nums", better === null ? "text-ink" : better ? "text-up" : "text-down")}>
          {v === null ? "—" : fmt(v)}
          {s !== null && <span className="ml-1 text-[10px] font-normal text-faint">sektor {fmt(s)}</span>}
        </span>
      </div>
      {v !== null && s !== null && (
        <div className="mt-1 space-y-0.5">
          <motion.div className={cx("h-1 rounded-full", better ? "bg-up" : "bg-down")} initial={{ width: 0 }} whileInView={{ width: `${(Math.abs(v) / max) * 100}%` }} viewport={{ once: true }} transition={{ duration: 0.8, ease: EASE }} />
          <div className="h-1 rounded-full bg-line" style={{ width: `${(Math.abs(s) / max) * 100}%` }} />
        </div>
      )}
    </div>
  );
}

function PriceChart({ r }: { r: IpoRow }) {
  const c = r.perf!.closes;
  const [hi, setHi] = useState<number | null>(null);
  const W = 640, H = 220, L = 8, R = 56, T = 10, B = 22;
  const ys = [...c.map((x) => x[1]), r.offer ?? c[0][1], r.perf!.peak ?? 0].filter((x) => x > 0);
  const lo = Math.min(...ys) * 0.95, top = Math.max(...ys) * 1.03;
  const sx = (i: number) => L + (i / Math.max(1, c.length - 1)) * (W - L - R);
  const sy = (p: number) => T + (1 - (p - lo) / (top - lo)) * (H - T - B);
  const path = c.map((x, i) => `${i ? "L" : "M"}${sx(i).toFixed(1)},${sy(x[1]).toFixed(1)}`).join("");
  const up = !r.offer || c[c.length - 1][1] >= r.offer;
  const h = hi !== null ? c[hi] : null;
  return (
    <div className="relative">
      <svg
        viewBox={`0 0 ${W} ${H}`}
        className="w-full"
        role="img"
        aria-label={`Harga ${r.ticker} sejak IPO berbanding harga tawaran`}
        onMouseLeave={() => setHi(null)}
        onMouseMove={(e) => {
          const b = (e.currentTarget as SVGSVGElement).getBoundingClientRect();
          const x = ((e.clientX - b.left) / b.width) * W;
          setHi(Math.max(0, Math.min(c.length - 1, Math.round(((x - L) / (W - L - R)) * (c.length - 1)))));
        }}
      >
        <defs>
          <linearGradient id={`g-${r.code}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor={up ? "var(--up)" : "var(--down)"} stopOpacity="0.25" />
            <stop offset="1" stopColor={up ? "var(--up)" : "var(--down)"} stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={`${path}L${sx(c.length - 1)},${H - B}L${sx(0)},${H - B}Z`} fill={`url(#g-${r.code})`} />
        <motion.path d={path} fill="none" stroke={up ? "var(--up)" : "var(--down)"} strokeWidth={2} initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 1.1, ease: EASE }} />
        {r.offer && (
          <g>
            <line x1={L} x2={W - R} y1={sy(r.offer)} y2={sy(r.offer)} stroke="var(--ink)" strokeDasharray="5 4" strokeWidth={1.2} />
            <rect x={W - R + 2} y={sy(r.offer) - 9} width={R - 4} height={18} rx={4} fill="var(--ink)" />
            <text x={W - R / 2} y={sy(r.offer) + 4} textAnchor="middle" fontSize={10} className="num" fill="var(--canvas)">
              {r.offer.toFixed(3)}
            </text>
            <text x={L + 4} y={sy(r.offer) - 5} fontSize={10} fill="var(--mute)">harga tawaran</text>
          </g>
        )}
        <text x={L} y={H - 6} fontSize={10} className="num" fill="var(--mute)">{day(c[0][0])}</text>
        <text x={W - R} y={H - 6} fontSize={10} textAnchor="end" className="num" fill="var(--mute)">{day(c[c.length - 1][0])}</text>
        {h && hi !== null && (
          <g>
            <line x1={sx(hi)} x2={sx(hi)} y1={T} y2={H - B} stroke="var(--mute)" strokeWidth={1} />
            <circle cx={sx(hi)} cy={sy(h[1])} r={4} fill="var(--ink)" />
          </g>
        )}
      </svg>
      {h && (
        <div className="glass pointer-events-none absolute left-3 top-2 rounded-lg px-2.5 py-1 text-[11px]">
          <span className="num text-mute">{day(h[0])}</span> <span className="num font-bold text-ink">{rm(h[1])}</span>{" "}
          {r.offer && <span className={cx("num", tone(h[1] - r.offer))}>{pc((h[1] / r.offer - 1) * 100)}</span>}
        </div>
      )}
    </div>
  );
}

/* ── 4. IPO school ────────────────────────────────────────────────── */

function Guide() {
  return (
    <div className="px-4 py-10 sm:px-8">
      <p className="num text-[10px] uppercase tracking-[0.2em] text-crimson">Sekolah IPO</p>
      <p className="display mt-1 text-4xl text-ink">Bagaimana IPO berfungsi</p>
      <ol className="relative mt-8 grid grid-cols-1 gap-6 md:grid-cols-7 md:gap-3">
        <span aria-hidden className="absolute left-[11px] top-0 hidden h-full w-px bg-hair md:left-0 md:top-[11px] md:block md:h-px md:w-full" />
        {IPO_STEPS.map((s, i) => (
          <motion.li key={s.t} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} transition={{ duration: 0.5, delay: i * 0.07, ease: EASE }} className="relative pl-9 md:pl-0">
            <span className="num absolute left-0 top-0 flex h-6 w-6 items-center justify-center rounded-full bg-crimson text-[11px] font-bold text-white md:relative">{i + 1}</span>
            <p className="mt-0 text-[14px] font-bold text-ink md:mt-3">{s.t}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-mute">{s.d}</p>
          </motion.li>
        ))}
      </ol>
      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
        <div>
          <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">Istilah IPO</p>
          <dl className="mt-3 divide-y divide-hair rounded-2xl border border-hair">
            {IPO_TERMS.map((t) => (
              <div key={t.t} className="px-4 py-3">
                <dt className="text-[13px] font-bold text-ink">{t.t}</dt>
                <dd className="mt-0.5 text-[12px] leading-relaxed text-mute">{t.d}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div>
          <p className="num text-[10px] uppercase tracking-[0.2em] text-mute">Kajian & rujukan</p>
          <ul className="mt-3 space-y-2">
            {IPO_SOURCES.map((s) => (
              <li key={s.url}>
                <a href={s.url} target="_blank" rel="noopener noreferrer" className="group flex items-start gap-2 rounded-xl border border-hair p-3 text-[13px] text-ink transition-colors hover:border-ink">
                  <ExternalLink aria-hidden className="mt-0.5 h-3.5 w-3.5 shrink-0 text-mute group-hover:text-ink" />
                  {s.label}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex gap-2 rounded-xl border border-down/40 bg-down/5 p-3 text-[12px] leading-relaxed text-down">
            <AlertTriangle aria-hidden className="mt-0.5 h-4 w-4 shrink-0" />
            Pendidikan sahaja — bukan cadangan melanggan atau membeli. Skor A–Z ialah peraturan mudah berdasarkan data awam; ia tidak menggantikan membaca prospektus penuh. Data TradingView untuk IPO
            sangat baharu mungkin belum lengkap.
          </p>
        </div>
      </div>
    </div>
  );
}
