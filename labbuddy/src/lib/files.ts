// File rules for the Files tab, kept separate from the UI so they are easy to test and explain.

export type LabFile = {
  id: string;
  lab_id: string;
  name: string; // the original file name, shown to students
  path: string; // where the file is stored in Supabase Storage
  size: number; // bytes
  type: string | null;
  created_at: string;
};

export const BUCKET = "lab-files";
export const MAX_BYTES = 10 * 1024 * 1024; // 10 MB
export const ALLOWED = ["pdf", "png", "jpg", "jpeg", "gif", "docx", "xlsx", "pptx", "csv", "txt"];

/** The lower-case extension of a file name, e.g. "Report.PDF" -> "pdf". */
export function extensionOf(name: string): string {
  const dot = name.lastIndexOf(".");
  return dot === -1 ? "" : name.slice(dot + 1).toLowerCase();
}

/** Returns an error message if the file can't be uploaded, or null if it's fine. */
export function validateFile(name: string, size: number): string | null {
  if (!name.trim()) return "The file has no name.";
  if (size === 0) return "That file is empty.";
  if (size > MAX_BYTES) return `"${name}" is ${formatSize(size)}. The limit is 10 MB.`;
  const ext = extensionOf(name);
  if (!ALLOWED.includes(ext))
    return `".${ext || "?"}" files aren't allowed. Use ${ALLOWED.join(", ")}.`;
  return null;
}

/** A storage-safe version of a file name: letters, numbers, dots, dashes and underscores only. */
export function safeName(name: string): string {
  const cleaned = name
    .normalize("NFKD")
    .replace(/[^\w.\-]+/g, "_")
    .replace(/_+/g, "_")
    .replace(/^[_.]+/, "");
  return cleaned.slice(-80) || "file";
}

/** Human-readable size, e.g. 2048 -> "2 KB". */
export function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}