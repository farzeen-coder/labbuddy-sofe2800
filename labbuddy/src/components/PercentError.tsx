"use client";
// Percent Error calculator: compare a measured value to the accepted value.
// Everything runs in the browser, so nothing here touches the database.
import { useState } from "react";

type Entry = {
  id: number;
  label: string;
  measured: number;
  accepted: number;
  unit: string;
  percent: number;
};

// v2.0: shared styles use the tokens from globals.css
const field =
  "mt-1.5 w-full rounded-control border border-line-strong bg-paper px-3 py-2 text-ink placeholder:text-ink-faint";

const labelCls = "block text-sm text-ink-soft";

const errorCls = "mt-4 text-sm text-overdue";

// Returns a finite number, or null when the text is empty or not a number.
function parse(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

// v2.0: same bands as v1.0 (5% and 10%). Color is text only, no pill.
function quality(percent: number) {
  if (percent <= 5) return { text: "Close agreement", cls: "text-ok" };
  if (percent <= 10) return { text: "Moderate difference", cls: "text-soon" };
  return { text: "Large difference", cls: "text-overdue" };
}

const fmt = (n: number) => (Number.isInteger(n) ? String(n) : String(Number(n.toPrecision(6))));

export default function PercentError() {
  const [measured, setMeasured] = useState("");
  const [accepted, setAccepted] = useState("");
  const [unit, setUnit] = useState("");
  const [label, setLabel] = useState("");
  const [history, setHistory] = useState<Entry[]>([]);

  const m = parse(measured);
  const a = parse(accepted);
  const touched = measured.trim() !== "" || accepted.trim() !== "";
  const invalidM = measured.trim() !== "" && m === null;
  const invalidA = accepted.trim() !== "" && a === null;
  const zeroAccepted = a === 0;

  const ready = m !== null && a !== null && a !== 0;
  const percent = ready ? (Math.abs(m - a) / Math.abs(a)) * 100 : null;
  const diff = ready ? m - a : null;
  const u = unit.trim();

  function save() {
    if (m === null || a === null || a === 0 || percent === null) return;
    setHistory((prev) =>
      [
        {
          id: Date.now(),
          label: label.trim() || `Trial ${prev.length + 1}`,
          measured: m,
          accepted: a,
          unit: u,
          percent,
        },
        ...prev,
      ].slice(0, 8)
    );
    setLabel("");
  }

  function clearAll() {
    setMeasured("");
    setAccepted("");
    setUnit("");
    setLabel("");
  }

  const q = percent !== null ? quality(percent) : null;
  const avg = history.length ? history.reduce((s, h) => s + h.percent, 0) / history.length : null;

  return (
    <div className="space-y-10">
      <section>
        <h2 className="text-lg font-medium">Percent error</h2>
        <p className="mt-1 text-sm text-ink-soft">
          How far is your measured value from the accepted value?
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <label className={labelCls}>
            Measured value
            <input
              className={`${field} font-mono`}
              inputMode="decimal"
              value={measured}
              onChange={(e) => setMeasured(e.target.value)}
              placeholder="9.62"
              aria-invalid={invalidM}
            />
          </label>
          <label className={labelCls}>
            Accepted value
            <input
              className={`${field} font-mono`}
              inputMode="decimal"
              value={accepted}
              onChange={(e) => setAccepted(e.target.value)}
              placeholder="9.81"
              aria-invalid={invalidA || zeroAccepted}
            />
          </label>
          <label className={labelCls}>
            Unit <span className="text-ink-faint">(optional)</span>
            <input className={field} value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="m/s²" />
          </label>
          <label className={labelCls}>
            Label <span className="text-ink-faint">(optional)</span>
            <input className={field} value={label} onChange={(e) => setLabel(e.target.value)} placeholder="Trial 1" />
          </label>
        </div>

        {(invalidM || invalidA) && (
          <p role="alert" className={errorCls}>
            Enter numbers only, like 9.81 or 3e-4.
          </p>
        )}
        {zeroAccepted && !invalidA && (
          <p role="alert" className={errorCls}>
            The accepted value can&apos;t be zero, because percent error divides by it.
          </p>
        )}

        <div className="mt-6 rounded-panel border border-line bg-wash p-5" aria-live="polite">
          {m !== null && a !== null && percent !== null && q ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-sm text-ink-soft">Percent error</p>
                  <p className="mt-0.5 font-mono text-4xl tracking-tight">{percent.toFixed(2)}%</p>
                </div>
                <p className={`text-sm font-medium ${q.cls}`}>{q.text}</p>
              </div>
              <p className="mt-4 font-mono text-sm leading-relaxed text-ink-soft">
                |{fmt(m)} − {fmt(a)}| ÷ |{fmt(a)}| × 100 = {percent.toFixed(2)}%
              </p>
              <p className="mt-1 text-sm text-ink-soft">
                Your value was {diff !== null && diff > 0 ? "above" : diff !== null && diff < 0 ? "below" : "equal to"} the
                accepted value
                {diff !== null && diff !== 0 ? ` by ${fmt(Math.abs(diff))}${u ? " " + u : ""}` : ""}.
              </p>
            </>
          ) : (
            <p className="text-sm text-ink-faint">
              {touched
                ? "Enter both values to see the result."
                : "Enter a measured and an accepted value to see the result."}
            </p>
          )}
        </div>

        <div className="mt-5 flex flex-wrap gap-2">
          <button
            onClick={save}
            disabled={!ready}
            className="rounded-control bg-copper px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-copper-dark disabled:opacity-40"
          >
            Save to history
          </button>
          <button
            onClick={clearAll}
            className="rounded-control border border-line-strong px-5 py-2 text-sm transition-colors hover:bg-wash"
          >
            Clear
          </button>
        </div>
      </section>

      {history.length > 0 && (
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-medium">History</h2>
            <div className="flex items-center gap-4">
              {avg !== null && history.length > 1 && (
                <span className="font-mono text-sm text-ink-soft">Average {avg.toFixed(2)}%</span>
              )}
              <button
                onClick={() => setHistory([])}
                className="text-sm text-ink-soft underline underline-offset-4 hover:text-ink"
              >
                Clear history
              </button>
            </div>
          </div>
          <ul className="mt-3 divide-y divide-line border-y border-line">
            {history.map((h) => {
              const hq = quality(h.percent);
              return (
                <li key={h.id} className="flex flex-wrap items-center gap-3 py-3">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-medium">{h.label}</span>
                    <span className="block font-mono text-sm text-ink-soft">
                      {fmt(h.measured)} vs {fmt(h.accepted)}
                      {h.unit ? ` ${h.unit}` : ""}
                    </span>
                  </span>
                  <span className={`font-mono text-sm ${hq.cls}`}>{h.percent.toFixed(2)}%</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-3 text-xs text-ink-faint">History is kept on this page only and clears when you refresh.</p>
        </section>
      )}
    </div>
  );
}
