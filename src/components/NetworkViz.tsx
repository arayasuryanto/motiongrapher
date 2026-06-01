import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import type { BrandKit } from "../brand/brandKit";

const rand = (i: number, salt: number): number => {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/**
 * Animated neural-network graph — nodes pulse, edges draw in and carry travelling
 * light pulses. Deterministic layout (index-seeded), pure frame functions so it
 * renders identically every time. For "geometric nodes / neural net" beats.
 */
export const NetworkViz: React.FC<{ brand: BrandKit; delay?: number; nodes?: number }> = ({
  brand,
  delay = 0,
  nodes = 22,
}) => {
  const frame = useCurrentFrame();
  const t = frame - delay;
  const accent = brand.colors.accent;

  // Deterministic node positions in a centered region (viewBox 0..100).
  const pts = Array.from({ length: nodes }).map((_, i) => ({
    x: 12 + rand(i, 1) * 76,
    y: 16 + rand(i, 2) * 68,
    phase: rand(i, 3),
  }));

  // Edges: connect each node to its two nearest neighbours.
  const edges: Array<[number, number]> = [];
  pts.forEach((p, i) => {
    const dists = pts
      .map((q, j) => ({ j, d: (p.x - q.x) ** 2 + (p.y - q.y) ** 2 }))
      .filter((e) => e.j !== i)
      .sort((a, b) => a.d - b.d);
    for (let k = 0; k < 2; k++) {
      const j = dists[k].j;
      if (!edges.some(([a, b]) => (a === i && b === j) || (a === j && b === i))) edges.push([i, j]);
    }
  });

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center" }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="xMidYMid slice" style={{ width: "100%", height: "100%" }}>
        {edges.map(([a, b], e) => {
          const appear = interpolate(t - e * 0.6, [0, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          // travelling pulse position along the edge
          const pulse = (t / 40 + e * 0.13) % 1;
          const px = pts[a].x + (pts[b].x - pts[a].x) * pulse;
          const py = pts[a].y + (pts[b].y - pts[a].y) * pulse;
          return (
            <g key={e}>
              <line x1={pts[a].x} y1={pts[a].y} x2={pts[b].x} y2={pts[b].y} stroke={accent} strokeWidth={0.18} opacity={appear * 0.4} />
              {appear > 0.9 ? <circle cx={px} cy={py} r={0.5} fill={brand.colors.surface} opacity={0.9} /> : null}
            </g>
          );
        })}
        {pts.map((p, i) => {
          const appear = interpolate(t - i * 0.8, [0, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
          const pulse = 1 + Math.sin(t / 8 + p.phase * 6) * 0.3;
          return (
            <g key={i}>
              <circle cx={p.x} cy={p.y} r={1.6 * pulse} fill={accent} opacity={appear * 0.25} />
              <circle cx={p.x} cy={p.y} r={0.8} fill={brand.colors.surface} opacity={appear} />
            </g>
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
