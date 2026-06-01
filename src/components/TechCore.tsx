import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { BrandKit } from "../brand/brandKit";

const rand = (i: number, salt: number): number => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * A rotating geometric "tech core": crystal shards fly in from scattered
 * positions and lock into orbit around a glowing center, with two counter-
 * rotating rings. Programmatic stand-in for the "fragments align into a
 * rotating core" beat — no 3D engine, pure CSS transforms.
 */
export const TechCore: React.FC<{ brand: BrandKit; delay?: number }> = ({ brand, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const accent = brand.colors.accent;
  const t = frame - delay;

  const assemble = spring({ frame: t, fps, config: { damping: 14, stiffness: 60 } });
  const spin = t * 1.6;
  const corePop = spring({ frame: t - 6, fps, config: { damping: 10, stiffness: 120 } });

  const SHARDS = 16;

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 1200 }}>
      {/* counter-rotating orbital rings */}
      {[0, 1].map((r) => (
        <div
          key={r}
          style={{
            position: "absolute",
            width: 420 - r * 90,
            height: 420 - r * 90,
            borderRadius: "50%",
            border: `2px solid ${accent}${r ? "55" : "aa"}`,
            transform: `rotateX(70deg) rotateZ(${spin * (r ? -1 : 1)}deg)`,
            opacity: assemble * 0.9,
            boxShadow: `0 0 30px ${accent}55`,
          }}
        />
      ))}

      {/* shards converging into orbit */}
      {Array.from({ length: SHARDS }).map((_, i) => {
        const ang = (i / SHARDS) * Math.PI * 2;
        const orbitR = 150;
        const startX = (rand(i, 1) - 0.5) * 1600;
        const startY = (rand(i, 2) - 0.5) * 1000;
        const ease = assemble;
        const ox = Math.cos(ang + spin / 40) * orbitR;
        const oy = Math.sin(ang + spin / 40) * orbitR;
        const x = startX + (ox - startX) * ease;
        const y = startY + (oy - startY) * ease;
        const sz = 14 + rand(i, 3) * 22;
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              width: sz,
              height: sz,
              background: `linear-gradient(135deg, ${accent}, ${brand.colors.surface})`,
              transform: `translate(${x}px, ${y}px) rotate(${spin * 2 + i * 30}deg)`,
              opacity: ease,
              clipPath: "polygon(50% 0%, 100% 50%, 50% 100%, 0% 50%)",
              boxShadow: `0 0 16px ${accent}`,
            }}
          />
        );
      })}

      {/* glowing center */}
      <div
        style={{
          position: "absolute",
          width: 120,
          height: 120,
          background: `radial-gradient(circle, ${brand.colors.surface}, ${accent})`,
          clipPath: "polygon(50% 0%, 100% 38%, 82% 100%, 18% 100%, 0% 38%)",
          transform: `scale(${corePop}) rotate(${spin}deg)`,
          boxShadow: `0 0 60px ${accent}, 0 0 120px ${accent}88`,
        }}
      />
    </AbsoluteFill>
  );
};
