import { z } from "zod";

/**
 * The Brand Kit is the single source of truth for a customer's visual identity.
 * Every template pulls from it, so a video family stays consistent by construction —
 * this is the tryon360 "consistent model" lesson ported to motion graphics.
 */

export const brandKitSchema = z.object({
  name: z.string().default("Your Brand"),
  // Core palette — kept small on purpose. Discipline beats a 20-swatch system.
  colors: z.object({
    primary: z.string().default("#0d1b2e"), // text / chrome / dark backgrounds
    accent: z.string().default("#4dabf7"), // highlights, CTA, key numbers
    surface: z.string().default("#e8f4ff"), // light backgrounds / cards
    ink: z.string().default("#0d1b2e"), // body text on light surface
    muted: z.string().default("#7ba7cc"), // secondary text
  }),
  fonts: z.object({
    // Google Fonts family names — loaded at render time, identical on every machine.
    heading: z.string().default("Sora"),
    body: z.string().default("Inter"),
  }),
  // Optional logo. A data URI or a public URL. Rendered in stings / corners.
  logoUrl: z.string().nullable().default(null),
  // Visual temperament — sharp = lancip corners, soft = rounded.
  corner: z.enum(["sharp", "soft"]).default("sharp"),
});

export type BrandKit = z.infer<typeof brandKitSchema>;

/** Intelligence360 house brand — the default when a customer hasn't set theirs. */
export const DEFAULT_BRAND: BrandKit = brandKitSchema.parse({
  name: "Intelligence360",
  colors: {
    primary: "#0d1b2e",
    accent: "#4dabf7",
    surface: "#e8f4ff",
    ink: "#0d1b2e",
    muted: "#7ba7cc",
  },
  fonts: { heading: "Sora", body: "Inter" },
  logoUrl: null,
  corner: "sharp",
});

/** A warm SMB-friendly preset, to prove the kit actually re-skins everything. */
export const SUNSET_BRAND: BrandKit = brandKitSchema.parse({
  name: "Kopi Senja",
  colors: {
    primary: "#2b1a12",
    accent: "#f5a623",
    surface: "#fff6ec",
    ink: "#2b1a12",
    muted: "#b58a6a",
  },
  fonts: { heading: "Poppins", body: "Inter" },
  logoUrl: null,
  corner: "soft",
});

/** Resolve a corner radius (px) from the brand temperament + a size hint. */
export const radius = (brand: BrandKit, size: "sm" | "md" | "lg" = "md"): number => {
  if (brand.corner === "sharp") return 0;
  return { sm: 8, md: 16, lg: 28 }[size];
};
