"use client";
// Deadline Tracker (Person A): add due dates and see Overdue / Due soon / On track.
import { useCallback, useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Lab, Deadline } from "@/lib/types";
import { daysLeft, labelFor, statusFor, type DeadlineStatus } from "@/lib/deadlines";

// v2.0: color only carries deadline status. Text and fill come from the tokens in globals.css
const TEXT: Record<DeadlineStatus, string> = {
  overdue: "text-overdue",
  soon: "text-soon",
  ok: "text-ok",
};

const FILL: Record<DeadlineStatus, string> = {
  overdue: "bg-overdue",
  soon: "bg-soon",
  ok: "bg-ok",
};

const field =
  "rounded-control border border-line-strong bg-paper px-3 py-2 text-ink placeholder:text-ink-faint";

const prettyDate = (d: string) =>
  new Date(d + "T00:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });

// v2.0: plots every deadline on a day axis. Today is the copper line.
function DeadlineAxis({ items }: { items: Deadline[] }) {
  const days = items.map((d) => daysLeft(d.due_date));
  let lo = Math.min(0, ...days) - 2;
  let hi = Math.max(0, ...days) + 2;
  if (hi - lo < 8) {
    const mid = (hi + lo) / 2;
    lo = mid - 4;
    hi = mid + 4;
  }
  const pos = (n: number) => ((n - lo) / (hi - lo)) * 100;
  const step = Math.max(1, Math.ceil((hi - lo) / 14));
  const ticks: number[] = [];
  for (let n = Math.ceil(lo); n <= Math.floor(hi); n += step) ticks.push(n);

  return (
    <figure aria-hidden="true">
      <div className="relative mx-10 h-24">
        <div className="absolute top-0 h-11 border-l-[1.5px] border-copper" style={{ left: `${pos(0)}%` }} />
        <span
          className="absolute -top-0.5 translate-x-1.5 font-mono text-xs text-copper"
          style={{ left: `${pos(0)}%` }}
        >
          today
        </span>
        <div className="absolute inset-x-0 top-[30px] border-t border-line-strong" />
        {ticks.map((n) => (
          <div key={n} className="absolute top-[27px] h-1.5 border-l border-line-strong" style={{ left: `${pos(n)}%` }} />
        ))}
        {items.map((d, i) => {
          const n = days[i];
          const status = statusFor(n);
          return (
            <div key={d.id}>
              <div
                className={`absolute top-[25px] h-2.5 w-2.5 -translate-x-1/2 ${FILL[status]}`}
                style={{ left: `${pos(n)}%` }}
              />
              <span
                className={`absolute max-w-[7rem] -translate-x-1/2 truncate font-mono text-xs text-ink-soft ${
                  i % 2 === 0 ? "top-11" : "top-[4.25rem]"
                }`}
                style={{ left: `${pos(n)}%` }}
              >
                {d.title}
              </span>
            </div>
          );
        })}
      </div>
      <figcaption className="mt-1 text-xs text-ink-faint">
        {step === 1 ? "Each tick is one day." : `Each tick is ${step} days.`}
      </figcaption>
    </figure>
  );
}

export default function Deadlines({ lab }: { lab: Lab }) {
  const [items, setItems] = useState<Deadline[]>([]);
  const [title, setTitle] = useState("");
  const [date, setDate] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("deadlines")
      .select("*")
      .eq("lab_id", lab.id)
      .order("due_date");
    setLoading(false);
    if (error) return setError("Couldn't load deadlines.");
    setItems(data ?? []);
  }, [lab.id]);

  useEffect(() => {
    load();
    const t = setInterval(load, 5000); // refresh so your partner's changes show up
    return () => clearInterval(t);
  }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    if (!title.trim() || !date) return setError("Enter a title and a due date.");
    const { error } = await supabase
      .from("deadlines")
      .insert({ lab_id: lab.id, title: title.trim(), due_date: date });
    if (error) return setError("Couldn't add the deadline.");
    setTitle("");
    setDate("");
    setError("");
    load();
  }

  async function remove(id: string) {
    setItems((prev) => prev.filter((d) => d.id !== id));
    const { error } = await supabase.from("deadlines").delete().eq("id", id);
    if (error) {
      setError("Couldn't delete the deadline.");
      load();
    }
  }

  const overdueCount = items.filter((d) => statusFor(daysLeft(d.due_date)) === "overdue").length;
  const soonCount = items.filter((d) => statusFor(daysLeft(d.due_date)) === "soon").length;

  return (
    <div className="space-y-6">
      {items.length > 0 && (
        <>
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm">
            <span className="text-overdue">{overdueCount} overdue</span>
            <span className="text-soon">{soonCount} due soon</span>
            <span className="text-ok">{items.length - overdueCount - soonCount} on track</span>
          </p>
          <DeadlineAxis items={items} />
        </>
      )}

      {error && (
        <p role="alert" className="text-sm text-overdue">
          {error}
        </p>
      )}

      <form onSubmit={add} className="flex flex-wrap gap-2">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          aria-label="Deadline title"
          placeholder="Lab 3 report due"
          className={`${field} min-w-0 flex-1`}
        />
        <input
          type="date"
          value={date}
          onChange={(e) => setDate(e.target.value)}
          aria-label="Due date"
          className={field}
        />
        <button className="rounded-control bg-copper px-5 py-2 text-sm font-medium text-white transition-colors hover:bg-copper-dark">
          Add deadline
        </button>
      </form>

      {loading && <p className="text-sm text-ink-faint">Loading deadlines…</p>}
      {!loading && items.length === 0 && (
        <p className="border-y border-line py-6 text-sm text-ink-faint">
          Nothing due yet. Add your pre-lab and report dates above.
        </p>
      )}

      {items.length > 0 && (
        <ul className="divide-y divide-line border-y border-line">
          {items.map((d) => {
            const days = daysLeft(d.due_date);
            const status = statusFor(days);
            return (
              <li
                key={d.id}
                className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-0.5 py-3 sm:grid-cols-[1fr_8rem_9rem_auto]"
              >
                <p className="font-medium">{d.title}</p>
                <button
                  onClick={() => remove(d.id)}
                  aria-label={`Remove ${d.title}`}
                  className="row-span-2 text-sm text-ink-soft underline-offset-4 hover:text-overdue hover:underline sm:order-last sm:row-span-1"
                >
                  Remove
                </button>
                <p className="font-mono text-sm text-ink-soft">{prettyDate(d.due_date)}</p>
                <p className={`text-sm ${TEXT[status]}`}>{labelFor(days)}</p>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

    


 
   
   
   
