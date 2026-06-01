import React from "react";
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { brandKitSchema, type BrandKit } from "../brand/brandKit";
import { font } from "../brand/fonts";
import { GlassPanel } from "../components/GlassPanel";
import { TechCore } from "../components/TechCore";
import { Particles } from "../components/Particles";
import { NetworkViz } from "../components/NetworkViz";
import { DeviceMock } from "../components/DeviceMock";
import { DataOrbit } from "../components/DataOrbit";
import { Flash, Glow, LightSweep, Shockwave } from "../components/effects";
import { FadeUp, FlashText } from "../components/primitives";
import { AnimatedText, TEXT_STYLES, type TextStyle } from "../components/textfx";
import { BackgroundFX, BG_STYLES, type BgStyle } from "../components/backgrounds";

export const SCENE_TYPES = [
  "hook", "statement", "reveal", "flashFeatures", "core", "device", "network", "dataviz", "cta",
] as const;

export const sceneSchema = z.object({
  type: z.enum(SCENE_TYPES),
  seconds: z.number().min(1).max(8).default(2.5),
  title: z.string().default(""),
  subtitle: z.string().default(""),
  items: z.array(z.string()).default([]),
  cta: z.string().default(""),
  url: z.string().default(""),
  /** Text-animation technique for the headline (director-chosen; null = scene default). */
  headlineStyle: z.enum(TEXT_STYLES).nullable().default(null),
  /** Animated backdrop style (director-chosen; null = scene default). */
  bgStyle: z.enum(BG_STYLES).nullable().default(null),
  bgPrompt: z.string().default(""),
  bgImageUrl: z.string().nullable().default(null),
});
export type Scene = z.infer<typeof sceneSchema>;

type SceneProps = { scene: Scene; brand: BrandKit; durationInFrames: number };

// Per-type defaults — used when the director doesn't specify a style.
const DEF_HEAD: Record<Scene["type"], TextStyle> = {
  hook: "chars-rise", statement: "fade-zoom", reveal: "word-rise", flashFeatures: "elastic",
  core: "elastic", device: "line-mask", network: "scramble", dataviz: "chars-blur", cta: "elastic",
};
const DEF_BG: Record<Scene["type"], BgStyle> = {
  hook: "grid", statement: "starfield", reveal: "grid", flashFeatures: "scanlines",
  core: "grid", device: "bokeh", network: "grid", dataviz: "mesh", cta: "aurora",
};
const headStyle = (s: Scene): TextStyle => s.headlineStyle ?? DEF_HEAD[s.type];

const Center: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", padding: 120, textAlign: "center", ...style }}>{children}</AbsoluteFill>
);
const Push: React.FC<{ children: React.ReactNode; from?: number }> = ({ children, from = 1.08 }) => {
  const frame = useCurrentFrame();
  const s = interpolate(frame, [0, 40], [from, 1], { extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ transform: `scale(${s})` }}>{children}</AbsoluteFill>;
};

const Hook: React.FC<SceneProps> = ({ scene, brand }) => (
  <Push>
    <Particles brand={brand} mode="drift" count={32} />
    <Center>
      <Glow color={brand.colors.accent} intensity={0.6}>
        <AnimatedText text={scene.title} style={headStyle(scene)} delay={4} fontFamily={font(brand.fonts.heading)} color={brand.colors.surface} accent={brand.colors.accent} size={86} maxWidth={1200} />
      </Glow>
      {scene.subtitle ? <FadeUp delay={18}><div style={{ marginTop: 26, fontSize: 32, color: brand.colors.surface, opacity: 0.75 }}>{scene.subtitle}</div></FadeUp> : null}
    </Center>
    <LightSweep delay={10} />
  </Push>
);

