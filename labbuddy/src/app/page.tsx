"use client";
// Home page: start a new lab or join one with a 6-character code.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import AccountBar from "@/components/AccountBar";

// No 0/O or 1/I so codes are easy to read out loud to your partner.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const makeCode = () =>
  Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

export default function Home() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function createLab(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!name.trim() || !p1.trim() || !p2.trim())
      return setError("Enter a lab name and both partner names.");
    setBusy(true);
    const code = makeCode();
    const { error } = await supabase
      .from("labs")
      .insert({ code, name: name.trim(), partner1: p1.trim(), partner2: p2.trim() });
    setBusy(false);
    if (error) return setError("Couldn't create the lab. Try again.");
    router.push(`/lab/${code}`);
  }

  async function joinLab(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    const code = joinCode.trim().toUpperCase();
    if (code.length !== 6) return setError("Lab codes have six characters.");
    setBusy(true);
    const { data } = await supabase.from("labs").select("code").eq("code", code).maybeSingle();
    setBusy(false);
    if (!data) return setError("No lab found with that code.");
    router.push(`/lab/${code}`);
  }

  return (
    <div className="min-h-screen">
      <header className="app-header">
        <div className="mx-auto max-w-4xl px-6 py-7">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h1 className="text-2xl font-bold tracking-tight">
              LabBuddy <span className="font-normal opacity-80">2.0</span>
            </h1>
            <AccountBar />
          </div>
          <p className="mt-3 font-medium">A shared to-do list for lab partners.</p>
        </div>
      </header>

      <main id="start" className="mx-auto grid max-w-4xl gap-6 px-6 py-8 md:grid-cols-[1.35fr_1fr] md:items-start">
        {error && (
          <p role="alert" className="text-sm font-medium text-overdue md:col-span-2">
            {error}
          </p>
        )}

        <form onSubmit={createLab} className="card fade-up">
          <h2 className="text-lg font-bold">Create a lab</h2>
          <p className="mt-1 text-sm text-ink-soft">You&apos;ll get a code to send to your partner.</p>
          <div className="mt-5 space-y-4">
            <div>
              <label htmlFor="lab-name" className="field-label">Lab name</label>
              <input
                id="lab-name"
                className="input"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Circuits Lab 3"
              />
            </div>
            <div>
              <label htmlFor="your-name" className="field-label">Your name</label>
              <input id="your-name" className="input" value={p1} onChange={(e) => setP1(e.target.value)} />
            </div>
            <div>
              <label htmlFor="partner-name" className="field-label">Partner&apos;s name</label>
              <input id="partner-name" className="input" value={p2} onChange={(e) => setP2(e.target.value)} />
            </div>
          </div>
          <button disabled={busy} className="btn-primary mt-5">
            {busy ? "Creating…" : "Create lab"}
          </button>
        </form>

        <form onSubmit={joinLab} className="card fade-up" style={{ animationDelay: "0.08s" }}>
          <h2 className="text-lg font-bold">Have a code?</h2>
          <p className="mt-1 text-sm text-ink-soft">Your partner already made the lab.</p>
          <div className="mt-5">
            <label htmlFor="lab-code" className="field-label">Lab code</label>
            <input
              id="lab-code"
              className="input font-mono uppercase tracking-widest"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
              maxLength={6}
              placeholder="K7M2QX"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <button disabled={busy} className="btn-dark mt-4">
            {busy ? "Joining…" : "Join lab"}
          </button>
        </form>
      </main>
    </div>
  );
}
