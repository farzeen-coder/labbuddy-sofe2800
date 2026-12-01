"use client";
// Log in / sign up page (Fadeel). v2.0 styling uses the shared classes in globals.css.
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";
import { friendlyAuthError, MIN_PASSWORD, validateCredentials } from "@/lib/auth";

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
      // Sign-up worked, but Supabase wants the email confirmed first.
      setMode("login");
      return setMessage("Account created! Check your email for a confirmation link, then log in.");
    }
    router.push("/labs");
  }

  return (
    <div className="min-h-screen">
      <header className="app-header">
        <div className="mx-auto max-w-4xl px-6 py-4">
          <Link href="/" className="text-xl font-bold tracking-tight">
            LabBuddy <span className="font-normal opacity-80">2.0</span>
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-md px-6 py-10">
        <h1 className="text-3xl font-extrabold tracking-tight">
          {mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        <p className="mt-1 text-ink-soft">
          {mode === "login"
            ? "Log in to see all your labs in one place."
            : "Sign up to keep every lab you join on one dashboard."}
        </p>

        <div role="tablist" className="mt-6 flex gap-2">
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
              className={`rounded-control border px-4 py-2 text-sm font-semibold transition-colors ${
                mode === m ? "border-navy bg-navy text-white" : "border-line-strong bg-card text-ink-soft hover:text-ink"
              }`}
            >
              {m === "login" ? "Log in" : "Sign up"}
            </button>
          ))}
        </div>

        <form onSubmit={submit} className="card fade-up mt-4 space-y-4">
          {error && (
            <p role="alert" className="text-sm font-medium text-overdue">
              {error}
            </p>
          )}
          {message && (
            <p role="status" className="text-sm font-medium text-ok">
              {message}
            </p>
          )}
          <div>
            <label htmlFor="email" className="field-label">Email</label>
            <input
              id="email"
              type="email"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="input"
              placeholder="you@ontariotechu.net"
            />
          </div>
          <div>
            <label htmlFor="password" className="field-label">Password</label>
            <input
              id="password"
              type="password"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="input"
              placeholder={`At least ${MIN_PASSWORD} characters`}
            />
          </div>
          <button disabled={busy} className="btn-primary w-full">
            {busy ? "Please wait…" : mode === "login" ? "Log in" : "Create account"}
          </button>
        </form>

        <p className="mt-6 text-sm text-ink-soft">
          You can still create or join a lab without an account from the{" "}
          <Link href="/" className="font-semibold text-blue underline underline-offset-2">
            home page
          </Link>
          .
        </p>
      </main>
    </div>
  );
}
