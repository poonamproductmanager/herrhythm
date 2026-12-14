"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Weather from "./Weather";
import {
  cycleStatus,
  daysBetween,
  todayISO,
  PHASE_ORDER,
  MIN_CYCLE,
  MAX_CYCLE,
  type PhaseId,
  type PhaseRange,
} from "@/lib/cycle";
import {
  PHASES,
  HORMONES,
  LEVEL_LABEL,
  LEVEL_HEIGHT,
  MOOD_SHAPING,
  BACKGROUND,
  type HormoneId,
} from "@/lib/content";
import {
  loadData,
  saveData,
  clearData,
  exportFile,
  importFile,
  latestPeriod,
  sortPeriods,
  type AppData,
} from "@/lib/storage";

type View = "today" | "settings";

function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, { day: "numeric", month: "short" });
}

/* ---------------------------------- Setup --------------------------------- */

interface PeriodFormProps {
  initialStart?: string;
  initialEnd?: string;
  initialLength?: number;
  showLength?: boolean;
  submitLabel: string;
  onSubmit: (v: { start: string; end?: string; cycleLength: number }) => void;
  onCancel?: () => void;
}

function PeriodForm({
  initialStart = "",
  initialEnd = "",
  initialLength = 28,
  showLength = true,
  submitLabel,
  onSubmit,
  onCancel,
}: PeriodFormProps) {
  const today = todayISO();
  const [start, setStart] = useState(initialStart);
  const [end, setEnd] = useState(initialEnd);
  const [stillGoing, setStillGoing] = useState(Boolean(initialStart) && !initialEnd);
  const [length, setLength] = useState(String(initialLength));
  const [error, setError] = useState("");

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!start) return setError("Please choose the day your period started.");
    if (daysBetween(start, today) < 0) return setError("The start date can't be in the future.");
    if (!stillGoing) {
      if (!end) return setError("Add the day it ended, or tick “still going”.");
      const len = daysBetween(start, end);
      if (len < 0) return setError("The end date needs to be on or after the start date.");
      if (len > 14) return setError("That's a long period. Please check the dates.");
    }
    const n = Number(length);
    if (!Number.isFinite(n) || n < MIN_CYCLE || n > MAX_CYCLE)
      return setError(`Cycle length should be between ${MIN_CYCLE} and ${MAX_CYCLE} days.`);
    setError("");
    onSubmit({ start, end: stillGoing ? undefined : end, cycleLength: Math.round(n) });
  }

  return (
    <form className="form" onSubmit={submit} noValidate>
      <label className="field">
        <span>First day of your period</span>
        <small>This becomes day 1. Pick whichever day feels right to you.</small>
        <input type="date" value={start} max={today} onChange={(e) => setStart(e.target.value)} required />
      </label>

      <label className="field">
        <span>Last day of your period</span>
        <small>This sets how long your menstrual phase lasts.</small>
        <input
          type="date"
          value={end}
          min={start || undefined}
          max={today}
          disabled={stillGoing}
          onChange={(e) => setEnd(e.target.value)}
        />
      </label>
      <label className="check">
        <input type="checkbox" checked={stillGoing} onChange={(e) => setStillGoing(e.target.checked)} />
        <span>It&apos;s still going. I&apos;ll add the end date later.</span>
      </label>

      {showLength && (
        <label className="field">
          <span>Your usual cycle length</span>
          <small>Days from one period&apos;s start to the next. 28 is common, but anything from 21 to 35 is normal.</small>
          <div className="stepper">
            <button type="button" aria-label="Fewer days" onClick={() => setLength(String(Math.max(MIN_CYCLE, Number(length) - 1)))}>
              &minus;
            </button>
            <input
              type="number"
              inputMode="numeric"
              min={MIN_CYCLE}
              max={MAX_CYCLE}
              value={length}
              onChange={(e) => setLength(e.target.value)}
            />
            <button type="button" aria-label="More days" onClick={() => setLength(String(Math.min(MAX_CYCLE, Number(length) + 1)))}>
              +
            </button>
            <span className="unit">days</span>
          </div>
        </label>
      )}

      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      <div className="actions">
        {onCancel && (
          <button type="button" className="btn ghost" onClick={onCancel}>
            Cancel
          </button>
        )}
        <button type="submit" className="btn primary">
          {submitLabel}
        </button>
      </div>
    </form>
  );
}

