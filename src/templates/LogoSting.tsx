import React from "react";
import { AbsoluteFill, Img, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import { z } from "zod";
import { brandKitSchema, DEFAULT_BRAND } from "../brand/brandKit";
import { font } from "../brand/fonts";
import { Background } from "../components/Background";
import { FadeUp, PopIn, WipeBar } from "../components/primitives";

export const logoStingSchema = z.object({
  brand: brandKitSchema,
  tagline: z.string().default(""),
  url: z.string().default(""),
  backgroundMode: z.enum(["solid", "gradient", "image"]).default("gradient"),
  backgroundImageUrl: z.string().nullable().default(null),
});

export type LogoStingProps = z.infer<typeof logoStingSchema>;

export const logoStingDefaults: LogoStingProps = {
  brand: DEFAULT_BRAND,
  tagline: "Video gerak untuk brand yang bergerak.",
  url: "motiongrapher.app",
  backgroundMode: "gradient",
  backgroundImageUrl: null,
};

export const logoStingDuration = (): number => 110;

export const LogoSting: React.FC<LogoStingProps> = (props) => {
  const { brand, tagline, url, backgroundMode, backgroundImageUrl } = props;
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const heading = font(brand.fonts.heading);
  const body = font(brand.fonts.body);

  // Reveal mask: two accent bars sweep apart to expose the logo.
  const open = spring({ frame: frame - 6, fps, config: { damping: 14, stiffness: 90 } });
  const barShift = interpolate(open, [0, 1], [0, 460]);
  const barOpacity = interpolate(frame, [22, 34], [1, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ fontFamily: body, alignItems: "center", justifyContent: "center" }}>
      <Background brand={brand} mode={backgroundMode} tone="dark" imageUrl={backgroundImageUrl} />

      <div style={{ position: "relative", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <PopIn delay={8}>
          {brand.logoUrl ? (
            <Img src={brand.logoUrl} style={{ height: 200, objectFit: "contain" }} />
          ) : (
            <div
              style={{
                fontFamily: heading,
                fontSize: 110,
                fontWeight: 800,
                color: brand.colors.surface,
                letterSpacing: -3,
              }}
            >
              {brand.name}
              <span style={{ color: brand.colors.accent }}>.</span>
            </div>
          )}
        </PopIn>

        {/* Sweep bars over the logo center, parting outward. */}
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: `translate(calc(-100% - ${barShift}px), -50%)`,
            width: 460,
            height: 90,
            background: brand.colors.accent,
            opacity: barOpacity,
          }}
        />
        <div
          style={{
            position: "absolute",
            top: "50%",
            left: "50%",
            transform: `translate(${barShift}px, -50%)`,
            width: 460,
            height: 90,
            background: brand.colors.accent,
            opacity: barOpacity,
          }}
        />
      </div>

      {tagline ? (
        <div style={{ marginTop: 40, display: "flex", flexDirection: "column", alignItems: "center" }}>
          <WipeBar color={brand.colors.accent} delay={36} width={90} height={6} />
          <FadeUp delay={42}>
            <div style={{ marginTop: 22, fontSize: 34, color: brand.colors.surface, opacity: 0.85 }}>
              {tagline}
            </div>
          </FadeUp>
        </div>
      ) : null}

      {url ? (
        <FadeUp delay={54} style={{ position: "absolute", bottom: 80 }}>
          <div style={{ fontSize: 26, letterSpacing: 2, color: brand.colors.accent, fontWeight: 600 }}>
            {url}
          </div>
        </FadeUp>
      ) : null}
    </AbsoluteFill>
  );
};
