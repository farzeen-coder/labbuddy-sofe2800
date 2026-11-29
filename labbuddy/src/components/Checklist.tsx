"use client";

import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Lab, Task } from "@/lib/types";
import { progress } from "@/lib/progress";

type Section = "pre" | "post";

const SECTIONS: { key: Section; label: string }[] = [
  { key: "pre", label: "Pre-lab" },
  { key: "post", label: "Post-lab" },
];

// v2.0: shared styles use the tokens from globals.css
const field =
  "rounded-control border border-line-strong bg-paper px-3 py-2 text-ink placeholder:text-ink-faint";

export default function Checklist({ lab }: { lab: Lab }) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [title, setTitle] = useState("");
  const [section, setSection] = useState<Section>("pre");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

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
    const t = setInterval(load, 5000);
    return () => clearInterval(t);
  }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim()) return setError("Task title can't be empty.");
    const { error } = await supabase
      .from("tasks")
      .insert({ lab_id: lab.id, title: title.trim(), section });
    if (error) return setError("Couldn't add the task.");
    setTitle("");
    setError("");
    load();
  }

  async function toggle(task: Task) {
    setTasks((prev) => prev.map((t) => (t.id === task.id ? { ...t, done: !t.done } : t)));
    const { error } = await supabase.from("tasks").update({ done: !task.done }).eq("id", task.id);
    if (error) {
      setError("Couldn't update the task.");
      load();
    }
  }

  async function remove(task: Task) {
    setTasks((prev) => prev.filter((t) => t.id !== task.id));
    const { error } = await supabase.from("tasks").delete().eq("id", task.id);
    if (error) {
      setError("Couldn't delete the task.");
      load();
    }
  }

  const overall = progress(tasks);
  const allDone = overall.total > 0 && overall.percent === 100;

  return (
    <div className="space-y-8">
      {/* v2.0: thin solid bar, no gradient, no card */}
      <div>
        <div className="flex items-baseline justify-between text-sm">
          <span className="text-ink-soft">{allDone ? "All done" : "Overall progress"}</span>
          <span className="font-mono text-ink-soft">
            {overall.done}/{overall.total} done ({overall.percent}%)
          </span>
        </div>
        <div
          className="mt-2 h-1 overflow-hidden rounded-full bg-line"
          role="progressbar"
          aria-valuenow={overall.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Overall progress"
        >
          <div
            className="h-full bg-copper transition-all duration-500"
            style={{ width: `${overall.percent}%` }}
          />
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm text-overdue">
          {error}
        </p>
      )}

      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="New task"
          placeholder="Read the lab manual"
          className={`${field} min-w-0 flex-1`}
        />
        <select
          value={section}
          onChange={(e) => setSection(e.target.value as Section)}
          aria-label="Section"
          className={field}
        >
          <option value="pre">Pre-lab</option>
          <option value="post">Post-lab</option>
        </select>
        <button className="rounded-control bg-copper px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-copper-dark">
          Add task
        </button>
      </form>

      {loading && <p className="text-sm text-ink-faint">Loading tasks…</p>}

      {!loading &&
        SECTIONS.map(({ key, label }) => {
          const items = tasks.filter((t) => t.section === key);
          const p = progress(items);
          return (
            <section key={key}>
              <div className="flex items-baseline justify-between border-b border-line-strong pb-2">
                <h2 className="text-lg font-medium">{label}</h2>
                <span className="font-mono text-sm text-ink-soft">
                  {p.done}/{p.total} done
                </span>
              </div>
              {items.length === 0 && (
                <p className="py-4 text-sm text-ink-faint">
                  No {label.toLowerCase()} tasks yet. Add one above.
                </p>
              )}
              <ul className="divide-y divide-line">
                {items.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2.5">
                    <input
                      type="checkbox"
                      id={`task-${t.id}`}
                      checked={t.done}
                      onChange={() => toggle(t)}
                      className="h-4 w-4 cursor-pointer accent-copper"
                    />
                    <label
                      htmlFor={`task-${t.id}`}
                      className={`flex-1 cursor-pointer ${t.done ? "text-ink-faint line-through" : ""}`}
                    >
                      {t.title}
                    </label>
                    {t.assignee && <span className="text-sm text-ink-soft">{t.assignee}</span>}
                    <button
                      onClick={() => remove(t)}
                      aria-label={`Remove ${t.title}`}
                      className="text-sm text-ink-soft underline-offset-4 hover:text-overdue hover:underline"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          );
        })}
    </div>
  );
}


  
      
 
         
  
