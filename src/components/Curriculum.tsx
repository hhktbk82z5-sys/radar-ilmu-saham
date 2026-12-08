"use client";

import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import {
  Activity,
  CandlestickChart,
  Check,
  ChevronDown,
  Clock,
  Crosshair,
  Lightbulb,
  Ruler,
  Search,
  ShieldCheck,
  Sprout,
  Target,
  Waves,
  X,
  type LucideIcon,
} from "lucide-react";
import { ACADEMY } from "@/data/academy32";
import { GLOSSARY, LETTERS } from "@/data/glossaryAZ";
import { KNOWLEDGE, K_CATEGORIES, type KCategory, type KnowledgeCard } from "@/data/knowledge33";
import { LESSON_MINUTES, LEVEL_TONE, MODULE_META, TAKEAWAYS } from "@/data/modules";
import { useLocalStorage } from "@/hooks/useLocalStorage";
import { useApp, type CurriculumTab } from "./AppProvider";
import { LessonLab } from "./LessonLab";
import { Kicker, Pill, cx } from "./ui";

const MODULE_ICON: Record<string, LucideIcon> = {
  Sprout,
  CandlestickChart,
  Crosshair,
  Activity,
  Ruler,
  Waves,
  ShieldCheck,
  Target,
};

const TABS: { id: CurriculumTab; label: string }[] = [
  { id: "akademi", label: "Akademi A–Z (32 Pelajaran)" },
  { id: "pusat", label: "Pusat Ilmu (33 Kad Visual)" },
  { id: "kamus", label: "Kamus Istilah A–Z" },
];

const norm = (s: string) => s.toLowerCase().normalize("NFKD");

