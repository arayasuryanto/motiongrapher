import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { z } from "zod";
import { brandKitSchema, DEFAULT_BRAND } from "../brand/brandKit";
import { font } from "../brand/fonts";
import { Background } from "../components/Background";
import { BrandLogo } from "../components/BrandLogo";
import { FadeUp, KineticWords, WipeBar } from "../components/primitives";

export const kineticQuoteSchema = z.object({
  brand: brandKitSchema,
  quote: z.string(),
  attribution: z.string().default(""),
  kicker: z.string().default(""),
  backgroundMode: z.enum(["solid", "gradient", "image"]).default("solid"),
  backgroundImageUrl: z.string().nullable().default(null),
});

export type KineticQuoteProps = z.infer<typeof kineticQuoteSchema>;

export const kineticQuoteDefaults: KineticQuoteProps = {
  brand: DEFAULT_BRAND,
  quote: "Bikin video brand sekelas agency, tanpa tim agency.",
  attribution: "MotionGrapher",
  kicker: "Untuk bisnis yang bergerak cepat",
  backgroundMode: "solid",
  backgroundImageUrl: null,
};

export const kineticQuoteDuration = (p: KineticQuoteProps): number => {
  const words = p.quote.split(" ").length;
  return Math.round(40 + words * 4 + 40);
};

export const KineticQuote: React.FC<KineticQuoteProps> = (props) => {
  const { brand, quote, attribution, kicker, backgroundMode, backgroundImageUrl } = props;
  const frame = useCurrentFrame();
  const heading = font(brand.fonts.heading);
  const body = font(brand.fonts.body);
  const words = quote.split(" ").length;
  const attrDelay = 18 + words * 4 + 6;

  // Subtle parallax drift on the whole block for life.
  const drift = interpolate(frame, [0, 200], [0, -18]);

  return (
    <AbsoluteFill style={{ fontFamily: body }}>
      <Background brand={brand} mode={backgroundMode} tone="dark" imageUrl={backgroundImageUrl} />
      <BrandLogo brand={brand} />
      <AbsoluteFill
        style={{
          padding: 130,
          justifyContent: "center",
          transform: `translateY(${drift}px)`,
        }}
      >
        {kicker ? (
          <FadeUp delay={2}>
            <div
              style={{
                fontSize: 26,
                letterSpacing: 4,
                textTransform: "uppercase",
                color: brand.colors.accent,
                fontWeight: 600,
                marginBottom: 34,
              }}
            >
              {kicker}
            </div>
          </FadeUp>
        ) : null}

        <div
          style={{
            fontFamily: heading,
            fontSize: 84,
            fontWeight: 800,
            lineHeight: 1.08,
            color: brand.colors.surface,
            maxWidth: 1280,
            letterSpacing: -1.5,
          }}
        >
          <KineticWords text={quote} delay={18} stagger={4} />
        </div>

        <div style={{ marginTop: 40 }}>
          <WipeBar color={brand.colors.accent} delay={attrDelay - 8} width={120} height={8} />
        </div>

        {attribution ? (
          <FadeUp delay={attrDelay}>
            <div
              style={{
                marginTop: 26,
                fontSize: 30,
                color: brand.colors.surface,
                opacity: 0.7,
              }}
            >
              — {attribution}
            </div>
          </FadeUp>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
