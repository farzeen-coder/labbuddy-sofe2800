"use client";
// Files & export (Sameer): attach files to a lab, and download the lab as a JSON or XML report.
import { useCallback, useEffect, useRef, useState } from "react";
import { supabase } from "@/lib/supabase";
import type { Lab } from "@/lib/types";
import { BUCKET, ALLOWED, formatSize, safeName, validateFile, type LabFile } from "@/lib/files";
import { buildReport, exportFileName, toJSON, toXML } from "@/lib/exportLab";

const prettyDate = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, { month: "short", day: "numeric" });

export default function FilesTab({ lab }: { lab: Lab }) {
  const [files, setFiles] = useState<LabFile[]>([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);
  const [uploading, setUploading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const picker = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    const { data, error } = await supabase
      .from("files")
      .select("*")
      .eq("lab_id", lab.id)
      .order("created_at", { ascending: false });
    setLoading(false);
    if (error) return setError("Couldn't load files.");
    setFiles(data ?? []);
  }, [lab.id]);

  useEffect(() => {
    const first = setTimeout(load, 0); // load right away
    const t = setInterval(load, 5000); // then refresh so your partner's uploads show up
    return () => {
      clearTimeout(first);
      clearInterval(t);
    };
  }, [load]);

  async function upload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // lets you pick the same file again later
    if (!file) return;
    setMessage("");

    const problem = validateFile(file.name, file.size);
    if (problem) return setError(problem);

    setError("");
    setUploading(true);
    const path = `${lab.id}/${Date.now()}-${safeName(file.name)}`;
    const stored = await supabase.storage.from(BUCKET).upload(path, file, { contentType: file.type || undefined });
    if (stored.error) {
      setUploading(false);
      return setError("Upload failed. Please try again.");
    }
    const saved = await supabase
      .from("files")
      .insert({ lab_id: lab.id, name: file.name, path, size: file.size, type: file.type || null });
    setUploading(false);
    if (saved.error) {
      await supabase.storage.from(BUCKET).remove([path]); // don't leave an orphan file behind
      return setError("Couldn't save the file. Please try again.");
    }
    setMessage(`Uploaded "${file.name}".`);
    load();
  }

  async function remove(f: LabFile) {
    setFiles((prev) => prev.filter((x) => x.id !== f.id));
    setMessage("");
    const stored = await supabase.storage.from(BUCKET).remove([f.path]);
    const row = await supabase.from("files").delete().eq("id", f.id);
    if (stored.error || row.error) {
      setError("Couldn't delete the file.");
      load();
    }
  }

  function downloadUrl(f: LabFile) {
    return supabase.storage.from(BUCKET).getPublicUrl(f.path, { download: f.name }).data.publicUrl;
  }

  async function exportReport(format: "json" | "xml") {
    setExporting(true);
    setError("");
    setMessage("");
    const [tasks, deadlines, latestFiles] = await Promise.all([
      supabase.from("tasks").select("*").eq("lab_id", lab.id).order("created_at"),
      supabase.from("deadlines").select("*").eq("lab_id", lab.id).order("due_date"),
      supabase.from("files").select("*").eq("lab_id", lab.id).order("created_at"),
    ]);
    setExporting(false);
    if (tasks.error || deadlines.error || latestFiles.error)
      return setError("Couldn't build the report. Please try again.");

    const report = buildReport(lab, tasks.data ?? [], deadlines.data ?? [], latestFiles.data ?? []);
    const text = format === "json" ? toJSON(report) : toXML(report);
    const blob = new Blob([text], { type: format === "json" ? "application/json" : "application/xml" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = exportFileName(lab, format);
    a.click();
    URL.revokeObjectURL(url);
    setMessage(`Downloaded ${a.download}.`);
  }

  return (
    <div className="space-y-8">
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

      <section>
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold">Lab files</h2>
            <p className="text-sm text-ink-soft">Up to 10 MB: {ALLOWED.join(", ")}</p>
          </div>
          <input
            ref={picker}
            type="file"
            onChange={upload}
            accept={ALLOWED.map((x) => "." + x).join(",")}
            className="sr-only"
            id="lab-file-input"
            aria-label="Choose a file to upload"
          />
          <button onClick={() => picker.current?.click()} disabled={uploading} className="btn-primary">
            {uploading ? "Uploading…" : "Upload file"}
          </button>
        </div>

        {loading && <p className="mt-4 text-sm text-ink-soft">Loading files…</p>}
        {!loading && files.length === 0 && (
          <p className="mt-4 rounded-control border border-dashed border-line-strong px-4 py-5 text-center text-sm text-ink-soft">
            No files yet. Upload the lab manual, data sheets or graphs.
          </p>
        )}

        <ul className="mt-4 divide-y divide-line">
          {files.map((f) => (
            <li key={f.id} className="flex items-center gap-3 py-3">
              <div className="min-w-0 flex-1">
                <a href={downloadUrl(f)} className="block truncate font-semibold text-ink hover:text-blue hover:underline">
                  {f.name}
                </a>
                <p className="font-mono text-xs text-ink-soft">
                  {formatSize(f.size)} · {prettyDate(f.created_at)}
                </p>
              </div>
              <button onClick={() => remove(f)} aria-label={`Delete ${f.name}`} className="link-btn">
                Delete
              </button>
            </li>
          ))}
        </ul>
      </section>

      <section className="border-t border-line pt-6">
        <h2 className="text-lg font-bold">Export lab report</h2>
        <p className="mt-1 text-sm text-ink-soft">
          Download everything in this lab (partners, progress, tasks, deadlines and file list) as a structured file.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <button onClick={() => exportReport("json")} disabled={exporting} className="btn-outline">
            Download JSON
          </button>
          <button onClick={() => exportReport("xml")} disabled={exporting} className="btn-outline">
            Download XML
          </button>
        </div>
      </section>
    </div>
  );
}
