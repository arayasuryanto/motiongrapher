import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type { BrandKit } from "../src/brand/brandKit.ts";
import type { Format } from "./render.ts";

/**
 * AUTHOR MODE — Claude Code writes a bespoke Remotion composition per brief
 * instead of choosing a template. We give it a tight, safe contract (a fixed set
 * of in-scope identifiers, no imports, deterministic frame functions only),
 * inject its code into a scaffold we control, then compile + render it.
 *
 * Safety: the generated chunk is scanned for banned tokens (imports, network,
 * Math.random/Date, DOM/process access). If it won't compile, we retry once with
 * the compiler error, then the caller falls back to the template director.
 */

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const GEN_DIR = path.resolve(__dirname, "..", "src", "generated");
const MODEL = process.env.MOTIONGRAPHER_AUTHOR_MODEL ?? "opus";
const CLAUDE_BIN = process.env.CLAUDE_BIN ?? "claude";

const DIMS: Record<Format, { w: number; h: number }> = {
  square: { w: 1080, h: 1080 },
  story: { w: 1080, h: 1920 },
  landscape: { w: 1920, h: 1080 },
};

const BANNED = /\b(import|require|fetch|eval|process|globalThis|window|document|XMLHttpRequest|localStorage|setTimeout|setInterval)\b|Math\.random|new Date|Date\.now|__proto__/;

function systemPrompt(durationSeconds: number, frames: number): string {
  return `You are an award-winning motion-graphics engineer who writes Remotion (React) animation code. You will author ONE bespoke animated composition for the user's brief.

# In scope (DO NOT import anything — these identifiers already exist)
React, AbsoluteFill, Sequence, Series, useCurrentFrame, useVideoConfig, interpolate, spring, Easing, Img, random (Remotion's SEEDED random: random("seed") -> 0..1), and:
- brand: { name, colors:{primary,accent,surface,ink,muted}, fonts:{heading,body}, logoUrl }
- fontHeading, fontBody: loaded CSS font-family strings (USE THESE for text)
- W, H, FPS: numbers (frame size + 30fps)

# Hard rules
- Output ONLY code. First line: \`const DURATION = <integer>;\` (~${frames} frames for a ${durationSeconds}s video). Then: \`const Scene = () => { ... return (<AbsoluteFill>...</AbsoluteFill>); };\`. NO imports, NO exports, NO markdown fences, NO prose.
- DETERMINISTIC: every visual must be a pure function of useCurrentFrame(). For any randomness use random("someseed") — NEVER Math.random, Date, setTimeout.
- No network, no DOM globals, no external assets except brand.logoUrl (may be null) via <Img>.
- Inline styles only. Background must fill the frame.

# Make it INCREDIBLE and bespoke to THIS brief
- Use the brand colors and fontHeading. Keep copy in the brief's language; keep text legible.
- Compose MULTIPLE animated layers: animated gradient/particle backgrounds (map arrays of divs positioned by frame math), staggered kinetic typography (split words/chars, stagger with interpolate + Easing.bezier), spring physics, parallax, 3D transforms (perspective/rotateX/Y), clip-path reveals, glow (boxShadow/filter blur/drop-shadow), light sweeps, SVG paths if useful.
- If the brief has beats/timecodes, use <Sequence> to time them and add transitions between.
- Aim for the polish of a top studio reel, not a slideshow. Vary motion; ease everything; nothing should just pop in without animation.

Return the code now — \`const DURATION = ...\` first.`;
}

function extractCode(text: string): string {
  const fenced = text.match(/```(?:tsx|jsx|ts|js)?\s*([\s\S]*?)```/);
  let code = (fenced ? fenced[1] : text).trim();
  // keep from the first `const DURATION` if there's leading prose
  const i = code.indexOf("const DURATION");
  if (i > 0) code = code.slice(i);
  return code.trim();
}

