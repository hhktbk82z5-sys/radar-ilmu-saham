"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Globe2 } from "lucide-react";
import { cx } from "./ui";

/* ── Jenis data (dijana oleh scripts/lessonExamples.mjs) ───────── */
type Bar = [number, number, number, number, number, number];
type Line = { name: string; color: string; data: (number | null)[]; step?: boolean };
type HL = { p: number; label?: string; color: string; i0?: number; i1?: number; dash?: boolean };
type Zone = { i0: number; i1: number; top: number; bot: number; color: string; label?: string };
type Seg = { pts: [number, number][]; color: string; w?: number; dash?: string; label?: string };
type Mark = { i: number; p: number; text: string; color: string; pos: "a" | "b"; tip?: string };
type Table = { cols: string[]; rows: (string | number)[][] };
export interface ChartEx {
  kind: "chart";
  code: string;
  name: string;
  tf: string;
  range: string;
  bars: Bar[];
  style?: "line";
  lines: Line[];
  hl: HL[];
  zones: Zone[];
  segs: Seg[];
  marks: Mark[];
  vlines: { i: number; label: string }[];
  vol?: { avg?: (number | null)[] };
  pane?: { title: string; min?: number; max?: number; lines: Line[]; hist?: (number | null)[]; hl?: HL[]; segs?: Seg[] };
  title: string;
  steps: string[];
  table?: Table;
}
interface TableEx {
  kind: "table";
  title: string;
  table: Table;
  steps: string[];
}
interface FunnelEx {
  kind: "funnel";
  title: string;
  funnel: [string, number][];
  names: string[];
  steps: string[];
}
type Example = ChartEx | TableEx | FunnelEx;
interface Payload {
  capturedAt: string;
  source: string;
  ex: Record<string, Example>;
}

let cache: Payload | null = null;
let pending: Promise<Payload> | null = null;
function useExamples() {
  const [d, setD] = useState<Payload | null>(cache);
  useEffect(() => {
    if (cache) return;
    pending ??= import("@/data/snapshot/lesson-examples.json").then((m) => (cache = m.default as unknown as Payload));
    let live = true;
    pending.then((p) => live && setD(p));
    return () => {
      live = false;
    };
  }, []);
  return d;
}

const COL: Record<string, string> = {
  up: "var(--up)",
  down: "var(--down)",
  red: "#E62E2D",
  amber: "#f59e0b",
  blue: "#38bdf8",
  violet: "#a78bfa",
  ink: "var(--ink)",
  mute: "var(--mute)",
};
const col = (c: string) => COL[c] ?? c;
const fp = (p: number) => (p < 1 ? p.toFixed(3) : p.toFixed(2));
const BL = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
const myt = (t: number) => new Date((t + 8 * 3600) * 1000);
const fDate = (t: number, y = false) => {
  const d = myt(t);
  return `${d.getUTCDate()} ${BL[d.getUTCMonth()]}${y ? ` ${d.getUTCFullYear()}` : ""}`;
};
const fTime = (t: number) => {
  const d = myt(t);
  return `${d.getUTCHours()}:${String(d.getUTCMinutes()).padStart(2, "0")}`;
};
const fVol = (v: number) => (v >= 1e6 ? `${(v / 1e6).toFixed(2)}j` : v >= 1e3 ? `${(v / 1e3).toFixed(0)}k` : `${v}`);
const MONO = "var(--font-mono)";

