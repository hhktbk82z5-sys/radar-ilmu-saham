import type { ReactNode } from "react";
import { KNOWLEDGE } from "./knowledge33";

/**
 * Ilustrasi setiap pelajaran Akademi. Sebahagian menggunakan semula diagram
 * Pusat Ilmu (kn), sebahagian dilukis khas untuk topik yang tiada diagram.
 */

const UP = "var(--up)";
const DN = "var(--down)";
const RED = "#E62E2D";
const INK = "var(--ink)";
const MUTE = "var(--mute)";
const AMB = "#f59e0b";
const MONO = "var(--font-mono)";

function Svg({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 240 140" className="block h-auto w-full" role="img" aria-label={label}>
      {children}
    </svg>
  );
}
function Tx({ x, y, children, c = MUTE, s = 8, a = "middle", w }: { x: number; y: number; children: ReactNode; c?: string; s?: number; a?: "start" | "middle" | "end"; w?: number }) {
  return (
    <text x={x} y={y} fontSize={s} fill={c} textAnchor={a} fontFamily={MONO} fontWeight={w}>
      {children}
    </text>
  );
}
function Box({ x, y, w, h, c = INK, fill = "none", label, sub }: { x: number; y: number; w: number; h: number; c?: string; fill?: string; label: string; sub?: string }) {
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} rx={3} fill={fill} stroke={c} strokeWidth={1.2} />
      <Tx x={x + w / 2} y={y + h / 2 + (sub ? -1 : 3)} c={c} s={8.5} w={700}>
        {label}
      </Tx>
      {sub && (
        <Tx x={x + w / 2} y={y + h / 2 + 9} s={6.5}>
          {sub}
        </Tx>
      )}
    </g>
  );
}
const Arrow = ({ x1, y1, x2, y2, c = MUTE }: { x1: number; y1: number; x2: number; y2: number; c?: string }) => (
  <g>
    <line x1={x1} y1={y1} x2={x2} y2={y2} stroke={c} strokeWidth={1.2} />
    <polygon
      points={(() => {
        const a = Math.atan2(y2 - y1, x2 - x1);
        const p = (d: number, o: number) => `${x2 - d * Math.cos(a + o)},${y2 - d * Math.sin(a + o)}`;
        return `${x2},${y2} ${p(6, 0.45)} ${p(6, -0.45)}`;
      })()}
      fill={c}
    />
  </g>
);