function Welcome({ onDone }: { onDone: (d: AppData) => void }) {
  return (
    <main className="shell setup" data-phase="earlyFollicular">
      <div className="setup-hero">
        <Weather phase="earlyFollicular" size={180} />
        <h1 className="wordmark">HerRhythm</h1>
        <p className="tagline">Understand the weather within</p>
        <p className="intro">
          Your hormones follow a rhythm, and so do your moods. HerRhythm shows where you are in your cycle today and
          why you might feel the way you do, so you can work with it rather than against it.
        </p>
      </div>
      <section className="card">
        <h2>Let&apos;s find today&apos;s weather</h2>
        <PeriodForm
          submitLabel="Show my weather"
          onSubmit={({ start, end, cycleLength }) =>
            onDone({ version: 1, cycleLength, periods: [end ? { start, end } : { start }] })
          }
        />
      </section>
      <p className="privacy">
        <LockIcon /> Everything stays on this device. No account, no server, nothing shared.
      </p>
    </main>
  );
}

/* ---------------------------------- Today --------------------------------- */

function LevelBar({ level }: { level: keyof typeof LEVEL_HEIGHT }) {
  return (
    <span className="levelbar" aria-hidden="true">
      <span style={{ height: `${LEVEL_HEIGHT[level] * 100}%` }} />
    </span>
  );
}

function HormoneRow({ id, phase, subtle }: { id: HormoneId; phase: PhaseId; subtle?: boolean }) {
  const h = HORMONES[id];
  const today = PHASES[phase].hormones[id];
  return (
    <li className={subtle ? "hormone subtle" : "hormone"}>
      <LevelBar level={today.level} />
      <div>
        <p className="hname">
          {h.name} <span className={`pill ${today.level}`}>{LEVEL_LABEL[today.level]}</span>
        </p>
        <p className="hmood">{today.mood}</p>
        <p className="hrole">
          <span>What it does:</span> {h.role}
        </p>
      </div>
    </li>
  );
}

