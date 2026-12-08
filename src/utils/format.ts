import type { Currency } from "@/lib/types";

export const MYT = "Asia/Kuala_Lumpur";

export function money(n: number, cur: Currency | "MYR" | "USD" = "MYR", dp?: number): string {
  if (!Number.isFinite(n)) return "—";
  const d = dp ?? (cur === "PTS" ? 2 : Math.abs(n) < 1 && cur === "MYR" ? 3 : 2);
  const s = Math.abs(n).toLocaleString("en-MY", { minimumFractionDigits: d, maximumFractionDigits: d });
  const sign = n < 0 ? "−" : "";
  if (cur === "PTS") return `${sign}${s}`;
  return `${sign}${cur === "MYR" ? "RM" : "$"}${s}`;
}

export function price(n: number, cur: Currency): string {
  if (!Number.isFinite(n)) return "—";
  const d = cur === "MYR" && n < 1 ? 3 : 2;
  return n.toLocaleString("en-MY", { minimumFractionDigits: d, maximumFractionDigits: d });
}

export function pct(n: number | null | undefined, dp = 2, signed = true): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  const s = Math.abs(n).toFixed(dp);
  return `${n > 0 && signed ? "+" : n < 0 ? "−" : ""}${s}%`;
}

export function num(n: number | null | undefined, dp = 0): string {
  if (n === null || n === undefined || !Number.isFinite(n)) return "—";
  return n.toLocaleString("en-MY", { minimumFractionDigits: dp, maximumFractionDigits: dp });
}

export function compact(n: number): string {
  if (!Number.isFinite(n)) return "—";
  if (n >= 1e9) return (n / 1e9).toFixed(2) + "B";
  if (n >= 1e6) return (n / 1e6).toFixed(2) + "J";
  if (n >= 1e3) return (n / 1e3).toFixed(1) + "K";
  return n.toFixed(0);
}

export function mytTime(d: Date, withSeconds = true): string {
  return d.toLocaleTimeString("en-GB", {
    timeZone: MYT,
    hour: "2-digit",
    minute: "2-digit",
    second: withSeconds ? "2-digit" : undefined,
    hour12: false,
  });
}

export function mytDate(d: Date): string {
  return d.toLocaleDateString("ms-MY", { timeZone: MYT, weekday: "short", day: "2-digit", month: "short", year: "numeric" });
}

export function pad2(n: number) {
  return String(n).padStart(2, "0");
}

/** "4 Dis 2026, 22:32 MYT" — when a real Yahoo snapshot was captured. */
export function snapTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  const BULAN = ["Jan", "Feb", "Mac", "Apr", "Mei", "Jun", "Jul", "Ogo", "Sep", "Okt", "Nov", "Dis"];
  const p = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kuala_Lumpur", day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: false })
    .formatToParts(d)
    .reduce<Record<string, string>>((a, x) => ((a[x.type] = x.value), a), {});
  return `${p.day} ${BULAN[Number(p.month) - 1]} ${p.year}, ${p.hour}:${p.minute} MYT`;
}
