import { spawn } from "node:child_process";
import { z } from "zod";
import { TEMPLATES, TEMPLATE_IDS, type TemplateId } from "../src/registry.ts";
import { brandKitSchema, DEFAULT_BRAND, type BrandKit } from "../src/brand/brandKit.ts";
import { stripNulls } from "../src/util/clean.ts";

/**
 * The Director is the "creative director" layer. It reads a plain-language brief
 * + the customer's brand kit and decides which template fits, writes the copy,
 * and maps brand tokens into props. Output is structured props JSON.
 *
 * IMPORTANT — billing model:
 * This does NOT use the metered Anthropic API SDK. It shells out to the local
 * `claude` CLI in headless print mode (`claude -p`), which runs under the user's
 * Claude Code SUBSCRIPTION, not pay-per-usage API. That's the whole economic
 * point — the director is effectively free under the flat plan.
 *
 * Gotcha handled below: if ANTHROPIC_API_KEY is present in the environment,
 * Claude Code prefers it (metered, billed) over the subscription login. We strip
 * it from the child process env so the CLI falls back to the OAuth subscription.
 */

const MODEL = process.env.MOTIONGRAPHER_DIRECTOR_MODEL ?? "sonnet";
const CLAUDE_BIN = process.env.CLAUDE_BIN ?? "claude";

export type DirectorResult = {
  templateId: TemplateId;
  props: Record<string, unknown>;
  rationale: string;
};

const directorOutputSchema = z.object({
  templateId: z.enum(TEMPLATE_IDS as [string, ...string[]]),
  rationale: z.string(),
  props: z.record(z.any()),
});

function buildSystemPrompt(durationSeconds?: number | null): string {
  const durationHint = durationSeconds
    ? `The user wants a total video around ${durationSeconds} seconds. Size the content to fit (fewer stats/steps/words for short clips, more for long).`
    : `Aim for a tight ~5 second clip unless the brief implies otherwise.`;
  const catalogue = TEMPLATE_IDS.map((id) => {
    const t = TEMPLATES[id];
    return `### ${id}\n${t.brief}\nProps shape (example):\n${JSON.stringify(t.defaults, null, 0).replace(/"brand":\{[^}]*\}/, '"brand":<provided-separately>')}`;
  }).join("\n\n");

  return `You are the creative director for MotionGrapher, a branded motion-graphics engine for small businesses.

Given a one-line brief and a brand kit, you choose ONE template and fill in its copy props.

# Templates
${catalogue}

# Choosing the template
- If the brief describes MULTIPLE beats / moments / shots (timecodes like "00-03", a Hook→Reveal→Features→CTA arc, several sequential scenes), you MUST use "Storyboard" — one scene per beat. Do not flatten a multi-beat brief into a single-scene template.
- Map each beat to the closest scene type and set its "seconds" to the beat's length (e.g. "00 - 03" -> seconds: 3). If the brief gives no timings, distribute the target duration across the beats.
- For a single-message brief (one stat set, one slogan, one offer), use the matching single template.
- STORYBOARD SCENES: for each scene also include a "bgPrompt" — a vivid, concrete CINEMATIC IMAGE description for an AI image generator, derived from that beat's visual language (NOT the label). Describe the scene/texture/lighting only, never any text. Example: beat "luminous 3D fluid spheres into a data stream" -> bgPrompt "luminous translucent 3D liquid spheres dissolving into a fast blue data stream, holographic, dark cinematic background". Keep it one sentence.

# Duration
- {{DURATION_HINT}}
- For Storyboard, the scene "seconds" should sum to roughly the target.

# Copy rules
- Write copy in the SAME language as the brief (Indonesian brief -> Indonesian copy). Make it read like a real marketer wrote it, NOT a literal translation or a feature list.
- Keep lines punchy. Headlines short. No filler.
- Cinematic VFX descriptions (e.g. "3D fluid spheres", "holographic ribbons") describe a MOOD — render them as bold kinetic statements + the tech background, not literally. Keep the user's key words/labels (e.g. "Connect", "Scale", brand names) as the on-screen text.
- Never invent specific statistics or prices the user didn't give. Prefer a template that doesn't require fabricated data when the brief lacks numbers.
- Do not output the "brand" prop — it is merged in separately. Only output the copy/content props for the chosen template.

# Output
Return ONLY a raw JSON object, no markdown fences, no prose:
{"templateId":"...","rationale":"one sentence why","props":{ ...copy props, no brand key... }}`.replace(
    "{{DURATION_HINT}}",
    durationHint,
  );
}

/** Strip code fences / leading prose and parse the first JSON object found. */
function extractJson(text: string): unknown {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const raw = fenced ? fenced[1] : text;
  const start = raw.indexOf("{");
  const end = raw.lastIndexOf("}");
  if (start === -1 || end === -1) throw new Error("No JSON object in director output");
  return JSON.parse(raw.slice(start, end + 1));
}

/** Invoke the local Claude Code CLI headlessly, on the subscription (no API key). */
function runClaude(systemPrompt: string, userPrompt: string): Promise<string> {
  return new Promise((resolve, reject) => {
    // Strip the metered API key so the CLI uses the subscription OAuth login.
    const env = { ...process.env };
    delete env.ANTHROPIC_API_KEY;

    const args = [
      "-p",
      userPrompt,
      "--append-system-prompt",
      systemPrompt,
      "--output-format",
      "json",
      "--max-turns",
      "1",
      "--model",
      MODEL,
      // The director never needs tools; deny them so it can't wander.
      "--disallowedTools",
      "Bash,Edit,Write,Read,Glob,Grep,WebFetch,WebSearch,Agent",
    ];

    const child = spawn(CLAUDE_BIN, args, { env });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d) => (stdout += d));
    child.stderr.on("data", (d) => (stderr += d));
    child.on("error", (e) => reject(new Error(`Failed to spawn '${CLAUDE_BIN}': ${e.message}`)));
    child.on("close", (code) => {
      if (code !== 0) return reject(new Error(`claude CLI exited ${code}: ${stderr || stdout}`));
      try {
        const wrapper = JSON.parse(stdout);
        if (wrapper.is_error) {
          return reject(new Error(`Claude Code error: ${wrapper.result || wrapper.subtype}`));
        }
        resolve(String(wrapper.result ?? ""));
      } catch {
        // Fallback: some versions print plain text in print mode.
        resolve(stdout);
      }
    });
  });
}

export async function direct(
  brief: string,
  brand: BrandKit = DEFAULT_BRAND,
  durationSeconds?: number | null,
): Promise<DirectorResult> {
  const resultText = await runClaude(
    buildSystemPrompt(durationSeconds),
    `Brand: ${brand.name}\nBrief: ${brief}`,
  );

  const parsed = directorOutputSchema.parse(extractJson(resultText));
  const templateId = parsed.templateId as TemplateId;

  // Merge brand back in, then validate against the real template schema so a
  // malformed director response can never reach the renderer. stripNulls turns
  // any null the director emitted for an optional field back into "absent" so
  // the schema default applies (zod defaults only fill undefined, not null).
  const merged = {
    ...TEMPLATES[templateId].defaults,
    ...stripNulls(parsed.props),
    brand: brandKitSchema.parse(brand),
  };
  const validProps = TEMPLATES[templateId].schema.parse(merged);

  return { templateId, props: validProps as Record<string, unknown>, rationale: parsed.rationale };
}