const Statement: React.FC<SceneProps> = ({ scene, brand }) => (
  <>
    <Particles brand={brand} mode="stream" count={60} />
    <Center>
      <Glow color={brand.colors.accent}>
        <AnimatedText text={scene.title} style={headStyle(scene)} delay={4} fontFamily={font(brand.fonts.heading)} color={brand.colors.surface} accent={brand.colors.accent} size={118} maxWidth={1300} />
      </Glow>
      {scene.subtitle ? <FadeUp delay={20} style={{ marginTop: 22 }}><div style={{ fontSize: 30, color: brand.colors.accent, letterSpacing: 4, textTransform: "uppercase", fontWeight: 600 }}>{scene.subtitle}</div></FadeUp> : null}
    </Center>
    <LightSweep delay={6} />
  </>
);

const Reveal: React.FC<SceneProps> = ({ scene, brand }) => (
  <Push from={1.18}>
    <Particles brand={brand} mode="converge" count={50} />
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", paddingTop: 90 }}>
      <Glow color={brand.colors.accent} intensity={0.7}><GlassPanel brand={brand} delay={8} /></Glow>
    </AbsoluteFill>
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-start", paddingTop: 78 }}>
      {scene.subtitle ? <FadeUp delay={12}><div style={{ fontSize: 24, letterSpacing: 4, textTransform: "uppercase", color: brand.colors.accent, fontWeight: 700, marginBottom: 12 }}>{scene.subtitle}</div></FadeUp> : null}
      <AnimatedText text={scene.title} style={headStyle(scene)} delay={16} fontFamily={font(brand.fonts.heading)} color={brand.colors.surface} accent={brand.colors.accent} size={58} maxWidth={1100} style2={{ padding: "0 80px" }} />
    </AbsoluteFill>
    <LightSweep delay={20} />
  </Push>
);

const FlashFeatures: React.FC<SceneProps> = ({ scene, brand, durationInFrames }) => {
  const perItem = scene.items.length ? Math.max(13, Math.floor((durationInFrames - 14) / scene.items.length)) : 18;
  return (
    <>
      <Particles brand={brand} mode="stream" count={44} />
      <Center>
        {scene.title ? <FadeUp delay={2}><div style={{ fontSize: 26, letterSpacing: 3, textTransform: "uppercase", color: brand.colors.accent, fontWeight: 700, marginBottom: 30 }}>{scene.title}</div></FadeUp> : null}
        <Glow color={brand.colors.accent} intensity={0.7}>
          <FlashText items={scene.items} perItem={perItem} delay={10} style={{ fontFamily: font(brand.fonts.heading), fontWeight: 800, fontSize: 100, color: brand.colors.surface, letterSpacing: -2 }} />
        </Glow>
      </Center>
    </>
  );
};

const Core: React.FC<SceneProps> = ({ scene, brand }) => (
  <>
    <Particles brand={brand} mode="converge" count={40} />
    <TechCore brand={brand} delay={4} />
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 140 }}>
      {scene.title ? <Glow color={brand.colors.accent}><AnimatedText text={scene.title} style={headStyle(scene)} delay={20} fontFamily={font(brand.fonts.heading)} color={brand.colors.surface} accent={brand.colors.accent} size={92} /></Glow> : null}
    </AbsoluteFill>
    <LightSweep delay={14} />
  </>
);

const VizLabel: React.FC<{ scene: Scene; brand: BrandKit; delay?: number }> = ({ scene, brand, delay = 20 }) => {
  if (!scene.title && !scene.subtitle) return null;
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "flex-end", paddingBottom: 130 }}>
      {scene.subtitle ? <FadeUp delay={delay - 6}><div style={{ fontSize: 24, letterSpacing: 4, textTransform: "uppercase", color: brand.colors.accent, fontWeight: 700, marginBottom: 12 }}>{scene.subtitle}</div></FadeUp> : null}
      <Glow color={brand.colors.accent}><AnimatedText text={scene.title} style={headStyle(scene)} delay={delay} fontFamily={font(brand.fonts.heading)} color={brand.colors.surface} accent={brand.colors.accent} size={84} /></Glow>
    </AbsoluteFill>
  );
};