/* ── Carta ─────────────────────────────────────────────────────── */
function RealChart({ ex }: { ex: ChartEx }) {
  const { bars } = ex;
  const n = bars.length;
  const intraday = ex.tf.includes("minit");
  const W = 760,
    L = 6,
    PR = 58;
  const mainH = 270,
    volH = ex.vol ? 60 : 0,
    paneH = ex.pane ? 112 : 0,
    gap = 10,
    axisH = 18;
  const yMain0 = 14;
  const yVol0 = yMain0 + mainH + gap;
  const yPane0 = yVol0 + (volH ? volH + gap : 0);
  const H = yPane0 + (paneH ? paneH + gap : 0) + axisH;
  const cw = (W - L - PR) / n;
  const x = (i: number) => L + (i + 0.5) * cw;

  const [lo, hi] = useMemo(() => {
    let a = Infinity,
      b = -Infinity;
    const add = (v: number | null | undefined) => {
      if (v == null || !Number.isFinite(v)) return;
      a = Math.min(a, v);
      b = Math.max(b, v);
    };
    bars.forEach((k) => (add(k[2]), add(k[3])));
    const span = b - a;
    const near = (v: number) => v >= a - span * 0.6 && v <= b + span * 0.6;
    ex.lines.forEach((l) => l.data.forEach((v) => v != null && near(v) && add(v)));
    ex.hl.forEach((h) => near(h.p) && add(h.p));
    ex.zones.forEach((z) => (near(z.top) && add(z.top), near(z.bot) && add(z.bot)));
    ex.segs.forEach((s) => s.pts.forEach(([, p]) => near(p) && add(p)));
    const pad = (b - a) * 0.08;
    return [a - pad, b + pad];
  }, [bars, ex]);
  const y = (p: number) => yMain0 + ((hi - p) / (hi - lo)) * mainH;
  const clampY = (p: number) => Math.max(yMain0 - 4, Math.min(yMain0 + mainH + 4, y(p)));

  const vMax = ex.vol ? Math.max(...bars.map((b) => b[5])) || 1 : 1;
  const yv = (v: number) => yVol0 + volH - (v / vMax) * volH;

  const pane = ex.pane;
  const [pMin, pMax] = useMemo(() => {
    if (!pane) return [0, 1];
    if (pane.min != null && pane.max != null) return [pane.min, pane.max];
    const vals = [...pane.lines.flatMap((l) => l.data), ...(pane.hist ?? [])].filter((v): v is number => v != null);
    const a = Math.min(...vals, 0),
      b = Math.max(...vals, 0),
      pad = (b - a) * 0.1 || 1;
    return [a - pad, b + pad];
  }, [pane]);
  const yp = (v: number) => yPane0 + ((pMax - v) / (pMax - pMin)) * paneH;

  const path = (data: (number | null)[], fy: (v: number) => number, step?: boolean) => {
    let d = "",
      pen = false;
    data.forEach((v, i) => {
      if (v == null) {
        pen = false;
        return;
      }
      if (!pen) d += `M${x(i)},${fy(v)}`;
      else if (step) d += `H${x(i)}V${fy(v)}`;
      else d += `L${x(i)},${fy(v)}`;
      pen = true;
    });
    return d;
  };

  const ticks = useMemo(() => {
    const out: number[] = [];
    const step = (hi - lo) / 5;
    const mag = 10 ** Math.floor(Math.log10(step));
    const nice = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((m) => m >= step) ?? step;
    for (let v = Math.ceil(lo / nice) * nice; v <= hi; v += nice) out.push(v);
    return out;
  }, [lo, hi]);
  const tIdx = useMemo(() => {
    const k = Math.max(1, Math.round(n / 6));
    return Array.from({ length: n }, (_, i) => i).filter((i) => i % k === Math.floor(k / 2));
  }, [n]);

  const [hv, setHv] = useState<number | null>(null);
  const svg = useRef<SVGSVGElement>(null);
  const onMove = (e: React.PointerEvent) => {
    const r = svg.current!.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const i = Math.floor((px - L) / cw);
    setHv(i >= 0 && i < n ? i : null);
  };
  const hb = hv != null ? bars[hv] : null;
  const hMarks = hv != null ? ex.marks.filter((m) => m.i === hv && m.tip) : [];
  const asLine = ex.style === "line" || n > 170;

  return (
    <div className="relative">
      <svg
        ref={svg}
        viewBox={`0 0 ${W} ${H}`}
        className="block h-auto w-full touch-pan-y select-none"
        role="img"
        aria-label={`${ex.title}. ${ex.steps.join(" ")}`}
        onPointerMove={onMove}
        onPointerDown={onMove}
        onPointerLeave={() => setHv(null)}
      >
        {/* grid + paksi harga */}
        {ticks.map((v) => (
          <g key={v}>
            <line x1={L} x2={W - PR} y1={y(v)} y2={y(v)} stroke="var(--hair)" />
            <text x={W - PR + 6} y={y(v) + 3} fontSize={9} fill="var(--faint)" fontFamily={MONO}>
              {fp(v)}
            </text>
          </g>
        ))}
        {/* zon */}
        {ex.zones.map((z, k) => (
          <g key={`z${k}`}>
            <rect
              x={x(z.i0) - cw / 2}
              y={y(z.top)}
              width={x(z.i1) - x(z.i0) + cw}
              height={Math.max(2, y(z.bot) - y(z.top))}
              fill={col(z.color)}
              opacity={0.16}
              stroke={col(z.color)}
              strokeOpacity={0.5}
              strokeDasharray="3 2"
            />
            {z.label && (
              <text
                x={z.i1 - z.i0 > n * 0.6 ? x(z.i1) + cw / 2 - 3 : x(z.i0) - cw / 2 + 3}
                textAnchor={z.i1 - z.i0 > n * 0.6 ? "end" : "start"}
                y={y(z.top) - 3}
                fontSize={8.5}
                fill={col(z.color)}
                fontFamily={MONO}
                fontWeight={700}
                paintOrder="stroke"
                stroke="var(--panel)"
                strokeWidth={3}
              >
                {z.label.toUpperCase()}
              </text>
            )}
          </g>
        ))}
        {/* garis vertikal (sesi/hari) */}
        {ex.vlines.map((v) => (
          <g key={`v${v.i}`}>
            <line x1={x(v.i) - cw / 2} x2={x(v.i) - cw / 2} y1={yMain0} y2={H - axisH} stroke="var(--mute)" strokeDasharray="2 3" />
            <text x={x(v.i) - cw / 2 + 3} y={yMain0 + 9} fontSize={8.5} fill="var(--mute)" fontFamily={MONO}>
              {v.label}
            </text>
          </g>
        ))}
        {/* garis mendatar */}
        {ex.hl.map((h, k) => {
          if (h.p < lo || h.p > hi) return null;
          const x0 = h.i0 != null ? x(h.i0) - cw / 2 : L,
            x1 = h.i1 != null ? x(h.i1) + cw / 2 : W - PR;
          return (
            <g key={`h${k}`}>
              <line x1={x0} x2={x1} y1={y(h.p)} y2={y(h.p)} stroke={col(h.color)} strokeWidth={1.1} strokeDasharray={h.dash ? "5 3" : undefined} opacity={0.9} />
              <rect x={W - PR + 1} y={y(h.p) - 6} width={PR - 2} height={12} rx={2} fill={col(h.color)} opacity={0.9} />
              <text x={W - PR + 4} y={y(h.p) + 3} fontSize={8.5} fill="#fff" fontFamily={MONO} fontWeight={700}>
                {fp(h.p)}
              </text>
              {h.label && (
                <text x={x1 - 4} y={y(h.p) - 3} textAnchor="end" fontSize={8.5} fill={col(h.color)} fontFamily={MONO} fontWeight={600} paintOrder="stroke" stroke="var(--panel)" strokeWidth={3}>
                  {h.label}
                </text>
              )}
            </g>
          );
        })}
        {/* harga */}
        {asLine ? (
          <>
            <path d={`${path(bars.map((b) => b[4]), y)}L${x(n - 1)},${yMain0 + mainH}L${x(0)},${yMain0 + mainH}Z`} fill="var(--ink)" opacity={0.06} />
            <path d={path(bars.map((b) => b[4]), y)} fill="none" stroke="var(--ink)" strokeWidth={1.5} />
          </>
        ) : (
          bars.map((b, i) => {
            const up = b[4] >= b[1];
            const c = up ? "var(--up)" : "var(--down)";
            return (
              <g key={i}>
                <line x1={x(i)} x2={x(i)} y1={y(b[2])} y2={y(b[3])} stroke={c} strokeWidth={1} />
                <rect x={x(i) - Math.max(1, cw * 0.32)} y={y(Math.max(b[1], b[4]))} width={Math.max(2, cw * 0.64)} height={Math.max(1, Math.abs(y(b[1]) - y(b[4])))} fill={c} />
              </g>
            );
          })
        )}
        {/* garis indikator */}
        {ex.lines.map((l) => (
          <path key={l.name} d={path(l.data.map((v) => (v != null && v >= lo && v <= hi ? v : null)), y, l.step)} fill="none" stroke={col(l.color)} strokeWidth={l.step ? 1.6 : 1.4} strokeDasharray={l.step ? "4 2" : undefined} />
        ))}
        {/* segmen */}
        {ex.segs.map((s, k) => {
          const last = s.pts.at(-1)!;
          return (
            <g key={`s${k}`}>
              <polyline points={s.pts.map(([i, p]) => `${x(i)},${clampY(p)}`).join(" ")} fill="none" stroke={col(s.color)} strokeWidth={s.w ?? 1.3} strokeDasharray={s.dash} strokeLinejoin="round" />
              {s.label && (
                <text x={x(last[0]) + 4} y={clampY(last[1]) - 4} fontSize={8.5} fill={col(s.color)} fontFamily={MONO} fontWeight={700} paintOrder="stroke" stroke="var(--panel)" strokeWidth={3}>
                  {s.label}
                </text>
              )}
            </g>
          );
        })}
        {/* tanda */}
        {ex.marks.map((m, k) => {
          const above = m.pos === "a";
          const yy = y(m.p) + (above ? -6 : 6);
          const ty = above ? yy - 6 : yy + 13;
          const c = col(m.color);
          const short = m.text.length <= 2;
          return (
            <g key={`m${k}`}>
              <polygon points={above ? `${x(m.i)},${yy} ${x(m.i) - 3.5},${yy - 5} ${x(m.i) + 3.5},${yy - 5}` : `${x(m.i)},${yy} ${x(m.i) - 3.5},${yy + 5} ${x(m.i) + 3.5},${yy + 5}`} fill={c} />
              <text
                x={Math.min(W - PR - 4, Math.max(L + 4, x(m.i)))}
                y={ty}
                textAnchor={x(m.i) < 60 ? "start" : x(m.i) > W - PR - 60 ? "end" : "middle"}
                fontSize={short ? 9 : 8.5}
                fill={c}
                fontFamily={MONO}
                fontWeight={700}
                paintOrder="stroke"
                stroke="var(--panel)"
                strokeWidth={3}
              >
                {m.text}
              </text>
            </g>
          );
        })}
        {/* volume */}
        {ex.vol && (
          <g>
            <text x={L + 2} y={yVol0 + 9} fontSize={8.5} fill="var(--faint)" fontFamily={MONO}>
              VOLUME
            </text>
            {bars.map((b, i) => (
              <rect key={i} x={x(i) - Math.max(1, cw * 0.32)} y={yv(b[5])} width={Math.max(2, cw * 0.64)} height={yVol0 + volH - yv(b[5])} fill={b[4] >= b[1] ? "var(--up)" : "var(--down)"} opacity={0.45} />
            ))}
            {ex.vol.avg && <path d={path(ex.vol.avg, yv)} fill="none" stroke="#f59e0b" strokeWidth={1.2} />}
          </g>
        )}
        {/* panel indikator */}
        {pane && (
          <g>
            <rect x={L} y={yPane0} width={W - L - PR} height={paneH} fill="none" stroke="var(--hair)" />
            <text x={L + 4} y={yPane0 + 10} fontSize={8.5} fill="var(--faint)" fontFamily={MONO}>
              {pane.title}
            </text>
            {pane.hl?.map((h) => (
              <g key={h.p}>
                <line x1={L} x2={W - PR} y1={yp(h.p)} y2={yp(h.p)} stroke={col(h.color)} strokeDasharray="4 3" opacity={0.7} />
                <text x={W - PR + 6} y={yp(h.p) + 3} fontSize={9} fill={col(h.color)} fontFamily={MONO}>
                  {h.label}
                </text>
              </g>
            ))}
            {pane.hist?.map((v, i) =>
              v == null ? null : <rect key={i} x={x(i) - cw * 0.3} y={Math.min(yp(v), yp(0))} width={Math.max(1.5, cw * 0.6)} height={Math.abs(yp(v) - yp(0))} fill={v >= 0 ? "var(--up)" : "var(--down)"} opacity={0.45} />,
            )}
            {pane.lines.map((l) => (
              <path key={l.name} d={path(l.data, yp)} fill="none" stroke={col(l.color)} strokeWidth={1.4} />
            ))}
            {pane.segs?.map((s, k) => (
              <g key={k}>
                <polyline points={s.pts.map(([i, p]) => `${x(i)},${yp(p)}`).join(" ")} fill="none" stroke={col(s.color)} strokeWidth={s.w ?? 1.5} />
                {s.label && (
                  <text x={x(s.pts.at(-1)![0]) + 4} y={yp(s.pts.at(-1)![1]) - 4} fontSize={8.5} fill={col(s.color)} fontFamily={MONO} fontWeight={700} paintOrder="stroke" stroke="var(--panel)" strokeWidth={3}>
                    {s.label}
                  </text>
                )}
              </g>
            ))}
          </g>
        )}
        {/* paksi masa */}
        {tIdx.map((i) => (
          <text key={i} x={x(i)} y={H - 5} textAnchor="middle" fontSize={9} fill="var(--faint)" fontFamily={MONO}>
            {intraday ? fTime(bars[i][0]) : fDate(bars[i][0], n > 150)}
          </text>
        ))}
        {/* crosshair */}
        {hv != null && (
          <g pointerEvents="none">
            <line x1={x(hv)} x2={x(hv)} y1={yMain0} y2={H - axisH} stroke="var(--ink)" strokeOpacity={0.35} strokeDasharray="3 3" />
            {hb && <circle cx={x(hv)} cy={y(hb[4])} r={3} fill="var(--ink)" />}
          </g>
        )}
      </svg>
      {hb && (
        <div className="num pointer-events-none absolute left-2 top-2 rounded-[2px] border border-line bg-panel/95 px-2 py-1 text-[10px] leading-relaxed text-ink shadow-sm">
          <span className="font-bold">{intraday ? `${fDate(hb[0])} ${fTime(hb[0])}` : fDate(hb[0], true)}</span>
          <span className="ml-2 text-mute">
            B {fp(hb[1])} T {fp(hb[2])} R {fp(hb[3])} <span className="text-ink">Tt {fp(hb[4])}</span> · Vol {fVol(hb[5])}
          </span>
          {hMarks.map((m) => (
            <span key={m.tip} className="block" style={{ color: col(m.color) }}>
              {m.tip}
            </span>
          ))}
        </div>
      )}
    </div>
  );
}

