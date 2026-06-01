import React from "react";
import { AbsoluteFill, Sequence } from "remotion";
import { z } from "zod";
import { brandKitSchema, DEFAULT_BRAND, radius } from "../brand/brandKit";
import { font } from "../brand/fonts";
import { Background } from "../components/Background";
import { BrandLogo } from "../components/BrandLogo";
import { FadeUp, KineticWords, PopIn, WipeBar } from "../components/primitives";

export const productPromoSchema = z.object({
  brand: brandKitSchema,
  headline: z.string(),
  productName: z.string(),
  price: z.string().default(""),
  oldPrice: z.string().default(""),
  bullets: z.array(z.string()).max(4).default([]),
  cta: z.string().default(""),
  backgroundMode: z.enum(["solid", "gradient", "image"]).default("gradient"),
  backgroundImageUrl: z.string().nullable().default(null),
});

export type ProductPromoProps = z.infer<typeof productPromoSchema>;

export const productPromoDefaults: ProductPromoProps = {
  brand: DEFAULT_BRAND,
  headline: "Promo Spesial Minggu Ini",
  productName: "Paket Kopi Susu Botolan",
  price: "Rp 25.000",
  oldPrice: "Rp 38.000",
  bullets: ["Gratis ongkir min. 3 botol", "Fresh tiap pagi", "Tanpa pengawet"],
  cta: "Pesan via WhatsApp",
  backgroundMode: "gradient",
  backgroundImageUrl: null,
};

export const productPromoDuration = (p: ProductPromoProps): number =>
  Math.round(60 + p.bullets.length * 14 + 40);

export const ProductPromo: React.FC<ProductPromoProps> = (props) => {
  const { brand, headline, productName, price, oldPrice, bullets, cta, backgroundMode, backgroundImageUrl } = props;
  const heading = font(brand.fonts.heading);
  const body = font(brand.fonts.body);

  return (
    <AbsoluteFill style={{ fontFamily: body }}>
      <Background brand={brand} mode={backgroundMode} tone="dark" imageUrl={backgroundImageUrl} />
      <BrandLogo brand={brand} />
      <AbsoluteFill style={{ padding: 110, justifyContent: "center" }}>
        <FadeUp delay={2}>
          <div
            style={{
              display: "inline-block",
              alignSelf: "flex-start",
              background: brand.colors.accent,
              color: brand.colors.primary,
              fontWeight: 700,
              fontSize: 24,
              padding: "10px 22px",
              borderRadius: radius(brand, "sm"),
              letterSpacing: 1,
            }}
          >
            {headline}
          </div>
        </FadeUp>

        <div
          style={{
            fontFamily: heading,
            fontSize: 80,
            fontWeight: 800,
            color: brand.colors.surface,
            lineHeight: 1.04,
            letterSpacing: -2,
            marginTop: 30,
            maxWidth: 1100,
          }}
        >
          <KineticWords text={productName} delay={12} stagger={3} />
        </div>

        {price ? (
          <Sequence from={30} layout="none">
            <PopIn delay={2}>
              <div style={{ display: "flex", alignItems: "baseline", gap: 22, marginTop: 34 }}>
                <span style={{ fontFamily: heading, fontSize: 88, fontWeight: 800, color: brand.colors.accent }}>
                  {price}
                </span>
                {oldPrice ? (
                  <span
                    style={{
                      fontSize: 40,
                      color: brand.colors.surface,
                      opacity: 0.5,
                      textDecoration: "line-through",
                    }}
                  >
                    {oldPrice}
                  </span>
                ) : null}
              </div>
            </PopIn>
          </Sequence>
        ) : null}

        <div style={{ marginTop: 30, display: "flex", flexDirection: "column", gap: 14 }}>
          {bullets.map((b, i) => (
            <Sequence key={i} from={44 + i * 12} layout="none">
              <FadeUp delay={0} distance={20}>
                <div style={{ display: "flex", alignItems: "center", gap: 16, fontSize: 30, color: brand.colors.surface }}>
                  <span
                    style={{
                      width: 30,
                      height: 30,
                      borderRadius: brand.corner === "sharp" ? 0 : 999,
                      background: brand.colors.accent,
                      color: brand.colors.primary,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                      fontSize: 18,
                      fontWeight: 800,
                      flexShrink: 0,
                    }}
                  >
                    ✓
                  </span>
                  {b}
                </div>
              </FadeUp>
            </Sequence>
          ))}
        </div>

        {cta ? (
          <Sequence from={50 + bullets.length * 12} layout="none">
            <FadeUp delay={0}>
              <div style={{ marginTop: 44 }}>
                <WipeBar color={brand.colors.accent} width={140} height={6} />
                <div
                  style={{
                    marginTop: 20,
                    display: "inline-block",
                    fontFamily: heading,
                    fontSize: 38,
                    fontWeight: 700,
                    color: brand.colors.surface,
                  }}
                >
                  {cta} →
                </div>
              </div>
            </FadeUp>
          </Sequence>
        ) : null}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};
