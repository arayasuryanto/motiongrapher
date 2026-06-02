import fs from "node:fs";
import path from "node:path";

/**
 * Server-side brand-kit store so kits persist per deployment (survive browser
 * clears, shared across devices) instead of living only in one browser's
 * localStorage. Mirrors the history store. JSON on disk in out/.
 */

export type BrandKitRecord = {
  id: string;
  name: string;
  colors: { primary: string; accent: string; surface: string; ink: string; muted: string };
  fonts: { heading: string; body: string };
  logoUrl: string | null;
  corner: "sharp" | "soft";
};

const SEED: BrandKitRecord[] = [
  { id: "i360", name: "Intelligence360", colors: { primary: "#0d1b2e", accent: "#4dabf7", surface: "#e8f4ff", ink: "#0d1b2e", muted: "#7ba7cc" }, fonts: { heading: "Sora", body: "Inter" }, logoUrl: null, corner: "sharp" },
  { id: "kopi", name: "Kopi Senja", colors: { primary: "#2b1a12", accent: "#f5a623", surface: "#fff6ec", ink: "#2b1a12", muted: "#b58a6a" }, fonts: { heading: "Poppins", body: "Inter" }, logoUrl: null, corner: "soft" },
];

let STORE = "";
let state: { kits: BrandKitRecord[]; activeId: string } = { kits: [], activeId: "i360" };

export function initBrandKits(outDir: string): void {
  STORE = path.join(outDir, "brandkits.json");
  try {
    const loaded = JSON.parse(fs.readFileSync(STORE, "utf8"));
    if (loaded && Array.isArray(loaded.kits) && loaded.kits.length) state = loaded;
    else throw new Error("empty");
  } catch {
    state = { kits: JSON.parse(JSON.stringify(SEED)), activeId: "i360" };
    persist();
  }
}

function persist(): void {
  try { fs.writeFileSync(STORE, JSON.stringify(state, null, 2)); }
  catch (e) { console.error("[brandkits] persist failed", e); }
}

export function getKits() { return state; }

/** Replace the whole set (the UI sends the full list + active id). */
export function saveKits(kits: BrandKitRecord[], activeId: string): { kits: BrandKitRecord[]; activeId: string } {
  if (!Array.isArray(kits) || !kits.length) throw new Error("kits must be a non-empty array");
  state = { kits, activeId: kits.some((k) => k.id === activeId) ? activeId : kits[0].id };
  persist();
  return state;
}
