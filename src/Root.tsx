import React from "react";
import { Composition } from "remotion";
import { TEMPLATES } from "./registry";

export const FPS = 30;

/** Format presets — every template can render at any of these. */
export const FORMATS = {
  square: { width: 1080, height: 1080 },
  story: { width: 1080, height: 1920 },
  landscape: { width: 1920, height: 1080 },
} as const;

/**
 * Remotion composition registry. We register every template once at the
 * "square" format for the Studio preview; the server overrides width/height/
 * durationInFrames per render request via the CLI / renderMedia props.
 */
export const RemotionRoot: React.FC = () => {
  return (
    <>
      {Object.values(TEMPLATES).map((t) => (
        <Composition
          key={t.id}
          id={t.id}
          component={t.component}
          schema={t.schema as never}
          defaultProps={t.defaults}
          fps={FPS}
          width={FORMATS.square.width}
          height={FORMATS.square.height}
          // Duration recomputed from props so the preview length tracks content.
          calculateMetadata={({ props }) => ({
            durationInFrames: Math.max(30, t.duration(props)),
          })}
        />
      ))}
    </>
  );
};
