// Cycle maths for HerRhythm. Pure functions, no browser APIs, so they can be unit-tested.

export type PhaseId =
  | "menstrual"
  | "earlyFollicular"
  | "lateFollicular"
  | "ovulation"
  | "earlyLuteal"
  | "lateLuteal";

export const PHASE_ORDER: PhaseId[] = [
  "menstrual",
  "earlyFollicular",
  "lateFollicular",
  "ovulation",
  "earlyLuteal",
  "lateLuteal",
];

export interface Period {
  start: string; // YYYY-MM-DD, day 1 (chosen by the user)
  end?: string; // YYYY-MM-DD, last day of bleeding (optional while it's still going)
}

export interface CycleSettings {
  cycleLength: number; // usual cycle length in days
}

export interface PhaseRange {
  id: PhaseId;
  startDay: number; // inclusive, 1-based cycle day
  endDay: number; // inclusive
}

export const MIN_CYCLE = 21;
export const MAX_CYCLE = 45;
export const DEFAULT_PERIOD_LENGTH = 5;
export const LUTEAL_LENGTH = 14;

/** Parse YYYY-MM-DD into a UTC day number (avoids timezone and daylight-saving drift). */
export function dayNumber(iso: string): number {
  const [y, m, d] = iso.split("-").map(Number);
  return Math.floor(Date.UTC(y, m - 1, d) / 86_400_000);
}

export function isoFromDayNumber(n: number): string {
  const dt = new Date(n * 86_400_000);
  return dt.toISOString().slice(0, 10);
}

/** Today's date in the user's local timezone, as YYYY-MM-DD. */
export function todayISO(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function daysBetween(fromISO: string, toISO: string): number {
  return dayNumber(toISO) - dayNumber(fromISO);
}

export function periodLength(p: Period): number {
  if (!p.end) return DEFAULT_PERIOD_LENGTH;
  const len = daysBetween(p.start, p.end) + 1;
  return Math.max(1, Math.min(len, 10));
}

/**
 * Split a cycle into the six subphases.
 * Luteal phases are counted back from the next expected period (~14 days),
 * the menstrual phase uses the logged period length, follicular fills the gap.
 */
export function phaseRanges(cycleLength: number, periodLen: number): PhaseRange[] {
  const L = Math.max(MIN_CYCLE, Math.min(MAX_CYCLE, Math.round(cycleLength)));
  const ovulationDay = L - LUTEAL_LENGTH; // e.g. day 14 in a 28-day cycle
  const ovStart = ovulationDay - 1;
  const ovEnd = ovulationDay + 1;
  // Menstrual phase can't run into the ovulation window.
  const menEnd = Math.max(1, Math.min(periodLen, ovStart - 1));

  // Late follicular: the ~4 days of fast estrogen rise just before the ovulation window.
  const lateFolStart = Math.max(menEnd + 1, ovStart - 4);
  const lateFolEnd = ovStart - 1;
  const earlyFolStart = menEnd + 1;
  const earlyFolEnd = lateFolStart - 1;

  const earlyLutStart = ovEnd + 1;
  const earlyLutEnd = ovEnd + 6;
  const lateLutStart = earlyLutEnd + 1;

  const ranges: PhaseRange[] = [
    { id: "menstrual", startDay: 1, endDay: menEnd },
    { id: "earlyFollicular", startDay: earlyFolStart, endDay: earlyFolEnd },
    { id: "lateFollicular", startDay: lateFolStart, endDay: lateFolEnd },
    { id: "ovulation", startDay: ovStart, endDay: ovEnd },
    { id: "earlyLuteal", startDay: earlyLutStart, endDay: earlyLutEnd },
    { id: "lateLuteal", startDay: lateLutStart, endDay: L },
  ];
  // Drop phases squeezed to zero days (very short cycles or long periods).
  return ranges.filter((r) => r.endDay >= r.startDay);
}

export function phaseForDay(day: number, ranges: PhaseRange[]): PhaseId {
  const hit = ranges.find((r) => day >= r.startDay && day <= r.endDay);
  return hit ? hit.id : ranges[ranges.length - 1].id;
}

export interface CycleStatus {
  cycleDay: number; // 1-based
  cycleLength: number;
  phase: PhaseId;
  ranges: PhaseRange[];
  nextPeriodISO: string; // expected start of the next period
  daysUntilNextPeriod: number;
  /** True when we've rolled past the expected period and are projecting from the usual length. */
  projected: boolean;
  /** How many days late the expected period is, if the user hasn't logged a new one yet. */
  daysOverdue: number;
}

/** Work out where today sits in the cycle, given the most recent period. */
export function cycleStatus(
  latest: Period,
  settings: CycleSettings,
  today: string
): CycleStatus | null {
  const L = Math.max(MIN_CYCLE, Math.min(MAX_CYCLE, Math.round(settings.cycleLength)));
  const since = daysBetween(latest.start, today);
  if (since < 0) return null; // start date in the future

  const ranges = phaseRanges(L, periodLength(latest));
  const projected = since >= L;
  const cycleDay = (since % L) + 1;
  // Ranges for projected cycles use the default period length, since we don't know it yet.
  const effectiveRanges = projected ? phaseRanges(L, DEFAULT_PERIOD_LENGTH) : ranges;
  const cyclesDone = Math.floor(since / L);
  const nextStart = dayNumber(latest.start) + (cyclesDone + 1) * L;
  const firstExpected = dayNumber(latest.start) + L;

  return {
    cycleDay,
    cycleLength: L,
    phase: phaseForDay(cycleDay, effectiveRanges),
    ranges: effectiveRanges,
    nextPeriodISO: isoFromDayNumber(nextStart),
    daysUntilNextPeriod: nextStart - dayNumber(today),
    projected,
    daysOverdue: projected ? dayNumber(today) - firstExpected : 0,
  };
}

/** Average cycle length from logged periods (used to suggest a length; needs 2+ periods). */
export function averageCycleLength(periods: Period[]): number | null {
  if (periods.length < 2) return null;
  const sorted = [...periods].sort((a, b) => dayNumber(a.start) - dayNumber(b.start));
  const gaps: number[] = [];
  for (let i = 1; i < sorted.length; i++) {
    const gap = daysBetween(sorted[i - 1].start, sorted[i].start);
    if (gap >= MIN_CYCLE && gap <= MAX_CYCLE) gaps.push(gap);
  }
  if (!gaps.length) return null;
  return Math.round(gaps.reduce((a, b) => a + b, 0) / gaps.length);
}
