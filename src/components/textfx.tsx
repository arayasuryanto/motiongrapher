import React from "react";
import { interpolate, spring, useCurrentFrame, useVideoConfig, Easing } from "remotion";

/**
 * Animated-text reference library. Each "style" reimplements a well-known motion
 * technique (GSAP SplitText / ScrambleText, Framer Motion stagger, mask reveals,
 * etc.) as a deterministic, frame-based Remotion component. The director picks a
 * style per scene to match the brief's tone.
 */
export const TEXT_STYLES = [
  "chars-rise",
  "chars-blur",
  "word-rise",
  "line-mask",
  "typewriter",
  "scramble",
  "elastic",
  "flip3d",
  "wave",
  "fade-zoom",
] as const;
export type TextStyle = (typeof TEXT_STYLES)[number];

const EASE = Easing.bezier(0.16, 1, 0.3, 1);
const rand = (i: number, s: number) => {
  const x = Math.sin(i * 12.9898 + s * 78.233) * 43758.5453;
  return x - Math.floor(x);
};
const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&@$";

type Props = {
  text: string;
  style?: TextStyle;
  delay?: number;
  fontFamily?: string;
  color?: string;
  accent?: string;
  size?: number;
  weight?: number;
  align?: "left" | "center";
  maxWidth?: number;
  style2?: React.CSSProperties;
};

/** Split into words (each non-wrapping) of chars, preserving wrap at spaces. */
const splitWords = (text: string) => text.split(" ");

export const AnimatedText: React.FC<Props> = ({
  text,
  style = "chars-rise",
  delay = 0,
  fontFamily,
  color = "#fff",
  accent,
  size = 80,
  weight = 800,
  align = "center",
  maxWidth = 1200,
  style2,
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame - delay;

  const base: React.CSSProperties = {
    fontFamily,
    fontSize: size,
    fontWeight: weight,
    color,
    lineHeight: 1.06,
    letterSpacing: -1,
    maxWidth,
    textAlign: align,
    ...style2,
  };

  // ---- whole-block techniques ----
  if (style === "elastic") {
    const s = spring({ frame: t, fps, config: { damping: 8, stiffness: 170, mass: 0.7 } });
    return <div style={{ ...base, transform: `scale(${interpolate(s, [0, 1], [0.5, 1])})`, opacity: Math.min(1, s * 2) }}>{text}</div>;
  }
  if (style === "fade-zoom") {
    const scale = interpolate(t, [0, 22], [1.5, 1], { extrapolateRight: "clamp", easing: EASE });
    const op = interpolate(t, [0, 10], [0, 1], { extrapolateRight: "clamp" });
    return <div style={{ ...base, transform: `scale(${scale})`, opacity: op }}>{text}</div>;
  }
  if (style === "typewriter") {
    const total = text.length;
    const shown = Math.max(0, Math.min(total, Math.floor(t / 1.6)));
    const blink = Math.floor(t / 8) % 2 === 0;
    return (
      <div style={base}>
        {text.slice(0, shown)}
        <span style={{ opacity: shown < total || blink ? 1 : 0, color: accent ?? color }}>▌</span>
      </div>
    );
  }
  if (style === "line-mask") {
    // whole line slides up from behind a clip mask
    const p = interpolate(t, [0, 18], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
    return (
      <div style={{ overflow: "hidden", maxWidth, margin: align === "center" ? "0 auto" : undefined }}>
        <div style={{ ...base, maxWidth: undefined, transform: `translateY(${(1 - p) * 100}%)` }}>{text}</div>
      </div>
    );
  }

  // ---- per-character / per-word techniques ----
  const words = splitWords(text);
  let charIdx = 0;

  const renderChar = (ch: string, gi: number) => {
    const cd = gi * (style === "scramble" ? 1.2 : 2.2);
    const cp = interpolate(t - cd, [0, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
    let inner: React.ReactNode = ch;
    const cs: React.CSSProperties = { display: "inline-block", whiteSpace: "pre" };

    switch (style) {
      case "chars-rise":
        cs.opacity = cp;
        cs.transform = `translateY(${(1 - cp) * 60}px)`;
        break;
      case "chars-blur":
        cs.opacity = cp;
        cs.filter = `blur(${(1 - cp) * 12}px)`;
        cs.transform = `translateY(${(1 - cp) * 20}px)`;
        break;
      case "flip3d":
        cs.opacity = cp;
        cs.transform = `perspective(500px) rotateX(${(1 - cp) * -90}deg)`;
        cs.transformOrigin = "bottom";
        break;
      case "wave": {
        const appear = interpolate(t - gi * 1.6, [0, 10], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        const floatY = Math.sin(t / 7 + gi * 0.5) * 6 * appear;
        cs.opacity = appear;
        cs.transform = `translateY(${(1 - appear) * 40 + floatY}px)`;
        break;
      }
      case "scramble": {
        const revealed = t - cd > 10;
        cs.opacity = interpolate(t - gi * 0.6, [0, 6], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
        if (!revealed && ch !== " ") {
          inner = GLYPHS[Math.floor(rand(gi, Math.floor(t / 2)) * GLYPHS.length)];
          cs.color = accent ?? color;
        }
        break;
      }
      default:
        cs.opacity = cp;
        cs.transform = `translateY(${(1 - cp) * 60}px)`;
    }
    return (
      <span key={gi} style={cs}>
        {inner}
      </span>
    );
  };

  if (style === "word-rise") {
    return (
      <div style={{ ...base, display: "flex", flexWrap: "wrap", gap: "0 0.28em", justifyContent: align === "center" ? "center" : "flex-start" }}>
        {words.map((w, wi) => {
          const wp = interpolate(t - wi * 3, [0, 14], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EASE });
          return (
            <span key={wi} style={{ display: "inline-block", overflow: "hidden" }}>
              <span style={{ display: "inline-block", transform: `translateY(${(1 - wp) * 110}%)` }}>{w}</span>
            </span>
          );
        })}
      </div>
    );
  }

  return (
    <div style={{ ...base, display: "flex", flexWrap: "wrap", gap: "0 0.28em", justifyContent: align === "center" ? "center" : "flex-start" }}>
      {words.map((w, wi) => (
        <span key={wi} style={{ display: "inline-block", whiteSpace: "nowrap" }}>
          {w.split("").map((ch) => renderChar(ch, charIdx++))}
        </span>
      ))}
    </div>
  );
};
