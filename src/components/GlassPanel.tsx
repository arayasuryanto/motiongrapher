import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { BrandKit } from "../brand/brandKit";

/**
 * A floating "2.5D" glass dashboard mock. Perspective + rotateX/Y gives the
 * isometric, holographic-panel feel briefs ask for — programmatically, no 3D
 * engine. Rows/bars suggest a product UI without needing a real screenshot.
 */
export const GlassPanel: React.FC<{
  brand: BrandKit;
  delay?: number;
  width?: number;
  height?: number;
}> = ({ brand, delay = 0, width = 720, height = 440 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = brand.colors.accent;

  const enter = spring({ frame: frame - delay, fps, config: { damping: 16, stiffness: 70, mass: 1 } });
  const rotY = interpolate(enter, [0, 1], [28, -14]);
  const rotX = interpolate(enter, [0, 1], [20, 8]);
  const ty = interpolate(enter, [0, 1], [120, 0]);
  const op = interpolate(enter, [0, 0.4], [0, 1], { extrapolateRight: "clamp" });
  // gentle continuous float after entry
  const float = Math.sin((frame - delay) / 40) * 8;

  return (
    <div style={{ perspective: 1400, opacity: op }}>
      <div
        style={{
          width,
          height,
          transformStyle: "preserve-3d",
          transform: `translateY(${ty + float}px) rotateX(${rotX}deg) rotateY(${rotY}deg)`,
          borderRadius: 22,
          background: `linear-gradient(135deg, ${accent}22, ${brand.colors.surface}0a)`,
          border: `1px solid ${accent}55`,
          boxShadow: `0 50px 120px -30px ${accent}66, inset 0 1px 0 ${brand.colors.surface}33`,
          backdropFilter: "blur(6px)",
          padding: 28,
          display: "flex",
          flexDirection: "column",
          gap: 16,
        }}
      >
        {/* title bar */}
        <div style={{ display: "flex", gap: 10, alignItems: "center" }}>
          <div style={{ width: 14, height: 14, borderRadius: 99, background: accent }} />
          <div style={{ width: 120, height: 12, borderRadius: 99, background: `${brand.colors.surface}55` }} />
          <div style={{ flex: 1 }} />
          <div style={{ width: 60, height: 24, borderRadius: 8, background: `${accent}66` }} />
        </div>
        {/* big stat blocks */}
        <div style={{ display: "flex", gap: 16 }}>
          {[0, 1, 2].map((i) => {
            const g = interpolate(frame - delay - 10 - i * 5, [0, 18], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: 96,
                  borderRadius: 14,
                  background: `${brand.colors.surface}0f`,
                  border: `1px solid ${accent}33`,
                  padding: 14,
                  opacity: g,
                  transform: `translateY(${(1 - g) * 16}px)`,
                }}
              >
                <div style={{ width: "60%", height: 26, borderRadius: 6, background: accent, opacity: 0.85 }} />
                <div style={{ marginTop: 10, width: "85%", height: 8, borderRadius: 99, background: `${brand.colors.surface}44` }} />
              </div>
            );
          })}
        </div>
        {/* chart bars */}
        <div style={{ flex: 1, display: "flex", alignItems: "flex-end", gap: 12, paddingTop: 8 }}>
          {Array.from({ length: 9 }).map((_, i) => {
            const h = 30 + ((i * 37) % 70);
            const grow = interpolate(frame - delay - 16 - i * 3, [0, 16], [0, 1], {
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            });
            return (
              <div
                key={i}
                style={{
                  flex: 1,
                  height: `${h * grow}%`,
                  borderRadius: 6,
                  background: `linear-gradient(${accent}, ${accent}55)`,
                }}
              />
            );
          })}
        </div>
      </div>
    </div>
  );
};
