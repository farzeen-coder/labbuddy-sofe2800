
      "use client";
// Lab dashboard: loads the lab by its code and shows four tabs.
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { supabase } from "@/lib/supabase";
import type { Lab } from "@/lib/types";
import Checklist from "@/components/Checklist";
import Partners from "@/components/Partners";
import Deadlines from "@/components/Deadlines";
import PercentError from "@/components/PercentError";

const TABS = ["Checklist", "Partners", "Deadlines", "Percent error"] as const;

// v2.0: plain white shell with the same header as the landing page
function Shell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen">
      <header className="border-b border-line">
        <div className="mx-auto flex max-w-3xl items-center px-4 py-4">
          <Link href="/" className="flex items-center gap-2">
            <span aria-hidden="true" className="h-2 w-2 bg-copper" />
            <span className="font-medium">LabBuddy</span>
            <span className="font-mono text-xs text-ink-soft">2.0</span>
          </Link>
        </div>
      </header>
      <main className="mx-auto max-w-3xl px-4 py-10">{children}</main>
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
      .then(({ data }) => (data ? setLab(data) : setError("Lab not found. Check the code.")));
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
        <p role="alert" className="text-overdue">
          {error}
        </p>
        <Link href="/" className="mt-3 inline-block text-sm text-copper underline underline-offset-4 hover:text-copper-dark">
          Back to start
        </Link>
      </Shell>
    );
  if (!lab)
    return (
      <Shell>
        <p className="py-12 text-ink-faint">Loading lab…</p>
      </Shell>
    );

  return (
    <Shell>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-3xl font-medium tracking-tight">{lab.name}</h1>
          <p className="mt-1 text-sm text-ink-soft">
            {lab.partner1} and {lab.partner2}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-xs text-ink-faint">Lab code</span>
          <span className="rounded-control border border-line-strong px-2.5 py-1 font-mono text-sm tracking-widest">
            {lab.code}
          </span>
          <button
            onClick={copyCode}
            aria-label={`Copy lab code ${lab.code}`}
            className="rounded-control border border-line-strong px-3 py-1 text-sm transition-colors hover:bg-wash"
          >
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
      </div>

      {/* v2.0: underlined tabs replace the v1.0 pill group */}
      <div role="tablist" className="mt-8 flex gap-6 overflow-x-auto border-b border-line-strong">
        {TABS.map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tab === t}
            onClick={() => setTab(t)}
            className={`-mb-px whitespace-nowrap border-b-2 pb-2.5 text-sm transition-colors ${
              tab === t
                ? "border-copper font-medium text-ink"
                : "border-transparent text-ink-soft hover:text-ink"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      <div key={tab} role="tabpanel" className="fade-up mt-6">
        {tab === "Checklist" && <Checklist lab={lab} />}
        {tab === "Partners" && <Partners lab={lab} />}
        {tab === "Deadlines" && <Deadlines lab={lab} />}
        {tab === "Percent error" && <PercentError />}
      </div>
    </Shell>
  );
}
     
   
