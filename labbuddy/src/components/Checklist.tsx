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
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <span className="whitespace-nowrap text-sm font-semibold">
          {allDone ? "All tasks done" : `${overall.done} of ${overall.total} tasks done`}
        </span>
        <div
          className="bar-track flex-1"
          role="progressbar"
          aria-valuenow={overall.percent}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-label="Overall progress"
        >
          <div className="bar-fill" style={{ width: `${overall.percent}%` }} />
        </div>
      </div>

      {error && (
        <p role="alert" className="text-sm font-medium text-overdue">
          {error}
        </p>
      )}

      <form onSubmit={add} className="flex flex-wrap items-end gap-3">
        <div className="min-w-[12rem] flex-1">
          <label htmlFor="new-task" className="field-label">New task</label>
          <input
            id="new-task"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Read the lab manual"
            className="input"
          />
        </div>
        <div>
          <label htmlFor="task-section" className="field-label">Section</label>
          <select
            id="task-section"
            value={section}
            onChange={(e) => setSection(e.target.value as Section)}
            className="input w-auto"
          >
            <option value="pre">Pre-lab</option>
            <option value="post">Post-lab</option>
          </select>
        </div>
        <button className="btn-primary">Add task</button>
      </form>

      {loading && <p className="text-sm text-ink-faint">Loading tasks…</p>}

      {!loading &&
        SECTIONS.map(({ key, label }) => {
          const items = tasks.filter((t) => t.section === key);
          const p = progress(items);
          return (
            <section key={key}>
              <div className="flex items-baseline justify-between">
                <h2 className="font-bold">{label}</h2>
                <span className="text-xs text-ink-faint">
                  {p.done} of {p.total} done
                </span>
              </div>
              {items.length === 0 && (
                <p className="mt-2 text-sm text-ink-faint">
                  No {label.toLowerCase()} tasks yet. Add one above.
                </p>
              )}
              <ul className="mt-2 divide-y divide-line">
                {items.map((t) => (
                  <li key={t.id} className="flex items-center gap-3 py-2.5">
                    <input
                      type="checkbox"
                      id={`task-${t.id}`}
                      checked={t.done}
                      onChange={() => toggle(t)}
                      className="h-4 w-4 cursor-pointer accent-blue"
                    />
                    <label
                      htmlFor={`task-${t.id}`}
                      className={`flex-1 cursor-pointer text-sm ${t.done ? "text-ink-faint line-through" : ""}`}
                    >
                      {t.title}
                    </label>
                    {t.assignee && <span className="text-xs font-bold">{t.assignee}</span>}
                    <button
                      onClick={() => remove(t)}
                      aria-label={`Remove ${t.title}`}
                      className="link-btn"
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

  
      
 
         
  
