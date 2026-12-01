"use client";
// Lab dashboard: loads the lab by its code and shows five tabs.
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import { rememberLab } from "@/lib/auth";
import AccountBar from "@/components/AccountBar";
import type { Lab } from "@/lib/types";
import Checklist from "@/components/Checklist";
import Partners from "@/components/Partners";
import Deadlines from "@/components/Deadlines";
import PercentError from "@/components/PercentError";
import FilesTab from "@/components/FilesTab";

const TABS = ["Checklist", "Partners", "Deadlines", "Percent error", "Files"] as const;

function Shell({ children }: { children: React.ReactNode }) {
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
      <main className="mx-auto max-w-4xl px-6 py-8">{children}</main>
    </div>
  );
}

export default function LabPage() {
  const { code } = useParams<{ code: string }>();
  const [lab, setLab] = useState<Lab | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Checklist");
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    supabase
      .from("labs")
      .select("*")
      .eq("code", code.toUpperCase())
      .maybeSingle()
      .then(({ data }) => {
        if (!data) return setError("Lab not found. Check the code.");
        setLab(data);
        rememberLab(data.id); // adds it to "My labs" when logged in
      });
  }, [code]);

  async function copyCode() {
    if (!lab) return;
    try {
      await navigator.clipboard.writeText(lab.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked; the code is still visible on screen.
    }
  }

  if (error)
    return (
      <Shell>
        <p role="alert" className="font-medium text-overdue">
          {error}
        </p>
        <Link href="/" className="mt-3 inline-block text-sm font-semibold text-blue underline underline-offset-2">
          Back to start
        </Link>
      </Shell>
    );
  if (!lab)
    return (
      <Shell>
        <p className="py-12 text-ink-soft">Loading lab…</p>
      </Shell>
    );

  return (
    <Shell>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-4xl font-extrabold tracking-tight">{lab.name}</h1>
          <p className="mt-1 text-ink-soft">
            {lab.partner1} and {lab.partner2}
          </p>
        </div>
        <div className="text-right">
          <p className="text-xs text-ink-soft">Lab code</p>
          <p className="mt-1 rounded-control bg-code px-4 py-2 font-mono text-xl font-bold tracking-[0.2em] text-white">
            {lab.code}
          </p>
          <button
            onClick={copyCode}
            aria-label={`Copy lab code ${lab.code}`}
            className="mt-1.5 text-sm font-semibold text-blue underline underline-offset-2"
          >
            {copied ? "Copied" : "Copy code"}
          </button>
        </div>
      </div>

      <div role="tablist" className="mt-6 flex flex-wrap gap-2">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`rounded-control border px-4 py-2 text-sm font-semibold transition-colors ${
              tab === t
                ? "border-navy bg-navy text-white"
                : "border-line-strong bg-card text-ink-soft hover:text-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div key={tab} role="tabpanel" className="card fade-up mt-4">
        {tab === "Checklist" && <Checklist lab={lab} />}
        {tab === "Partners" && <Partners lab={lab} />}
        {tab === "Deadlines" && <Deadlines lab={lab} />}
        {tab === "Percent error" && <PercentError />}
        {tab === "Files" && <FilesTab lab={lab} />}
      </div>
    </Shell>
  );
}
