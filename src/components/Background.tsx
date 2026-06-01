import React from "react";
import { AbsoluteFill, Img, interpolate, useCurrentFrame } from "remotion";
import type { BrandKit } from "../brand/brandKit";

/**
 * Background slot. Three modes:
 *  - "solid"   : flat brand color
 *  - "gradient": slow-drifting brand gradient (cheap, always on-brand)
 *  - "image"   : a still — THIS is the Phase-4 hybrid AI-accent slot.
 *                Drop an AI-generated still (Gemini/Imagen/etc.) here for premium
 *                output while the rest of the frame stays programmatic & free.
 */
export type BackgroundProps = {
  brand: BrandKit;
  mode?: "solid" | "gradient" | "image";
  tone?: "dark" | "light";
  imageUrl?: string | null;
};

export const Background: React.FC<BackgroundProps> = ({
  brand,
  mode = "gradient",
  tone = "dark",
  imageUrl = null,
}) => {
  const frame = useCurrentFrame();
  const base = tone === "dark" ? brand.colors.primary : brand.colors.surface;

  if (mode === "image" && imageUrl) {
    return (
      <AbsoluteFill>
        <Img
          src={imageUrl}
          style={{
            width: "100%",
            height: "100%",
            objectFit: "cover",
            transform: `scale(${interpolate(frame, [0, 240], [1.05, 1.15])})`,
          }}
        />
        {/* Brand-tinted scrim keeps text legible over any AI image. */}
        <AbsoluteFill
          style={{
            background: `linear-gradient(180deg, ${base}cc 0%, ${base}55 50%, ${base}dd 100%)`,
          }}
        />
      </AbsoluteFill>
    );
  }

  if (mode === "solid") {
    return <AbsoluteFill style={{ background: base }} />;
  }

  // Gradient: a slow hue drift between primary and a darkened accent.
  const drift = interpolate(frame, [0, 300], [0, 360]);
  const a = tone === "dark" ? brand.colors.primary : brand.colors.surface;
  const b = tone === "dark" ? shade(brand.colors.accent, -0.55) : shade(brand.colors.surface, -0.06);
  return (
    <AbsoluteFill
      style={{
        background: `linear-gradient(${135 + Math.sin(drift / 60) * 15}deg, ${a} 0%, ${b} 100%)`,
      }}
    />
  );
};

/** Lighten (positive) / darken (negative) a hex color by ratio. */
function shade(hex: string, ratio: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  let r = (n >> 16) & 255;
  let g = (n >> 8) & 255;
  let b = n & 255;
  const t = ratio < 0 ? 0 : 255;
  const p = Math.abs(ratio);
  r = Math.round((t - r) * p) + r;
  g = Math.round((t - g) * p) + g;
  b = Math.round((t - b) * p) + b;
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
