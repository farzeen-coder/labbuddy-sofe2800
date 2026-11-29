"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { friendlyAuthError, MIN_PASSWORD, validateCredentials } from "@/lib/auth";

const field =
  "mt-1.5 w-full rounded-lg border border-white/15 bg-white/10 px-3.5 py-2.5 text-white outline-none transition placeholder:text-slate-400 focus:border-indigo-300 focus:bg-white/15 focus:ring-2 focus:ring-indigo-300/30";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMessage("");
    const problem = validateCredentials(email, password);
    if (problem) return setError(problem);
    setError("");
    setBusy(true);

    const creds = { email: email.trim(), password };
    const { data, error } =
      mode === "login" ? await supabase.auth.signInWithPassword(creds) : await supabase.auth.signUp(creds);
    setBusy(false);

    if (error) return setError(friendlyAuthError(error.message));
    if (!data.session) {
      setMode("login");
      return setMessage("Account created! Check your email for a confirmation link, then log in.");
    }
    router.push("/labs");
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-gradient-to-br from-slate-800 via-indigo-900 to-slate-800">
      <div aria-hidden="true" className="pointer-events-none absolute -left-32 -top-32 h-96 w-96 rounded-full bg-indigo-500/30 blur-3xl" />
      <main className="relative mx-auto max-w-md px-6 py-16">
        <Link href="/" className="text-sm text-indigo-200 underline-offset-4 hover:text-white hover:underline">
          ← LabBuddy
        </Link>
        <h1 className="mt-6 text-3xl font-semibold tracking-tight text-white">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-2 text-slate-300">
          {mode === "login"
            ? "Log in to see all your labs in one place."
            : "Sign up to keep every lab you join on one dashboard."}
        </p>

        <div role="tablist" className="mt-8 inline-flex gap-1 rounded-xl border border-white/10 bg-white/5 p-1">
          {(["login", "signup"] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => {
                setMode(m);
                setError("");
                setMessage("");
              }}
              className={`rounded-lg px-4 py-1.5 text-sm font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300 ${
                mode === m ? "bg-white/15 text-white" : "text-slate-300 hover:text-white"
              }`}
            >
              {m === "login" ? "Log in" : "Sign up"}
            </button>
          ))}
        </div>

        <form
          onSubmit={submit}
          className="mt-4 space-y-4 rounded-2xl border border-white/10 bg-white/[0.07] p-6 shadow-xl shadow-black/10 backdrop-blur"
        >
          {error && (
            <p role="alert" className="rounded-lg border border-red-400/40 bg-red-500/10 px-4 py-2.5 text-sm text-red-200">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="rounded-lg border border-emerald-300/30 bg-emerald-400/10 px-4 py-2.5 text-sm text-emerald-200">
              {message}
            </p>
          )}
          <label className="block text-sm font-medium text-slate-200">
            Email
            <input
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className={field}
              placeholder="you@ontariotechu.net"
            />
          </label>
          <label className="block text-sm font-medium text-slate-200">
            Password
            <input
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={field}
              placeholder={`At least ${MIN_PASSWORD} characters`}
            />
          </label>
          <button
            disabled={busy}
            className="w-full rounded-lg bg-indigo-400 py-2.5 font-medium text-slate-900 transition hover:bg-indigo-300 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            {busy ? "Please wait..." : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-sm text-slate-400">
          You can still create or join a lab without an account from the{" "}
          <Link href="/" className="text-indigo-200 underline underline-offset-4 hover:text-white">
            home page
          </Link>
          .
        </p>
      </main>
    </div>
  );
}