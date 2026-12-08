import type { ReactNode } from "react";

export type KCategory = "Asas" | "Lokasi" | "Setup" | "Trend" | "Momentum" | "Jenis carta" | "Lanjutan" | "Gaya dagangan" | "Risiko" | "Checklist";

export const K_CATEGORIES: ("Semua" | KCategory)[] = [
  "Semua",
  "Asas",
  "Lokasi",
  "Setup",
  "Trend",
  "Momentum",
  "Jenis carta",
  "Lanjutan",
  "Gaya dagangan",
  "Risiko",
  "Checklist",
];

export interface KnowledgeCard {
  n: number;
  title: string;
  cat: KCategory;
  used?: boolean;
  summary: string;
  explanation: string;
  steps: [string, string, string, string]; // Konteks, Pencetus, Pembatalan, Saiz Posisi
  diagram: () => ReactNode;
}

/* ── SVG primitives (viewBox 240 × 140, price 0–100 → y) ───────────── */
const UP = "var(--up)";
const DN = "var(--down)";
const RED = "#E62E2D";
const INK = "var(--ink)";
const MUTE = "var(--mute)";
const y = (v: number) => 128 - v * 1.16;

function K({ x, o, c, h, l, w = 8 }: { x: number; o: number; c: number; h?: number; l?: number; w?: number }) {
  const up = c >= o;
  const hi = h ?? Math.max(o, c) + 4;
  const lo = l ?? Math.min(o, c) - 4;
  return (
    <g>
      <line x1={x} x2={x} y1={y(hi)} y2={y(lo)} stroke={up ? UP : DN} strokeWidth={1.2} />
      <rect x={x - w / 2} y={y(Math.max(o, c))} width={w} height={Math.max(1.5, Math.abs(y(o) - y(c)))} fill={up ? UP : DN} />
    </g>
  );
}

function P({ pts, color = INK, w = 1.6, dash }: { pts: [number, number][]; color?: string; w?: number; dash?: string }) {
  return <polyline points={pts.map(([px, v]) => `${px},${y(v)}`).join(" ")} fill="none" stroke={color} strokeWidth={w} strokeDasharray={dash} strokeLinejoin="round" />;
}

function H({ v, color = MUTE, label, dash = "4 3", x1 = 8, x2 = 232 }: { v: number; color?: string; label?: string; dash?: string; x1?: number; x2?: number }) {
  return (
    <g>
      <line x1={x1} x2={x2} y1={y(v)} y2={y(v)} stroke={color} strokeDasharray={dash} strokeWidth={1} />
      {label && (
        <text x={x2} y={y(v) - 3} textAnchor="end" fontSize={8} fill={color} fontFamily="var(--font-mono)">
          {label}
        </text>
      )}
    </g>
  );
}

function T({ x, v, children, color = MUTE, anchor = "middle" }: { x: number; v: number; children: ReactNode; color?: string; anchor?: "start" | "middle" | "end" }) {
  return (
    <text x={x} y={y(v)} fontSize={8} fill={color} textAnchor={anchor} fontFamily="var(--font-mono)">
      {children}
    </text>
  );
}

function Zone({ top, bottom, color = UP, x1 = 8, x2 = 232, op = 0.15 }: { top: number; bottom: number; color?: string; x1?: number; x2?: number; op?: number }) {
  return <rect x={x1} y={y(top)} width={x2 - x1} height={y(bottom) - y(top)} fill={color} opacity={op} />;
}

function Svg({ children, label }: { children: ReactNode; label: string }) {
  return (
    <svg viewBox="0 0 240 140" className="block h-auto w-full" role="img" aria-label={label}>
      {[35, 70, 105].map((g) => (
        <line key={g} x1={0} x2={240} y1={g} y2={g} stroke="var(--hair)" />
      ))}
      {children}
    </svg>
  );
}

/** Series of candles from close values — opens at previous close. */
function Series({ closes, x0 = 16, dx = 14, w = 8 }: { closes: number[]; x0?: number; dx?: number; w?: number }) {
  return (
    <g>
      {closes.slice(1).map((c, i) => (
        <K key={i} x={x0 + i * dx} o={closes[i]} c={c} w={w} />
      ))}
    </g>
  );
}

