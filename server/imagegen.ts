import { GoogleGenAI } from "@google/genai";
import type { Format } from "./render.ts";

/**
 * Hybrid AI backdrops — generate a cinematic still per scene; the programmatic
 * text/logo/motion composites on top. This is the one metered piece, gated
 * behind an explicit per-request opt-in and failing soft (no key / error ->
 * the scene falls back to the programmatic TechBackground).
 *
 * PROVIDER-PLUGGABLE: set MOTIONGRAPHER_IMAGE_PROVIDER = fal | gemini | openai.
 * Default is fal.ai (Flux) — best cinematic image quality, fast, cheap, and the
 * same key unlocks video models (Seedance/Kling/Veo) for a later upgrade.
 */

type Provider = {
  name: string;
  available: () => boolean;
  generate: (prompt: string, format: Format) => Promise<string | null>;
};

const PROMPT_SUFFIX =
  ". Cinematic, highly detailed, abstract, dramatic volumetric lighting, depth of field, no text, no words, no logo, no watermark.";

const toDataUri = async (url: string): Promise<string | null> => {
  const r = await fetch(url);
  if (!r.ok) return null;
  const type = r.headers.get("content-type") ?? "image/png";
  const buf = Buffer.from(await r.arrayBuffer());
  return `data:${type};base64,${buf.toString("base64")}`;
};

// ---- fal.ai (Flux) -------------------------------------------------------
const FAL_SIZE: Record<Format, string> = {
  square: "square_hd",
  story: "portrait_16_9",
  landscape: "landscape_16_9",
};
const fal: Provider = {
  name: "fal.ai",
  available: () => Boolean(process.env.FAL_KEY),
  generate: async (prompt, format) => {
    const model = process.env.MOTIONGRAPHER_IMAGE_MODEL ?? "fal-ai/flux/dev";
    const res = await fetch(`https://fal.run/${model}`, {
      method: "POST",
      headers: {
        Authorization: `Key ${process.env.FAL_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        prompt: prompt + PROMPT_SUFFIX,
        image_size: FAL_SIZE[format],
        num_images: 1,
        enable_safety_checker: true,
      }),
    });
    if (!res.ok) throw new Error(`fal ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as { images?: Array<{ url: string }> };
    const url = data.images?.[0]?.url;
    return url ? toDataUri(url) : null;
  },
};

// ---- Google Imagen -------------------------------------------------------
const GEMINI_ASPECT: Record<Format, "1:1" | "9:16" | "16:9"> = {
  square: "1:1",
  story: "9:16",
  landscape: "16:9",
};
let genai: GoogleGenAI | null = null;
const gemini: Provider = {
  name: "gemini",
  available: () => Boolean(process.env.GEMINI_API_KEY),
  generate: async (prompt, format) => {
    if (!genai) genai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY ?? "" });
    const res = await genai.models.generateImages({
      model: process.env.MOTIONGRAPHER_IMAGE_MODEL ?? "imagen-3.0-generate-002",
      prompt: prompt + PROMPT_SUFFIX,
      config: { numberOfImages: 1, aspectRatio: GEMINI_ASPECT[format] },
    });
    const bytes = res.generatedImages?.[0]?.image?.imageBytes;
    return bytes ? `data:image/png;base64,${bytes}` : null;
  },
};

// ---- OpenAI (gpt-image-1) ------------------------------------------------
const OAI_SIZE: Record<Format, string> = {
  square: "1024x1024",
  story: "1024x1536",
  landscape: "1536x1024",
};
const openai: Provider = {
  name: "openai",
  available: () => Boolean(process.env.OPENAI_API_KEY),
  generate: async (prompt, format) => {
    const res = await fetch("https://api.openai.com/v1/images/generations", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: process.env.MOTIONGRAPHER_IMAGE_MODEL ?? "gpt-image-1",
        prompt: prompt + PROMPT_SUFFIX,
        size: OAI_SIZE[format],
        n: 1,
      }),
    });
    if (!res.ok) throw new Error(`openai ${res.status}: ${await res.text()}`);
    const data = (await res.json()) as { data?: Array<{ b64_json?: string; url?: string }> };
    const item = data.data?.[0];
    if (item?.b64_json) return `data:image/png;base64,${item.b64_json}`;
    return item?.url ? toDataUri(item.url) : null;
  },
};

const PROVIDERS: Record<string, Provider> = { fal, gemini, openai };

const activeProvider = (): Provider =>
  PROVIDERS[(process.env.MOTIONGRAPHER_IMAGE_PROVIDER ?? "fal").toLowerCase()] ?? fal;

export const imageGenAvailable = (): boolean => activeProvider().available();
export const imageProviderName = (): string => activeProvider().name;

/** Generate one cinematic still. Returns a data URI, or null on any failure. */
export async function generateSceneImage(prompt: string, format: Format): Promise<string | null> {
  const p = activeProvider();
  if (!p.available() || !prompt.trim()) return null;
  try {
    return await p.generate(prompt, format);
  } catch (err) {
    console.error(`[imagegen:${p.name}]`, err instanceof Error ? err.message : err);
    return null;
  }
}
