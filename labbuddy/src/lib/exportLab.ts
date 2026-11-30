// Turns a lab's data into a structured report (JSON or XML), kept separate from the UI.
import type { Lab, Task, Deadline } from "@/lib/types";
import type { LabFile } from "@/lib/files";
import { progress } from "@/lib/progress";
import { daysLeft, labelFor } from "@/lib/deadlines";

export type LabReport = {
  lab: { name: string; code: string; partners: string[]; exportedAt: string };
  progress: { done: number; total: number; percent: number };
  tasks: { title: string; section: "Pre-lab" | "Post-lab"; assignee: string; done: boolean }[];
  deadlines: { title: string; dueDate: string; status: string }[];
  files: { name: string; sizeBytes: number; uploadedAt: string }[];
};

/** Collects everything about a lab into one plain object. */
export function buildReport(
  lab: Lab,
  tasks: Task[],
  deadlines: Deadline[],
  files: LabFile[],
  now: Date = new Date()
): LabReport {
  return {
    lab: {
      name: lab.name,
      code: lab.code,
      partners: [lab.partner1, lab.partner2],
      exportedAt: now.toISOString(),
    },
    progress: progress(tasks),
    tasks: tasks.map((t) => ({
      title: t.title,
      section: t.section === "pre" ? "Pre-lab" : "Post-lab",
      assignee: t.assignee ?? "Unassigned",
      done: t.done,
    })),
    deadlines: deadlines.map((d) => ({
      title: d.title,
      dueDate: d.due_date,
      status: labelFor(daysLeft(d.due_date, now)),
    })),
    files: files.map((f) => ({ name: f.name, sizeBytes: f.size, uploadedAt: f.created_at })),
  };
}

export function toJSON(report: LabReport): string {
  return JSON.stringify(report, null, 2);
}

/** Makes text safe to put inside XML: & < > " ' become entities. */
export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function toXML(r: LabReport): string {
  const e = escapeXml;
  const lines = [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<labReport exportedAt="${e(r.lab.exportedAt)}">`,
    `  <lab code="${e(r.lab.code)}">`,
    `    <name>${e(r.lab.name)}</name>`,
    "    <partners>",
    ...r.lab.partners.map((p) => `      <partner>${e(p)}</partner>`),
    "    </partners>",
    "  </lab>",
    `  <progress done="${r.progress.done}" total="${r.progress.total}" percent="${r.progress.percent}"/>`,
    "  <tasks>",
    ...r.tasks.map(
      (t) =>
        `    <task section="${t.section}" assignee="${e(t.assignee)}" done="${t.done}">${e(t.title)}</task>`
    ),
    "  </tasks>",
    "  <deadlines>",
    ...r.deadlines.map(
      (d) => `    <deadline dueDate="${e(d.dueDate)}" status="${e(d.status)}">${e(d.title)}</deadline>`
    ),
    "  </deadlines>",
    "  <files>",
    ...r.files.map(
      (f) => `    <file sizeBytes="${f.sizeBytes}" uploadedAt="${e(f.uploadedAt)}">${e(f.name)}</file>`
    ),
    "  </files>",
    "</labReport>",
  ];
  return lines.join("\n") + "\n";
}

/** A download name like "circuits-lab-3-NE48SL.json". */
export function exportFileName(lab: Lab, ext: "json" | "xml"): string {
  const slug = lab.name.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "lab";
  return `${slug}-${lab.code}.${ext}`;
}