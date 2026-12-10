import { test } from "node:test";
import assert from "node:assert/strict";
import { cycleStatus, phaseRanges, averageCycleLength } from "../lib/cycle.ts";
import { parseData } from "../lib/storage.ts";

test("28-day cycle with a 5-day period splits into six phases", () => {
  const r = phaseRanges(28, 5);
  assert.deepEqual(
    r.map((x) => [x.id, x.startDay, x.endDay]),
    [
      ["menstrual", 1, 5],
      ["earlyFollicular", 6, 8],
      ["lateFollicular", 9, 12],
      ["ovulation", 13, 15],
      ["earlyLuteal", 16, 21],
      ["lateLuteal", 22, 28],
    ]
  );
});

test("phases cover every day with no gaps for all lengths", () => {
  for (let L = 21; L <= 45; L++) {
    for (let P = 1; P <= 10; P++) {
      const r = phaseRanges(L, P);
      assert.equal(r[0].startDay, 1);
      assert.equal(r[r.length - 1].endDay, L);
      for (let i = 1; i < r.length; i++) assert.equal(r[i].startDay, r[i - 1].endDay + 1, `L=${L} P=${P}`);
    }
  }
});

test("luteal phase counts back from the next period in a long cycle", () => {
  const r = phaseRanges(35, 5);
  const ov = r.find((x) => x.id === "ovulation")!;
  assert.equal(ov.startDay, 20); // ovulation day 21 = 35 - 14
  assert.equal(r.find((x) => x.id === "lateLuteal")!.endDay, 35);
});

test("today's status: day, phase and next period", () => {
  const s = cycleStatus({ start: "2026-12-01", end: "2026-12-05" }, { cycleLength: 28 }, "2026-12-13")!;
  assert.equal(s.cycleDay, 13);
  assert.equal(s.phase, "ovulation");
  assert.equal(s.nextPeriodISO, "2026-12-29");
  assert.equal(s.daysUntilNextPeriod, 16);
  assert.equal(s.projected, false);
});

test("day 1 is the chosen start date and the period end shapes the menstrual phase", () => {
  const s = cycleStatus({ start: "2026-12-01", end: "2026-12-07" }, { cycleLength: 28 }, "2026-12-07")!;
  assert.equal(s.cycleDay, 7);
  assert.equal(s.phase, "menstrual");
});

test("rolls forward and flags an overdue period", () => {
  const s = cycleStatus({ start: "2026-11-01", end: "2026-11-05" }, { cycleLength: 28 }, "2026-12-01")!;
  assert.equal(s.projected, true);
  assert.equal(s.cycleDay, 3);
  assert.equal(s.daysOverdue, 2);
});

test("future start date returns null", () => {
  assert.equal(cycleStatus({ start: "2027-01-01" }, { cycleLength: 28 }, "2026-12-10"), null);
});

test("crosses the clocks-change weekend without drift", () => {
  const s = cycleStatus({ start: "2026-03-20", end: "2026-03-24" }, { cycleLength: 28 }, "2026-04-02")!;
  assert.equal(s.cycleDay, 14);
});

test("average cycle length from logged periods", () => {
  assert.equal(averageCycleLength([{ start: "2026-10-01" }, { start: "2026-10-30" }, { start: "2026-11-27" }]), 29);
  assert.equal(averageCycleLength([{ start: "2026-10-01" }]), null);
});

test("backup import rejects junk and accepts a valid file", () => {
  assert.equal(parseData({ hello: 1 }), null);
  assert.equal(parseData({ cycleLength: 28, periods: [{ start: "not-a-date" }] }), null);
  const ok = parseData({ app: "HerRhythm", cycleLength: 30, periods: [{ start: "2026-12-01", end: "2026-12-05" }] });
  assert.ok(ok);
  assert.equal(ok!.cycleLength, 30);
});
