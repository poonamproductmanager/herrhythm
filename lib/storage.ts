// Device-only storage. Everything lives in this browser's localStorage; nothing is sent anywhere.
import { dayNumber, type Period, MIN_CYCLE, MAX_CYCLE } from "./cycle.ts";

export const STORAGE_KEY = "herrhythm:v1";

export interface AppData {
  version: 1;
  cycleLength: number;
  periods: Period[]; // newest last
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;

export function sortPeriods(periods: Period[]): Period[] {
  return [...periods].sort((a, b) => dayNumber(a.start) - dayNumber(b.start));
}

export function latestPeriod(data: AppData): Period | null {
  return data.periods.length ? sortPeriods(data.periods)[data.periods.length - 1] : null;
}

/** Validate anything that claims to be HerRhythm data (from storage or an imported file). */
export function parseData(raw: unknown): AppData | null {
  if (!raw || typeof raw !== "object") return null;
  const o = raw as Record<string, unknown>;
  const len = Number(o.cycleLength);
  if (!Number.isFinite(len) || len < MIN_CYCLE || len > MAX_CYCLE) return null;
  if (!Array.isArray(o.periods)) return null;
  const periods: Period[] = [];
  for (const p of o.periods) {
    if (!p || typeof p !== "object") return null;
    const { start, end } = p as Record<string, unknown>;
    if (typeof start !== "string" || !ISO.test(start)) return null;
    if (end !== undefined && end !== null && (typeof end !== "string" || !ISO.test(end))) return null;
    periods.push(end ? { start, end: end as string } : { start });
  }
  return { version: 1, cycleLength: Math.round(len), periods: sortPeriods(periods) };
}

export function loadData(): AppData | null {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    return raw ? parseData(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
}

export function saveData(data: AppData): boolean {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    return true;
  } catch {
    return false;
  }
}

export function clearData(): void {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

export function exportFile(data: AppData): void {
  const stamp = new Date().toISOString().slice(0, 10);
  const blob = new Blob([JSON.stringify({ app: "HerRhythm", exported: stamp, ...data }, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `herrhythm-backup-${stamp}.json`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export async function importFile(file: File): Promise<AppData | null> {
  try {
    return parseData(JSON.parse(await file.text()));
  } catch {
    return null;
  }
}
