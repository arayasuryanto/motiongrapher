import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import type { BrandKit } from "../brand/brandKit";

/**
 * Animated "tech" backdrop — a stylized, programmatic approximation of the
 * holographic / data-stream look. Pure transform+opacity (GPU-friendly, no
 * heavy blur churn): a drifting perspective grid + two slow glow orbs + a
 * brand-tinted gradient base. Not 3D VFX — a clean, on-brand tech atmosphere.
 */
export const TechBackground: React.FC<{
  brand: BrandKit;
  tone?: "dark" | "light";
  intensity?: number; // 0..1 — how lively the motion is
}> = ({ brand, tone = "dark", intensity = 1 }) => {
  const frame = useCurrentFrame();
  const base = tone === "dark" ? brand.colors.primary : brand.colors.surface;
  const accent = brand.colors.accent;

  // Grid scrolls toward the viewer.
  const gridShift = (frame * 0.6 * intensity) % 80;
  // Orbs drift on slow sine paths.
  const ox = Math.sin(frame / 90) * 120 * intensity;
  const oy = Math.cos(frame / 110) * 90 * intensity;

  return (
    <AbsoluteFill style={{ background: base, overflow: "hidden" }}>
      {/* gradient wash */}
      <AbsoluteFill
        style={{
          background: `radial-gradient(120% 90% at 50% 0%, ${accent}22 0%, transparent 55%),
                       radial-gradient(100% 80% at 50% 120%, ${shade(accent, -0.6)}55 0%, transparent 60%)`,
        }}
      />
      {/* glow orbs */}
      <div
        style={{
          position: "absolute",
          top: `calc(30% + ${oy}px)`,
          left: `calc(28% + ${ox}px)`,
          width: 520,
          height: 520,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${accent}40 0%, transparent 70%)`,
          filter: "blur(40px)",
          transform: "translate3d(0,0,0)",
        }}
      />
      <div
        style={{
          position: "absolute",
          bottom: `calc(20% + ${-oy}px)`,
          right: `calc(24% + ${-ox}px)`,
          width: 420,
          height: 420,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${shade(accent, 0.3)}33 0%, transparent 70%)`,
          filter: "blur(40px)",
          transform: "translate3d(0,0,0)",
        }}
      />
      {/* perspective grid */}
      <AbsoluteFill style={{ perspective: 600, opacity: 0.5 }}>
        <div
          style={{
            position: "absolute",
            inset: "-50%",
            transform: `rotateX(64deg) translateY(${gridShift}px)`,
            backgroundImage: `linear-gradient(${accent}55 1px, transparent 1px),
                              linear-gradient(90deg, ${accent}33 1px, transparent 1px)`,
            backgroundSize: "80px 80px",
            maskImage: "linear-gradient(to bottom, transparent, black 40%, black 70%, transparent)",
            WebkitMaskImage: "linear-gradient(to bottom, transparent, black 40%, black 70%, transparent)",
          }}
        />
      </AbsoluteFill>
      {/* vignette */}
      <AbsoluteFill
        style={{ boxShadow: `inset 0 0 320px ${shade(base, -0.4)}`, opacity: interpolate(frame, [0, 20], [0, 1], { extrapolateRight: "clamp" }) }}
      />
    </AbsoluteFill>
  );
};

function shade(hex: string, ratio: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  let r = (n >> 16) & 255,
    g = (n >> 8) & 255,
    b = n & 255;
  const t = ratio < 0 ? 0 : 255;
  const p = Math.abs(ratio);
  r = Math.round((t - r) * p) + r;
  g = Math.round((t - g) * p) + g;
  b = Math.round((t - b) * p) + b;
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