export function Curriculum() {
  const { curriculumTab: tab, setCurriculumTab: setTab } = useApp();
  const [query, setQuery] = useState("");
  const [done, setDone] = useLocalStorage<number[]>("ris-selesai", []);
  const q = norm(query.trim());

  const lessons = useMemo(
    () =>
      q
        ? ACADEMY.filter((l) => norm([l.title, l.keywords.join(" "), l.explanation, l.moduleTitle].join(" ")).includes(q))
        : ACADEMY,
    [q],
  );
  const cards = useMemo(
    () => (q ? KNOWLEDGE.filter((k) => norm([k.title, k.summary, k.explanation, k.cat].join(" ")).includes(q)) : KNOWLEDGE),
    [q],
  );
  const terms = useMemo(() => {
    const out: Record<string, typeof GLOSSARY.A> = {};
    for (const L of LETTERS) {
      const list = q ? GLOSSARY[L].filter((t) => norm(t.term + " " + t.def).includes(q)) : GLOSSARY[L];
      if (list.length) out[L] = list;
    }
    return out;
  }, [q]);

  const count = tab === "akademi" ? lessons.length : tab === "pusat" ? cards.length : Object.values(terms).flat().length;

  return (
    <section id="kurikulum" aria-labelledby="kurikulum-title" className="grid grid-cols-1 border-b border-hair lg:grid-cols-[38fr_62fr]">
      <div className="border-b border-hair lg:border-b-0 lg:border-r">
        <div className="lg:sticky lg:top-14 lg:max-h-[calc(100dvh-3.5rem)] lg:overflow-y-auto scroll-thin">
          <div className="flex gap-4 px-4 pt-10 sm:px-8 lg:pt-14">
            <span aria-hidden className="w-1 shrink-0 bg-crimson" />
            <div>
              <Kicker>
                <span className="text-crimson">02</span> / Kurikulum Lengkap
              </Kicker>
              <h2 id="kurikulum-title" className="display mt-3 text-[clamp(2.25rem,5vw,4.5rem)] text-ink">
                Ilmu saham dari kosong ke mahir.
              </h2>
            </div>
          </div>
          <p className="display px-4 pt-6 text-[clamp(5rem,12vw,9rem)] text-crimson sm:px-8" aria-label="32 pelajaran dan lebih">
            32+
          </p>

          <div className="px-4 pt-6 sm:px-8">
            <label htmlFor="cari-topik" className="num text-[10px] uppercase tracking-wider text-mute">
              Cari topik
            </label>
            <div className="relative mt-1">
              <Search aria-hidden className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-faint" />
              <input
                id="cari-topik"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Cari topik: Fibonacci, FVG, Candlestick, Lot, RSI..."
                className="field !pl-9 !font-sans"
              />
            </div>
            <p className="num mt-1 text-[11px] text-faint" aria-live="polite">
              {query ? `${count} hasil dalam tab ini` : " "}
            </p>
          </div>

          <div className="px-4 pt-4 sm:px-8">
            <div className="num flex items-baseline justify-between text-[11px] uppercase tracking-wider">
              <span className="text-mute">Kemajuan Akademi</span>
              <span className="font-bold text-ink">
                {done.length}/32 Selesai
              </span>
            </div>
            <div
              className="mt-2 h-2 rounded-[2px] border border-line bg-canvas"
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={32}
              aria-valuenow={done.length}
              aria-label="Pelajaran selesai"
            >
              <div className="h-full bg-crimson transition-[width] duration-300" style={{ width: `${(done.length / 32) * 100}%` }} />
            </div>
          </div>

          <div role="tablist" aria-orientation="vertical" aria-label="Kandungan kurikulum" className="mt-8 border-t border-hair">
            {TABS.map((t, i) => (
              <button
                key={t.id}
                id={`tab-${t.id}`}
                role="tab"
                type="button"
                aria-selected={tab === t.id}
                aria-controls={`panel-${t.id}`}
                tabIndex={tab === t.id ? 0 : -1}
                onClick={() => setTab(t.id)}
                onKeyDown={(e) => {
                  if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;
                  e.preventDefault();
                  const next = TABS[(i + (e.key === "ArrowDown" ? 1 : TABS.length - 1)) % TABS.length];
                  setTab(next.id);
                  document.getElementById(`tab-${next.id}`)?.focus();
                }}
                className={cx(
                  "num flex min-h-[52px] w-full cursor-pointer items-center justify-between border-b border-hair px-4 text-left text-[12px] uppercase tracking-wider transition-colors duration-150 sm:px-8",
                  tab === t.id ? "bg-crimson text-white" : "text-ink hover:bg-panel",
                )}
              >
                <span>
                  <span className="mr-3 opacity-70">0{i + 1}</span>
                  {t.label}
                </span>
                <span aria-hidden>→</span>
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="min-w-0">
        <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`}>
          {tab === "akademi" && <AcademyList lessons={lessons} done={done} setDone={setDone} />}
          {tab === "pusat" && <KnowledgeGrid cards={cards} />}
          {tab === "kamus" && <Glossary terms={terms} />}
        </div>
      </div>
    </section>
  );
}

function AcademyList({ lessons, done, setDone }: { lessons: typeof ACADEMY; done: number[]; setDone: (f: (p: number[]) => number[]) => void }) {
  const [open, setOpen] = useState<number | null>(1);
  if (!lessons.length) return <p className="p-8 text-mute">Tiada pelajaran sepadan. Cuba kata kunci lain.</p>;
  return (
    <ol>
      {lessons.map((l) => {
        const isOpen = open === l.n;
        const isDone = done.includes(l.n);
        const meta = MODULE_META[l.module];
        const accent = meta?.accent ?? "#e0574a";
        const Icon = meta ? MODULE_ICON[meta.icon] : undefined;
        const takeaway = TAKEAWAYS[l.n];
        const style = { "--accent": accent } as CSSProperties;
        return (
          <li key={l.n} className="border-b border-hair" style={style}>
            <h3>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls={`lesson-${l.n}`}
                onClick={() => setOpen(isOpen ? null : l.n)}
                className={cx("flex w-full cursor-pointer items-center gap-4 px-4 py-4 text-left transition-colors duration-150 hover:bg-panel sm:px-8", isOpen && "bg-panel")}
              >
                <span className="display w-14 shrink-0 text-4xl tabular-nums" style={{ color: accent }}>
                  {String(l.n).padStart(2, "0")}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="num flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] uppercase tracking-wider text-mute">
                    {Icon && <Icon aria-hidden className="h-3.5 w-3.5" style={{ color: accent }} />}
                    <span>Modul {l.module} · {l.moduleTitle}</span>
                    {meta && <span className={cx("rounded-[2px] border px-1.5 py-0.5 text-[9px]", LEVEL_TONE[meta.level])}>{meta.level}</span>}
                  </span>
                  <span className="mt-1.5 block text-[15px] font-semibold text-ink sm:text-base">{l.title}</span>
                </span>
                <span className="num hidden items-center gap-1 text-[10px] uppercase tracking-wider text-faint sm:flex">
                  <Clock aria-hidden className="h-3.5 w-3.5" /> {LESSON_MINUTES} min
                </span>
                {isDone && (
                  <span className="num flex items-center gap-1 text-[10px] uppercase text-up">
                    <Check aria-hidden className="h-4 w-4" />
                    <span className="hidden sm:inline">Selesai</span>
                  </span>
                )}
                <ChevronDown aria-hidden className={cx("h-5 w-5 shrink-0 text-mute transition-transform duration-150", isOpen && "rotate-180")} />
              </button>
            </h3>
            {isOpen && (
              <div id={`lesson-${l.n}`} className="space-y-6 px-4 pb-8 pt-2 sm:px-8">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="num rounded-[2px] px-2 py-1 text-[10px] font-bold uppercase tracking-wider mod-chip">
                    Modul {l.module} · Pelajaran {l.n} / 32
                  </span>
                  {meta && <span className="num text-[10px] uppercase tracking-wider text-mute">{meta.blurb}</span>}
                </div>
                {takeaway && (
                  <div className="flex items-start gap-3 rounded-[2px] border border-line bg-panel p-4 mod-chip">
                    <Lightbulb aria-hidden className="mt-0.5 h-5 w-5 shrink-0" style={{ color: accent }} />
                    <div>
                      <p className="num text-[10px] font-bold uppercase tracking-wider" style={{ color: accent }}>
                        Poin Penting
                      </p>
                      <p className="mt-1 max-w-[64ch] text-[14px] font-medium leading-relaxed text-ink">{takeaway}</p>
                    </div>
                  </div>
                )}
                <div className="border-l-2 pl-4" style={{ borderColor: accent }}>
                  <p className="num text-[10px] uppercase tracking-wider text-mute">Bermula Dengan Kisah</p>
                  <p className="mt-2 max-w-[68ch] text-[15px] italic leading-relaxed text-ink">{l.story}</p>
                </div>
                <div>
                  <p className="num text-[10px] uppercase tracking-wider text-mute">Penerangan Lengkap & Formula</p>
                  <p className="mt-2 max-w-[68ch] text-[15px] leading-relaxed text-ink">{l.explanation}</p>
                  {l.formula.length > 0 && (
                    <ul className="mt-3 space-y-1 rounded-[2px] border border-line bg-panel p-3">
                      {l.formula.map((f) => (
                        <li key={f} className="num text-[12px] text-ink">
                          <span className="text-crimson">ƒ </span>
                          {f}
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <div>
                  <p className="num text-[10px] uppercase tracking-wider text-mute">Contoh Praktikal</p>
                  <div className="mt-2 grid gap-px overflow-hidden rounded-[2px] border border-line bg-line sm:grid-cols-2">
                    <div className="bg-panel p-4">
                      <p className="num text-[10px] font-bold uppercase tracking-wider text-ink">Bursa Malaysia · RM</p>
                      <p className="mt-2 text-[14px] leading-relaxed text-mute">{l.exampleMY}</p>
                    </div>
                    <div className="bg-panel p-4">
                      <p className="num text-[10px] font-bold uppercase tracking-wider text-ink">US Stocks · USD</p>
                      <p className="mt-2 text-[14px] leading-relaxed text-mute">{l.exampleUS}</p>
                    </div>
                  </div>
                </div>
                <LessonLab lesson={l} />
                <button
                  type="button"
                  aria-pressed={isDone}
                  onClick={() => setDone((p) => (p.includes(l.n) ? p.filter((x) => x !== l.n) : [...p, l.n].sort((a, b) => a - b)))}
                  className={cx(
                    "num inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-[2px] border px-4 text-[12px] font-bold uppercase tracking-wider",
                    isDone ? "border-up text-up" : "border-ink text-ink hover:bg-ink hover:text-canvas",
                  )}
                >
                  <Check aria-hidden className="h-4 w-4" />
                  {isDone ? "Ditanda selesai" : "Tandakan pelajaran selesai"}
                </button>
              </div>
            )}
          </li>
        );
      })}
    </ol>
  );
}

function KnowledgeGrid({ cards }: { cards: KnowledgeCard[] }) {
  const [cat, setCat] = useState<"Semua" | KCategory>("Semua");
  const [active, setActive] = useState<KnowledgeCard | null>(null);
  const dlg = useRef<HTMLDialogElement>(null);
  const opener = useRef<HTMLElement | null>(null);
  const list = cat === "Semua" ? cards : cards.filter((c) => c.cat === cat);

  useEffect(() => {
    if (active && dlg.current && !dlg.current.open) dlg.current.showModal();
  }, [active]);

  return (
    <div>
      <div className="flex gap-2 overflow-x-auto border-b border-hair px-4 py-4 scroll-thin sm:px-8" role="toolbar" aria-label="Kategori Pusat Ilmu">
        {K_CATEGORIES.map((c) => (
          <Pill key={c} active={cat === c} onClick={() => setCat(c)}>
            {c}
          </Pill>
        ))}
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3">
        {list.map((k) => (
          <button
            key={k.n}
            type="button"
            onClick={(e) => {
              opener.current = e.currentTarget;
              setActive(k);
            }}
            className="flex cursor-pointer flex-col border-b border-r border-hair text-left transition-colors duration-150 hover:bg-panel"
          >
            <div className="border-b border-hair bg-panel/60 p-3">{k.diagram()}</div>
            <div className="flex flex-1 flex-col gap-2 p-4">
              <div className="flex items-center justify-between gap-2">
                <span className="num text-[10px] uppercase tracking-wider text-crimson">{String(k.n).padStart(2, "0")}</span>
                <span className="num text-[10px] uppercase tracking-wider text-mute">
                  {k.cat}
                  {k.used && <span className="ml-1 text-up">· Digunakan</span>}
                </span>
              </div>
              <p className="text-[15px] font-semibold text-ink">{k.title}</p>
              <p className="text-[13px] leading-relaxed text-mute">{k.summary}</p>
            </div>
          </button>
        ))}
        {!list.length && <p className="col-span-full p-8 text-mute">Tiada kad dalam kategori ini untuk carian semasa.</p>}
      </div>

      <dialog
        ref={dlg}
        onClose={() => {
          setActive(null);
          opener.current?.focus();
        }}
        onClick={(e) => {
          if (e.target === dlg.current) dlg.current?.close();
        }}
        aria-labelledby="kad-title"
        className="glass-strong m-auto w-[min(760px,calc(100vw-2rem))] max-h-[90dvh] rounded-2xl p-0"
      >
        {active && (
          <div className="flex max-h-[90dvh] flex-col">
            <div className="flex items-start justify-between gap-4 border-b border-hair p-5">
              <div>
                <p className="num text-[10px] uppercase tracking-wider text-crimson">
                  Pusat Ilmu · {String(active.n).padStart(2, "0")} / 33 · {active.cat}
                  {active.used && " · Digunakan"}
                </p>
                <h3 id="kad-title" className="display mt-2 text-4xl text-ink">
                  {active.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => dlg.current?.close()}
                className="grid h-11 w-11 shrink-0 cursor-pointer place-items-center rounded-[2px] border border-line text-ink hover:border-ink"
                aria-label="Tutup kad"
              >
                <X aria-hidden className="h-5 w-5" />
              </button>
            </div>
            <div className="overflow-y-auto scroll-thin">
              <div className="border-b border-hair bg-panel p-5">{active.diagram()}</div>
              <p className="p-5 text-[15px] leading-relaxed text-ink">{active.explanation}</p>
              <ol className="grid grid-cols-1 border-t border-hair sm:grid-cols-2">
                {["Konteks", "Pencetus", "Pembatalan", "Saiz Posisi"].map((h, i) => (
                  <li key={h} className={cx("border-b border-hair p-5", i % 2 === 0 && "sm:border-r")}>
                    <p className="num text-[11px] font-bold uppercase tracking-wider text-crimson">
                      0{i + 1} {h}
                    </p>
                    <p className="mt-1 text-[14px] leading-relaxed text-mute">{active.steps[i]}</p>
                  </li>
                ))}
              </ol>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}

function Glossary({ terms }: { terms: Record<string, (typeof GLOSSARY)["A"]> }) {
  const letters = Object.keys(terms);
  return (
    <div>
      <nav aria-label="Lompat ke huruf" className="flex flex-wrap border-b border-hair">
        {LETTERS.map((L) => {
          const has = letters.includes(L);
          return has ? (
            <a key={L} href={`#kamus-${L}`} className="num grid h-11 w-11 place-items-center border-r border-hair text-[13px] font-bold text-ink hover:bg-crimson hover:text-white">
              {L}
            </a>
          ) : (
            <span key={L} className="num grid h-11 w-11 place-items-center border-r border-hair text-[13px] text-faint" aria-hidden>
              {L}
            </span>
          );
        })}
      </nav>
      {!letters.length && <p className="p-8 text-mute">Tiada istilah sepadan.</p>}
      {letters.map((L) => (
        <div key={L} id={`kamus-${L}`} className="grid grid-cols-[64px_1fr] border-b border-hair sm:grid-cols-[96px_1fr]">
          <p className="display border-r border-hair p-4 text-5xl text-crimson">{L}</p>
          <dl>
            {terms[L].map((t) => (
              <div key={t.term} className="border-b border-hair p-4 last:border-b-0">
                <dt className="text-[15px] font-semibold text-ink">{t.term}</dt>
                <dd className="mt-1 text-[14px] leading-relaxed text-mute">{t.def}</dd>
                <dd className="num mt-1 text-[12px] text-faint">
                  <span className="text-crimson">Contoh:</span> {t.ex}
                </dd>
              </div>
            ))}
          </dl>
        </div>
      ))}
    </div>
  );
}
