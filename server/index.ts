import path from "node:path";
import fs from "node:fs";
import crypto from "node:crypto";
import { fileURLToPath } from "node:url";
import express from "express";
import { brandKitSchema, DEFAULT_BRAND } from "../src/brand/brandKit.ts";
import { TEMPLATES, TEMPLATE_IDS, type TemplateId } from "../src/registry.ts";
import { direct } from "./director.ts";
import { renderVideo, renderGeneratedEntry, type Format } from "./render.ts";
import { authorComposition } from "./codegen.ts";
import { enqueue, getJob } from "./jobs.ts";
import { stripNulls } from "../src/util/clean.ts";
import { generateSceneImage, imageGenAvailable, imageProviderName } from "./imagegen.ts";
import * as history from "./history.ts";
import * as brandkits from "./brandkits.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

// Load .env (e.g. GEMINI_API_KEY for AI backgrounds) if present. Node 20.12+.
try {
  process.loadEnvFile(path.join(ROOT, ".env"));
} catch {
  /* no .env — fine, env vars may be set in the shell */
}

const OUT_DIR = path.join(ROOT, "out");
fs.mkdirSync(OUT_DIR, { recursive: true });
history.initHistory(OUT_DIR);
brandkits.initBrandKits(OUT_DIR);

const app = express();
app.use(express.json({ limit: "8mb" }));

// Static: the product UI + rendered videos.
app.use(express.static(path.join(ROOT, "web")));
app.use("/videos", express.static(OUT_DIR));

const stamp = () => crypto.randomBytes(6).toString("hex");

/** Catalogue of templates for the UI. */
app.get("/api/templates", (_req, res) => {
  res.json(
    TEMPLATE_IDS.map((id) => ({ id, brief: TEMPLATES[id].brief, defaults: TEMPLATES[id].defaults })),
  );
});

const pickFormat = (f: unknown): Format =>
  f === "story" || f === "landscape" ? f : "square";

/** Clamp a requested duration (seconds) to a sane range, or null if unset. */
const pickDuration = (d: unknown): number | null => {
  const n = Number(d);
  if (!Number.isFinite(n) || n <= 0) return null;
  return Math.min(20, Math.max(2, n));
};

/**
 * Phase 2 + 3: brief -> Claude director -> validated props -> rendered MP4.
 * Enqueues a job and returns { jobId }; poll GET /api/job/:id for progress.
 * Body: { brief: string, brand?: BrandKit, format?: Format }
 */
app.post("/api/generate", (req, res) => {
  const brief = String(req.body?.brief ?? "").trim();
  if (!brief) return res.status(400).json({ error: "brief is required" });

  let brand;
  try {
    brand = req.body?.brand ? brandKitSchema.parse(req.body.brand) : DEFAULT_BRAND;
  } catch {
    return res.status(400).json({ error: "invalid brand kit" });
  }
  const format = pickFormat(req.body?.format);
  const durationSeconds = pickDuration(req.body?.durationSeconds);
  const aiBackgrounds = Boolean(req.body?.aiBackgrounds);
  const engine = req.body?.engine === "author" ? "author" : "template";

  const jobId = enqueue(async (update) => {
    // ---- AUTHOR MODE: Claude Code writes a bespoke composition ----
    if (engine === "author") {
      try {
        update({ stage: "directing", label: "Claude Code menulis animasi kustom… (≈30–90s)" });
        const t0 = Date.now();
        const authored = await authorComposition(brief, brand, format, durationSeconds || 6);
        const directorMs = Date.now() - t0;
        const file = `gen-Authored-${stamp()}.mp4`;
        const outFile = path.join(OUT_DIR, file);
        update({ stage: "rendering", label: "Compiling & rendering authored code…", progress: 0 });
        const t1 = Date.now();
        const { durationInFrames } = await renderGeneratedEntry(authored.entryPath, outFile, (p) => update({ progress: p }));
        const renderMs = Date.now() - t1;
        const durationSecondsOut = +(durationInFrames / 30).toFixed(1);
        history.record({ id: stamp(), templateId: "Authored", videoUrl: `/videos/${file}`, file, brief, rationale: "Claude Code authored a bespoke composition for this brief.", format, durationSeconds: durationSecondsOut, aiImages: 0, createdAt: Date.now() });
        return { videoUrl: `/videos/${file}`, templateId: "Authored", rationale: "Claude Code wrote this animation from scratch for your brief.", props: {}, durationSeconds: durationSecondsOut, aiImages: 0, engine: "author", timings: { directorMs, renderMs } };
      } catch (e) {
        console.error("[author] failed, falling back to template:", e instanceof Error ? e.message : e);
        update({ stage: "directing", label: "Author mode hit an error — falling back to templates…" });
        // fall through to template flow below
      }
    }

    update({ stage: "directing", label: "Claude menyusun naskah & memilih template…" });
    const t0 = Date.now();
    const decision = await direct(brief, brand, durationSeconds);
    const directorMs = Date.now() - t0;

    // Hybrid: generate a cinematic AI backdrop per scene (opt-in, Storyboard only).
    let aiImages = 0;
    if (aiBackgrounds && imageGenAvailable() && decision.templateId === "Storyboard") {
      const scenes = (decision.props as { scenes?: Array<Record<string, unknown>> }).scenes ?? [];
      update({ stage: "directing", label: `Membuat ${scenes.length} visual sinematik (AI)…` });
      await Promise.all(
        scenes.map(async (sc) => {
          const img = await generateSceneImage(String(sc.bgPrompt ?? ""), format);
          if (img) {
            sc.bgImageUrl = img;
            aiImages++;
          }
        }),
      );
    }

    const file = `gen-${decision.templateId}-${stamp()}.mp4`;
    const outFile = path.join(OUT_DIR, file);

    update({ stage: "rendering", label: `Merender ${decision.templateId}…`, progress: 0 });
    const t1 = Date.now();
    const { durationInFrames } = await renderVideo({
      templateId: decision.templateId,
      props: decision.props,
      format,
      outFile,
      targetDurationSeconds: durationSeconds,
      onProgress: (p) => update({ progress: p }),
    });
    const renderMs = Date.now() - t1;
    const durationSecondsOut = +(durationInFrames / 30).toFixed(1);

    history.record({
      id: stamp(),
      templateId: decision.templateId,
      videoUrl: `/videos/${file}`,
      file,
      brief,
      rationale: decision.rationale,
      format,
      durationSeconds: durationSecondsOut,
      aiImages,
      createdAt: Date.now(),
    });

    return {
      videoUrl: `/videos/${file}`,
      templateId: decision.templateId,
      rationale: decision.rationale,
      props: decision.props,
      durationSeconds: durationSecondsOut,
      aiImages,
      timings: { directorMs, renderMs },
    };
  });

  res.json({ jobId });
});

