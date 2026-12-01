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

// Returns a finite number, or null when the text is empty or not a number.
function parse(text: string): number | null {
  const t = text.trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) ? n : null;
}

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
    <div className="space-y-8">
      <section>
        <h2 className="text-lg font-bold">Percent error</h2>
        <p className="mt-1 text-sm text-ink-soft">
          How far is your measured value from the accepted value?
        </p>

        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="pe-measured" className="field-label">Measured value</label>
            <input
              id="pe-measured"
              className="input font-mono"
              inputMode="decimal"
              value={measured}
              onChange={(e) => setMeasured(e.target.value)}
              placeholder="e.g. 9.62"
              aria-invalid={invalidM}
            />
          </div>
          <div>
            <label htmlFor="pe-accepted" className="field-label">Accepted value</label>
            <input
              id="pe-accepted"
              className="input font-mono"
              inputMode="decimal"
              value={accepted}
              onChange={(e) => setAccepted(e.target.value)}
              placeholder="e.g. 9.81"
              aria-invalid={invalidA || zeroAccepted}
            />
          </div>
          <div>
            <label htmlFor="pe-unit" className="field-label">
              Unit <span className="font-normal text-ink-faint">(optional)</span>
            </label>
            <input id="pe-unit" className="input" value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="e.g. m/s²" />
          </div>
          <div>
            <label htmlFor="pe-label" className="field-label">
              Label <span className="font-normal text-ink-faint">(optional)</span>
            </label>
            <input id="pe-label" className="input" value={label} onChange={(e) => setLabel(e.target.value)} placeholder="e.g. Trial 1" />
          </div>
        </div>

        {(invalidM || invalidA) && (
          <p role="alert" className="mt-4 text-sm font-medium text-overdue">
            Enter numbers only, like 9.81 or 3e-4.
          </p>
        )}
        {zeroAccepted && !invalidA && (
          <p role="alert" className="mt-4 text-sm font-medium text-overdue">
            The accepted value can&apos;t be zero, because percent error divides by it.
          </p>
        )}

        <div className="mt-5 rounded-card border border-line bg-page p-5" aria-live="polite">
          {m !== null && a !== null && percent !== null && q ? (
            <>
              <div className="flex flex-wrap items-end justify-between gap-3">
                <div>
                  <p className="text-sm text-ink-soft">Percent error</p>
                  <p className="mt-0.5 font-mono text-4xl font-bold tracking-tight">{percent.toFixed(2)}%</p>
                </div>
                <p className={`text-sm font-semibold ${q.cls}`}>{q.text}</p>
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
          <button onClick={save} disabled={!ready} className="btn-primary">
            Save to history
          </button>
          <button onClick={clearAll} className="btn-outline">
            Clear
          </button>
        </div>
      </section>

      {history.length > 0 && (
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-bold">History</h2>
            <div className="flex items-center gap-4">
              {avg !== null && history.length > 1 && (
                <span className="font-mono text-sm text-ink-soft">Average {avg.toFixed(2)}%</span>
              )}
              <button onClick={() => setHistory([])} className="link-btn">
                Clear history
              </button>
            </div>
          </div>
          <ul className="mt-2 divide-y divide-line">
            {history.map((h) => {
              const hq = quality(h.percent);
              return (
                <li key={h.id} className="flex flex-wrap items-center gap-3 py-2.5">
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-sm font-medium">{h.label}</span>
                    <span className="block font-mono text-xs text-ink-soft">
                      {fmt(h.measured)} vs {fmt(h.accepted)}
                      {h.unit ? ` ${h.unit}` : ""}
                    </span>
                  </span>
                  <span className={`font-mono text-sm font-bold ${hq.cls}`}>{h.percent.toFixed(2)}%</span>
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
 

 

  
     
        
