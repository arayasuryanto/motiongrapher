import React from "react";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import type { BrandKit } from "../brand/brandKit";

/**
 * Deterministic particle field — no canvas/RAF (Remotion renders frame-by-frame,
 * so motion must be a pure function of `frame`). Each particle's path is derived
 * from its index, giving a stable, repeatable result every render.
 *
 * Modes:
 *  - "stream"   : particles fly toward the viewer (data-stream / camera-plunge feel)
 *  - "converge" : scattered particles assemble toward center (things "organizing")
 *  - "drift"    : ambient floating motes
 */
const rand = (i: number, salt: number): number => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

export const Particles: React.FC<{
  brand: BrandKit;
  mode?: "stream" | "converge" | "drift";
  count?: number;
  color?: string;
}> = ({ brand, mode = "drift", count = 48, color }) => {
  const frame = useCurrentFrame();
  const c = color ?? brand.colors.accent;

  return (
    <AbsoluteFill style={{ overflow: "hidden" }}>
      {Array.from({ length: count }).map((_, i) => {
        const sx = rand(i, 1);
        const sy = rand(i, 2);
        const sz = rand(i, 3);
        const size = 2 + rand(i, 4) * 5;

        let left = sx * 100;
        let top = sy * 100;
        let scale = 1;
        let opacity = 0.5 + sz * 0.5;

        if (mode === "stream") {
          // travel from center outward + grow, looping — feels like flying through.
          const speed = 0.6 + sz * 1.6;
          const t = ((frame * speed) / 100 + sz) % 1;
          const ang = sx * Math.PI * 2;
          const radius = t * 70;
          left = 50 + Math.cos(ang) * radius;
          top = 50 + Math.sin(ang) * radius * 0.6;
          scale = 0.3 + t * 3;
          opacity = Math.sin(t * Math.PI) * 0.9;
        } else if (mode === "converge") {
          // start scattered, pull toward center over ~30 frames, then settle.
          const t = Math.min(1, frame / 30);
          const ease = 1 - Math.pow(1 - t, 3);
          left = sx * 100 + (50 - sx * 100) * ease;
          top = sy * 100 + (50 - sy * 100) * ease;
          scale = 1 + (1 - t) * 2;
          opacity = 0.25 + sz * 0.45;
        } else {
          // drift: gentle vertical float with sine sway.
          top = (sy * 100 + frame * (0.05 + sz * 0.08)) % 100;
          left = sx * 100 + Math.sin(frame / 50 + i) * 2;
        }

        return (
          <div
            key={i}
            style={{
              position: "absolute",
              left: `${left}%`,
              top: `${top}%`,
              width: size,
              height: size,
              borderRadius: "50%",
              background: c,
              opacity,
              transform: `translate3d(-50%,-50%,0) scale(${scale})`,
              boxShadow: `0 0 ${size * 2}px ${c}`,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};