/* ── Cards ─────────────────────────────────────────────────────────── */
export const KNOWLEDGE: KnowledgeCard[] = [
  {
    n: 1,
    title: "Fibonacci",
    cat: "Lokasi",
    summary: "Peta unduran 23.6%–78.6% dan unjuran 127.2%–261.8% dari satu swing.",
    explanation:
      "Fibonacci Retracement ditarik dari Swing Low ke Swing High untuk mencari zon unduran sihat. Zon 38.2%–61.8% (Golden Pocket di 61.8%) ialah kawasan paling kerap harga berhenti sebelum menyambung trend. Extension 127.2% dan 161.8% menjadi sasaran untung.",
    steps: ["Uptrend jelas dengan swing yang lengkap.", "Lilin penolakan dalam zon 38.2%–61.8%.", "Tutupan di bawah 78.6%.", "Risiko 1% ÷ (Entry − paras 78.6%)."],
    diagram: () => (
      <Svg label="Fibonacci retracement dari swing low ke swing high dengan zon golden pocket">
        <Zone top={68} bottom={50} />
        {[
          [90, "0%"],
          [76, "23.6%"],
          [68, "38.2%"],
          [60, "50%"],
          [50, "61.8%"],
          [38, "78.6%"],
          [20, "100%"],
        ].map(([v, l]) => (
          <H key={l as string} v={v as number} label={l as string} color={l === "61.8%" ? UP : MUTE} />
        ))}
        <P pts={[[14, 20], [70, 90], [120, 52], [170, 96]]} color={RED} w={2} />
      </Svg>
    ),
  },
  {
    n: 2,
    title: "Breakout",
    cat: "Setup",
    summary: "Tutupan kukuh di atas resistance dengan volum ≥ 1.5x.",
    explanation:
      "Breakout berlaku apabila harga menutup dengan yakin di atas paras resistance yang diuji beberapa kali. Volum tinggi mengesahkan penyertaan pembeli besar. Elakkan membeli ketika harga baru menyentuh paras — tunggu tutupan lilin.",
    steps: ["Resistance diuji ≥ 2 kali, harga mampat di bawahnya.", "Lilin tutup di atas resistance + volum ≥ 1.5x.", "Tutupan kembali di bawah resistance.", "SL di bawah lilin breakout atau zon mampatan."],
    diagram: () => (
      <Svg label="Harga tembus resistance dengan volum tinggi">
        <H v={70} color={RED} label="RESISTANCE" />
        <Series closes={[40, 55, 68, 58, 66, 60, 69, 62, 67, 85, 92]} x0={20} dx={20} w={10} />
        <rect x={194} y={112} width={10} height={16} fill={UP} opacity={0.5} />
        <T x={200} v={2}>VOL</T>
      </Svg>
    ),
  },
  {
    n: 3,
    title: "Reversal",
    cat: "Setup",
    summary: "Pusingan trend selepas struktur lama patah dan disahkan.",
    explanation:
      "Reversal ialah perubahan arah trend. Ia bukan sekadar lilin hijau selepas kejatuhan — ia memerlukan bukti: penolakan di zon support, CHoCH (penembusan LH terakhir), dan lebih baik lagi HL baharu.",
    steps: ["Downtrend matang di zon support/demand utama.", "CHoCH: tutupan di atas LH terakhir.", "Tutupan di bawah LL terendah.", "SL di bawah LL; saiz ikut risiko 1%."],
    diagram: () => (
      <Svg label="Downtrend berpusing menjadi uptrend selepas CHoCH">
        <P pts={[[10, 92], [40, 70], [60, 80], [90, 45], [110, 58], [140, 22], [170, 50], [190, 38], [230, 80]]} w={2} />
        <H v={58} color={RED} label="CHoCH" x1={110} />
        <T x={140} v={12} color={DN}>LL</T>
        <T x={190} v={28} color={UP}>HL</T>
      </Svg>
    ),
  },
  {
    n: 4,
    title: "Elliott Wave",
    cat: "Lanjutan",
    summary: "5 gelombang impuls + 3 gelombang pembetulan A-B-C.",
    explanation:
      "Teori Elliott Wave memetakan psikologi kumpulan kepada 5 gelombang searah trend (1-2-3-4-5) dan 3 gelombang pembetulan (A-B-C). Gelombang 3 lazimnya paling panjang dengan volum tertinggi. Peraturan: gelombang 2 tidak melebihi permulaan gelombang 1; gelombang 4 tidak bertindih gelombang 1.",
    steps: ["Kenal pasti gelombang 1 dan 2 yang lengkap.", "Entry pada tamat gelombang 2 (sering 50–61.8%).", "Harga di bawah permulaan gelombang 1.", "Sasaran gelombang 3 = 1.618 × gelombang 1."],
    diagram: () => (
      <Svg label="Corak lima gelombang Elliott diikuti ABC">
        <P pts={[[10, 15], [40, 45], [60, 30], [110, 85], [130, 65], [160, 95], [180, 75], [200, 85], [228, 55]]} w={2} color={RED} />
        {[
          [40, 50, "1"],
          [60, 22, "2"],
          [110, 90, "3"],
          [130, 57, "4"],
          [160, 100, "5"],
          [180, 67, "A"],
          [200, 90, "B"],
          [228, 47, "C"],
        ].map(([px, v, l]) => (
          <T key={l as string} x={px as number} v={v as number} color={INK}>
            {l}
          </T>
        ))}
      </Svg>
    ),
  },
  {
    n: 5,
    title: "Fair Value Gap (FVG)",
    cat: "Lanjutan",
    summary: "Jurang 3 lilin: wick lilin 1 dan 3 tidak bertindih.",
    explanation:
      "FVG ialah ketidakseimbangan yang ditinggalkan oleh pergerakan pantas. Zon antara High lilin 1 dan Low lilin 3 (untuk FVG bullish) sering diisi semula sebelum harga menyambung arah. Ia paling berkesan bila selari dengan trend dan zon demand.",
    steps: ["Lonjakan kuat meninggalkan FVG searah trend.", "Harga kembali ke zon FVG dan ditolak.", "Tutupan di bawah sempadan bawah FVG.", "SL di bawah FVG; sasaran puncak terkini."],
    diagram: () => (
      <Svg label="Tiga lilin dengan jurang nilai saksama">
        <Zone top={58} bottom={44} color={UP} x1={60} op={0.2} />
        <K x={60} o={30} c={40} h={44} l={26} w={14} />
        <K x={90} o={42} c={80} h={84} l={40} w={14} />
        <K x={120} o={78} c={86} h={92} l={58} w={14} />
        <P pts={[[140, 86], [170, 60], [200, 54], [228, 95]]} dash="3 2" />
        <T x={230} v={62} anchor="end" color={UP}>ZON FVG</T>
      </Svg>
    ),
  },
  {
    n: 6,
    title: "Candlestick",
    cat: "Asas",
    summary: "OHLC: siapa mengawal — pembeli atau penjual — dalam satu tempoh.",
    explanation:
      "Setiap lilin mengandungi Open, High, Low dan Close. Badan menunjukkan jarak buka-tutup; ekor (wick) menunjukkan harga yang ditolak. Corak penting: Hammer (ekor bawah panjang), Shooting Star (ekor atas panjang), Engulfing (badan menelan lilin sebelum).",
    steps: ["Lilin berlaku di lokasi penting (S&R, EMA).", "Corak penolakan ditutup dengan sah.", "Harga melepasi hujung ekor lilin isyarat.", "SL di luar ekor lilin isyarat."],
    diagram: () => (
      <Svg label="Anatomi lilin bullish dan bearish dengan label OHLC">
        <K x={70} o={35} c={75} h={90} l={20} w={26} />
        <K x={170} o={75} c={35} h={90} l={20} w={26} />
        <T x={105} v={90} anchor="start">HIGH</T>
        <T x={105} v={75} anchor="start">CLOSE</T>
        <T x={105} v={35} anchor="start">OPEN</T>
        <T x={105} v={20} anchor="start">LOW</T>
      </Svg>
    ),
  },
  {
    n: 7,
    title: "Heikin Ashi",
    cat: "Jenis carta",
    summary: "Lilin purata yang melicinkan hingar untuk melihat trend.",
    explanation:
      "Heikin Ashi mengira semula setiap lilin menggunakan purata: Close HA = (O+H+L+C)/4, Open HA = purata Open & Close HA sebelumnya. Hasilnya, trend kelihatan sebagai deretan lilin sewarna tanpa ekor bawah (uptrend kuat). Harga pada carta HA bukan harga dagangan sebenar.",
    steps: ["Deretan lilin hijau tanpa ekor bawah.", "Lilin pertama bertukar warna selepas pullback.", "Lilin merah berbadan besar dengan ekor atas tiada.", "Gunakan harga carta biasa untuk kiraan SL."],
    diagram: () => (
      <Svg label="Lilin Heikin Ashi yang licin dalam uptrend">
        <Series closes={[20, 28, 36, 44, 50, 47, 45, 52, 60, 68, 76, 84, 90]} x0={18} dx={17} w={12} />
      </Svg>
    ),
  },
  {
    n: 8,
    title: "Moon Phases",
    cat: "Lanjutan",
    summary: "Pemerhatian kitaran masa sampingan — bukan pencetus tunggal.",
    explanation:
      "Sesetengah trader memerhati fasa bulan (bulan baru/purnama) sebagai penanda kitaran masa. Bukti statistiknya lemah dan tidak konsisten. Gunakan hanya sebagai nota konteks masa, tidak sekali-kali sebagai sebab untuk masuk atau keluar.",
    steps: ["Setup teknikal sedia ada lengkap.", "Pencetus tetap dari harga/volum.", "Peraturan pembatalan teknikal biasa.", "Tiada pelarasan saiz berdasarkan fasa bulan."],
    diagram: () => (
      <Svg label="Garisan harga dengan penanda fasa bulan sebagai rujukan masa">
        <P pts={[[10, 40], [50, 60], [90, 45], [130, 70], [170, 55], [210, 80], [232, 72]]} w={2} />
        {[30, 90, 150, 210].map((px, i) => (
          <g key={px}>
            <line x1={px} x2={px} y1={10} y2={128} stroke="var(--hair)" strokeDasharray="2 3" />
            <circle cx={px} cy={18} r={6} fill={i % 2 ? INK : "none"} stroke={INK} />
          </g>
        ))}
      </Svg>
    ),
  },
  {
    n: 9,
    title: "Renko",
    cat: "Jenis carta",
    summary: "Bata saiz tetap — hanya bergerak bila harga bergerak cukup jauh.",
    explanation:
      "Carta Renko mengabaikan masa. Bata baharu hanya dilukis apabila harga bergerak sejumlah tetap (cth. RM0.05 atau 1 ATR). Ini menapis hingar kecil dan menjadikan trend serta S&R lebih jelas.",
    steps: ["Pilih saiz bata (cth. ATR 14).", "Dua bata searah selepas bata bertentangan.", "Bata bertentangan terbentuk melepasi paras SL.", "SL 2 bata dari entry."],
    diagram: () => (
      <Svg label="Bata Renko menaik dan menurun">
        {[0, 1, 2, 3, 4, 3, 4, 5, 6, 7].map((lvl, i, a) => {
          const prev = i ? a[i - 1] : -1;
          const up = lvl > prev;
          const base = up ? lvl : lvl + 1;
          return <rect key={i} x={18 + i * 21} y={y(15 + base * 10)} width={18} height={11.6} fill={up ? UP : DN} stroke="var(--canvas)" />;
        })}
      </Svg>
    ),
  },
  {
    n: 10,
    title: "Harmonic Patterns",
    cat: "Lanjutan",
    summary: "Corak 5 titik X-A-B-C-D berasaskan nisbah Fibonacci.",
    explanation:
      "Corak harmonic (Gartley, Bat, Butterfly, Crab) menggunakan nisbah Fibonacci tertentu antara kaki XA, AB, BC dan CD. Titik D ialah Potential Reversal Zone (PRZ). Contoh Gartley: B = 61.8% XA, D = 78.6% XA.",
    steps: ["XA dan AB memenuhi nisbah corak.", "Lilin penolakan di PRZ titik D.", "Tutupan melepasi titik X.", "SL di luar X; TP di 38.2% & 61.8% AD."],
    diagram: () => (
      <Svg label="Corak harmonic Gartley X A B C D">
        <P pts={[[14, 15], [70, 90], [110, 44], [150, 72], [200, 28]]} color={RED} w={2} />
        <P pts={[[14, 15], [110, 44], [200, 28]]} dash="3 3" color={MUTE} w={1} />
        {[
          [14, 6, "X"],
          [70, 96, "A"],
          [110, 35, "B"],
          [150, 78, "C"],
          [200, 19, "D"],
        ].map(([px, v, l]) => (
          <T key={l as string} x={px as number} v={v as number} color={INK}>
            {l}
          </T>
        ))}
      </Svg>
    ),
  },
  {
    n: 11,
    title: "Support & Resistance",
    cat: "Asas",
    used: true,
    summary: "Zon lantai permintaan dan siling penawaran; RBS selepas breakout.",
    explanation:
      "Support ialah zon di mana pembeli cukup kuat menghentikan kejatuhan; Resistance di mana penjual menghentikan kenaikan. Selepas ditembusi, resistance sering menjadi support baharu (Role Reversal). Lukis sebagai ZON, bukan satu garisan nipis.",
    steps: ["Zon disentuh ≥ 2 kali dengan penolakan jelas.", "Lantunan dari zon support / retest RBS.", "Tutupan di bawah zon.", "SL di bawah zon + penampan 1 tick."],
    diagram: () => (
      <Svg label="Harga melantun antara support dan resistance kemudian role reversal">
        <Zone top={72} bottom={66} color={RED} op={0.2} />
        <Zone top={30} bottom={24} color={UP} op={0.2} />
        <P pts={[[10, 30], [40, 70], [70, 27], [100, 70], [130, 28], [160, 88], [190, 70], [230, 100]]} w={2} />
        <T x={10} v={76} anchor="start" color={RED}>R → S</T>
        <T x={10} v={18} anchor="start" color={UP}>SUPPORT</T>
      </Svg>
    ),
  },
  {
    n: 12,
    title: "Dynamic S&R",
    cat: "Lokasi",
    summary: "EMA25 / VWAP sebagai lantai bergerak dalam trend.",
    explanation:
      "Dalam trend yang kuat, harga sering melantun dari garis bergerak (EMA25, EMA50, VWAP) dan bukan dari paras mendatar. Garis ini 'bergerak' bersama trend dan memberi lokasi entry yang konsisten.",
    steps: ["Harga di atas EMA25 > EMA50, cerun menaik.", "Sentuhan EMA25 + lilin penolakan.", "Tutupan di bawah EMA50.", "SL di bawah EMA50 atau HL terakhir."],
    diagram: () => (
      <Svg label="Harga melantun dari garis EMA menaik">
        <P pts={[[10, 18], [230, 78]]} color={RED} w={2} />
        <P pts={[[10, 30], [45, 40], [70, 33], [110, 58], [135, 46], [175, 74], [200, 64], [230, 92]]} w={1.6} />
        <T x={230} v={70} anchor="end" color={RED}>EMA25</T>
      </Svg>
    ),
  },
  {
    n: 13,
    title: "Trend Lines",
    cat: "Asas",
    summary: "Garisan pepenjuru menyambung 2–3 HL atau LH.",
    explanation:
      "Trend line menyambung titik-titik Higher Low dalam uptrend (atau Lower High dalam downtrend). Lebih banyak sentuhan, lebih sah garisan. Sudut yang terlalu curam jarang bertahan lama.",
    steps: ["Sekurang-kurangnya 2 sentuhan disahkan.", "Sentuhan ke-3/4 dengan lilin penolakan.", "Tutupan menembusi garisan.", "SL di bawah garisan + penampan."],
    diagram: () => (
      <Svg label="Trend line menaik menyambung tiga lembah">
        <P pts={[[20, 20], [220, 70]]} color={RED} w={1.6} />
        <P pts={[[20, 20], [55, 45], [80, 29], [120, 62], [140, 40], [180, 80], [200, 52], [228, 90]]} w={1.8} />
        {[[20, 20], [80, 29], [140, 40], [200, 52]].map(([px, v]) => (
          <circle key={px} cx={px} cy={y(v)} r={3.5} fill="none" stroke={RED} />
        ))}
      </Svg>
    ),
  },
  {
    n: 14,
    title: "Gann Angles / Gann Fan",
    cat: "Lokasi",
    used: true,
    summary: "Sudut harga-masa 1x1, 2x1, 1x2 sebagai support dinamik.",
    explanation:
      "Gann Fan dilukis dari titik pusingan penting dengan sudut tetap. Garisan 1x1 (satu unit harga bagi satu unit masa) dianggap keseimbangan; harga di atasnya = trend kuat. Skala carta mesti konsisten agar sudut bermakna.",
    steps: ["Pilih lembah pusingan yang jelas.", "Lantunan pada garisan 1x1 atau 2x1.", "Tutupan di bawah garisan 1x2.", "SL di bawah garisan seterusnya."],
    diagram: () => (
      <Svg label="Gann fan dengan sudut 2x1, 1x1 dan 1x2">
        {[
          [100, "2x1"],
          [62, "1x1"],
          [34, "1x2"],
        ].map(([v, l]) => (
          <g key={l as string}>
            <P pts={[[14, 8], [226, v as number]]} color={l === "1x1" ? RED : MUTE} w={l === "1x1" ? 1.8 : 1} dash={l === "1x1" ? undefined : "4 3"} />
            <T x={228} v={(v as number) + 3} anchor="end" color={l === "1x1" ? RED : MUTE}>
              {l}
            </T>
          </g>
        ))}
        <P pts={[[14, 8], [60, 30], [90, 22], [140, 50], [170, 40], [220, 70]]} w={1.6} />
      </Svg>
    ),
  },
  {
    n: 15,
    title: "Momentum Indicators / MACD",
    cat: "Momentum",
    summary: "MACD = EMA12 − EMA26; Signal = EMA9; Histogram = jarak.",
    explanation:
      "MACD mengukur pecutan trend. Persilangan MACD di atas Signal menunjukkan momentum menaik bertambah; histogram yang mengecil menunjukkan momentum melemah. Persilangan di bawah garis sifar selepas downtrend memberi isyarat pemulihan awal.",
    steps: ["Trend utama searah persilangan.", "MACD memotong Signal + struktur sah.", "Persilangan bertentangan sebelum entry.", "SL mengikut struktur harga, bukan MACD."],
    diagram: () => (
      <Svg label="MACD, garis signal dan histogram">
        <line x1={0} x2={240} y1={y(45)} y2={y(45)} stroke={MUTE} />
        {Array.from({ length: 22 }, (_, i) => {
          const v = Math.sin((i - 6) / 3.5) * 22;
          return <rect key={i} x={12 + i * 10} y={v > 0 ? y(45 + v) : y(45)} width={7} height={Math.abs(v) * 1.16} fill={v > 0 ? UP : DN} opacity={0.5} />;
        })}
        <P pts={Array.from({ length: 22 }, (_, i) => [15 + i * 10, 45 + Math.sin((i - 5) / 3.5) * 30] as [number, number])} color={RED} w={1.8} />
        <P pts={Array.from({ length: 22 }, (_, i) => [15 + i * 10, 45 + Math.sin((i - 7) / 3.5) * 26] as [number, number])} color={INK} w={1.2} dash="3 2" />
      </Svg>
    ),
  },
  {
    n: 16,
    title: "Oscillators / Stochastic",
    cat: "Momentum",
    summary: "Kedudukan close dalam julat 0–100; 20/80 sebagai zon ekstrem.",
    explanation:
      "Stochastic %K membandingkan harga tutup dengan julat High–Low tempoh tertentu. Bacaan di bawah 20 = oversold, di atas 80 = overbought. Dalam trend kuat, oscillator boleh kekal ekstrem lama — gunakan persilangan %K/%D searah trend.",
    steps: ["Trend utama menaik.", "%K memotong %D ke atas dari bawah 20.", "Harga membuat LL baharu selepas isyarat.", "SL di bawah lembah terkini."],
    diagram: () => (
      <Svg label="Stochastic berayun antara zon 20 dan 80">
        <Zone top={100} bottom={80} color={DN} op={0.1} />
        <Zone top={20} bottom={0} color={UP} op={0.1} />
        <H v={80} label="80" />
        <H v={20} label="20" />
        <P pts={Array.from({ length: 23 }, (_, i) => [10 + i * 10, 50 + Math.sin(i / 2.2) * 42] as [number, number])} color={RED} w={1.8} />
      </Svg>
    ),
  },
  {
    n: 17,
    title: "Divergence",
    cat: "Momentum",
    summary: "Harga LL tetapi RSI HL = tekanan jual melemah.",
    explanation:
      "Divergence menunjukkan harga dan momentum bercanggah. Bullish divergence (harga LL, RSI HL) memberi amaran kejatuhan semakin lemah; bearish divergence (harga HH, RSI LH) memberi amaran kenaikan semakin lemah. Tunggu pengesahan struktur.",
    steps: ["Dua lembah harga di zon support.", "Divergence + CHoCH / lilin pengesahan.", "Lembah harga ketiga yang lebih rendah.", "SL di bawah LL."],
    diagram: () => (
      <Svg label="Harga membuat lower low manakala RSI membuat higher low">
        <P pts={[[20, 95], [70, 60], [100, 78], [160, 52], [200, 75]]} w={1.8} />
        <P pts={[[70, 60], [160, 52]]} color={DN} w={1} dash="3 2" />
        <line x1={0} x2={240} y1={y(38)} y2={y(38)} stroke="var(--line)" />
        <P pts={[[20, 30], [70, 6], [100, 22], [160, 14], [200, 30]]} color={RED} w={1.6} />
        <P pts={[[70, 6], [160, 14]]} color={UP} w={1} dash="3 2" />
        <T x={230} v={4} anchor="end">RSI</T>
      </Svg>
    ),
  },
  {
    n: 18,
    title: "Volume / PVA",
    cat: "Asas",
    used: true,
    summary: "Harga naik + volum ≥ 1.5x = penyertaan sebenar.",
    explanation:
      "Price-Volume Analysis membaca harga bersama volum. Kenaikan dengan volum tinggi menunjukkan pengumpulan; kenaikan dengan volum nipis mudah gagal. Pullback dengan volum menurun ialah tanda sihat dalam uptrend.",
    steps: ["Bandingkan volum dengan purata 20 tempoh.", "Lilin kukuh dengan volum ≥ 1.5x.", "Lilin jualan besar dengan volum lebih tinggi.", "Saiz lebih kecil jika volum nipis (kecairan)."],
    diagram: () => (
      <Svg label="Bar volum dengan lonjakan semasa breakout">
        <Series closes={[40, 44, 42, 46, 45, 47, 46, 60, 64, 62, 66]} x0={20} dx={20} w={10} />
        {[22, 18, 20, 17, 19, 16, 52, 40, 22, 25].map((v, i) => (
          <rect key={i} x={15 + i * 20} y={128 - v * 0.6} width={10} height={v * 0.6} fill={v > 35 ? RED : MUTE} opacity={0.6} />
        ))}
        <line x1={10} x2={230} y1={128 - 20 * 0.6 * 1.5} y2={128 - 20 * 0.6 * 1.5} stroke={RED} strokeDasharray="3 2" />
      </Svg>
    ),
  },
  {
    n: 19,
    title: "Supply & Demand",
    cat: "Lokasi",
    summary: "Zon base sebelum lonjakan besar = jejak pesanan institusi.",
    explanation:
      "Zon Demand ialah kawasan konsolidasi pendek (base) sebelum harga melonjak meninggalkannya. Zon Supply sebaliknya. Zon segar (belum diuji) lebih kuat; setiap ujian melemahkan pesanan yang tinggal.",
    steps: ["Lonjakan kuat dari base 1–3 lilin.", "Ujian pertama ke zon segar + penolakan.", "Tutupan di bawah zon demand.", "SL di bawah zon; TP di zon supply bertentangan."],
    diagram: () => (
      <Svg label="Zon demand dan supply dengan harga kembali menguji">
        <Zone top={34} bottom={22} color={UP} op={0.2} />
        <Zone top={92} bottom={82} color={DN} op={0.2} />
        <P pts={[[10, 60], [40, 28], [60, 30], [90, 86], [110, 88], [140, 50], [170, 30], [200, 70], [230, 84]]} w={1.8} />
        <T x={230} v={14} anchor="end" color={UP}>DEMAND</T>
        <T x={230} v={96} anchor="end" color={DN}>SUPPLY</T>
      </Svg>
    ),
  },
  {
    n: 20,
    title: "Market Structure",
    cat: "Asas",
    summary: "HH + HL = uptrend; LH + LL = downtrend.",
    explanation:
      "Struktur pasaran ialah urutan puncak dan lembah. Selagi HH dan HL berterusan, uptrend sah. HL terakhir ialah paras pembatalan; penembusannya memberi amaran awal perubahan trend.",
    steps: ["Label HH/HL atau LH/LL pada timeframe utama.", "Entry selepas HL disahkan.", "Tutupan di bawah HL terakhir.", "SL di bawah HL; TP di HH seterusnya."],
    diagram: () => (
      <Svg label="Struktur pasaran higher high dan higher low">
        <P pts={[[10, 15], [50, 55], [80, 35], [125, 75], [155, 55], [200, 95], [230, 80]]} w={2} color={RED} />
        {[
          [50, 61, "HH", UP],
          [80, 27, "HL", UP],
          [125, 81, "HH", UP],
          [155, 47, "HL", UP],
          [200, 100, "HH", UP],
        ].map(([px, v, l, c], i) => (
          <T key={i} x={px as number} v={v as number} color={c as string}>
            {l}
          </T>
        ))}
      </Svg>
    ),
  },
  {
    n: 21,
    title: "BOS — Break of Structure",
    cat: "Setup",
    summary: "Penembusan HH searah trend — sambungan trend disahkan.",
    explanation:
      "BOS berlaku apabila harga menembusi puncak (dalam uptrend) atau lembah (dalam downtrend) terakhir searah trend semasa. Ia mengesahkan trend masih hidup. Entry yang baik biasanya pada unduran selepas BOS, bukan pada penembusan itu sendiri.",
    steps: ["Uptrend dengan HH/HL jelas.", "Tutupan di atas HH terakhir (BOS).", "Kembali di bawah HL sebelum BOS.", "Entry pada pullback; SL di bawah HL."],
    diagram: () => (
      <Svg label="Break of structure di atas puncak terdahulu">
        <H v={66} color={RED} label="BOS" />
        <P pts={[[10, 20], [60, 66], [100, 40], [150, 85], [180, 68], [230, 95]]} w={2} />
      </Svg>
    ),
  },
  {
    n: 22,
    title: "CHoCH — Change of Character",
    cat: "Setup",
    summary: "Penembusan pertama melawan struktur — amaran perubahan arah.",
    explanation:
      "Dalam downtrend, harga terus membuat LH dan LL. CHoCH bullish berlaku apabila harga menembusi LH terakhir buat kali pertama. Ia amaran awal — pengesahan datang dengan HL baharu dan BOS ke atas.",
    steps: ["Downtrend di zon demand / support utama.", "Tutupan di atas LH terakhir.", "LL baharu selepas CHoCH.", "SL di bawah LL; saiz kecil sehingga BOS."],
    diagram: () => (
      <Svg label="Change of character di atas lower high terakhir">
        <H v={55} color={RED} label="CHoCH" x1={90} />
        <P pts={[[10, 95], [40, 60], [65, 75], [90, 40], [115, 55], [140, 20], [175, 68], [200, 48], [230, 85]]} w={2} />
      </Svg>
    ),
  },
  {
    n: 23,
    title: "EMA25 / EMA50 / MA30 / MA200",
    cat: "Trend",
    used: true,
    summary: "Penapis trend: harga > EMA25 > EMA50 > MA200.",
    explanation:
      "EMA25 dan EMA50 mengukur trend sederhana; MA30 (mingguan) dan MA200 (harian) mengukur trend jangka panjang. Susunan menaik (harga > EMA25 > EMA50 > MA200) ialah konteks terbaik untuk mencari setup beli.",
    steps: ["Susunan EMA menaik, cerun positif.", "Pullback ke EMA25/EMA50 + penolakan.", "Tutupan di bawah EMA50 (atau MA200).", "SL di bawah EMA50."],
    diagram: () => (
      <Svg label="EMA25 dan EMA50 dengan golden cross">
        <P pts={[[10, 60], [70, 40], [120, 45], [180, 70], [230, 92]]} color={RED} w={2} />
        <P pts={[[10, 70], [70, 55], [120, 50], [180, 62], [230, 78]]} color={INK} w={1.5} dash="5 3" />
        <P pts={[[10, 30], [230, 50]]} color={MUTE} w={1} />
        <circle cx={112} cy={y(47)} r={5} fill="none" stroke={UP} strokeWidth={1.6} />
        <T x={230} v={55} anchor="end">MA200</T>
      </Svg>
    ),
  },
  {
    n: 24,
    title: "RSI(14) & screening weekly 60–80",
    cat: "Momentum",
    used: true,
    summary: "RSI Weekly 60–80 = pemimpin momentum; cari pullback harian.",
    explanation:
      "RSI(14) mengukur kekuatan relatif kenaikan berbanding kejatuhan. Penapisan RSI Weekly 60–80 memilih kaunter dengan momentum kukuh tetapi belum terlampau panas. Kemudian, carta harian digunakan untuk mencari pullback ke EMA25.",
    steps: ["RSI Weekly dalam julat 60–80.", "Pullback harian ke EMA25, RSI harian 40–50.", "RSI Weekly jatuh bawah 50.", "Risiko 1%; SL di bawah EMA50 harian."],
    diagram: () => (
      <Svg label="RSI kekal dalam jalur 60 hingga 80">
        <Zone top={80} bottom={60} color={UP} op={0.15} />
        <H v={70} label="70" />
        <H v={30} label="30" />
        <P pts={Array.from({ length: 23 }, (_, i) => [10 + i * 10, 64 + Math.sin(i / 1.8) * 10 + (i < 4 ? (4 - i) * -8 : 0)] as [number, number])} color={RED} w={1.8} />
      </Svg>
    ),
  },
  {
    n: 25,
    title: "VWAP / Weekly / Anchored",
    cat: "Lokasi",
    summary: "Harga purata berwajaran volum — penanda kos institusi.",
    explanation:
      "VWAP harian ditetapkan semula setiap sesi; VWAP mingguan setiap minggu; Anchored VWAP bermula dari peristiwa pilihan anda (keputusan suku tahun, breakout). Harga di atas VWAP = pembeli dalam untung dan mengawal.",
    steps: ["Harga di atas VWAP/AVWAP utama.", "Ujian semula VWAP dengan penolakan.", "Tutupan di bawah VWAP + kehilangan momentum.", "SL di bawah VWAP − 0.5 ATR."],
    diagram: () => (
      <Svg label="Harga dan garis VWAP anchored">
        <P pts={[[10, 30], [50, 45], [90, 52], [140, 58], [190, 64], [230, 70]]} color={RED} w={2} />
        <P pts={[[10, 30], [30, 55], [55, 42], [80, 70], [105, 54], [130, 80], [160, 60], [190, 88], [230, 96]]} w={1.6} />
        <line x1={10} x2={10} y1={10} y2={128} stroke={RED} strokeDasharray="2 2" />
        <T x={14} v={96} anchor="start" color={RED}>ANCHOR</T>
      </Svg>
    ),
  },
  {
    n: 26,
    title: "Validasi & Pembatalan Setup",
    cat: "Checklist",
    summary: "01 Konteks · 02 Pencetus · 03 Pembatalan · 04 Saiz Posisi.",
    explanation:
      "Setiap dagangan perlu melepasi empat semakan. Tanpa paras pembatalan yang jelas, anda tidak tahu bila idea anda salah — dan tanpa itu, saiz posisi tidak boleh dikira.",
    steps: ["Trend & lokasi jelas pada timeframe utama.", "Isyarat khusus berlaku (tutupan, volum).", "Paras yang membuktikan idea salah ditetapkan.", "Lot = Risiko ÷ (Entry − Pembatalan)."],
    diagram: () => (
      <Svg label="Senarai semak empat langkah">
        {["01 KONTEKS", "02 PENCETUS", "03 PEMBATALAN", "04 SAIZ POSISI"].map((s, i) => (
          <g key={s}>
            <rect x={20} y={14 + i * 28} width={18} height={18} fill="none" stroke={i < 3 ? UP : RED} strokeWidth={1.5} />
            {i < 3 && <path d={`M24 ${23 + i * 28} l4 4 l7 -9`} stroke={UP} strokeWidth={2} fill="none" />}
            <text x={48} y={27 + i * 28} fontSize={11} fill={INK} fontFamily="var(--font-mono)">
              {s}
            </text>
          </g>
        ))}
      </Svg>
    ),
  },
  {
    n: 27,
    title: "Swing Trading",
    cat: "Gaya dagangan",
    summary: "Pegang beberapa hari–minggu, tangkap satu kaki trend.",
    explanation:
      "Swing trading menangkap satu pergerakan (kaki) dalam trend menggunakan carta Daily/4H. Sesuai untuk yang bekerja — analisis waktu malam, pesanan diletak awal. Risiko overnight/gap perlu diambil kira dalam saiz.",
    steps: ["Trend Daily menaik, RSI W 60–80.", "Pullback ke EMA25 + lilin penolakan.", "Tutupan di bawah HL / EMA50.", "Risiko 1%; ambil kira risiko gap."],
    diagram: () => (
      <Svg label="Swing trade menangkap satu kaki trend">
        <P pts={[[10, 20], [50, 50], [80, 38], [130, 78], [160, 62], [230, 95]]} w={1.8} />
        <Zone top={82} bottom={38} color={UP} x1={80} x2={130} op={0.15} />
        <T x={105} v={26} color={UP}>SWING</T>
      </Svg>
    ),
  },
  {
    n: 28,
    title: "Intraday",
    cat: "Gaya dagangan",
    summary: "Buka dan tutup pada hari yang sama — tiada risiko overnight.",
    explanation:
      "Intraday trader menggunakan carta 5m–15m dan VWAP harian. Semua posisi ditutup sebelum pasaran tutup. Kos transaksi dan spread lebih ketara — pilih kaunter cair dengan julat harian (ATR) mencukupi.",
    steps: ["Kaunter cair, ATR% ≥ 2.5, berita/katalis.", "Tutupan 15m di atas julat pembukaan / VWAP.", "Kembali di bawah VWAP.", "SL ketat; keluar sebelum 16:45 MYT."],
    diagram: () => (
      <Svg label="Pergerakan intraday sekitar VWAP">
        <P pts={[[10, 50], [230, 62]]} color={RED} w={1.6} />
        <P pts={[[10, 50], [30, 42], [50, 58], [70, 46], [90, 66], [110, 60], [130, 76], [150, 68], [170, 82], [200, 74], [230, 86]]} w={1.6} />
        <line x1={20} x2={20} y1={10} y2={128} stroke={MUTE} strokeDasharray="2 2" />
        <line x1={225} x2={225} y1={10} y2={128} stroke={MUTE} strokeDasharray="2 2" />
        <T x={22} v={4} anchor="start">09:00</T>
        <T x={223} v={4} anchor="end">17:00</T>
      </Svg>
    ),
  },
  {
    n: 29,
    title: "Scalping",
    cat: "Gaya dagangan",
    summary: "Pergerakan kecil dan pantas; kos & kecairan amat kritikal.",
    explanation:
      "Scalper mengambil pergerakan beberapa tick, berulang kali. Ia memerlukan kos transaksi sangat rendah, spread ketat, dan pelaksanaan pantas. Di Bursa, caj minimum RM8 sering memakan keuntungan scalping kecil — kira titik pulang modal dahulu.",
    steps: ["Kaunter sangat cair, spread 1 tick.", "Tekanan bid/queue jelas.", "Pergerakan 1–2 tick melawan.", "Pastikan sasaran > titik pulang modal + caj."],
    diagram: () => (
      <Svg label="Beberapa pergerakan kecil scalping">
        <P pts={[[10, 50], [30, 56], [45, 52], [65, 60], [80, 55], [100, 63], [115, 58], [135, 66], [150, 61], [170, 69], [190, 64], [230, 72]]} w={1.6} />
        {[30, 65, 100, 135, 170].map((px) => (
          <circle key={px} cx={px} cy={y(px === 30 ? 56 : px === 65 ? 60 : px === 100 ? 63 : px === 135 ? 66 : 69)} r={3} fill={UP} />
        ))}
      </Svg>
    ),
  },
  {
    n: 30,
    title: "BTST saham",
    cat: "Gaya dagangan",
    summary: "Beli tutupan kuat hari ini, jual sesi pagi esok.",
    explanation:
      "BTST (Buy Today Sell Tomorrow) membeli kaunter yang menutup berhampiran paras tertinggi harian dengan volum tinggi (selalunya breakout) menjelang tutup pasaran, dan menjual pada kekuatan pembukaan esok. Risiko: gap down jika berita negatif semalaman.",
    steps: ["Breakout harian, tutup di 20% teratas julat.", "Beli 16:30–16:50 MYT; volum ≥ 1.5x.", "Buka esok di bawah harga beli − 1 ATR.", "Saiz lebih kecil (risiko gap); jual 09:00–10:00."],
    diagram: () => (
      <Svg label="Beli pada tutup kuat dan jual pada gap up esok">
        <K x={70} o={30} c={70} h={74} l={28} w={22} />
        <K x={150} o={82} c={88} h={95} l={78} w={22} />
        <line x1={110} x2={110} y1={10} y2={128} stroke={MUTE} strokeDasharray="2 2" />
        <T x={70} v={8}>16:50 BELI</T>
        <T x={150} v={66} color={UP}>09:15 JUAL</T>
      </Svg>
    ),
  },
  {
    n: 31,
    title: "BTST opsyen",
    cat: "Gaya dagangan",
    summary: "Kontrak opsyen US — theta & IV boleh menghakis premium.",
    explanation:
      "BTST opsyen membeli kontrak call/put sebelum tutup pasaran US dan menjual esok. Selain arah, nilai opsyen dipengaruhi pereputan masa (theta) dan volatiliti tersirat (IV). Kerugian 100% premium adalah mungkin. Hanya untuk modal risiko kecil; status Syariah instrumen derivatif perlu dinilai berasingan.",
    steps: ["Katalis jelas, IV tidak terlampau tinggi.", "Saham dasar tutup kuat searah.", "Saham dasar buka melawan arah.", "Premium = risiko maksimum; ≤ 0.5% modal."],
    diagram: () => (
      <Svg label="Pereputan nilai masa opsyen">
        <P pts={Array.from({ length: 22 }, (_, i) => [10 + i * 10, 10 + 80 * Math.sqrt((21 - i) / 21)] as [number, number])} color={RED} w={2} />
        <T x={20} v={95} anchor="start">PREMIUM</T>
        <T x={225} v={14} anchor="end">TAMAT</T>
      </Svg>
    ),
  },
  {
    n: 32,
    title: "Position sizing & pengurusan risiko",
    cat: "Risiko",
    summary: "Unit = Risiko ÷ (Entry − SL); bundar ke bawah ke 100 unit.",
    explanation:
      "Saiz posisi ditentukan oleh jarak ke henti rugi dan risiko % yang anda sanggup. Henti rugi lebar = lot lebih kecil; henti rugi rapat = lot lebih besar. Risiko ringgit kekal sama.",
    steps: ["Tentukan risiko % (1%–2%).", "Tetapkan entry & SL dari struktur.", "Jangan alih SL menjauh selepas masuk.", "Lot = floor(Risiko ÷ (Entry − SL) ÷ 100)."],
    diagram: () => (
      <Svg label="Jarak entry ke stop loss menentukan saiz posisi">
        <H v={70} color={INK} label="ENTRY" />
        <H v={45} color={DN} label="STOP LOSS" />
        <H v={110} color={UP} label="TP (1:2)" />
        <rect x={40} y={y(70)} width={40} height={y(45) - y(70)} fill={DN} opacity={0.2} />
        <rect x={40} y={y(110)} width={40} height={y(70) - y(110)} fill={UP} opacity={0.15} />
        <T x={60} v={56} color={DN}>1R</T>
        <T x={60} v={88} color={UP}>2R</T>
      </Svg>
    ),
  },
  {
    n: 33,
    title: "Emotion & disiplin",
    cat: "Risiko",
    summary: "Nilai diri dengan disiplin ikut pelan, bukan hasil satu dagangan.",
    explanation:
      "FOMO membuat anda mengejar harga; revenge trading membuat anda menggandakan risiko selepas rugi. Kedua-duanya diatasi dengan peraturan bertulis: had rugi harian, had bilangan dagangan, dan skor disiplin dalam jurnal.",
    steps: ["Pelan bertulis sebelum pasaran dibuka.", "Masuk hanya bila semua syarat dipenuhi.", "Had rugi harian dicapai → berhenti.", "Saiz tetap; tiada gandaan selepas rugi."],
    diagram: () => (
      <Svg label="Keluk ekuiti disiplin berbanding emosi">
        <P pts={[[10, 40], [50, 46], [80, 43], [120, 54], [150, 51], [190, 62], [230, 70]]} color={UP} w={2} />
        <P pts={[[10, 40], [40, 62], [60, 30], [90, 70], [120, 20], [150, 40], [190, 10], [230, 15]]} color={DN} w={1.4} dash="4 3" />
        <T x={230} v={76} anchor="end" color={UP}>DISIPLIN</T>
        <T x={230} v={22} anchor="end" color={DN}>EMOSI</T>
      </Svg>
    ),
  },
];
