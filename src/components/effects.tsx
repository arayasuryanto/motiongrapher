import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Easing } from "remotion";

const EASE = Easing.bezier(0.16, 1, 0.3, 1);

/** A diagonal light streak that sweeps across once — premium "sheen". */
export const LightSweep: React.FC<{ delay?: number; duration?: number; color?: string }> = ({
  delay = 0,
  duration = 26,
  color = "#ffffff",
}) => {
  const frame = useCurrentFrame();
  const p = interpolate(frame - delay, [0, duration], [-40, 140], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
    easing: EASE,
  });
  const op = interpolate(frame - delay, [0, 4, duration - 6, duration], [0, 0.5, 0.5, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <AbsoluteFill style={{ overflow: "hidden", pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: "-30%",
          left: `${p}%`,
          width: "26%",
          height: "160%",
          background: `linear-gradient(105deg, transparent, ${color}55, transparent)`,
          transform: "rotate(12deg)",
          opacity: op,
          filter: "blur(6px)",
        }}
      />
    </AbsoluteFill>
  );
};

/** One or more expanding shockwave rings. */
export const Shockwave: React.FC<{
  color: string;
  delay?: number;
  rings?: number;
  size?: number;
  duration?: number;
}> = ({ color, delay = 0, rings = 3, size = 280, duration = 40 }) => {
  const frame = useCurrentFrame();
  return (
    <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", pointerEvents: "none" }}>
      {Array.from({ length: rings }).map((_, i) => {
        const d = delay + i * 8;
        const t = interpolate(frame - d, [0, duration], [0, 1], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
          easing: EASE,
        });
        return (
          <div
            key={i}
            style={{
              position: "absolute",
              width: size,
              height: size,
              borderRadius: "50%",
              border: `3px solid ${color}`,
              transform: `scale(${0.2 + t * 3})`,
              opacity: (1 - t) * 0.75,
            }}
          />
        );
      })}
    </AbsoluteFill>
  );
};

/** A blinding white flash, peaks fast then fades — for impacts / cuts. */
export const Flash: React.FC<{ delay?: number; duration?: number; peak?: number }> = ({
  delay = 0,
  duration = 16,
  peak = 0.9,
}) => {
  const frame = useCurrentFrame();
  const o = interpolate(frame - delay, [0, 3, duration], [0, peak, 0], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return <AbsoluteFill style={{ background: "#fff", opacity: o, pointerEvents: "none" }} />;
};

/** Wrap content in a pulsing glow halo. */
export const Glow: React.FC<{ color: string; children: React.ReactNode; intensity?: number }> = ({
  color,
  children,
  intensity = 1,
}) => {
  const frame = useCurrentFrame();
  const pulse = 0.6 + Math.sin(frame / 12) * 0.4;
  return (
    <div style={{ filter: `drop-shadow(0 0 ${28 * pulse * intensity}px ${color})` }}>{children}</div>
  );
};
