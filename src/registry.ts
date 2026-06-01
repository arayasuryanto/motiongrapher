import type { z } from "zod";
import {
  StatReel,
  statReelSchema,
  statReelDefaults,
  statReelDuration,
} from "./templates/StatReel";
import {
  KineticQuote,
  kineticQuoteSchema,
  kineticQuoteDefaults,
  kineticQuoteDuration,
} from "./templates/KineticQuote";
import {
  LogoSting,
  logoStingSchema,
  logoStingDefaults,
  logoStingDuration,
} from "./templates/LogoSting";
import {
  ProductPromo,
  productPromoSchema,
  productPromoDefaults,
  productPromoDuration,
} from "./templates/ProductPromo";
import {
  Explainer,
  explainerSchema,
  explainerDefaults,
  explainerDuration,
} from "./templates/Explainer";
import {
  Storyboard,
  storyboardSchema,
  storyboardDefaults,
  storyboardDuration,
} from "./templates/Storyboard";

export type TemplateId =
  | "StatReel"
  | "KineticQuote"
  | "LogoSting"
  | "ProductPromo"
  | "Explainer"
  | "Storyboard";

export type TemplateEntry = {
  id: TemplateId;
  component: React.FC<any>;
  schema: z.ZodTypeAny;
  defaults: any;
  /** Frames, at the project fps (30). */
  duration: (props: any) => number;
  /** One-line description for the Claude director to choose from. */
  brief: string;
};

export const TEMPLATES: Record<TemplateId, TemplateEntry> = {
  StatReel: {
    id: "StatReel",
    component: StatReel,
    schema: statReelSchema,
    defaults: statReelDefaults,
    duration: statReelDuration,
    brief:
      "Animated stat / results reel. 1–4 big counting numbers with labels + title. Use for proof, traction, milestones, year-in-review.",
  },
  KineticQuote: {
    id: "KineticQuote",
    component: KineticQuote,
    schema: kineticQuoteSchema,
    defaults: kineticQuoteDefaults,
    duration: kineticQuoteDuration,
    brief:
      "Kinetic typography quote / tagline. One punchy line word-by-word. Use for slogans, value props, mission, hooks.",
  },
  LogoSting: {
    id: "LogoSting",
    component: LogoSting,
    schema: logoStingSchema,
    defaults: logoStingDefaults,
    duration: logoStingDuration,
    brief:
      "Short logo reveal / outro sting with tagline + URL. Use for intros, outros, brand bumpers.",
  },
  ProductPromo: {
    id: "ProductPromo",
    component: ProductPromo,
    schema: productPromoSchema,
    defaults: productPromoDefaults,
    duration: productPromoDuration,
    brief:
      "Product / offer promo. Headline badge, product name, price (+ old price), up to 4 bullets, CTA. Use for deals, launches, menu items, sales.",
  },
  Explainer: {
    id: "Explainer",
    component: Explainer,
    schema: explainerSchema,
    defaults: explainerDefaults,
    duration: explainerDuration,
    brief:
      "Step-by-step explainer. Title + 2–4 numbered steps (heading + detail) + outro. Use for how-it-works, onboarding, processes.",
  },
  Storyboard: {
    id: "Storyboard",
    component: Storyboard,
    schema: storyboardSchema,
    defaults: storyboardDefaults,
    duration: storyboardDuration,
    brief:
      "MULTI-SCENE sequenced video with cinematic transitions, particle effects + animated tech backgrounds. Use this whenever the brief describes MULTIPLE beats/moments (e.g. timecodes like '00-03', a Hook→Reveal→Features→CTA arc, or several distinct shots). One scene per beat. Pick the scene type that best MATCHES each beat's imagery — vary them, do not default everything to statement/reveal. Scene types:\n" +
      "• 'hook' — problem/opening, scale-bounce headline + particles.\n" +
      "• 'statement' — ONE punchy word/line flying in from depth (e.g. a slogan, or a 'data stream' beat).\n" +
      "• 'device' — a floating phone/app: cursor clicks an app icon, screen bursts open. Use for app launch, 'smartphone', 'tap/click the app', 'screen expands'.\n" +
      "• 'network' — neural-network nodes + edges pulsing and connecting. Use for 'neural network', 'nodes connect', 'AI processing', 'data stream landscape'.\n" +
      "• 'reveal' — a 2.5D glass DASHBOARD assembling from particles. Use for a concrete product/dashboard/'management system'.\n" +
      "• 'dataviz' — holographic charts orbiting a glowing core. Use for 'charts', 'data visualization', 'analytics', 'predict/insights', 'graphics orbit the viewer'.\n" +
      "• 'core' — crystal shards converging into a rotating glowing tech core. Use for 'rotating core', 'energy/shatter/fragments', abstract power.\n" +
      "• 'flashFeatures' — rapid-flash feature words via items[]. Use for a fast list of features.\n" +
      "• 'cta' — logo implosion close + shockwave + cta + url. Use for the final logo/CTA beat ('implode into logo').\n" +
      "Map cinematic/3D-VFX language to the closest scene by FEEL and keep the user's labels (Connect, Launch, brand names) as on-screen text. Set per-scene 'seconds' to match beat timing.\n\n" +
      "PER-SCENE ANIMATION — also pick a 'headlineStyle' (text-animation technique) and 'bgStyle' (backdrop) for EACH scene to match the beat's mood. Vary them across scenes.\n" +
      "headlineStyle options: chars-rise (clean stagger), chars-blur (soft/premium), word-rise (editorial mask), line-mask (elegant slide), typewriter (typing/code/terminal), scramble (decode/glitch/data/AI/tech), elastic (punchy/playful/'hentakan'/scale-bounce), flip3d (bold 3D), wave (energetic/fun), fade-zoom (cinematic camera-push). e.g. a 'hentakan cepat' hook -> elastic; a 'data/neural/decode' beat -> scramble; an elegant reveal -> line-mask or chars-blur; a typing beat -> typewriter.\n" +
      "bgStyle options: grid (techy default), aurora (flowing premium glow), mesh (soft gradient), bokeh (dreamy depth), scanlines (retro/terminal/tech), starfield (space/deep/launch), solid (minimal). Pick to fit the mood. If omitted, sensible defaults are used.",
  },
};

export const TEMPLATE_IDS = Object.keys(TEMPLATES) as TemplateId[];
