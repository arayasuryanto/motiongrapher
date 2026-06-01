import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { BrandKit } from "../brand/brandKit";

const rand = (i: number, salt: number): number => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Holographic data cards orbiting a glowing core — mini bar charts / metric
 * tiles circling the viewer. For "floating charts / data visualisations orbit"
 * beats.
 */
export const DataOrbit: React.FC<{ brand: BrandKit; delay?: number; cards?: number }> = ({
  brand,
  delay = 0,
  cards = 6,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame - delay;
  const accent = brand.colors.accent;

  const enter = spring({ frame: t, fps, config: { damping: 18, stiffness: 60 } });
  const spin = t / 60;
  const corePulse = 1 + Math.sin(t / 10) * 0.12;

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 1300 }}>
      {/* central glow core */}
      <div
        style={{
          position: "absolute",
          width: 130,
          height: 130,
          borderRadius: "50%",
          background: `radial-gradient(circle, ${brand.colors.surface}, ${accent})`,
          transform: `scale(${enter * corePulse})`,
          boxShadow: `0 0 70px ${accent}, 0 0 140px ${accent}66`,
        }}
      />
      {Array.from({ length: cards }).map((_, i) => {
        const ang = (i / cards) * Math.PI * 2 + spin;
        const R = 300;
        const x = Math.cos(ang) * R;
        const y = Math.sin(ang) * R * 0.42; // squash for orbit perspective
        const depth = (Math.sin(ang) + 1) / 2; // 0 back .. 1 front
        const scale = (0.7 + depth * 0.6) * enter;
        const isChart = i % 2 === 0;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              transform: `translate(${x}px, ${y}px) scale(${scale})`,
              width: 170,
              height: 110,
              borderRadius: 14,
              background: `linear-gradient(150deg, ${accent}22, ${brand.colors.surface}0a)`,
              border: `1px solid ${accent}66`,
              boxShadow: `0 14px 40px -8px ${accent}88`,
              backdropFilter: "blur(4px)",
              opacity: 0.5 + depth * 0.5,
              padding: 12,
              zIndex: Math.round(depth * 10),
              display: "flex",
              alignItems: "flex-end",
              gap: 6,
            }}
          >
            {isChart ? (
              Array.from({ length: 6 }).map((_, b) => {
                const h = 25 + rand(i * 10 + b, 1) * 70;
                const grow = interpolate(t - 10 - b * 2, [0, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
                return <div key={b} style={{ flex: 1, height: `${h * grow}%`, borderRadius: 4, background: accent }} />;
              })
            ) : (
              <div style={{ width: "100%" }}>
                <div style={{ width: "55%", height: 22, borderRadius: 6, background: accent }} />
                <div style={{ marginTop: 8, width: "85%", height: 7, borderRadius: 99, background: `${brand.colors.surface}44` }} />
                <div style={{ marginTop: 6, width: "70%", height: 7, borderRadius: 99, background: `${brand.colors.surface}33` }} />
              </div>
            )}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
