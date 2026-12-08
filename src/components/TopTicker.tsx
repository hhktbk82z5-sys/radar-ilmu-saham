"use client";

import { BURSA, INDEX, US, tvSymbol, type Instrument } from "@/data/universe";
import { pct, price } from "@/utils/format";
import { useApp } from "./AppProvider";
import { TVTicker } from "./TradingView";
import { cx } from "./ui";

const LIST: Instrument[] = [INDEX, ...BURSA.filter((b) => b.tv), ...US.slice(0, 10)];
const SYMBOLS = LIST.map((i) => ({ tv: tvSymbol(i), title: i.short }));

/** Real quotes (live API or Yahoo snapshot) as a scrolling tape — used where TradingView's tape cannot load. */
function QuoteTape() {
  const { market } = useApp();
  const items = LIST.map((i) => ({ i, q: market.quotes[i.symbol] })).filter((x) => x.q && x.q.source !== "rujukan");
  if (!items.length) return <div className="h-[46px]" />;
  const row = (dup: boolean) => (
    <ul className="flex shrink-0 items-center" aria-hidden={dup || undefined}>
      {items.map(({ i, q }) => (
        <li key={i.symbol + dup} className="num flex items-center gap-2 whitespace-nowrap px-5 text-[12px]">
          <span className="font-bold text-ink">{i.short}</span>
          <span className="tabular-nums text-mute">{price(q.price, i.currency)}</span>
          <span className={cx("tabular-nums", q.changePct >= 0 ? "text-up" : "text-down")}>{pct(q.changePct)}</span>
        </li>
      ))}
    </ul>
  );
  return (
    <div className="marquee-wrap flex h-[46px] items-center overflow-hidden" aria-label="Pita harga Yahoo Finance">
      <div className="marquee-track flex">
        {row(false)}
        {row(true)}
      </div>
    </div>
  );
}

/** Ticker tape pinned below the navbar: TradingView where it loads, real Yahoo quotes otherwise. */
export function TopTicker() {
  return (
    <div className="border-b border-[var(--glass-hair)] bg-[var(--glass)] backdrop-blur-md">
      <TVTicker symbols={SYMBOLS} fallback={<QuoteTape />} />
    </div>
  );
}
