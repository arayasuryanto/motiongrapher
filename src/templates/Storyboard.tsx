import React from "react";
import { AbsoluteFill } from "remotion";
import { TransitionSeries, linearTiming, springTiming } from "@remotion/transitions";
import { fade } from "@remotion/transitions/fade";
import { slide } from "@remotion/transitions/slide";
import { clockWipe } from "@remotion/transitions/clock-wipe";
import { z } from "zod";
import { brandKitSchema, DEFAULT_BRAND } from "../brand/brandKit";
import { sceneSchema, SceneView } from "../scenes/scenes";

export const FPS = 30;
const TRANSITION_FRAMES = 16;

export const storyboardSchema = z.object({
  brand: brandKitSchema,
  scenes: z.array(sceneSchema).min(1).max(8),
  /** If set, scenes are scaled proportionally to fill this total (the user's
   *  duration control). Null = use each scene's own beat timing. */
  totalSeconds: z.number().nullable().default(null),
});
export type StoryboardProps = z.infer<typeof storyboardSchema>;

export const storyboardDefaults: StoryboardProps = {
  brand: DEFAULT_BRAND,
  scenes: [
    { type: "hook", seconds: 3, title: "Kelola Apotek Masih Manual?", subtitle: "", items: [], cta: "", url: "" },
    { type: "reveal", seconds: 3, title: "Pharmacy Management System", subtitle: "Telah Hadir", items: [], cta: "", url: "" },
    { type: "flashFeatures", seconds: 2.4, title: "Semua otomatis", subtitle: "", items: ["Automasi Stok.", "Integrasi Kasir.", "Laporan Real-time."], cta: "", url: "" },
    { type: "cta", seconds: 2.2, title: "", subtitle: "", items: [], cta: "Upgrade Bisnis Anda.", url: "digital360.id/pharmacy" },
  ],
  totalSeconds: null,
};

/**
 * Per-scene frame budget. When totalSeconds is set, scenes are scaled
 * proportionally to their beat weight so the WHOLE clip lands on the target
 * (we add back the transition overlap so the final visible length matches).
 */
export const sceneFrameList = (p: StoryboardProps): number[] => {
  const raw = p.scenes.map((s) => Math.max(30, s.seconds * FPS));
  if (!p.totalSeconds) return raw.map((f) => Math.round(f));
  const overlap = Math.max(0, p.scenes.length - 1) * TRANSITION_FRAMES;
  const targetSum = p.totalSeconds * FPS + overlap; // so total - overlap = target
  const rawSum = raw.reduce((a, b) => a + b, 0);
  const scale = targetSum / rawSum;
  return raw.map((f) => Math.max(30, Math.round(f * scale)));
};

/** Total timeline = sum of scenes minus the overlap consumed by transitions. */
export const storyboardDuration = (p: StoryboardProps): number => {
  const sum = sceneFrameList(p).reduce((a, b) => a + b, 0);
  const overlap = Math.max(0, p.scenes.length - 1) * TRANSITION_FRAMES;
  return Math.max(30, sum - overlap);
};

/**
 * Custom "camera plunge" zoom presentation — the entering scene rushes in from
 * depth (scale + blur settle) while the exiting one pulls past the viewer.
 * Gives the high-end, kinetic cut the cinematic briefs ask for.
 */
const ZoomThrough: React.FC<{
  children: React.ReactNode;
  presentationProgress: number;
  presentationDirection: "entering" | "exiting";
}> = ({ children, presentationProgress: p, presentationDirection: dir }) => {
  const scale = dir === "entering" ? 1.6 - p * 0.6 : 1 + p * 0.8;
  const opacity = dir === "entering" ? Math.min(1, p * 2) : Math.max(0, 1 - p * 2);
  const blur = dir === "entering" ? (1 - p) * 14 : p * 10;
  return (
    <AbsoluteFill style={{ transform: `scale(${scale})`, opacity, filter: `blur(${blur}px)` }}>
      {children}
    </AbsoluteFill>
  );
};
const zoomThrough = () => ({ component: ZoomThrough, props: {} });

// Varied, premium presentations. zoomThrough is the signature move; the others
// keep cuts from feeling mechanical.
const presentationFor = (i: number, w: number, h: number) => {
  switch (i % 4) {
    case 0:
      return zoomThrough();
    case 1:
      return slide({ direction: "from-right" });
    case 2:
      return clockWipe({ width: w, height: h });
    default:
      return fade();
  }
};

// zoomThrough feels best with a springy ease; others with linear.
const timingFor = (i: number) =>
  i % 4 === 0
    ? springTiming({ config: { damping: 26 }, durationInFrames: TRANSITION_FRAMES, durationRestThreshold: 0.001 })
    : linearTiming({ durationInFrames: TRANSITION_FRAMES });

export const Storyboard: React.FC<StoryboardProps> = (props) => {
  const { brand, scenes } = props;
  const frames = sceneFrameList(props);
  // Square preview registers at 1080²; render overrides w/h. clockWipe just
  // needs a sensible radius, so a fixed reference is fine.
  const W = 1920;
  const H = 1080;
  return (
    <AbsoluteFill style={{ background: brand.colors.primary }}>
      <TransitionSeries>
        {scenes.flatMap((scene, i) => {
          const seq = (
            <TransitionSeries.Sequence key={`s${i}`} durationInFrames={frames[i]}>
              <SceneView scene={scene} brand={brand} durationInFrames={frames[i]} />
            </TransitionSeries.Sequence>
          );
          if (i === scenes.length - 1) return [seq];
          return [
            seq,
            <TransitionSeries.Transition
              key={`t${i}`}
              presentation={presentationFor(i, W, H)}
              timing={timingFor(i)}
            />,
          ];
        })}
      </TransitionSeries>
    </AbsoluteFill>
  );
};
