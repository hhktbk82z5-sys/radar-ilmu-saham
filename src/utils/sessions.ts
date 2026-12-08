export interface ZonedParts {
  weekday: number; // 0 = Ahad
  h: number;
  m: number;
  s: number;
}

const WD: Record<string, number> = { Sun: 0, Mon: 1, Tue: 2, Wed: 3, Thu: 4, Fri: 5, Sat: 6 };

export function zoned(d: Date, timeZone: string): ZonedParts {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone,
    weekday: "short",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? "0";
  return { weekday: WD[get("weekday")] ?? 0, h: Number(get("hour")) % 24, m: Number(get("minute")), s: Number(get("second")) };
}

export interface SessionStatus {
  open: boolean;
  label: string; // e.g. "Sesi Pagi", "Rehat", "Tutup"
  next: string; // description of next event
  secondsToNext: number;
}

interface Window {
  start: number; // minutes from midnight (local exchange time)
  end: number;
  label: string;
}

function evaluate(p: ZonedParts, windows: Window[], closedLabel: string): SessionStatus {
  const nowMin = p.h * 60 + p.m + p.s / 60;
  const weekday = p.weekday >= 1 && p.weekday <= 5;
  if (weekday) {
    for (const w of windows) {
      if (nowMin >= w.start && nowMin < w.end) {
        return { open: true, label: w.label, next: `${w.label} tamat`, secondsToNext: Math.round((w.end - nowMin) * 60) };
      }
    }
    const upcoming = windows.find((w) => nowMin < w.start);
    if (upcoming) {
      return { open: false, label: nowMin > windows[0].end ? "Rehat" : closedLabel, next: `${upcoming.label} bermula`, secondsToNext: Math.round((upcoming.start - nowMin) * 60) };
    }
  }
  // Next trading day
  let days = 1;
  let wd = (p.weekday + 1) % 7;
  while (wd === 0 || wd === 6) {
    days++;
    wd = (wd + 1) % 7;
  }
  const secs = (days * 1440 - nowMin + windows[0].start) * 60;
  return { open: false, label: closedLabel, next: `${windows[0].label} bermula`, secondsToNext: Math.round(secs) };
}

export function bursaSession(d: Date): SessionStatus {
  return evaluate(
    zoned(d, "Asia/Kuala_Lumpur"),
    [
      { start: 9 * 60, end: 12 * 60 + 30, label: "Sesi Pagi" },
      { start: 14 * 60 + 30, end: 17 * 60, label: "Sesi Petang" },
    ],
    "Tutup",
  );
}

export function usSession(d: Date): SessionStatus {
  return evaluate(zoned(d, "America/New_York"), [{ start: 9 * 60 + 30, end: 16 * 60, label: "Sesi Biasa" }], "Tutup");
}

/** Is New York currently on daylight saving time? */
export function usIsDST(d: Date): boolean {
  const ny = zoned(d, "America/New_York");
  const utcH = d.getUTCHours();
  const diff = (utcH - ny.h + 24) % 24;
  return diff === 4;
}

export function usOpenMYT(d: Date): string {
  return usIsDST(d) ? "21:30–04:00 MYT (DST)" : "22:30–05:00 MYT (Standard)";
}

export function hms(total: number): string {
  const t = Math.max(0, total);
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return `${String(h).padStart(2, "0")}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}