const F: Record<number, () => ReactNode> = {
  1: () => {
    // Kek pemilikan: 4 rakan × 25%
    const cx = 70, cy = 70, r = 48;
    const seg = (i: number) => {
      const a0 = (i * Math.PI) / 2 - Math.PI / 2, a1 = a0 + Math.PI / 2;
      return `M${cx},${cy} L${cx + r * Math.cos(a0)},${cy + r * Math.sin(a0)} A${r},${r} 0 0 1 ${cx + r * Math.cos(a1)},${cy + r * Math.sin(a1)} Z`;
    };
    const cols = [RED, UP, "#38bdf8", AMB];
    return (
      <Svg label="Kek pemilikan syarikat dibahagi kepada empat pemegang saham, dan dua sumber pulangan: capital gain dan dividen">
        {[0, 1, 2, 3].map((i) => (
          <path key={i} d={seg(i)} fill={cols[i]} opacity={0.85} stroke="var(--panel)" strokeWidth={2} />
        ))}
        <Tx x={cx} y={cy + 3} c="#fff" s={9} w={700}>25% × 4</Tx>
        <Tx x={cx} y={134}>1 syarikat = banyak unit saham</Tx>
        <Box x={140} y={18} w={90} h={34} c={UP} label="Capital gain" sub="jual > harga beli" />
        <Box x={140} y={62} w={90} h={34} c="#38bdf8" label="Dividen" sub="agihan untung" />
        <Box x={140} y={106} w={90} h={26} c={DN} label="Risiko: harga jatuh" />
      </Svg>
    );
  },
  2: () => (
    <Svg label="Aliran pesanan: pelabur kepada broker kepada Bursa, saham direkod dalam akaun CDS">
      <Box x={6} y={46} w={50} h={34} label="Anda" sub="pesanan" />
      <Arrow x1={58} y1={63} x2={80} y2={63} />
      <Box x={82} y={46} w={56} h={34} c="#38bdf8" label="Broker" sub="berlesen SC" />
      <Arrow x1={140} y1={63} x2={162} y2={63} />
      <Box x={164} y={46} w={70} h={34} c={RED} label="Bursa" sub="padanan bid/ask" />
      <Arrow x1={199} y1={82} x2={199} y2={104} c={UP} />
      <Box x={140} y={106} w={94} h={28} c={UP} label="Akaun CDS" sub="saham atas nama anda" />
      <Arrow x1={138} y1={120} x2={34} y2={84} c={UP} />
      <Tx x={120} y={26} s={7.5}>Penjelasan T+2: saham & wang ditukar</Tx>
    </Svg>
  ),
  3: () => {
    const bids = [[0.995, 820], [0.99, 1500], [0.985, 600], [0.98, 2100]];
    const asks = [[1.0, 450], [1.005, 1200], [1.01, 900], [1.015, 1700]];
    return (
      <Svg label="Buku pesanan: bid di kiri, ask di kanan, spread di tengah">
        <Tx x={60} y={14} c={UP} w={700}>BID (pembeli)</Tx>
        <Tx x={180} y={14} c={DN} w={700}>ASK (penjual)</Tx>
        {bids.map(([p, v], i) => (
          <g key={p}>
            <rect x={112 - v / 25} y={22 + i * 22} width={v / 25} height={16} fill={UP} opacity={0.35} />
            <Tx x={8} y={33 + i * 22} a="start" c={INK}>{p.toFixed(3)}</Tx>
            <Tx x={108} y={33 + i * 22} a="end">{v} lot</Tx>
          </g>
        ))}
        {asks.map(([p, v], i) => (
          <g key={p}>
            <rect x={128} y={22 + i * 22} width={v / 25} height={16} fill={DN} opacity={0.35} />
            <Tx x={132} y={33 + i * 22} a="start">{v} lot</Tx>
            <Tx x={232} y={33 + i * 22} a="end" c={INK}>{p.toFixed(3)}</Tx>
          </g>
        ))}
        <line x1={120} x2={120} y1={20} y2={110} stroke={RED} strokeDasharray="3 2" />
        <Tx x={120} y={124} c={RED} w={700}>Spread 0.5 sen · 1 lot = 100 unit</Tx>
      </Svg>
    );
  },
  4: () => {
    const side: [string, number, string][] = [
      ["Brokeraj", 0.08, "#38bdf8"],
      ["Penjelasan", 0.03, AMB],
      ["Duti setem", 0.15, "#a78bfa"],
    ];
    const W = 150;
    let x = 14;
    const seg = (pre: string) =>
      side.map(([l, v, c]) => {
        const w = v * W;
        const el = <rect key={pre + l} x={x} y={28} width={w - 1} height={20} fill={c} opacity={0.8} />;
        x += w;
        return el;
      });
    const buy = seg("b");
    const mid = x;
    const sell = seg("s");
    return (
      <Svg label="Pecahan caj beli dan jual (brokeraj, penjelasan, duti setem) dan titik pulang modal">
        <Tx x={14} y={18} a="start" c={INK} w={700}>Kos pusingan beli + jual ≈ 0.5%</Tx>
        {buy}
        {sell}
        <Tx x={(14 + mid) / 2} y={58} s={7}>BELI</Tx>
        <Tx x={(mid + x) / 2} y={58} s={7}>JUAL</Tx>
        {side.map(([l, , c], i) => (
          <g key={l}>
            <rect x={x + 8} y={26 + i * 9} width={6} height={6} fill={c} />
            <Tx x={x + 17} y={32 + i * 9} a="start" s={6.5}>{l}</Tx>
          </g>
        ))}
        <line x1={14} x2={226} y1={92} y2={92} stroke={MUTE} />
        <circle cx={40} cy={92} r={3} fill={INK} />
        <Tx x={40} y={84} c={INK}>Beli 1.000</Tx>
        <circle cx={120} cy={92} r={3} fill={AMB} />
        <Tx x={120} y={106} c={AMB}>Pulang modal ≈ 1.005</Tx>
        <circle cx={200} cy={92} r={3} fill={UP} />
        <Tx x={200} y={84} c={UP}>Untung bersih</Tx>
        <Tx x={120} y={128} s={7}>Caj minimum (cth. RM8) → modal kecil, kos % lebih tinggi</Tx>
      </Svg>
    );
  },
  5: () => {
    const x = (h: number) => 14 + ((h - 8.5) / 9) * 212;
    return (
      <Svg label="Garis masa sesi Bursa: pra-pembukaan, sesi pagi, rehat, sesi petang, penutupan">
        <Tx x={120} y={16} c={INK} w={700}>Sesi Bursa Malaysia (waktu MY)</Tx>
        <rect x={x(8.5)} y={40} width={x(9) - x(8.5)} height={26} fill={AMB} opacity={0.6} />
        <rect x={x(9)} y={40} width={x(12.5) - x(9)} height={26} fill={UP} opacity={0.6} />
        <rect x={x(12.5)} y={40} width={x(14.5) - x(12.5)} height={26} fill={MUTE} opacity={0.25} />
        <rect x={x(14.5)} y={40} width={x(16.75) - x(14.5)} height={26} fill={UP} opacity={0.6} />
        <rect x={x(16.75)} y={40} width={x(17) - x(16.75)} height={26} fill={AMB} opacity={0.6} />
        <Tx x={(x(9) + x(12.5)) / 2} y={57} c="#fff" w={700}>Sesi pagi</Tx>
        <Tx x={(x(12.5) + x(14.5)) / 2} y={57}>Rehat</Tx>
        <Tx x={(x(14.5) + x(16.75)) / 2} y={57} c="#fff" w={700}>Sesi petang</Tx>
        {[[8.5, "8:30", 32], [9, "9:00", 78], [12.5, "12:30", 78], [14.5, "2:30", 78], [16.75, "4:45", 78], [17, "5:00", 32]].map(([h, l, yy]) => (
          <Tx key={l as string} x={x(h as number)} y={yy as number} s={6.5}>{l}</Tx>
        ))}
        <Tx x={120} y={96} c={AMB} s={7}>Pra-buka & pra-tutup: lelongan harga keseimbangan</Tx>
        <Tx x={120} y={114} s={7}>5m/15m → intraday · 1j/4j → BTST</Tx>
        <Tx x={120} y={126} s={7}>Harian/Mingguan → swing</Tx>
      </Svg>
    );
  },
  18: () => {
    const y = (v: number) => 130 - v * 1.02;
    const lv: [number, string, string][] = [[10, "0", MUTE], [60, "100%", MUTE], [73.6, "127.2%", AMB], [90.9, "161.8%", UP], [110, "200%", UP]];
    return (
      <Svg label="Fibonacci extension 127.2%, 161.8% dan 200% sebagai TP1, TP2, TP3">
        {lv.map(([v, l, c]) => (
          <g key={l}>
            <line x1={8} x2={232} y1={y(v)} y2={y(v)} stroke={c} strokeDasharray="4 3" />
            <Tx x={232} y={y(v) - 3} a="end" c={c}>{l}</Tx>
          </g>
        ))}
        <polyline points={`14,${y(10)} 70,${y(60)} 110,${y(35)} 200,${y(108)}`} fill="none" stroke={RED} strokeWidth={2} />
        <Tx x={12} y={y(73.6) - 3} a="start" c={AMB} w={700}>TP1</Tx>
        <Tx x={12} y={y(90.9) - 3} a="start" c={UP} w={700}>TP2</Tx>
        <Tx x={12} y={y(110) - 3} a="start" c={UP} w={700}>TP3</Tx>
        <Tx x={70} y={y(60) - 5}>swing high</Tx>
        <Tx x={110} y={y(35) + 11}>pullback</Tx>
      </Svg>
    );
  },
  24: () => {
    const rows: [string, string, string][] = [
      ["EPS", "Untung bersih ÷ bil. saham", "#38bdf8"],
      ["P/E", "Harga ÷ EPS → 'berapa tahun untung'", AMB],
      ["ROE", "Untung ÷ ekuiti → kecekapan modal", UP],
      ["D/E", "Hutang ÷ ekuiti → risiko kewangan", DN],
      ["Dividen", "DPS ÷ harga → hasil tunai", "#a78bfa"],
    ];
    return (
      <Svg label="Lima nisbah fundamental asas: EPS, P/E, ROE, D/E dan hasil dividen">
        {rows.map(([k, d, c], i) => (
          <g key={k}>
            <rect x={8} y={8 + i * 26} width={46} height={20} rx={2} fill={c} opacity={0.85} />
            <Tx x={31} y={21 + i * 26} c="#fff" w={700} s={8.5}>{k}</Tx>
            <Tx x={62} y={21 + i * 26} a="start" c={INK} s={7.5}>{d}</Tx>
          </g>
        ))}
      </Svg>
    );
  },
  25: () => (
    <Svg label="Saringan Syariah dua peringkat: aktiviti perniagaan dan nisbah kewangan">
      <path d="M20,14 L220,14 L180,58 L60,58 Z" fill={UP} opacity={0.18} stroke={UP} />
      <Tx x={120} y={30} c={INK} w={700}>1 · Aktiviti perniagaan</Tx>
      <Tx x={120} y={44} s={6.5}>Pendapatan tidak patuh di bawah penanda aras (5%)</Tx>
      <path d="M60,64 L180,64 L150,104 L90,104 Z" fill={UP} opacity={0.3} stroke={UP} />
      <Tx x={120} y={80} c={INK} w={700}>2 · Nisbah kewangan</Tx>
      <Tx x={120} y={93} s={6.5}>Tunai & hutang berfaedah &lt; 33% aset</Tx>
      <rect x={92} y={110} width={56} height={22} rx={3} fill={UP} />
      <Tx x={120} y={124} c="#fff" w={700}>PATUH</Tx>
      <Tx x={88} y={124} a="end" s={6.5}>+ semakan SAC</Tx>
    </Svg>
  ),
  26: () => {
    const st: [string, string, number][] = [
      ["~1,000 saham Bursa", "semua kaunter", 220],
      ["Patuh Syariah + cair", "nilai dagangan > RM1j", 200],
      ["Uptrend: harga > MA200", "struktur HH/HL", 170],
      ["Setup hari ini", "RSI(2)<5 · breakout · pullback", 140],
      ["Watchlist 5–15", "pelan masuk/stop/TP", 110],
    ];
    return (
      <Svg label="Corong screener: dari semua saham kepada watchlist pendek">
        {st.map(([a, b, w], i) => (
          <g key={a}>
            <rect x={120 - w / 2} y={6 + i * 26} width={w} height={22} rx={2} fill={RED} opacity={0.15 + i * 0.17} />
            <Tx x={120} y={15 + i * 26} c={INK} w={700} s={7.5}>{a}</Tx>
            <Tx x={120} y={24 + i * 26} s={6}>{b}</Tx>
          </g>
        ))}
      </Svg>
    );
  },
  28: () => (
    <Svg label="Kiraan position sizing: modal kali peratus risiko dibahagi jarak stop">
      <Box x={8} y={14} w={66} h={34} label="RM10,000" sub="modal" />
      <Tx x={84} y={35} c={INK} s={12}>×</Tx>
      <Box x={94} y={14} w={50} h={34} c={AMB} label="1%" sub="risiko" />
      <Tx x={156} y={35} c={INK} s={12}>=</Tx>
      <Box x={168} y={14} w={64} h={34} c={DN} label="RM100" sub="maksimum rugi" />
      <Box x={8} y={66} w={110} h={34} c="#38bdf8" label="1.20 − 1.12" sub="masuk − stop = RM0.08" />
      <Arrow x1={120} y1={83} x2={146} y2={83} />
      <Box x={148} y={66} w={84} h={34} c={UP} label="1,250 unit" sub="→ 12 lot" />
      <Tx x={120} y={124} s={7}>Unit = (Modal × %risiko) ÷ (Masuk − Stop)</Tx>
    </Svg>
  ),
  29: () => {
    const pts = [0.5, 1, 1.5, 2, 3, 4].map((r) => [r, 1 / (1 + r)] as const);
    const X = (r: number) => 30 + (r / 4) * 196, Y = (p: number) => 118 - p * 130;
    return (
      <Svg label="Kadar menang minimum untuk pulang modal mengikut nisbah risk-reward">
        <line x1={30} x2={230} y1={118} y2={118} stroke={MUTE} />
        <line x1={30} x2={30} y1={10} y2={118} stroke={MUTE} />
        <polyline points={pts.map(([r, p]) => `${X(r)},${Y(p)}`).join(" ")} fill="none" stroke={RED} strokeWidth={2} />
        {pts.map(([r, p]) => (
          <g key={r}>
            <circle cx={X(r)} cy={Y(p)} r={2.5} fill={RED} />
            <Tx x={X(r)} y={Y(p) - 6} c={INK} s={7}>{Math.round(p * 100)}%</Tx>
            <Tx x={X(r)} y={130} s={7}>1:{r}</Tx>
          </g>
        ))}
        <Tx x={230} y={14} a="end" s={7} c={INK}>Win% minimum pulang modal = 1 ÷ (1 + RRR)</Tx>
      </Svg>
    );
  },
  30: () => {
    const pr = [20, 28, 24, 36, 44, 40, 52, 60, 55, 68, 74, 66, 62];
    const X = (i: number) => 14 + i * 17.5, Y = (v: number) => 125 - v * 1.4;
    let s = 8;
    const stops = pr.map((p, i) => (s = Math.max(s, i > 1 ? pr[i - 1] - 12 : s)));
    return (
      <Svg label="Trailing stop menaik mengikut harga dan mengunci keuntungan">
        <polyline points={pr.map((p, i) => `${X(i)},${Y(p)}`).join(" ")} fill="none" stroke={INK} strokeWidth={1.8} />
        <polyline points={stops.map((p, i) => `${X(i)},${Y(p)} ${X(Math.min(i + 1, 12))},${Y(p)}`).join(" ")} fill="none" stroke={RED} strokeWidth={1.4} strokeDasharray="4 2" />
        <line x1={8} x2={232} y1={Y(20)} y2={Y(20)} stroke={MUTE} strokeDasharray="2 3" />
        <Tx x={232} y={Y(20) - 3} a="end">harga masuk</Tx>
        <Tx x={10} y={14} a="start" c={INK}>Trailing stop naik, tidak pernah turun</Tx>
        <Tx x={232} y={136} c={RED} a="end">keluar apabila disentuh → untung dikunci</Tx>
      </Svg>
    );
  },
  31: () => {
    const r = [1, -1, 2.1, -1, -1, 3, 0.5, -1, 2, -1, 1.8, -0.5, 2.4];
    let eq = 0;
    const cum = r.map((v) => (eq += v));
    const X = (i: number) => 16 + i * 17, Y = (v: number) => 92 - v * 7;
    return (
      <Svg label="Jurnal dagangan: keputusan setiap trade dalam R dan lengkung ekuiti">
        {r.map((v, i) => (
          <rect key={i} x={X(i) - 5} y={v > 0 ? 112 - v * 6 : 112} width={10} height={Math.abs(v) * 6} fill={v > 0 ? UP : DN} opacity={0.75} />
        ))}
        <line x1={8} x2={232} y1={112} y2={112} stroke={MUTE} />
        <polyline points={cum.map((v, i) => `${X(i)},${Y(v)}`).join(" ")} fill="none" stroke={INK} strokeWidth={1.8} />
        <Tx x={10} y={14} a="start" c={INK} w={700}>13 trade · menang 54% · +{eq.toFixed(1)}R</Tx>
        <Tx x={10} y={26} a="start" s={7}>bar = R setiap trade · garis = ekuiti terkumpul</Tx>
      </Svg>
    );
  },
};

/** Peta pelajaran → diagram Pusat Ilmu yang berkaitan. */
const KN: Record<number, number[]> = {
  6: [6],
  7: [20],
  8: [11, 12],
  9: [13],
  10: [18],
  11: [19, 5],
  12: [23],
  13: [24],
  14: [15, 16],
  15: [17],
  16: [25],
  17: [1],
  19: [2, 3],
  20: [21, 22],
  21: [4, 10, 14],
  22: [27, 28, 30],
  23: [26],
  27: [32],
  32: [33],
};

export interface Figure {
  key: string;
  title: string;
  node: ReactNode;
}

export function figuresFor(n: number): Figure[] {
  const out: Figure[] = [];
  if (F[n]) out.push({ key: `f${n}`, title: "Ilustrasi pelajaran", node: F[n]() });
  for (const k of KN[n] ?? []) {
    const card = KNOWLEDGE.find((c) => c.n === k);
    if (card) out.push({ key: `k${k}`, title: card.title, node: card.diagram() });
  }
  return out;
}
