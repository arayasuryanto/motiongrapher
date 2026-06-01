import React from "react";
import { AbsoluteFill, interpolate, spring, useCurrentFrame, useVideoConfig } from "remotion";
import type { BrandKit } from "../brand/brandKit";

/**
 * Floating phone that gets "launched": it hovers in, a cursor clicks an app
 * icon, then the screen expands outward in a burst of light. For app-launch /
 * "screen engulfs the frame" beats.
 */
export const DeviceMock: React.FC<{ brand: BrandKit; delay?: number }> = ({ brand, delay = 0 }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame - delay;
  const accent = brand.colors.accent;

  const enter = spring({ frame: t, fps, config: { damping: 16, stiffness: 70 } });
  const floatY = Math.sin(t / 30) * 10;
  const rotY = interpolate(enter, [0, 1], [30, -10]) + Math.sin(t / 50) * 4;

  // cursor approaches the centre icon, clicks at ~frame 34
  const CLICK = 34;
  const cursorP = interpolate(t, [6, CLICK], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const clickPulse = interpolate(t, [CLICK, CLICK + 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  // screen expansion after click
  const expand = interpolate(t, [CLICK + 4, CLICK + 26], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: (x) => x * x });

  const screenBurst = 0.5 + expand * 8; // grows to engulf

  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", perspective: 1400 }}>
      {/* the phone */}
      <div
        style={{
          opacity: interpolate(enter, [0, 0.3], [0, 1]) * (1 - expand),
          transform: `translateY(${floatY}px) rotateY(${rotY}deg) scale(${0.9 + enter * 0.1})`,
          width: 300,
          height: 620,
          borderRadius: 46,
          background: `linear-gradient(160deg, ${brand.colors.surface}22, ${accent}11)`,
          border: `2px solid ${accent}66`,
          boxShadow: `0 40px 120px -20px ${accent}88`,
          padding: 16,
          position: "relative",
        }}
      >
        <div style={{ width: "100%", height: "100%", borderRadius: 32, background: `${brand.colors.primary}cc`, overflow: "hidden", position: "relative", display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 14, padding: 22, alignContent: "start" }}>
          {Array.from({ length: 9 }).map((_, i) => (
            <div key={i} style={{ aspectRatio: "1", borderRadius: 16, background: i === 4 ? accent : `${brand.colors.surface}1a`, boxShadow: i === 4 ? `0 0 24px ${accent}` : "none" }} />
          ))}
          {/* click pulse ring on the centre icon */}
          <div style={{ position: "absolute", top: "38%", left: "50%", width: 60, height: 60, marginLeft: -30, borderRadius: "50%", border: `3px solid ${brand.colors.surface}`, transform: `scale(${1 + clickPulse * 2})`, opacity: (1 - clickPulse) * 0.8 }} />
        </div>
      </div>

      {/* cursor */}
      {t < CLICK + 14 && expand < 0.05 ? (
        <div
          style={{
            position: "absolute",
            top: `calc(58% - ${cursorP * 8}%)`,
            left: `calc(58% - ${cursorP * 8}%)`,
            width: 26,
            height: 26,
            borderRadius: "50% 50% 50% 0",
            background: brand.colors.surface,
            transform: "rotate(45deg)",
            boxShadow: `0 0 16px ${accent}`,
          }}
        />
      ) : null}

      {/* screen-expansion light burst */}
      {expand > 0 ? (
        <div
          style={{
            position: "absolute",
            width: 300,
            height: 300,
            borderRadius: "50%",
            background: `radial-gradient(circle, ${brand.colors.surface} 0%, ${accent} 35%, transparent 70%)`,
            transform: `scale(${screenBurst})`,
            opacity: interpolate(expand, [0, 0.6, 1], [0.9, 0.7, 0]),
          }}
        />
      ) : null}
    </AbsoluteFill>
  );
};
