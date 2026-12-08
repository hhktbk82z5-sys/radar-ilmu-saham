"use client";

import { HERO, SHARIAH_LABEL, shariahRef } from "@/data/universe";
import { useNow } from "@/hooks/useNow";
import { mytTime, price } from "@/utils/format";
import { useApp } from "./AppProvider";
import { Change, SourceBadge, cx } from "./ui";

/** Real-price snapshot table (Yahoo Finance) shown under the cinematic hero. */
export function MarketBoard() {
  const { market } = useApp();
  const now = useNow();

  return (
    <section aria-label="Snapshot pasaran" className="px-3 pt-4 sm:px-5 sm:pt-5">
      <div className="glass glass-bevel overflow-hidden rounded-[22px]">
      <div className="flex flex-col">
        <div className="flex items-center justify-between border-b border-hair px-4 py-3 sm:px-6">
          <p className="num text-[11px] uppercase tracking-wider text-ink">Snapshot Pasaran</p>
          <p className="num text-[11px] tabular-nums text-mute" aria-live="off">
            {now ? `${mytTime(now)} MYT` : "--:--:-- MYT"}
          </p>
        </div>
        <table className="w-full text-left">
          <caption className="sr-only">Harga langsung, perubahan peratus dan status Syariah</caption>
          <thead>
            <tr className="num border-b border-hair text-[10px] uppercase tracking-wider text-faint">
              <th scope="col" className="px-4 py-2 font-normal sm:px-6">Kaunter</th>
              <th scope="col" className="px-2 py-2 text-right font-normal">Harga</th>
              <th scope="col" className="px-2 py-2 text-right font-normal">%</th>
              <th scope="col" className="hidden px-4 py-2 text-right font-normal sm:table-cell sm:px-6">Syariah</th>
            </tr>
          </thead>
          <tbody>
            {HERO.map((i) => {
              const q = market.quotes[i.symbol];
              return (
                <tr key={i.symbol} className="border-b border-hair last:border-b-0 hover:bg-panel-2">
                  <th scope="row" className="px-4 py-2.5 font-normal sm:px-6">
                    <span className="num block text-[13px] font-bold text-ink">
                      {i.short}
                      {i.market === "MYX" && <span className="ml-1 font-normal text-faint">({i.code})</span>}
                    </span>
                    <span className="mt-0.5 flex items-center gap-1.5">
                      <span className="num text-[10px] text-faint">{i.market === "INDEX" ? "INDEKS" : i.market}</span>
                      {q && <SourceBadge source={q.source} />}
                    </span>
                  </th>
                  <td className="num px-2 py-2.5 text-right text-[13px] tabular-nums text-ink">
                    {q ? price(q.price, i.currency) : "—"}
                    <span className="ml-1 text-[10px] text-faint">{i.currency === "PTS" ? "" : i.currency}</span>
                  </td>
                  <td className="px-2 py-2.5 text-right text-[12px]">{q ? <Change value={q.changePct} /> : "—"}</td>
                  <td className="hidden px-4 py-2.5 text-right sm:table-cell sm:px-6">
                    <span
                      title={shariahRef(i)}
                      className={cx(
                        "num text-[10px] uppercase tracking-wider",
                        i.shariah === "patuh" ? "text-up" : i.shariah === "tidak" ? "text-down" : "text-faint",
                      )}
                    >
                      {i.market === "INDEX" ? "—" : SHARIAH_LABEL[i.shariah]}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
        <p className="mt-auto border-t border-hair px-4 py-3 text-[11px] leading-relaxed text-faint sm:px-6">
          Harga dari Yahoo Finance: label <span className="num">YAHOO LIVE</span> = suapan langsung, <span className="num">YAHOO</span> = harga tutup sebenar terkini. Status Syariah adalah indikatif (SC Malaysia /
          AAOIFI·Zoya) — sahkan sebelum membeli.
        </p>
      </div>
      </div>
    </section>
  );
}
