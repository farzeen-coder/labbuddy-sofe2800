"use client";
// Home page: start a new lab or join one with a 6-character code.
import { useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "@/lib/supabase";

// No 0/O or 1/I so codes are easy to read out loud to your partner.
const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
const makeCode = () =>
  Array.from({ length: 6 }, () => ALPHABET[Math.floor(Math.random() * ALPHABET.length)]).join("");

// v2.0: shared styles use the tokens from globals.css
const input =
  "w-full rounded-control border border-line-strong bg-paper px-3 py-2 text-ink placeholder:text-ink-faint";

const field = "grid grid-cols-[6.5rem_1fr] items-center gap-3 text-sm text-ink-soft";

const primary =
  "mt-6 rounded-control bg-copper px-5 py-2.5 text-sm font-medium text-white transition-colors hover:bg-copper-dark disabled:opacity-60";

const tabBase = "-mb-px border-b-2 pb-2.5 text-sm transition-colors";

// v2.0: the lab code is six separate cells, like pins on a component.
// A real input sits invisibly on top, so typing, pasting and mobile keyboards all work.
function CodeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [focused, setFocused] = useState(false);
  const sample = "K7M2QX";
  return (
    <div className="relative w-fit">
      <div aria-hidden="true" className="flex gap-2 font-mono">
        {Array.from({ length: 6 }, (_, i) => {
          const active = focused && i === Math.min(value.length, 5);
          const char = value[i];
          return (
            <div
              key={i}
              className={`flex h-12 w-10 items-center justify-center rounded-control border bg-paper text-lg ${
                active ? "border-copper" : "border-line-strong"
              } ${char ? "text-ink" : "text-line-strong"}`}
            >
              {char ?? (value ? "" : sample[i])}
            </div>
          );
        })}
      </div>
      <input
        aria-label="Lab code, 6 characters"
        className="absolute inset-0 h-full w-full cursor-text opacity-0"
        value={value}
        onChange={(e) => onChange(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ""))}
        onFocus={() => setFocused(true)}
        onBlur={() => setFocused(false)}
        maxLength={6}
        autoComplete="off"
        autoCapitalize="characters"
        spellCheck={false}
      />
    </div>
  );
}

// v2.0: a static sample of the deadline axis the lab page uses. Replaces the v1.0 fake dashboard card.
const AXIS_TICKS = [
  { at: 0, label: "Nov 26" },
  { at: 28.6, label: "Nov 30" },
  { at: 57.1, label: "Dec 4" },
  { at: 85.7, label: "Dec 8" },
];
const AXIS_MARKS = [
  { at: 14.3, label: "Pre-lab", tone: "bg-overdue" },
  { at: 35.7, label: "Report", tone: "bg-soon" },
  { at: 85.7, label: "Reflection", tone: "bg-ok" },
];

function DeadlineAxis() {
  return (
    <figure aria-hidden="true" className="mt-12 max-w-md">
      <div className="relative mx-2 h-[5.25rem]">
        <div className="absolute top-0 h-11 border-l-[1.5px] border-copper" style={{ left: "21.4%" }} />
        <span
          className="absolute -top-0.5 font-mono text-xs text-copper"
          style={{ left: "21.4%", transform: "translateX(6px)" }}
        >
          today
        </span>
        <div className="absolute inset-x-0 top-[30px] border-t border-line-strong" />
        {[...AXIS_TICKS.map((t) => t.at), 100].map((at) => (
          <div key={at} className="absolute top-[26px] h-2 border-l border-line-strong" style={{ left: `${at}%` }} />
        ))}
        {AXIS_MARKS.map((m) => (
          <div key={m.label}>
            <div
              className={`absolute top-[25px] h-2.5 w-2.5 -translate-x-1/2 ${m.tone}`}
              style={{ left: `${m.at}%` }}
            />
            <span
              className="absolute top-11 -translate-x-1/2 font-mono text-xs text-ink-soft"
              style={{ left: `${m.at}%` }}
            >
              {m.label}
            </span>
          </div>
        ))}
        {AXIS_TICKS.map((t) => (
          <span
            key={t.label}
            className={`absolute top-16 font-mono text-xs text-ink-faint ${t.at === 0 ? "" : "-translate-x-1/2"}`}
            style={{ left: `${t.at}%` }}
          >
            {t.label}
          </span>
        ))}
      </div>
      <figcaption className="mt-3 text-sm text-ink-faint">
        Sample lab. Your deadlines get plotted the same way.
      </figcaption>
    </figure>
  );
}

