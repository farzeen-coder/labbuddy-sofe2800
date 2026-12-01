"use client";
// My labs dashboard (Fadeel): every lab the logged-in student belongs to, with progress.
// v2.0 styling uses the shared classes in globals.css.
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import type { Lab, Task } from "@/lib/types";
import { progress } from "@/lib/progress";
import { useSession } from "@/lib/auth";
import AccountBar from "@/components/AccountBar";

type Row = { lab: Lab; joinedAt: string; done: number; total: number; percent: number };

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
    <div className="min-h-screen">
      <header className="app-header">
        <div className="mx-auto flex max-w-4xl flex-wrap items-center justify-between gap-3 px-6 py-4">
          <Link href="/" className="text-xl font-bold tracking-tight">
            LabBuddy <span className="font-normal opacity-80">2.0</span>
          </Link>
          <AccountBar />
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-4xl font-extrabold tracking-tight">My labs</h1>
            <p className="mt-1 text-ink-soft">Every lab you&apos;ve created or joined while logged in.</p>
          </div>
          <Link href="/#start" className="btn-primary">
            + New lab
          </Link>
        </div>

        {error && (
          <p role="alert" className="mt-6 text-sm font-medium text-overdue">
            {error}
          </p>
        )}

        <form onSubmit={join} className="card mt-6 flex flex-wrap items-end gap-3">
          <div className="min-w-0 flex-1">
            <label htmlFor="join-code" className="field-label">Join a lab</label>
            <input
              id="join-code"
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
              maxLength={6}
              placeholder="6-character code"
              autoComplete="off"
              spellCheck={false}
              className="input font-mono uppercase tracking-widest"
            />
          </div>
          <button className="btn-dark">Join</button>
        </form>

        {(loading || !ready) && <p className="mt-6 text-ink-soft">Loading…</p>}
        {!loading && rows.length === 0 && (
          <p className="mt-6 text-sm text-ink-soft">No labs yet. Create one, or join with a code above.</p>
        )}

        <ul className="mt-6 grid gap-4 sm:grid-cols-2">
          {rows.map(({ lab, done, total, percent }) => (
            <li key={lab.id} className="card fade-up flex flex-col">
              <div className="flex items-start justify-between gap-2">
                <Link href={`/lab/${lab.code}`} className="text-lg font-bold hover:text-blue hover:underline">
                  {lab.name}
                </Link>
                <span className="rounded-control bg-code px-2 py-0.5 font-mono text-xs font-bold tracking-widest text-white">
                  {lab.code}
                </span>
              </div>
              <p className="mt-1 text-sm text-ink-soft">
                {lab.partner1} and {lab.partner2}
              </p>
              <div className="mt-4 flex justify-between text-xs font-semibold text-ink-soft">
                <span>Progress</span>
                <span>
                  {done}/{total} ({percent}%)
                </span>
              </div>
              <div
                className="bar-track mt-1"
                role="progressbar"
                aria-valuenow={percent}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${lab.name} progress`}
              >
                <div className="bar-fill" style={{ width: `${percent}%` }} />
              </div>
              <div className="mt-4 flex items-center justify-between">
                <Link href={`/lab/${lab.code}`} className="text-sm font-semibold text-blue hover:underline">
                  Open →
                </Link>
                <button onClick={() => leave(lab)} className="link-btn">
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
