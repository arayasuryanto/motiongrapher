import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import type { BrandKit } from "../brand/brandKit";
import { TechBackground } from "./TechBackground";

/**
 * Background reference library. Distinct animated backdrops so storyboards don't
 * all share one look — the director picks per scene to fit the mood.
 */
export const BG_STYLES = ["grid", "aurora", "mesh", "bokeh", "scanlines", "starfield", "solid"] as const;
export type BgStyle = (typeof BG_STYLES)[number];

const rand = (i: number, s: number) => {
  const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
function shade(hex: string, ratio: number): string {
  const h = hex.replace("#", "");
  const n = parseInt(h.length === 3 ? h.replace(/(.)/g, "$1$1") : h, 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  const tgt = ratio < 0 ? 0 : 255, p = Math.abs(ratio);
  r = Math.round((tgt - r) * p) + r; g = Math.round((tgt - g) * p) + g; b = Math.round((tgt - b) * p) + b;
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}

const Aurora: React.FC<{ brand: BrandKit }> = ({ brand }) => {
  const frame = useCurrentFrame();
  const a = brand.colors.accent;
  const blobs = [0, 1, 2];
  return (
    <AbsoluteFill style={{ background: brand.colors.primary, overflow: "hidden" }}>
      {blobs.map((i) => {
        const x = 50 + Math.sin(frame / (70 + i * 25) + i * 2) * 30;
        const y = 50 + Math.cos(frame / (90 + i * 20) + i) * 28;
        const col = i === 1 ? shade(a, 0.3) : i === 2 ? shade(a, -0.4) : a;
        return (
          <div key={i} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: 900, height: 900, borderRadius: "50%", background: `radial-gradient(circle, ${col}55, transparent 60%)`, transform: "translate(-50%,-50%)", filter: "blur(60px)" }} />
        );
      })}
      <AbsoluteFill style={{ boxShadow: `inset 0 0 340px ${shade(brand.colors.primary, -0.4)}` }} />
    </AbsoluteFill>
  );
};

const Mesh: React.FC<{ brand: BrandKit }> = ({ brand }) => {
  const frame = useCurrentFrame();
  const a = brand.colors.accent, p = brand.colors.primary;
  const ang = 120 + Math.sin(frame / 80) * 40;
  return (
    <AbsoluteFill style={{ background: `linear-gradient(${ang}deg, ${p}, ${shade(a, -0.5)} 70%, ${shade(a, -0.2)})`, backgroundSize: "200% 200%" }}>
      <AbsoluteFill style={{ background: `radial-gradient(80% 60% at ${50 + Math.sin(frame / 60) * 20}% 30%, ${a}33, transparent)` }} />
    </AbsoluteFill>
  );
};

const Bokeh: React.FC<{ brand: BrandKit }> = ({ brand }) => {
  const frame = useCurrentFrame();
  const a = brand.colors.accent;
  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 90% at 50% 20%, ${shade(a, -0.55)}, ${brand.colors.primary})`, overflow: "hidden" }}>
      {Array.from({ length: 18 }).map((_, i) => {
        const sz = 40 + rand(i, 1) * 160;
        const x = rand(i, 2) * 100;
        const y = (rand(i, 3) * 100 + frame * (0.06 + rand(i, 4) * 0.12)) % 110;
        return <div key={i} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: sz, height: sz, borderRadius: "50%", background: a, opacity: 0.06 + rand(i, 5) * 0.12, filter: "blur(14px)" }} />;
      })}
    </AbsoluteFill>
  );
};

const Scanlines: React.FC<{ brand: BrandKit }> = ({ brand }) => {
  const frame = useCurrentFrame();
  const a = brand.colors.accent;
  const y = (frame * 2) % 100;
  return (
    <AbsoluteFill style={{ background: brand.colors.primary }}>
      <AbsoluteFill style={{ background: `repeating-linear-gradient(0deg, transparent, transparent 3px, ${a}0c 3px, ${a}0c 4px)` }} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, transparent ${y - 8}%, ${a}22 ${y}%, transparent ${y + 8}%)` }} />
      <AbsoluteFill style={{ background: `radial-gradient(100% 70% at 50% 50%, transparent, ${shade(brand.colors.primary, -0.5)})` }} />
    </AbsoluteFill>
  );
};

const Starfield: React.FC<{ brand: BrandKit }> = ({ brand }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ background: `radial-gradient(120% 90% at 50% 40%, ${shade(brand.colors.primary, 0.06)}, ${brand.colors.primary})`, overflow: "hidden" }}>
      {Array.from({ length: 80 }).map((_, i) => {
        const depth = rand(i, 9);
        const x = rand(i, 1) * 100;
        const y = (rand(i, 2) * 100 + frame * (0.05 + depth * 0.3)) % 100;
        const sz = 1 + depth * 2.5;
        return <div key={i} style={{ position: "absolute", left: `${x}%`, top: `${y}%`, width: sz, height: sz, borderRadius: "50%", background: brand.colors.surface, opacity: 0.2 + depth * 0.6, boxShadow: `0 0 ${sz * 2}px ${brand.colors.accent}` }} />;
      })}
    </AbsoluteFill>
  );
};

export const BackgroundFX: React.FC<{ brand: BrandKit; style?: BgStyle; tone?: "dark" | "light" }> = ({ brand, style = "grid", tone = "dark" }) => {
  switch (style) {
    case "aurora": return <Aurora brand={brand} />;
    case "mesh": return <Mesh brand={brand} />;
    case "bokeh": return <Bokeh brand={brand} />;
    case "scanlines": return <Scanlines brand={brand} />;
    case "starfield": return <Starfield brand={brand} />;
    case "solid": return <AbsoluteFill style={{ background: brand.colors.primary }} />;
    default: return <TechBackground brand={brand} tone={tone} />;
  }
};