function runClaude(system: string, user: string): Promise<string> {
  return new Promise((resolve, reject) => {
    const env = { ...process.env };
    delete env.ANTHROPIC_API_KEY; // force subscription auth
    const args = ["-p", user, "--append-system-prompt", system, "--output-format", "json", "--max-turns", "1", "--model", MODEL, "--disallowedTools", "Bash,Edit,Write,Read,Glob,Grep,WebFetch,WebSearch,Agent"];
    const child = spawn(CLAUDE_BIN, args, { env });
    let out = "", err = "";
    child.stdout.on("data", (d) => (out += d));
    child.stderr.on("data", (d) => (err += d));
    child.on("error", (e) => reject(new Error(`spawn ${CLAUDE_BIN}: ${e.message}`)));
    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(`claude exited ${code}: ${err || out}`));
      try {
        const w = JSON.parse(out);
        if (w.is_error) return reject(new Error(`Claude Code: ${w.result || w.subtype}`));
        resolve(String(w.result ?? ""));
      } catch { resolve(out); }
    });
  });
}

function assembleEntry(code: string, brand: BrandKit, format: Format): string {
  const { w, h } = DIMS[format];
  return `import React from "react";
import { registerRoot, Composition, AbsoluteFill, Sequence, Series, useCurrentFrame, useVideoConfig, interpolate, spring, Easing, Img, random } from "remotion";
import { font } from "../brand/fonts";

const brand = ${JSON.stringify(brand)};
const fontHeading = font(brand.fonts.heading);
const fontBody = font(brand.fonts.body);
const W = ${w}, H = ${h}, FPS = 30;

/* ===== Claude-authored composition ===== */
${code}
/* ===== end ===== */

const Root = () => (
  <Composition id="Custom" component={Scene} durationInFrames={Math.max(30, Math.min(900, DURATION))} fps={FPS} width={W} height={H} />
);
registerRoot(Root);
`;
}

export type AuthorResult = { entryPath: string; id: string };

/** Author + validate a composition. Returns the entry file path to bundle/render. */
export async function authorComposition(
  brief: string,
  brand: BrandKit,
  format: Format,
  durationSeconds: number,
  attempt = 0,
  prevError = "",
): Promise<AuthorResult> {
  fs.mkdirSync(GEN_DIR, { recursive: true });
  const frames = Math.round((durationSeconds || 6) * 30);

  const user =
    `Brand: ${brand.name} (primary ${brand.colors.primary}, accent ${brand.colors.accent}, surface ${brand.colors.surface}). Format ${format} (${DIMS[format].w}x${DIMS[format].h}).\nBrief: ${brief}` +
    (prevError ? `\n\nYour previous code failed to compile with:\n${prevError}\nFix it and return the full corrected code.` : "");

  const raw = await runClaude(systemPrompt(durationSeconds, frames), user);
  const code = extractCode(raw);

  if (!/const\s+Scene\b/.test(code) || !/const\s+DURATION\b/.test(code)) {
    if (attempt < 2) return authorComposition(brief, brand, format, durationSeconds, attempt + 1, "Output must contain `const DURATION = ...` and `const Scene = () => {...}`.");
    throw new Error("author: model did not return a valid Scene component");
  }
  const banned = code.match(BANNED);
  if (banned) {
    if (attempt < 2) return authorComposition(brief, brand, format, durationSeconds, attempt + 1, `Banned token "${banned[0]}" — use only in-scope identifiers, no imports, no Math.random/Date (use random("seed")).`);
    throw new Error(`author: generated code used banned token ${banned[0]}`);
  }

  const id = "comp" + Math.abs(hash(code)).toString(36).slice(0, 8);
  const entryPath = path.join(GEN_DIR, `${id}.entry.tsx`);
  fs.writeFileSync(entryPath, assembleEntry(code, brand, format));
  return { entryPath, id };
}

function hash(s: string): number {
  let h = 0;
  for (let i = 0; i < s.length; i++) h = (Math.imul(31, h) + s.charCodeAt(i)) | 0;
  return h;
}
