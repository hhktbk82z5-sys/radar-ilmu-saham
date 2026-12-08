"use client";

import type { ReactNode } from "react";
import type { ShariahStatus } from "@/lib/types";
import { SHARIAH_LABEL } from "@/data/universe";
import { motion } from "framer-motion";

export function cx(...c: (string | false | null | undefined)[]) {
  return c.filter(Boolean).join(" ");
}

export function Kicker({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx("num text-[11px] uppercase tracking-[0.18em] text-mute", className)}>{children}</p>;
}

export function SectionHead({
  index,
  kicker,
  title,
  aside,
  id,
}: {
  index: string;
  kicker: string;
  title: ReactNode;
  aside?: ReactNode;
  id?: string;
}) {
  return (
    <header className="grid grid-cols-1 border-b border-hair lg:grid-cols-[minmax(0,1fr)_auto]">
      <div className="flex gap-4 px-4 py-8 sm:px-8 lg:py-12">
        <span aria-hidden className="mt-1 w-1 shrink-0 self-stretch bg-crimson" />
        <div>
          <Kicker>
            <span className="text-crimson">{index}</span> / {kicker}
          </Kicker>
          <motion.h2
            id={id}
            className="hero-type mt-3 text-[clamp(2.4rem,6vw,5.5rem)] text-ink"
            initial={{ opacity: 0, y: 28, filter: "blur(10px)" }}
            whileInView={{ opacity: 1, y: 0, filter: "blur(0px)" }}
            viewport={{ once: true, margin: "-40px" }}
            transition={{ duration: 0.9, ease: [0.22, 1, 0.36, 1] }}
          >
            {title}
          </motion.h2>
        </div>
      </div>
      {aside && <div className="flex items-end border-t border-hair px-4 py-4 sm:px-8 lg:border-l lg:border-t-0 lg:py-12">{aside}</div>}
    </header>
  );
}

export function Pill({
  active,
  onClick,
  children,
  controls,
}: {
  active?: boolean;
  onClick?: () => void;
  children: ReactNode;
  controls?: string;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      aria-controls={controls}
      onClick={onClick}
      className={cx(
        "num min-h-[36px] cursor-pointer whitespace-nowrap rounded-[2px] border px-3 py-1.5 text-[11px] uppercase tracking-wider transition-colors duration-150",
        active ? "border-crimson bg-crimson text-white" : "border-line bg-panel text-mute hover:border-ink hover:text-ink",
      )}
    >
      {children}
    </button>
  );
}

export function ShariahTag({ status, refText }: { status: ShariahStatus; refText?: string }) {
  const tone =
    status === "patuh" ? "border-up/50 text-up" : status === "tidak" ? "border-down/50 text-down" : "border-line text-mute";
  return (
    <span className={cx("num inline-flex items-center gap-1 rounded-[2px] border px-1.5 py-0.5 text-[10px] uppercase tracking-wider", tone)} title={refText}>
      <span aria-hidden>{status === "patuh" ? "◆" : status === "tidak" ? "✕" : "?"}</span>
      {SHARIAH_LABEL[status]}
    </span>
  );
}

export function Change({ value, className }: { value: number; className?: string }) {
  const up = value > 0;
  const down = value < 0;
  return (
    <span className={cx("num", up ? "text-up" : down ? "text-down" : "text-mute", className)}>
      <span aria-hidden>{up ? "▲ " : down ? "▼ " : "■ "}</span>
      {up ? "+" : down ? "−" : ""}
      {Math.abs(value).toFixed(2)}%
    </span>
  );
}

export function Btn({
  children,
  onClick,
  variant = "primary",
  className,
  type = "button",
  href,
  disabled,
}: {
  children: ReactNode;
  onClick?: () => void;
  variant?: "primary" | "ghost" | "outline";
  className?: string;
  type?: "button" | "submit";
  href?: string;
  disabled?: boolean;
}) {
  const cls = cx(
    "num inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-[2px] px-4 text-[12px] font-bold uppercase tracking-wider transition-colors duration-150 disabled:cursor-not-allowed disabled:opacity-40",
    variant === "primary" && "bg-crimson text-white hover:bg-crimson-deep",
    variant === "outline" && "border border-ink text-ink hover:bg-ink hover:text-canvas",
    variant === "ghost" && "border border-line text-ink hover:border-ink",
    className,
  );
  if (href)
    return (
      <a href={href} className={cls} onClick={onClick}>
        {children}
      </a>
    );
  return (
    <button type={type} className={cls} onClick={onClick} disabled={disabled}>
      {children}
    </button>
  );
}

export function Field({
  label,
  children,
  hint,
  id,
}: {
  label: string;
  children: ReactNode;
  hint?: string;
  id: string;
}) {
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="num text-[10px] uppercase tracking-wider text-mute">
        {label}
      </label>
      {children}
      {hint && <span className="text-[11px] text-faint">{hint}</span>}
    </div>
  );
}

export function NumInput({
  id,
  value,
  onChange,
  step = "any",
  min,
}: {
  id: string;
  value: number;
  onChange: (n: number) => void;
  step?: string;
  min?: number;
}) {
  return (
    <input
      id={id}
      type="number"
      inputMode="decimal"
      className="field"
      value={Number.isFinite(value) ? value : ""}
      step={step}
      min={min}
      onChange={(e) => onChange(e.target.value === "" ? NaN : parseFloat(e.target.value))}
    />
  );
}

export function Stat({ label, value, tone, big }: { label: string; value: ReactNode; tone?: "up" | "down" | "crimson"; big?: boolean }) {
  return (
    <div className="flex flex-col gap-1 border-b border-hair py-2 last:border-b-0">
      <span className="num text-[10px] uppercase tracking-wider text-mute">{label}</span>
      <span
        className={cx(
          "num tabular-nums",
          big ? "text-xl font-bold" : "text-sm",
          tone === "up" && "text-up",
          tone === "down" && "text-down",
          tone === "crimson" && "text-crimson",
        )}
      >
        {value}
      </span>
    </div>
  );
}

export function SourceBadge({ source }: { source: string }) {
  const live = source === "finnhub" || source === "finnhub-ws" || source === "yahoo" || source === "snapshot";
  const label =
    source === "finnhub-ws" ? "WS LANGSUNG" : source === "finnhub" ? "FINNHUB" : source === "yahoo" ? "YAHOO LIVE" : source === "snapshot" ? "YAHOO" : "RUJUKAN";
  return (
    <span className={cx("num rounded-[2px] border px-1 text-[9px] uppercase tracking-wider", live ? "border-up/40 text-up" : "border-line text-faint")}>
      {label}
    </span>
  );
}
