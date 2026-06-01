import path from "node:path";
import { fileURLToPath } from "node:url";
import { bundle } from "@remotion/bundler";
import { renderMedia, selectComposition } from "@remotion/renderer";
import { TEMPLATES, type TemplateId } from "../src/registry.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

export type Format = "square" | "story" | "landscape";

const DIMENSIONS: Record<Format, { width: number; height: number }> = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
  landscape: { width: 1920, height: 1080 },
};

// Bundle once, reuse for every render. The promise is cached so concurrent
// requests share a single bundle build.
let bundlePromise: Promise<string> | null = null;
function getBundle(): Promise<string> {
  if (!bundlePromise) {
    bundlePromise = bundle({
      entryPoint: path.join(ROOT, "src", "index.ts"),
      // Keep webpack output in a stable cache dir for fast warm rebuilds.
      onProgress: () => {},
    });
  }
  return bundlePromise;
}

export type RenderJob = {
  templateId: TemplateId;
  props: Record<string, unknown>;
  format: Format;
  outFile: string; // absolute path
  /** Override total length (seconds) for single-template clips. Storyboard
   *  ignores this — its length is the sum of its scene beats. */
  targetDurationSeconds?: number | null;
  /** Render progress 0..1, fired as frames encode. */
  onProgress?: (progress: number) => void;
};

const FPS = 30;

/**
 * Render a Claude-authored composition (AUTHOR MODE). Bundles the generated
 * entry file fresh (its own webpack build) and renders its "Custom" composition,
 * which self-registers width/height/duration. Throws on compile/render error so
 * the caller can fall back to the template director.
 */
export async function renderGeneratedEntry(
  entryPath: string,
  outFile: string,
  onProgress?: (p: number) => void,
): Promise<{ outFile: string; durationInFrames: number }> {
  const serveUrl = await bundle({ entryPoint: entryPath, onProgress: () => {} });
  const composition = await selectComposition({ serveUrl, id: "Custom", inputProps: {} });
  await renderMedia({
    serveUrl,
    composition,
    codec: "h264",
    outputLocation: outFile,
    inputProps: {},
    overwrite: true,
    onProgress: onProgress ? ({ progress }) => onProgress(progress) : undefined,
  });
  return { outFile, durationInFrames: composition.durationInFrames };
}

export async function renderVideo(job: RenderJob): Promise<{ outFile: string; durationInFrames: number }> {
  const serveUrl = await getBundle();
  const { width, height } = DIMENSIONS[job.format];

  // For Storyboard, the duration target scales the scenes (keeping their beat
  // proportions) rather than hard-cutting — inject it into the props so the
  // composition and its duration() agree.
  const props =
    job.templateId === "Storyboard" && job.targetDurationSeconds
      ? { ...job.props, totalSeconds: job.targetDurationSeconds }
      : job.props;

  const composition = await selectComposition({
    serveUrl,
    id: job.templateId,
    inputProps: props,
  });

  // Duration: the template computes a content-based length. For single-template
  // clips the caller can override with a target (the user's duration control);
  // Storyboard length comes from its (now-scaled) scenes.
  const contentFrames = Math.max(30, TEMPLATES[job.templateId].duration(props));
  const durationInFrames =
    job.targetDurationSeconds && job.templateId !== "Storyboard"
      ? Math.max(45, Math.round(job.targetDurationSeconds * FPS))
      : contentFrames;

  await renderMedia({
    serveUrl,
    composition: { ...composition, width, height, durationInFrames },
    codec: "h264",
    outputLocation: job.outFile,
    inputProps: props,
    overwrite: true,
    onProgress: job.onProgress ? ({ progress }) => job.onProgress!(progress) : undefined,
  });

  return { outFile: job.outFile, durationInFrames };
}