export default function Home() {
  const router = useRouter();
  const [tab, setTab] = useState<"new" | "join">("new");
  const [name, setName] = useState("");
  const [p1, setP1] = useState("");
  const [p2, setP2] = useState("");
  const [joinCode, setJoinCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  function switchTab(next: "new" | "join") {
    setTab(next);
    setError("");
  }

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
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-5xl items-center gap-2 px-6 py-4">
          <span aria-hidden="true" className="h-2 w-2 bg-copper" />
          <span className="font-medium">LabBuddy</span>
          <span className="font-mono text-xs text-ink-soft">2.0</span>
        </div>
      </header>

      <main className="mx-auto grid max-w-5xl gap-14 px-6 py-14 lg:grid-cols-[1fr_26rem] lg:gap-20 lg:py-20">
        <section className="fade-up">
          <h1 className="text-4xl font-medium leading-[1.1] tracking-tight sm:text-5xl">
            Who&apos;s doing what, and by when
          </h1>
          <p className="mt-5 max-w-md text-lg leading-relaxed text-ink-soft">
            Make a lab, send your partner the code. You both see the same checklist and the same deadlines.
          </p>
          <DeadlineAxis />
        </section>

        <section className="fade-up self-start" style={{ animationDelay: "0.1s" }}>
          <div className="rounded-panel border border-line bg-wash p-6">
            <div role="tablist" className="flex gap-6 border-b border-line-strong">
              <button
                type="button"
                role="tab"
                aria-selected={tab === "new"}
                onClick={() => switchTab("new")}
                className={`${tabBase} ${tab === "new" ? "border-copper font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}
              >
                New lab
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={tab === "join"}
                onClick={() => switchTab("join")}
                className={`${tabBase} ${tab === "join" ? "border-copper font-medium text-ink" : "border-transparent text-ink-soft hover:text-ink"}`}
              >
                Join with code
              </button>
            </div>

            {tab === "new" ? (
              <form onSubmit={createLab} role="tabpanel" className="mt-6">
                <div className="space-y-3">
                  <label className={field}>
                    Lab name
                    <input className={input} value={name} onChange={(e) => setName(e.target.value)} placeholder="Circuits Lab 3" />
                  </label>
                  <label className={field}>
                    Your name
                    <input className={input} value={p1} onChange={(e) => setP1(e.target.value)} />
                  </label>
                  <label className={field}>
                    Partner
                    <input className={input} value={p2} onChange={(e) => setP2(e.target.value)} />
                  </label>
                </div>
                <button disabled={busy} className={primary}>
                  {busy ? "Creating…" : "Create lab"}
                </button>
              </form>
            ) : (
              <form onSubmit={joinLab} role="tabpanel" className="mt-6">
                <p className="mb-3 text-sm text-ink-soft">Six characters from your partner</p>
                <CodeInput value={joinCode} onChange={setJoinCode} />
                <button disabled={busy} className={primary}>
                  {busy ? "Joining…" : "Join lab"}
                </button>
              </form>
            )}

            {error && (
              <p role="alert" className="mt-4 text-sm text-overdue">
                {error}
              </p>
            )}
          </div>
          <p className="mt-4 text-sm text-ink-faint">
            No account. Anyone with a lab&apos;s code can open it, so share it only with your partner.
          </p>
        </section>
      </main>
    </div>
  );
}

 
       