function CycleStrip({
  ranges,
  cycleLength,
  cycleDay,
  selected,
  onSelect,
}: {
  ranges: PhaseRange[];
  cycleLength: number;
  cycleDay: number;
  selected: PhaseId;
  onSelect: (p: PhaseId) => void;
}) {
  return (
    <div className="strip-wrap">
      <div className="strip" role="group" aria-label="Your cycle">
        {ranges.map((r) => {
          const days = r.endDay - r.startDay + 1;
          return (
            <button
              key={r.id}
              className={`seg ${r.id === selected ? "on" : ""}`}
              data-phase={r.id}
              style={{ flexGrow: days }}
              onClick={() => onSelect(r.id)}
              aria-label={`${PHASES[r.id].name}, days ${r.startDay} to ${r.endDay}`}
              aria-pressed={r.id === selected}
            />
          );
        })}
        <span
          className="marker"
          style={{ left: `${((cycleDay - 0.5) / cycleLength) * 100}%` }}
          aria-hidden="true"
        />
      </div>
      <div className="strip-labels" aria-hidden="true">
        <span>Day 1</span>
        <span>Day {cycleLength}</span>
      </div>
      <ol className="legend">
        {ranges.map((r) => {
          const here = cycleDay >= r.startDay && cycleDay <= r.endDay;
          return (
            <li key={r.id}>
              <button
                className={`legend-row ${r.id === selected ? "on" : ""}`}
                onClick={() => onSelect(r.id)}
                aria-pressed={r.id === selected}
              >
                <span className="swatch" data-phase={r.id} aria-hidden="true" />
                <span className="legend-name">{PHASES[r.id].name}</span>
                {here && <span className="here">Today</span>}
                <span className="legend-days">
                  {r.startDay === r.endDay ? `Day ${r.startDay}` : `Days ${r.startDay}–${r.endDay}`}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

function Today({ data, onSettings, onLogNew }: { data: AppData; onSettings: () => void; onLogNew: () => void }) {
  const [today, setToday] = useState(todayISO());
  const [preview, setPreview] = useState<PhaseId | null>(null);
  const [hormonesOpen, setHormonesOpen] = useState(true);
  const hormonesRef = useRef<HTMLDetailsElement>(null);

  // Keep "today" fresh if the app stays open past midnight or comes back from the background.
  useEffect(() => {
    const refresh = () => setToday(todayISO());
    document.addEventListener("visibilitychange", refresh);
    const t = setInterval(refresh, 60_000);
    return () => {
      document.removeEventListener("visibilitychange", refresh);
      clearInterval(t);
    };
  }, []);

  const latest = latestPeriod(data)!;
  const status = useMemo(() => cycleStatus(latest, { cycleLength: data.cycleLength }, today), [latest, data.cycleLength, today]);

  if (!status) {
    return (
      <main className="shell">
        <section className="card">
          <p>Your period start date is in the future. Please update it in settings.</p>
          <button className="btn primary" onClick={onSettings}>
            Open settings
          </button>
        </section>
      </main>
    );
  }

  const phase = preview ?? status.phase;
  const c = PHASES[phase];
  const range = status.ranges.find((r) => r.id === phase)!;
  const isPreview = preview !== null && preview !== status.phase;

  // Where today sits within the current subphase, and what comes next.
  const currentRange = status.ranges.find((r) => r.id === status.phase)!;
  const currentIdx = status.ranges.indexOf(currentRange);
  const nextRange = status.ranges[currentIdx + 1];
  const nextName = nextRange ? PHASES[nextRange.id].name : "Your next period";
  const daysToNext = currentRange.endDay - status.cycleDay + 1;
  const dayInPhase = status.cycleDay - currentRange.startDay + 1;
  const phaseLen = currentRange.endDay - currentRange.startDay + 1;

  function openHormones() {
    setHormonesOpen(true);
    requestAnimationFrame(() => hormonesRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }));
  }

  return (
    <main className="shell" data-phase={phase}>
      <header className="topbar">
        <span className="wordmark small">HerRhythm</span>
        <button className="icon-btn" onClick={onSettings} aria-label="Settings">
          <GearIcon />
        </button>
      </header>

      {status.daysOverdue > 0 && !isPreview && (
        <div className="notice">
          <p>
            Your period was expected around <strong>{formatDate(addDays(latest.start, data.cycleLength))}</strong>.
            If it has started, log it so your days stay accurate. No rush; late is fine.
          </p>
          <button className="btn small" onClick={onLogNew}>
            Log new period
          </button>
        </div>
      )}

      {isPreview && (
        <div className="notice preview">
          <p>
            Peeking at <strong>{c.name}</strong> (days {range.startDay}&ndash;{range.endDay})
          </p>
          <button className="btn small" onClick={() => setPreview(null)}>
            Back to today
          </button>
        </div>
      )}

      <section className="hero">
        <div className="hero-row">
        <Weather phase={phase} size={118} />
        <div className="hero-text">
        {!isPreview ? (
          <p className="daynum">
            Day <strong>{status.cycleDay}</strong> <span>of {status.cycleLength}</span>
          </p>
        ) : (
          <p className="daynum">
            Days <strong>{range.startDay}&ndash;{range.endDay}</strong>
          </p>
        )}
        <h1 className="phase">{c.name}</h1>
        <p className="weather-label">
          {c.weather} &middot; {c.season}
        </p>
        </div>
        </div>
        {!isPreview && (
          <div className="phase-progress">
            <p>
              Day {dayInPhase} of {phaseLen} in this phase &middot;{" "}
              <strong>
                {nextName} in {daysToNext} {daysToNext === 1 ? "day" : "days"}
              </strong>
            </p>
            <span className="pbar" aria-hidden="true">
              <span style={{ width: `${(dayInPhase / phaseLen) * 100}%` }} />
            </span>
          </div>
        )}
      </section>

      <button className="feel" onClick={openHormones} aria-controls="hormones">
        <span className="feel-text">{c.feel}</span>
        <span className="feel-more">Why might I feel this way? &rarr;</span>
      </button>

      <section className="card cycle">
        <h2>Your cycle</h2>
        <CycleStrip
          ranges={status.ranges}
          cycleLength={status.cycleLength}
          cycleDay={status.cycleDay}
          selected={phase}
          onSelect={(p) => setPreview(p === status.phase ? null : p)}
        />
        <p className="hint">Tap a phase to peek at it.</p>
        <p className="next">
          Next period expected around <strong>{formatDate(status.nextPeriodISO)}</strong>
          {status.daysUntilNextPeriod > 0 && (
            <>
              {" "}
              &middot; in {status.daysUntilNextPeriod} {status.daysUntilNextPeriod === 1 ? "day" : "days"}
            </>
          )}
        </p>
      </section>

      {c.reassurance && (
        <section className="card reassure">
          <p>{c.reassurance}</p>
        </section>
      )}

      <section className="card help">
        <h2>What might help today</h2>
        <ul>
          {c.help.map((t) => (
            <li key={t}>{t}</li>
          ))}
        </ul>
      </section>

      <details
        id="hormones"
        ref={hormonesRef}
        className="card hormones"
        open={hormonesOpen}
        onToggle={(e) => setHormonesOpen((e.target as HTMLDetailsElement).open)}
      >
        <summary>
          <h2>Hormones in play today</h2>
          <span className="chev" aria-hidden="true" />
        </summary>
        <ul className="hlist">
          {MOOD_SHAPING.map((id) => (
            <HormoneRow key={id} id={id} phase={phase} />
          ))}
        </ul>
        <p className="bg-title">In the background</p>
        <ul className="hlist">
          {BACKGROUND.map((id) => (
            <HormoneRow key={id} id={id} phase={phase} subtle />
          ))}
        </ul>
        <p className="caveat">
          These are typical patterns, not your measured levels. Every body is different, and many women feel these
          shifts mildly or not at all.
        </p>
      </details>


      <footer className="foot">
        <p>
          <LockIcon /> Your data stays on this device. Nothing is sent anywhere.
        </p>
        <p>
          HerRhythm explains typical patterns; it isn&apos;t medical advice or contraception. If low days feel heavy
          every month, it&apos;s worth mentioning to your GP.
        </p>
      </footer>
    </main>
  );
}

function addDays(iso: string, n: number): string {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d + n));
  return dt.toISOString().slice(0, 10);
}

/* -------------------------------- Settings -------------------------------- */

function Settings({
  data,
  startWithNewPeriod,
  onSave,
  onClose,
  onReset,
}: {
  data: AppData;
  startWithNewPeriod: boolean;
  onSave: (d: AppData) => void;
  onClose: () => void;
  onReset: () => void;
}) {
  const latest = latestPeriod(data)!;
  const [mode, setMode] = useState<"menu" | "edit" | "new">(startWithNewPeriod ? "new" : "menu");
  const [msg, setMsg] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function onImport(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    const parsed = await importFile(f);
    if (!parsed || !parsed.periods.length) {
      setMsg("That file doesn't look like a HerRhythm backup.");
      return;
    }
    onSave(parsed);
    setMsg("Backup restored.");
  }

  return (
    <main className="shell settings" data-phase="earlyLuteal">
      <header className="topbar">
        <button className="btn ghost small" onClick={onClose}>
          &larr; Back
        </button>
        <span className="wordmark small">Settings</span>
        <span style={{ width: 64 }} />
      </header>

      {mode === "edit" && (
        <section className="card">
          <h2>Edit your latest period</h2>
          <PeriodForm
            initialStart={latest.start}
            initialEnd={latest.end}
            initialLength={data.cycleLength}
            submitLabel="Save"
            onCancel={() => setMode("menu")}
            onSubmit={({ start, end, cycleLength }) => {
              const others = sortPeriods(data.periods).slice(0, -1);
              onSave({ ...data, cycleLength, periods: sortPeriods([...others, end ? { start, end } : { start }]) });
              setMode("menu");
              setMsg("Saved.");
            }}
          />
        </section>
      )}

      {mode === "new" && (
        <section className="card">
          <h2>Log a new period</h2>
          <p className="muted">Started a new cycle? Add it here. Logging late is completely fine.</p>
          <PeriodForm
            initialLength={data.cycleLength}
            showLength={false}
            submitLabel="Add period"
            onCancel={() => setMode("menu")}
            onSubmit={({ start, end }) => {
              if (data.periods.some((p) => p.start === start)) {
                setMsg("A period starting that day is already logged.");
                setMode("menu");
                return;
              }
              onSave({ ...data, periods: sortPeriods([...data.periods, end ? { start, end } : { start }]) });
              onClose();
            }}
          />
        </section>
      )}

      {mode === "menu" && (
        <>
          <section className="card">
            <h2>Your dates</h2>
            <dl className="facts">
              <div>
                <dt>Latest period</dt>
                <dd>
                  {formatDate(latest.start)}
                  {latest.end ? ` – ${formatDate(latest.end)}` : " (still going)"}
                </dd>
              </div>
              <div>
                <dt>Usual cycle</dt>
                <dd>{data.cycleLength} days</dd>
              </div>
              <div>
                <dt>Periods logged</dt>
                <dd>{data.periods.length}</dd>
              </div>
            </dl>
            <div className="actions">
              <button className="btn" onClick={() => setMode("edit")}>
                Edit dates
              </button>
              <button className="btn primary" onClick={() => setMode("new")}>
                Log a new period
              </button>
            </div>
          </section>

          <section className="card">
            <h2>Backup</h2>
            <p className="muted">
              Your data lives only in this browser. Clearing site data, or iPhone Safari tidying up after about a week
              unused, can wipe it. Save a backup now and then, especially before changing phones.
            </p>
            <div className="actions">
              <button className="btn" onClick={() => exportFile(data)}>
                Export backup
              </button>
              <button className="btn" onClick={() => fileRef.current?.click()}>
                Import backup
              </button>
              <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={onImport} />
            </div>
            <p className="muted small">
              Tip: on iPhone, tap Share then &ldquo;Add to Home Screen&rdquo; so HerRhythm opens like an app and Safari
              keeps your data.
            </p>
          </section>

          <section className="card danger">
            <h2>Start over</h2>
            {!confirmReset ? (
              <button className="btn ghost" onClick={() => setConfirmReset(true)}>
                Delete all my data
              </button>
            ) : (
              <>
                <p className="muted">This removes all your dates from this device and can&apos;t be undone. Export a backup first if you want to keep them.</p>
                <div className="actions">
                  <button className="btn ghost" onClick={() => setConfirmReset(false)}>
                    Keep my data
                  </button>
                  <button className="btn warn" onClick={onReset}>
                    Yes, delete everything
                  </button>
                </div>
              </>
            )}
          </section>
        </>
      )}

      {msg && (
        <p className="toast" role="status">
          {msg}
        </p>
      )}
    </main>
  );
}

/* ---------------------------------- Shell --------------------------------- */

export default function HerRhythmApp() {
  const [ready, setReady] = useState(false);
  const [data, setData] = useState<AppData | null>(null);
  const [view, setView] = useState<View>("today");
  const [newPeriod, setNewPeriod] = useState(false);

  useEffect(() => {
    setData(loadData());
    setReady(true);
  }, []);

  // Start each screen at the top.
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [view]);

  function persist(d: AppData) {
    saveData(d);
    setData(d);
  }

  if (!ready) return <main className="shell loading" aria-busy="true" />;
  if (!data || !data.periods.length) return <Welcome onDone={persist} />;

  if (view === "settings")
    return (
      <Settings
        data={data}
        startWithNewPeriod={newPeriod}
        onSave={persist}
        onClose={() => {
          setNewPeriod(false);
          setView("today");
        }}
        onReset={() => {
          clearData();
          setData(null);
          setView("today");
        }}
      />
    );

  return (
    <Today
      data={data}
      onSettings={() => setView("settings")}
      onLogNew={() => {
        setNewPeriod(true);
        setView("settings");
      }}
    />
  );
}

/* ---------------------------------- Icons --------------------------------- */

function GearIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z" />
    </svg>
  );
}

function LockIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden="true" style={{ verticalAlign: "-1px", marginRight: 4 }}>
      <rect x="4" y="11" width="16" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  );
}
