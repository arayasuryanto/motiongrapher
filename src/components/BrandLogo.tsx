import React from "react";
import { Img, interpolate, useCurrentFrame } from "remotion";
import type { BrandKit } from "../brand/brandKit";

/**
 * Subtle corner brand mark, shown on every template when a logo is uploaded.
 * Keeps the whole video family visibly branded (consistency by construction).
 * If there's no logo, renders nothing — templates fall back to their wordmark.
 */
export const BrandLogo: React.FC<{
  brand: BrandKit;
  corner?: "tl" | "tr" | "bl" | "br";
  size?: number;
  delay?: number;
}> = ({ brand, corner = "tr", size = 56, delay = 6 }) => {
  const frame = useCurrentFrame();
  if (!brand.logoUrl) return null;

  const o = interpolate(frame - delay, [0, 14], [0, 0.92], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  const pos: React.CSSProperties =
    corner === "tr"
      ? { top: 56, right: 64 }
      : corner === "tl"
        ? { top: 56, left: 64 }
        : corner === "br"
          ? { bottom: 56, right: 64 }
          : { bottom: 56, left: 64 };

  return (
    <div style={{ position: "absolute", opacity: o, ...pos }}>
      <Img src={brand.logoUrl} style={{ height: size, objectFit: "contain" }} />
    </div>
  );
};
