import fs from "node:fs";
import path from "node:path";

/**
 * Render history — a small append-on-write JSON store so generated videos
 * persist in a Library instead of vanishing. Single-process/local; swap for a
 * DB if this ever goes multi-user. The video files themselves live in /out.
 */

export type HistoryItem = {
  id: string;
  templateId: string;
  videoUrl: string;
  file: string;
  brief: string;
  rationale: string;
  format: string;
  durationSeconds: number;
  aiImages: number;
  createdAt: number;
};

let STORE_PATH = "";
let items: HistoryItem[] = [];

export function initHistory(outDir: string): void {
  STORE_PATH = path.join(outDir, "history.json");
  try {
    items = JSON.parse(fs.readFileSync(STORE_PATH, "utf8"));
    if (!Array.isArray(items)) items = [];
  } catch {
    items = [];
  }
}

function persist(): void {
  try {
    fs.writeFileSync(STORE_PATH, JSON.stringify(items, null, 2));
  } catch (err) {
    console.error("[history] persist failed", err);
  }
}

export function record(item: HistoryItem): void {
  items.unshift(item);
  if (items.length > 200) items = items.slice(0, 200);
  persist();
}

export function list(limit = 60): HistoryItem[] {
  return items.slice(0, limit);
}

export function remove(id: string, outDir: string): boolean {
  const idx = items.findIndex((i) => i.id === id);
  if (idx === -1) return false;
  const [removed] = items.splice(idx, 1);
  persist();
  // Best-effort delete of the underlying file.
  try {
    fs.unlinkSync(path.join(outDir, removed.file));
  } catch {
    /* already gone — fine */
  }
  return true;
}
