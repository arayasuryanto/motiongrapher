import { loadFont as loadSora } from "@remotion/google-fonts/Sora";
import { loadFont as loadInter } from "@remotion/google-fonts/Inter";
import { loadFont as loadPoppins } from "@remotion/google-fonts/Poppins";
import { loadFont as loadMontserrat } from "@remotion/google-fonts/Montserrat";
import { loadFont as loadArchivo } from "@remotion/google-fonts/Archivo";

/**
 * Curated, webfont-loaded type set. We deliberately support a fixed roster so
 * every render is byte-identical across machines (Mac/Windows/Linux render farm)
 * — no OS system-font fallbacks, no cross-device drift.
 */
type Loader = (style?: string, options?: unknown) => { fontFamily: string };

const LOADERS: Record<string, Loader> = {
  Sora: loadSora as Loader,
  Inter: loadInter as Loader,
  Poppins: loadPoppins as Loader,
  Montserrat: loadMontserrat as Loader,
  Archivo: loadArchivo as Loader,
};

// Only the weights the templates actually use — keeps each render to a handful
// of font requests instead of ~120 (every weight × subset), which is faster and
// far less network-fragile during headless render.
const WEIGHTS = ["400", "600", "700", "800"];

const cache = new Map<string, string>();

/** Resolve a Google-font family name to a loaded CSS font-family string. */
export const font = (family: string): string => {
  if (cache.has(family)) return cache.get(family)!;
  const loader = LOADERS[family] ?? LOADERS.Inter;
  const { fontFamily } = loader("normal", {
    weights: WEIGHTS,
    subsets: ["latin"],
    ignoreTooManyRequestsWarning: true,
  });
  cache.set(family, fontFamily);
  return fontFamily;
};

export const SUPPORTED_FONTS = Object.keys(LOADERS);
