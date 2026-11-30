import type {
  Color,
  ColorRef,
  ANSIColors,
  ANSIKey,
  ColorScheme,
  LayoutColors,
  SyntaxColors,
  AccentColors,
  StatusColors,
  Area,
  Surface,
  SurfaceState,
  OpaqueColor,
} from "./types";
import { AREA_KEYS } from "./types";

export function hexToHSL(hex: string): { h: number; s: number; l: number } {
  const raw = hex.replace("#", "");
  let r = 0,
    g = 0,
    b = 0;
  if (raw.length === 3) {
    r = parseInt(raw[0] + raw[0], 16);
    g = parseInt(raw[1] + raw[1], 16);
    b = parseInt(raw[2] + raw[2], 16);
  } else {
    r = parseInt(raw.slice(0, 2), 16);
    g = parseInt(raw.slice(2, 4), 16);
    b = parseInt(raw.slice(4, 6), 16);
  }
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b),
    min = Math.min(r, g, b);
  let hue = 0,
    sat = 0;
  const lit = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    sat = lit > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r:
        hue = ((g - b) / d + (g < b ? 6 : 0)) / 6;
        break;
      case g:
        hue = ((b - r) / d + 2) / 6;
        break;
      case b:
        hue = ((r - g) / d + 4) / 6;
        break;
    }
  }
  return {
    h: Math.round(hue * 360),
    s: Math.round(sat * 100),
    l: Math.round(lit * 100),
  };
}

export function makeColor(name: string, hex: string): Color {
  const norm = normalizeHex(hex);
  const { h, s, l } = hexToHSL(norm);
  return { name, hex: norm, h, s, l };
}

export function normalizeHex(hex: string): string {
  const raw = hex.trim().replace(/^#/, "");
  if (raw.length === 3) {
    return (
      "#" +
      raw
        .split("")
        .map((c) => c + c)
        .join("")
        .toLowerCase()
    );
  }
  return "#" + raw.toLowerCase().padStart(6, "0");
}

export function isValidHex(hex: string): boolean {
  return /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex.trim());
}

export function isANSIKey(ref: ColorRef): ref is ANSIKey {
  return typeof ref === "string";
}

/** Human-readable name of an ANSI key: "lred" → "light red". */
export function ansiDisplayName(key: ANSIKey): string {
  return key.startsWith("l") ? `light ${key.slice(1)}` : key;
}

export function resolveColor(ref: ColorRef, ansi: ANSIColors): Color {
  if (isANSIKey(ref)) return ansi[ref];
  return ref;
}

/**
 * Returns a CSS hex color string with a 2-digit alpha (e.g. #rrggbbaa).
 * Any alpha already present in `hex` is replaced.
 */
export function hexWithOpacity(hex: string, opacity: number): string {
  const alpha = Math.round(Math.max(0, Math.min(1, opacity)) * 255)
    .toString(16)
    .padStart(2, "0");
  return hex.slice(0, 7) + alpha;
}

/**
 * Linear sRGB-channel mix of two hex colors: `t = 0` yields `a`, `t = 1`
 * yields `b`. Alpha is ignored; the result is always opaque `#rrggbb`.
 */
