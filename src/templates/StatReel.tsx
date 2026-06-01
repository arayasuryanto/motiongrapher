import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { z } from "zod";
import { brandKitSchema, DEFAULT_BRAND, radius } from "../brand/brandKit";
import { font } from "../brand/fonts";
import { Background } from "../components/Background";
import { BrandLogo } from "../components/BrandLogo";
import { CountUp, FadeUp, KineticWords, WipeBar } from "../components/primitives";

export const statReelSchema = z.object({
  brand: brandKitSchema,
  title: z.string(),
  stats: z
    .array(
      z.object({
        value: z.number(),
        prefix: z.string().default(""),
        suffix: z.string().default(""),
        decimals: z.number().default(0),
        label: z.string(),
      }),
    )
    .min(1)
    .max(4),
  outro: z.string().default(""),
  backgroundMode: z.enum(["solid", "gradient", "image"]).default("gradient"),
  backgroundImageUrl: z.string().nullable().default(null),
});

export type StatReelProps = z.infer<typeof statReelSchema>;

export const statReelDefaults: StatReelProps = {
  brand: DEFAULT_BRAND,
  title: "Hasil yang bicara sendiri",
  stats: [
    { value: 12400, prefix: "", suffix: "+", decimals: 0, label: "Pesanan diproses" },
    { value: 98, prefix: "", suffix: "%", decimals: 0, label: "Pelanggan puas" },
    { value: 3.2, prefix: "", suffix: "x", decimals: 1, label: "Pertumbuhan omzet" },
  ],
  outro: "Mulai hari ini.",
  backgroundMode: "gradient",
  backgroundImageUrl: null,
};

/** Frame budget for this template given N stats. */
export const statReelDuration = (p: StatReelProps): number =>
  Math.round(48 + p.stats.length * 36 + (p.outro ? 36 : 0));

export const StatReel: React.FC<StatReelProps> = (props) => {
  const { brand, title, stats, outro, backgroundMode, backgroundImageUrl } = props;
  const heading = font(brand.fonts.heading);
  const body = font(brand.fonts.body);
  const start = 18;
  const per = 36;

  return (
    <AbsoluteFill style={{ fontFamily: body }}>
      <Background brand={brand} mode={backgroundMode} tone="dark" imageUrl={backgroundImageUrl} />
      <BrandLogo brand={brand} />
      <AbsoluteFill style={{ padding: 110, justifyContent: "center" }}>
        <FadeUp delay={4}>
          <div
            style={{
              fontFamily: heading,
              fontSize: 62,
              fontWeight: 700,
              color: brand.colors.surface,
              lineHeight: 1.05,
              maxWidth: 900,
            }}
          >
            <KineticWords text={title} delay={4} />
          </div>
          <div style={{ marginTop: 22 }}>
            <WipeBar color={brand.colors.accent} delay={16} width={160} height={8} />
          </div>
        </FadeUp>

        <div style={{ display: "flex", gap: 28, marginTop: 70, flexWrap: "wrap" }}>
          {stats.map((s, i) => {
            const d = start + 26 + i * per;
            return (
              <Sequence key={i} from={d - 6} layout="none">
                <FadeUp delay={0} distance={26}>
                  <div
                    style={{
                      background: `${brand.colors.surface}10`,
                      border: `1px solid ${brand.colors.accent}40`,
                      borderRadius: radius(brand, "md"),
                      padding: "30px 34px",
                      minWidth: 240,
                      backdropFilter: "blur(2px)",
                    }}
                  >
                    <div
                      style={{
                        fontFamily: heading,
                        fontSize: 78,
                        fontWeight: 800,
                        color: brand.colors.accent,
                        lineHeight: 1,
                        letterSpacing: -1,
                      }}
                    >
                      <CountUp
                        to={s.value}
                        prefix={s.prefix}
                        suffix={s.suffix}
                        decimals={s.decimals}
                        delay={4}
                        duration={28}
                      />
                    </div>
                    <div
                      style={{
                        marginTop: 12,
                        fontSize: 24,
                        color: brand.colors.surface,
                        opacity: 0.82,
                      }}
                    >
                      {s.label}
                    </div>
                  </div>
                </FadeUp>
              </Sequence>
            );
          })}
        </div>

        {outro ? (
          <Sequence from={start + 26 + stats.length * per} layout="none">
            <FadeUp delay={0}>
              <div
                style={{
                  marginTop: 56,
                  fontFamily: heading,
                  fontSize: 40,
                  fontWeight: 600,
                  color: brand.colors.surface,
                }}
              >
                {outro}
              </div>
            </FadeUp>
          </Sequence>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
