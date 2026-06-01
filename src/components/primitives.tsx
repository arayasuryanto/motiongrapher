import React from "react";
import {
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
  Easing,
} from "remotion";

/**
 * Shared animation primitives. Templates compose these so motion language
 * stays consistent across the whole product (the same "feel" every video).
 */

const EASE_OUT = Easing.bezier(0.16, 1, 0.3, 1);

/** Fade + rise in. delay/duration in frames. */
export const FadeUp: React.FC<{
  children: React.ReactNode;
  delay?: number;
  duration?: number;
  distance?: number;
  style?: React.CSSProperties;
}> = ({ children, delay = 0, duration = 18, distance = 40, style }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame - delay, [0, duration], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_OUT,
  });
  return (
    <div
      style={{
        opacity: p,
        transform: `translate3d(0, ${(1 - p) * distance}px, 0)`,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Springy pop-scale, good for logos and key numbers. */
export const PopIn: React.FC<{
  children: React.ReactNode;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ children, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({
    frame: frame - delay,
    fps,
    config: { damping: 12, stiffness: 120, mass: 0.8 },
  });
  return (
    <div
      style={{
        transform: `scale(${s})`,
        opacity: interpolate(s, [0, 0.4], [0, 1], { extrapolateRight: "clamp" }),
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Word-by-word reveal for kinetic typography. */
export const KineticWords: React.FC<{
  text: string;
  delay?: number;
  stagger?: number;
  style?: React.CSSProperties;
  wordStyle?: React.CSSProperties;
}> = ({ text, delay = 0, stagger = 3, style, wordStyle }) => {
  const frame = useCurrentFrame();
  const words = text.split(" ");
  return (
    <div style={{ display: "flex", flexWrap: "wrap", gap: "0 0.25em", ...style }}>
      {words.map((w, i) => {
        const d = delay + i * stagger;
        const p = interpolate(frame - d, [0, 14], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE_OUT,
        });
        return (
          <span
            key={i}
            style={{
              display: "inline-block",
              opacity: p,
              transform: `translate3d(0, ${(1 - p) * 50}px, 0)`,
              ...wordStyle,
            }}
          >
            {w}
          </span>
        );
      })}
    </div>
  );
};

/** Count a number up to its target value. */
export const CountUp: React.FC<{
  to: number;
  delay?: number;
  duration?: number;
  prefix?: string;
  suffix?: string;
  decimals?: number;
  style?: React.CSSProperties;
}> = ({ to, delay = 0, duration = 30, prefix = "", suffix = "", decimals = 0, style }) => {
  const frame = useCurrentFrame();
  const v = interpolate(frame - delay, [0, duration], [0, to], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_OUT,
  });
  return (
    <span style={style}>
      {prefix}
      {v.toLocaleString("en-US", {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals,
      })}
      {suffix}
    </span>
  );
};

/** Punchy scale-bounce entrance for hook headlines (overshoots then settles). */
export const ScaleBounce: React.FC<{
  children: React.ReactNode;
  delay?: number;
  style?: React.CSSProperties;
}> = ({ children, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const s = spring({ frame: frame - delay, fps, config: { damping: 9, stiffness: 180, mass: 0.7 } });
  return (
    <div
      style={{
        transform: `scale(${interpolate(s, [0, 1], [0.6, 1])})`,
        opacity: interpolate(s, [0, 0.35], [0, 1], { extrapolateRight: "clamp" }),
        ...style,
      }}
    >
      {children}
    </div>
  );
};

/** Rapid flashing text — cycles items, one at a time, with a quick punch. */
export const FlashText: React.FC<{
  items: string[];
  perItem?: number; // frames each item is shown
  delay?: number;
  style?: React.CSSProperties;
}> = ({ items, perItem = 18, delay = 0, style }) => {
  const frame = useCurrentFrame();
  const t = frame - delay;
  if (t < 0 || items.length === 0) return null;
  const idx = Math.min(items.length - 1, Math.floor(t / perItem));
  const local = t - idx * perItem;
  // punch: scale up fast, hold, settle
  const punch = interpolate(local, [0, 4, perItem - 3, perItem], [0.7, 1.06, 1, 0.96], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const op = interpolate(local, [0, 3, perItem - 3, perItem], [0, 1, 1, 0.3], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div style={{ transform: `scale(${punch})`, opacity: op, ...style }}>{items[idx]}</div>
  );
};

/** A wipe bar that draws in horizontally — accent underline / divider. */
export const WipeBar: React.FC<{
  color: string;
  delay?: number;
  height?: number;
  width?: number | string;
}> = ({ color, delay = 0, height = 6, width = 120 }) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame - delay, [0, 16], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE_OUT,
  });
  return (
    <div
      style={{
        height,
        width,
        background: color,
        transform: `scaleX(${p})`,
        transformOrigin: "left center",
      }}
    />
  );
};