export function mixHex(a: string, b: string, t: number): string {
  const parse = (hex: string) => {
    const n = normalizeHex(hex.slice(0, 7));
    return [1, 3, 5].map((i) => parseInt(n.slice(i, i + 2), 16));
  };
  const ca = parse(a);
  const cb = parse(b);
  const clamped = Math.max(0, Math.min(1, t));
  return (
    "#" +
    ca
      .map((v, i) =>
        Math.round(v * (1 - clamped) + cb[i] * clamped)
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}

/** Convert HSL (h: 0–360, s: 0–100, l: 0–100) to a hex string. */
export function hslToHex(h: number, s: number, l: number): string {
  const sl = s / 100;
  const ll = l / 100;
  const a = sl * Math.min(ll, 1 - ll);
  const f = (n: number) => {
    const k = (n + h / 30) % 12;
    const val = ll - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * val)
      .toString(16)
      .padStart(2, "0");
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

/** Build a Color from HSL components. */
export function hslToColor(
  name: string,
  h: number,
  s: number,
  l: number,
): Color {
  h = ((h % 360) + 360) % 360;
  const hex = hslToHex(h, s, l);
  return { name, hex, h: Math.round(h), s: Math.round(s), l: Math.round(l) };
}

/** Canonical xterm hues for the 6 chromatic ANSI slots. */
export const XTERM_CHROMATIC_HUES: Record<string, number> = {
  red: 0,
  yellow: 60,
  green: 120,
  cyan: 180,
  blue: 240,
  purple: 300,
};

/**
 * Given a hue (0–360), return the key of the nearest canonical xterm chromatic slot.
 */
export function nearestXTermKey(hue: number): string {
  let best = "red";
  let minDist = Infinity;
  for (const [key, h] of Object.entries(XTERM_CHROMATIC_HUES)) {
    const d = Math.min(Math.abs(hue - h), 360 - Math.abs(hue - h));
    if (d < minDist) {
      minDist = d;
      best = key;
    }
  }
  return best;
}

// ─── Theme variant deriver ──────────────────────────────────────────────────

/**
 * Maps each ANSI key to its light/dark counterpart:
 * normals ↔ brights, black ↔ white, gray ↔ lgray.
 */
export const ANSI_FLIP_MAP: Record<ANSIKey, ANSIKey> = {
  black: "white",
  white: "black",
  gray: "lgray",
  lgray: "gray",
  red: "lred",
  lred: "red",
  green: "lgreen",
  lgreen: "green",
  yellow: "lyellow",
  lyellow: "yellow",
  blue: "lblue",
  lblue: "blue",
  purple: "lpurple",
  lpurple: "purple",
  cyan: "lcyan",
  lcyan: "cyan",
};

/**
 * Flip a single ColorRef for theme inversion.
 * - ANSI key → swapped to its bright/dim counterpart via ANSI_FLIP_MAP.
 * - Custom Color → lightness is mirrored (100 − l), saturation locked.
 */
export function flipColorRef(ref: ColorRef): ColorRef {
  if (isANSIKey(ref)) return ANSI_FLIP_MAP[ref];
  const newL = Math.round(100 - ref.l);
  return hslToColor(ref.name, ref.h, ref.s, newL);
}

function flipSurface(surface: Partial<Surface>): Partial<Surface> {
  const out: Partial<Surface> = {};
  if (surface.bg !== undefined) out.bg = flipColorRef(surface.bg);
  if (surface.fg !== undefined) out.fg = flipColorRef(surface.fg);
  if (surface.border !== undefined) out.border = flipColorRef(surface.border);
  return out;
}

function flipArea(area: Area): Area {
  const flipped: Area = { base: flipSurface(area.base) as Surface };
  if (area.states) {
    flipped.states = {};
    for (const state of Object.keys(area.states) as SurfaceState[]) {
      flipped.states[state] = flipSurface(area.states[state] ?? {});
    }
  }
  return flipped;
}

function flipOpaqueColor(oc: OpaqueColor): OpaqueColor {
  return { color: flipColorRef(oc.color), opacity: oc.opacity };
}

function flipRefs<T extends Record<string, ColorRef>>(refs: T): T {
  const out = {} as Record<string, ColorRef>;
  for (const key of Object.keys(refs)) out[key] = flipColorRef(refs[key]);
  return out as T;
}

/**
 * Derive the opposite theme variant (dark → light or light → dark) for the
 * Layout, Syntax, Accent and Status layers of a ColorScheme.
 *
 * Rules (mirrors the Palette Deriver philosophy):
 * - ANSI key references are remapped to their bright/dim counterpart.
 * - Custom Color values have their lightness inverted (100 − l) while
 *   saturation is kept locked.
 * - Opacity and hue are never touched.
 */
export function deriveOppositeTheme(
  scheme: ColorScheme,
): Pick<ColorScheme, "layout" | "syntax" | "accent" | "status"> {
  const { layout, syntax, accent, status } = scheme;

  const newLayout = {
    borders: flipOpaqueColor(layout.borders),
  } as LayoutColors;
  for (const key of AREA_KEYS) newLayout[key] = flipArea(layout[key]);

  const newSyntax: SyntaxColors = flipRefs(syntax);
  const newAccent: AccentColors = flipRefs(accent);
  const newStatus: StatusColors = flipRefs(status);

  return {
    layout: newLayout,
    syntax: newSyntax,
    accent: newAccent,
    status: newStatus,
  };
}

/**
 * Derive a complete 16-color ANSI palette from a single base color.
 *
 * Algorithm:
 * 1. Extract H, S, L from the base color.
 * 2. Find the nearest canonical xterm chromatic hue (0°/red, 60°/yellow, …)
 *    to determine the hue offset the base introduces.
 * 3. Apply that offset to all 6 chromatic hues so the palette "rotates" with
 *    the base color while preserving the relative spread.
 * 4. Lock saturation to the base color's saturation (clamped to a usable range).
 * 5. Determine dark/light: base L < 50 → dark theme, ≥ 50 → light theme.
 *    – Dark: normal chromatic colors at base L, brights +18 L.
 *    – Light: bright chromatic colors at base L, normals −18 L.
 * 6. Achromatic colors (black, gray, lgray, white) get a faint tint of base hue
 *    and are spread across the lightness scale.
 */
export function deriveANSIPalette(baseHex: string): ANSIColors {
  const { h: baseH, s: baseS, l: baseL } = hexToHSL(baseHex);
  const isDark = baseL < 50;

  // Hue offset from the nearest canonical slot
  const nearestHue = XTERM_CHROMATIC_HUES[nearestXTermKey(baseH)];
  let hueOffset = baseH - nearestHue;
  if (hueOffset > 180) hueOffset -= 360;
  if (hueOffset < -180) hueOffset += 360;

  // Saturation: keep the base saturation, clamped to a usable range
  const sat = Math.max(40, Math.min(90, baseS));

  // Lightness bands
  let lNormal: number, lBright: number;
  if (isDark) {
    lNormal = Math.max(38, Math.min(62, baseL));
    lBright = Math.min(80, lNormal + 18);
  } else {
    lBright = Math.max(48, Math.min(72, baseL));
    lNormal = Math.max(28, lBright - 18);
  }

  const ch = (xtermHue: number) => (((xtermHue + hueOffset) % 360) + 360) % 360;
  const cn = (name: string, xH: number) =>
    hslToColor(name, ch(xH), sat, lNormal);
  const cb = (name: string, xH: number) =>
    hslToColor(name, ch(xH), sat, lBright);

  // Achromatic: very lightly tinted with base hue
  const aSat = Math.round(baseS * 0.12);
  let black: Color, gray: Color, lgray: Color, white: Color;
  if (isDark) {
    black = hslToColor("black", baseH, aSat, 12);
    gray = hslToColor("gray", baseH, aSat, 35);
    lgray = hslToColor("lgray", baseH, aSat, 62);
    white = hslToColor("white", baseH, aSat, 88);
  } else {
    black = hslToColor("black", baseH, aSat, 14);
    gray = hslToColor("gray", baseH, aSat, 40);
    lgray = hslToColor("lgray", baseH, aSat, 66);
    white = hslToColor("white", baseH, aSat, 92);
  }

  return {
    black,
    red: cn("red", 0),
    green: cn("green", 120),
    yellow: cn("yellow", 60),
    blue: cn("blue", 240),
    purple: cn("purple", 300),
    cyan: cn("cyan", 180),
    lgray,
    gray,
    lred: cb("lred", 0),
    lgreen: cb("lgreen", 120),
    lyellow: cb("lyellow", 60),
    lblue: cb("lblue", 240),
    lpurple: cb("lpurple", 300),
    lcyan: cb("lcyan", 180),
    white,
  };
}