function DataTable({ t }: { t: Table }) {
  return (
    <div className="overflow-x-auto scroll-thin">
      <table className="num w-full min-w-[520px] border-collapse text-[11px]">
        <thead>
          <tr>
            {t.cols.map((c, k) => (
              <th key={k} className="border-b border-line bg-panel-2 px-2 py-2 text-left font-bold uppercase tracking-wider text-mute">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {t.rows.map((r, k) => (
            <tr key={k} className="border-b border-hair last:border-b-0">
              {r.map((v, j) => {
                const s = String(v);
                const tone = s === "PATUH" || /^\+/.test(s) ? "text-up font-bold" : s === "TIDAK PATUH" || /^-\d/.test(s) ? "text-down font-bold" : j === 0 ? "text-ink font-bold" : "text-ink";
                return (
                  <td key={j} className={cx("px-2 py-1.5 whitespace-nowrap", tone)}>
                    {s}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function Funnel({ ex }: { ex: FunnelEx }) {
  const max = ex.funnel[0][1];
  return (
    <div className="space-y-2 p-4">
      {ex.funnel.map(([l, v], k) => (
        <div key={l} className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-1 sm:grid-cols-[220px_minmax(0,1fr)_auto]">
          <span className="num text-[11px] font-bold text-ink">{l}</span>
          <div className="col-span-2 h-5 sm:col-span-1">
            <div className="h-full rounded-[2px] bg-crimson" style={{ width: `${Math.max(3, (v / max) * 100)}%`, opacity: 0.3 + k * 0.17 }} />
          </div>
          <span className="num row-start-1 text-right text-[15px] font-bold tabular-nums text-ink sm:row-start-auto sm:w-14">{v}</span>
        </div>
      ))}
      <div className="flex flex-wrap gap-1.5 pt-2">
        {ex.names.map((n) => (
          <span key={n} className="num rounded-[2px] border border-line bg-panel px-2 py-1 text-[10px] font-bold text-ink">
            {n}
          </span>
        ))}
      </div>
    </div>
  );
}

export function RealExample({ n, accent }: { n: number; accent: string }) {
  const data = useExamples();
  const ex = data?.ex[String(n)];
  if (!data) return <div className="h-40 animate-pulse rounded-[2px] border border-line bg-panel" aria-hidden />;
  if (!ex) return null;
  const captured = new Date(data.capturedAt);
  return (
    <div className="overflow-hidden rounded-[2px] border border-line bg-panel">
      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-line px-4 py-3">
        <div className="min-w-0">
          <p className="num flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider" style={{ color: accent }}>
            <Globe2 aria-hidden className="h-3.5 w-3.5" /> Contoh Dunia Sebenar
          </p>
          <p className="mt-1 text-[15px] font-semibold text-ink">{ex.title}</p>
        </div>
        {ex.kind === "chart" && (
          <div className="num text-right text-[10px] uppercase tracking-wider text-faint">
            <span className="font-bold text-ink">{ex.code}</span> · {ex.tf}
            <br />
            {ex.range}
          </div>
        )}
      </div>
      {ex.kind === "chart" && (
        <div className="px-2 pt-2 sm:px-3">
          <RealChart ex={ex} />
          {ex.lines.length > 0 && (
            <div className="num flex flex-wrap gap-3 px-2 pb-1 text-[10px] uppercase tracking-wider text-mute">
              {ex.lines.map((l) => (
                <span key={l.name} className="flex items-center gap-1">
                  <span className="inline-block h-0.5 w-4" style={{ background: col(l.color) }} /> {l.name}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
      {ex.kind === "table" && <DataTable t={ex.table} />}
      {ex.kind === "funnel" && <Funnel ex={ex} />}
      <div className="border-t border-line px-4 py-3">
        <p className="num text-[10px] font-bold uppercase tracking-wider text-mute">Cara baca contoh ini</p>
        <ol className="mt-2 space-y-1.5">
          {ex.steps.map((s, k) => (
            <li key={k} className="flex gap-2 text-[14px] leading-relaxed text-ink">
              <span className="num mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full text-[10px] font-bold text-white" style={{ background: accent }}>
                {k + 1}
              </span>
              <span>{s}</span>
            </li>
          ))}
        </ol>
      </div>
      {ex.kind === "chart" && ex.table && (
        <div className="border-t border-line">
          <DataTable t={ex.table} />
        </div>
      )}
      <p className="num border-t border-hair px-4 py-2 text-[10px] leading-relaxed text-faint">
        Data sebenar: {data.source} · dikemas kini {captured.toLocaleDateString("ms-MY", { day: "numeric", month: "short", year: "numeric" })}. Contoh dipilih secara automatik
        daripada saham patuh Syariah Bursa untuk menunjukkan konsep — bukan cadangan beli/jual, dan tidak setiap corak berakhir begini.
        {ex.kind === "chart" && " Sentuh/hover carta untuk melihat harga setiap lilin."}
      </p>
    </div>
  );
}
