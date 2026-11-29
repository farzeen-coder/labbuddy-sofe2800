"use client";
// Partner Workspace (Person C): see each partner's progress, assign tasks, and auto-split the work.
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Lab, Task } from "@/lib/types";
import { autoSplit } from "@/lib/autoSplit";

// v2.0: shared styles use the tokens from globals.css
const select =
  "rounded-control border border-line-strong bg-paper px-2.5 py-1.5 text-sm text-ink";

export default function Partners({ lab }: { lab: Lab }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [splitting, setSplitting] = useState(false);
  const people: [string, string] = [lab.partner1, lab.partner2];

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("tasks")
      .select("*")
      .eq("lab_id", lab.id)
      .order("created_at");
    setLoading(false);
    if (error) return setError("Couldn't load tasks.");
    setTasks(data ?? []);
  }, [lab.id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000); // refresh so your partner's changes show up
    return () => clearInterval(t);
  }, [load]);

  async function assign(id: string, assignee: string) {
    setTasks((prev) => prev.map((t) => (t.id === id ? { ...t, assignee: assignee || null } : t)));
    const { error } = await supabase
      .from("tasks")
      .update({ assignee: assignee || null })
      .eq("id", id);
    if (error) setError("Couldn't assign the task.");
    load();
  }

  async function runAutoSplit() {
    const changes = autoSplit(tasks, people);
    if (changes.length === 0) {
      setMessage("Nothing to split: every open task already has someone.");
      return;
    }
    setSplitting(true);
    setError("");
    const results = await Promise.all(
      changes.map((c) => supabase.from("tasks").update({ assignee: c.assignee }).eq("id", c.id))
    );
    setSplitting(false);
    if (results.some((r) => r.error)) setError("Some tasks couldn't be assigned. Please try again.");
    else setMessage(`Split ${changes.length} task${changes.length === 1 ? "" : "s"} between ${people[0]} and ${people[1]}.`);
    load();
  }

  const unassigned = tasks.filter((t) => !t.assignee && !t.done).length;

  return (
    <div className="space-y-10">
      {error && (
        <p role="alert" className="text-sm text-overdue">
          {error}
        </p>
      )}
      {message && (
        <p role="status" className="text-sm text-ok">
          {message}
        </p>
      )}

      {/* v2.0: two plain columns, no avatars or cards */}
      <div className="grid gap-8 sm:grid-cols-2">
        {people.map((p) => {
          const mine = tasks.filter((t) => t.assignee === p);
          const done = mine.filter((t) => t.done).length;
          const pct = mine.length ? Math.round((done / mine.length) * 100) : 0;
          return (
            <div key={p}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className="truncate text-lg font-medium">{p}</h2>
                <span className="shrink-0 font-mono text-sm text-ink-soft">
                  {done}/{mine.length} done ({pct}%)
                </span>
              </div>
              <div
                className="mt-2 h-1 overflow-hidden rounded-full bg-line"
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${p} progress`}
              >
                <div className="h-full bg-copper transition-all duration-500" style={{ width: `${pct}%` }} />
              </div>
            </div>
          );
        })}
      </div>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3 border-b border-line-strong pb-3">
          <div>
            <h2 className="text-lg font-medium">Assign tasks</h2>
            <p className="text-sm text-ink-soft">
              {unassigned} open task{unassigned === 1 ? "" : "s"} without an owner
            </p>
          </div>
          <button
            onClick={runAutoSplit}
            disabled={splitting || unassigned === 0}
            className="rounded-control bg-copper px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-copper-dark disabled:opacity-40"
          >
            {splitting ? "Splitting…" : "Auto-split unassigned"}
          </button>
        </div>

        {loading && <p className="py-4 text-sm text-ink-faint">Loading tasks…</p>}
        {!loading && tasks.length === 0 && (
          <p className="py-4 text-sm text-ink-faint">No tasks yet. Add tasks in the Checklist tab first.</p>
        )}

        <ul className="divide-y divide-line">
          {tasks.map((t) => (
            <li key={t.id} className="flex flex-wrap items-center gap-x-4 gap-y-2 py-3">
              <span className="min-w-0 flex-1">
                <span className={`block ${t.done ? "text-ink-faint line-through" : ""}`}>{t.title}</span>
                <span className="font-mono text-xs text-ink-faint">{t.section === "pre" ? "Pre-lab" : "Post-lab"}</span>
              </span>
              <select
                value={t.assignee ?? ""}
                onChange={(e) => assign(t.id, e.target.value)}
                aria-label={`Assign ${t.title}`}
                className={select}
              >
                <option value="">Unassigned</option>
                {people.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
       
    