/** Tell the UI which optional capabilities are wired (e.g. AI backgrounds). */
app.get("/api/capabilities", (_req, res) => {
  res.json({ aiBackgrounds: imageGenAvailable(), provider: imageProviderName() });
});

/**
 * Phase 3: render a specific template with explicit props (manual editing in UI).
 * Enqueues a job and returns { jobId }. Body: { templateId, props, format? }
 */
app.post("/api/render", (req, res) => {
  const templateId = req.body?.templateId as TemplateId;
  if (!TEMPLATE_IDS.includes(templateId)) {
    return res.status(400).json({ error: "unknown templateId" });
  }
  const format = pickFormat(req.body?.format);

  const durationSeconds = pickDuration(req.body?.durationSeconds);

  let props;
  try {
    props = TEMPLATES[templateId].schema.parse({
      ...TEMPLATES[templateId].defaults,
      ...stripNulls(req.body?.props ?? {}),
      brand: brandKitSchema.parse(req.body?.props?.brand ?? DEFAULT_BRAND),
    });
  } catch (err) {
    return res.status(400).json({ error: err instanceof Error ? err.message : "invalid props" });
  }

  const jobId = enqueue(async (update) => {
    const file = `render-${templateId}-${stamp()}.mp4`;
    const outFile = path.join(OUT_DIR, file);
    update({ stage: "rendering", label: `Merender ${templateId}…`, progress: 0 });
    const { durationInFrames } = await renderVideo({
      templateId,
      props,
      format,
      outFile,
      targetDurationSeconds: durationSeconds,
      onProgress: (p) => update({ progress: p }),
    });
    const durationSecondsOut = +(durationInFrames / 30).toFixed(1);
    history.record({
      id: stamp(),
      templateId,
      videoUrl: `/videos/${file}`,
      file,
      brief: `(manual render · ${templateId})`,
      rationale: "",
      format,
      durationSeconds: durationSecondsOut,
      aiImages: 0,
      createdAt: Date.now(),
    });
    return { videoUrl: `/videos/${file}`, durationSeconds: durationSecondsOut };
  });

  res.json({ jobId });
});

/** Brand kits — server-persisted so they appear on every device/deployment. */
app.get("/api/brandkits", (_req, res) => {
  res.json(brandkits.getKits());
});
app.put("/api/brandkits", (req, res) => {
  try {
    res.json(brandkits.saveKits(req.body?.kits, req.body?.activeId));
  } catch (err) {
    res.status(400).json({ error: err instanceof Error ? err.message : "invalid kits" });
  }
});

/** Render library — past generated videos. */
app.get("/api/history", (_req, res) => {
  res.json(history.list());
});

app.delete("/api/history/:id", (req, res) => {
  const ok = history.remove(req.params.id, OUT_DIR);
  res.status(ok ? 200 : 404).json({ ok });
});

/** Poll job status. */
app.get("/api/job/:id", (req, res) => {
  const job = getJob(req.params.id);
  if (!job) return res.status(404).json({ error: "job not found" });
  res.json(job);
});

const PORT = Number(process.env.PORT ?? 3777);
app.listen(PORT, () => {
  const model = process.env.MOTIONGRAPHER_DIRECTOR_MODEL ?? "sonnet";
  console.log(`\n  MotionGrapher running → http://localhost:${PORT}`);
  console.log(`  Director: Claude Code CLI (subscription, no per-usage API) · model ${model}`);
  if (process.env.ANTHROPIC_API_KEY) {
    console.log(`  note: ANTHROPIC_API_KEY is set in env — the director strips it per-call so it bills to your subscription, not the API.\n`);
  } else {
    console.log("");
  }
});
