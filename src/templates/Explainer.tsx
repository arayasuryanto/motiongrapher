import React from "react";
import { AbsoluteFill, Sequence, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { brandKitSchema, DEFAULT_BRAND, radius } from "../brand/brandKit";
import { font } from "../brand/fonts";
import { Background } from "../components/Background";
import { BrandLogo } from "../components/BrandLogo";
import { FadeUp, KineticWords, WipeBar } from "../components/primitives";

export const explainerSchema = z.object({
  brand: brandKitSchema,
  title: z.string(),
  steps: z
    .array(z.object({ heading: z.string(), detail: z.string().default("") }))
    .min(2)
    .max(4),
  outro: z.string().default(""),
  backgroundMode: z.enum(["solid", "gradient", "image"]).default("gradient"),
  backgroundImageUrl: z.string().nullable().default(null),
});

export type ExplainerProps = z.infer<typeof explainerSchema>;

export const explainerDefaults: ExplainerProps = {
  brand: DEFAULT_BRAND,
  title: "Cara kerjanya, 3 langkah",
  steps: [
    { heading: "Tulis brief", detail: "Ceritakan promo atau pesanmu dalam 1 kalimat." },
    { heading: "AI menyusun", detail: "Claude pilih template, tulis copy, pakai brand-mu." },
    { heading: "Render & posting", detail: "Video brand siap dalam hitungan detik." },
  ],
  outro: "Sesederhana itu.",
  backgroundMode: "gradient",
  backgroundImageUrl: null,
};

const STEP_FRAMES = 46;

export const explainerDuration = (p: ExplainerProps): number =>
  Math.round(30 + p.steps.length * STEP_FRAMES + (p.outro ? 36 : 0));

export const Explainer: React.FC<ExplainerProps> = (props) => {
  const { brand, title, steps, outro, backgroundMode, backgroundImageUrl } = props;
  const frame = useCurrentFrame();
  const heading = font(brand.fonts.heading);
  const body = font(brand.fonts.body);
  const stepsStart = 26;

  return (
    <AbsoluteFill style={{ fontFamily: body }}>
      <Background brand={brand} mode={backgroundMode} tone="dark" imageUrl={backgroundImageUrl} />
      <BrandLogo brand={brand} />
      <AbsoluteFill style={{ padding: 110, justifyContent: "center" }}>
        <FadeUp delay={2}>
          <div
            style={{
              fontFamily: heading,
              fontSize: 58,
              fontWeight: 800,
              color: brand.colors.surface,
              letterSpacing: -1,
            }}
          >
            <KineticWords text={title} delay={2} />
          </div>
          <div style={{ marginTop: 20 }}>
            <WipeBar color={brand.colors.accent} delay={14} width={150} height={8} />
          </div>
        </FadeUp>

        <div style={{ marginTop: 64, display: "flex", flexDirection: "column", gap: 30 }}>
          {steps.map((s, i) => {
            const d = stepsStart + i * STEP_FRAMES;
            // Active step brightens; past steps dim slightly.
            const active = interpolate(
              frame,
              [d, d + 14, d + STEP_FRAMES, d + STEP_FRAMES + 14],
              [0, 1, 1, 0.55],
              { extrapolateLeft: "clamp", extrapolateRight: "clamp" },
            );
            return (
              <Sequence key={i} from={d} layout="none">
                <FadeUp delay={0} distance={28}>
                  <div style={{ display: "flex", gap: 26, alignItems: "flex-start", opacity: active }}>
                    <div
                      style={{
                        fontFamily: heading,
                        fontSize: 40,
                        fontWeight: 800,
                        color: brand.colors.primary,
                        background: brand.colors.accent,
                        width: 72,
                        height: 72,
                        borderRadius: radius(brand, "md"),
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      {i + 1}
                    </div>
                    <div>
                      <div style={{ fontFamily: heading, fontSize: 42, fontWeight: 700, color: brand.colors.surface }}>
                        {s.heading}
                      </div>
                      {s.detail ? (
                        <div style={{ fontSize: 28, color: brand.colors.surface, opacity: 0.72, marginTop: 8, maxWidth: 900 }}>
                          {s.detail}
                        </div>
                      ) : null}
                    </div>
                  </div>
                </FadeUp>
              </Sequence>
            );
          })}
        </div>

        {outro ? (
          <Sequence from={stepsStart + steps.length * STEP_FRAMES} layout="none">
            <FadeUp delay={0}>
              <div style={{ marginTop: 56, fontFamily: heading, fontSize: 44, fontWeight: 700, color: brand.colors.accent }}>
                {outro}
              </div>
            </FadeUp>
          </Sequence>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