const Device: React.FC<SceneProps> = ({ scene, brand }) => (
  <>
    <Particles brand={brand} mode="drift" count={26} />
    <DeviceMock brand={brand} delay={4} />
    <VizLabel scene={scene} brand={brand} delay={44} />
    <Flash delay={42} duration={14} peak={0.7} />
  </>
);
const Network: React.FC<SceneProps> = ({ scene, brand }) => (
  <>
    <NetworkViz brand={brand} delay={2} />
    <Particles brand={brand} mode="drift" count={20} />
    <VizLabel scene={scene} brand={brand} delay={18} />
    <LightSweep delay={14} />
  </>
);
const DataViz: React.FC<SceneProps> = ({ scene, brand }) => (
  <>
    <Particles brand={brand} mode="converge" count={30} />
    <DataOrbit brand={brand} delay={4} />
    <VizLabel scene={scene} brand={brand} delay={20} />
    <LightSweep delay={24} />
  </>
);

const CTA: React.FC<SceneProps> = ({ scene, brand }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const heading = font(brand.fonts.heading);
  const pop = spring({ frame: frame - 12, fps, config: { damping: 11, stiffness: 130 } });
  return (
    <>
      <Particles brand={brand} mode="converge" count={56} />
      <Shockwave color={brand.colors.accent} delay={12} rings={3} />
      <Center>
        <Glow color={brand.colors.accent}>
          {brand.logoUrl ? (
            <div style={{ transform: `scale(${pop})` }}><Img src={brand.logoUrl} style={{ height: 150, objectFit: "contain" }} /></div>
          ) : (
            <AnimatedText text={(scene.title || scene.cta || brand.name) + "."} style={headStyle(scene)} delay={10} fontFamily={heading} color={brand.colors.surface} accent={brand.colors.accent} size={100} />
          )}
        </Glow>
        {scene.cta && (scene.title || brand.logoUrl) ? <FadeUp delay={24} style={{ marginTop: 30 }}><div style={{ fontFamily: heading, fontWeight: 700, fontSize: 40, color: brand.colors.surface }}>{scene.cta}</div></FadeUp> : null}
        {scene.url ? <FadeUp delay={28} style={{ marginTop: 16 }}><div style={{ fontSize: 28, letterSpacing: 2, color: brand.colors.accent, fontWeight: 600 }}>{scene.url}</div></FadeUp> : null}
      </Center>
      <Flash delay={12} />
    </>
  );
};

const SCENE_COMPONENTS: Record<Scene["type"], React.FC<SceneProps>> = {
  hook: Hook, statement: Statement, reveal: Reveal, flashFeatures: FlashFeatures,
  core: Core, device: Device, network: Network, dataviz: DataViz, cta: CTA,
};

const ImageBackdrop: React.FC<{ src: string; brand: BrandKit }> = ({ src, brand }) => {
  const frame = useCurrentFrame();
  const scale = interpolate(frame, [0, 120], [1.06, 1.18]);
  const drift = interpolate(frame, [0, 120], [0, -14]);
  const base = brand.colors.primary;
  return (
    <AbsoluteFill>
      <Img src={src} style={{ width: "100%", height: "100%", objectFit: "cover", transform: `scale(${scale}) translateY(${drift}px)` }} />
      <AbsoluteFill style={{ background: `linear-gradient(180deg, ${base}bb 0%, ${base}55 45%, ${base}dd 100%)` }} />
    </AbsoluteFill>
  );
};

export const SceneView: React.FC<SceneProps> = ({ scene, brand, durationInFrames }) => {
  const Cmp = SCENE_COMPONENTS[scene.type] ?? Hook;
  return (
    <AbsoluteFill style={{ fontFamily: font(brand.fonts.body) }}>
      {scene.bgImageUrl ? <ImageBackdrop src={scene.bgImageUrl} brand={brand} /> : <BackgroundFX brand={brand} style={scene.bgStyle ?? DEF_BG[scene.type]} tone="dark" />}
      <Cmp scene={scene} brand={brand} durationInFrames={durationInFrames} />
    </AbsoluteFill>
  );
};

export { brandKitSchema };
