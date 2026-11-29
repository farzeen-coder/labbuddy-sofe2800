"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Lab, Task } from "@/lib/types";
import { progress } from "@/lib/progress";
import { useSession } from "@/lib/auth";
import AccountBar from "@/components/AccountBar";

type Row = { lab: Lab; joinedAt: string; done: number; total: number; percent: number };

const card = "rounded-2xl border border-white/10 bg-white/[0.07] shadow-xl shadow-black/10 backdrop-blur";
const field =
  "w-full rounded-lg border border-white/15 bg-white/10 px-3.5 py-2.5 font-mono uppercase tracking-widest text-white outline-none transition placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 focus:border-indigo-300 focus:ring-2 focus:ring-indigo-300/30";

export default function MyLabsPage() {
  const router = useRouter();
  const { session, ready } = useSession();
  const [rows, setRows] = useState<Row[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [code, setCode] = useState("");

  const load = useCallback(async (userId: string) => {
    const { data, error } = await supabase
      .from("lab_members")
      .select("joined_at, labs(id, code, name, partner1, partner2)")
      .eq("user_id", userId)
      .order("joined_at", { ascending: false });
    if (error) {
      setLoading(false);
      return setError("Couldn't load your labs.");
    }

    const members = (data ?? []) as unknown as { joined_at: string; labs: Lab | null }[];
    const labs = members.filter((m) => m.labs);
    const ids = labs.map((m) => m.labs!.id);
    const tasks = ids.length
      ? (await supabase.from("tasks").select("lab_id, done").in("lab_id", ids)).data ?? []
      : [];

    setRows(
      labs.map((m) => ({
        lab: m.labs!,
        joinedAt: m.joined_at,
        ...progress((tasks as Task[]).filter((t) => t.lab_id === m.labs!.id)),
      }))
    );
    setLoading(false);
  }, []);

  useEffect(() => {
    if (!ready) return;
    if (!session) {
      router.replace("/login");
      return;
    }
    const first = setTimeout(() => load(session.user.id), 0);
    return () => clearTimeout(first);
  }, [ready, session, router, load]);

  async function join(e: React.FormEvent) {
    e.preventDefault();
    const c = code.trim().toUpperCase();
    if (!c) return setError("Enter a lab code.");
    const { data } = await supabase.from("labs").select("code").eq("code", c).maybeSingle();
    if (!data) return setError("No lab found with that code.");
    router.push(`/lab/${c}`); // opening the lab adds it to My labs
  }

  async function leave(lab: Lab) {
    if (!session) return;
    setRows((prev) => prev.filter((r) => r.lab.id !== lab.id));
    const { error } = await supabase
      .from("lab_members")
      .delete()
      .eq("lab_id", lab.id)
      .eq("user_id", session.user.id);
    if (error) {
      setError("Couldn't remove the lab.");
      load(session.user.id);
    }
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-800 via-indigo-900 to-slate-800">
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-500/30 blur-3xl" />
      <main className="relative mx-auto max-w-3xl px-4 py-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link href="/" className="font-semibold tracking-tight text-slate-200 hover:text-white">
            LabBuddy
          </Link>
          <AccountBar />
        </div>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-3xl font-semibold tracking-tight text-white">My labs</h1>
            <p className="mt-1 text-sm text-slate-300">Every lab you&apos;ve created or joined while logged in.</p>
          </div>
          <Link
            href="/#start"
            className="rounded-lg bg-indigo-400 px-5 py-2.5 font-medium text-slate-900 transition hover:bg-indigo-300 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            + New lab
          </Link>
        </div>

        {error && (
          <p role="alert" className="mt-6 rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-200">
            {error}
          </p>
        )}

        <form onSubmit={join} className={`${card} mt-6 flex flex-wrap items-center gap-2 p-4`}>
          <label htmlFor="join-code" className="text-sm font-medium text-slate-200">
            Join a lab
          </label>
          <input
            id="join-code"
            value={code}
            onChange={(e) => setCode(e.target.value)}
            maxLength={6}
            placeholder="6-character code"
            className={`${field} min-w-0 flex-1`}
          />
          <button className="rounded-lg border border-white/15 bg-white/10 px-4 py-2.5 text-sm font-medium text-white transition hover:bg-white/15">
            Join
          </button>
        </form>

        {(loading || !ready) && <p className="mt-6 text-slate-300">Loading...</p>}
        {!loading && rows.length === 0 && (
          <p className="mt-6 rounded-lg border border-dashed border-white/15 px-4 py-6 text-center text-sm text-slate-400">
            No labs yet. Create one, or join with a code above.
          </p>
        )}

        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {rows.map(({ lab, done, total, percent }) => (
            <li key={lab.id} className={`${card} flex flex-col p-5`}>
              <div className="flex items-start justify-between gap-2">
                <Link href={`/lab/${lab.code}`} className="text-lg font-semibold text-white hover:underline">
                  {lab.name}
                </Link>
                <span className="rounded-md bg-white/10 px-2 py-0.5 font-mono text-xs text-indigo-100">{lab.code}</span>
              </div>
              <p className="mt-1 text-sm text-slate-400">
                {lab.partner1} &amp; {lab.partner2}
              </p>
              <div className="mt-4 flex justify-between text-xs text-slate-300">
                <span>Progress</span>
                <span>
                  {done}/{total} ({percent}%)
                </span>
              </div>
              <div
                className="mt-1 h-2 overflow-hidden rounded-full bg-white/10"
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${lab.name} progress`}
              >
                <div className="h-full bg-gradient-to-r from-indigo-400 to-violet-400" style={{ width: `${percent}%` }} />
              </div>
              <div className="mt-4 flex items-center justify-between">
                <Link href={`/lab/${lab.code}`} className="text-sm font-medium text-indigo-200 hover:text-white">
                  Open →
                </Link>
                <button onClick={() => leave(lab)} className="text-xs text-slate-400 hover:text-red-300">
                  Remove from my labs
                </button>
              </div>
            </li>
          ))}
        </ul>
      </main>
    </div>
  );
}