import type { ANSIColors, ANSIKey, Color } from "./types";
import {
  hexToHSL,
  hslToColor,
  makeColor,
  nearestXTermKey,
  XTERM_CHROMATIC_HUES,
} from "./color-utils";

// ─── XTerm structure ────────────────────────────────────────────────────────

/**
 * The XTerm palette is split into two halves, as presented in the base palette
 * matrix: the normal half holds black, gray and the six normal hues, the light
 * half white, lgray and the six light hues.
 */
export type XTermHalf = "normal" | "light";

type ChromaticName = "red" | "yellow" | "green" | "cyan" | "blue" | "purple";
type AchromaticKey = "black" | "gray" | "lgray" | "white";

/** In ascending canonical hue order (0°, 60°, …); neighbours are cyclic. */
const CHROMATIC_SLOTS: ChromaticName[] = [
  "red",
  "yellow",
  "green",
  "cyan",
  "blue",
  "purple",
];
const HUE_STEP = 360 / CHROMATIC_SLOTS.length;

/** Reference lightness of the neutral slots, used to snap grey picks. */
const ACHROMATIC_LADDER: { key: AchromaticKey; l: number }[] = [
  { key: "black", l: 10 },
  { key: "gray", l: 35 },
  { key: "lgray", l: 65 },
  { key: "white", l: 90 },
];

// ─── Tunables (multi-color derivation) ──────────────────────────────────────

/** Colors below this saturation (or at the lightness extremes) carry no usable hue. */
const ACHROMATIC_SATURATION = 12;
const ACHROMATIC_L_MIN = 6;
const ACHROMATIC_L_MAX = 96;
/** Chromatic colors at or above this lightness belong to the light half. */
const LIGHT_HALF_LIGHTNESS = 55;

/** Saturation values within this many points of each other form a cluster. */
const SATURATION_CLUSTER = 15;
const DEFAULT_SATURATION = 50;
const MIN_SATURATION = 20;
const MAX_SATURATION = 95;

/** Hue offsets (from the canonical slot) differing by more than this diverge. */
const HUE_DIVERGENCE = 15;
/** Minimum angular distance between two neighbouring generated hues. */
const MIN_HUE_SPACING = 40;

/** Minimum lightness gap between two neighbouring neutral slots. */
const MIN_NEUTRAL_GAP = 8;

const clamp = (v: number, lo: number, hi: number) =>
  Math.max(lo, Math.min(hi, v));
const mean = (xs: number[]) => xs.reduce((a, b) => a + b, 0) / xs.length;

function slotKey(name: ChromaticName, half: XTermHalf): ANSIKey {
  return (half === "light" ? `l${name}` : name) as ANSIKey;
}

/** Signed hue difference `h − canonical` in [-180, 180). */
function hueOffset(h: number, canonical: number): number {
  return ((((h - canonical) % 360) + 540) % 360) - 180;
}

function circularMeanHue(hues: number[], weights: number[]): number {
  let x = 0;
  let y = 0;
  hues.forEach((h, i) => {
    const rad = (h * Math.PI) / 180;
    x += Math.cos(rad) * weights[i];
    y += Math.sin(rad) * weights[i];
  });
  return ((Math.atan2(y, x) * 180) / Math.PI + 360) % 360;
}

// ─── Single color ───────────────────────────────────────────────────────────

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
function deriveFromBaseColor(baseHex: string): ANSIColors {
  const { h: baseH, s: baseS, l: baseL } = hexToHSL(baseHex);
  const isDark = baseL < 50;

  // Hue offset from the nearest canonical slot
  const nearestHue = XTERM_CHROMATIC_HUES[nearestXTermKey(baseH)];
  const offset = hueOffset(baseH, nearestHue);

  // Saturation: keep the base saturation, clamped to a usable range
  const sat = clamp(baseS, 40, 90);

  // Lightness bands
  let lNormal: number, lBright: number;
  if (isDark) {
    lNormal = clamp(baseL, 38, 62);
    lBright = Math.min(80, lNormal + 18);
  } else {
    lBright = clamp(baseL, 48, 72);
    lNormal = Math.max(28, lBright - 18);
  }

  const ch = (xtermHue: number) => (((xtermHue + offset) % 360) + 360) % 360;
  const cn = (name: string, xH: number) =>
    hslToColor(name, ch(xH), sat, lNormal);
  const cb = (name: string, xH: number) =>
    hslToColor(name, ch(xH), sat, lBright);

  // Achromatic: very lightly tinted with base hue
  const aSat = Math.round(baseS * 0.12);
  const ladder = isDark ? [12, 35, 62, 88] : [14, 40, 66, 92];
  const [black, gray, lgray, white] = (
    ["black", "gray", "lgray", "white"] as const
  ).map((name, i) => hslToColor(name, baseH, aSat, ladder[i]));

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

// ─── Multiple colors ────────────────────────────────────────────────────────

/** A picked color snapped to its nearest XTerm slot. */
interface Lock {
  slot: ANSIKey;
  half: XTermHalf;
  hex: string;
  h: number;
  s: number;
  l: number;
  /** Set for chromatic picks: the hue slot and the offset from its canonical hue. */
  hue?: { name: ChromaticName; offset: number };
  /** How far the pick is from its slot; the closest pick wins a contested slot. */
  distance: number;
}

/** Snap a color to the nearest XTerm color (half + slot). */
function snapToXTerm(hex: string): Lock {
  const { h, s, l } = hexToHSL(hex);
  const base = { hex, h, s, l };

  const achromatic =
    s < ACHROMATIC_SATURATION || l < ACHROMATIC_L_MIN || l > ACHROMATIC_L_MAX;
  if (achromatic) {
    let best = ACHROMATIC_LADDER[0];
    for (const step of ACHROMATIC_LADDER) {
      if (Math.abs(l - step.l) < Math.abs(l - best.l)) best = step;
    }
    const half: XTermHalf =
      best.key === "black" || best.key === "gray" ? "normal" : "light";
    return { ...base, slot: best.key, half, distance: Math.abs(l - best.l) };
  }

  const name = nearestXTermKey(h) as ChromaticName;
  const offset = hueOffset(h, XTERM_CHROMATIC_HUES[name]);
  const half: XTermHalf = l < LIGHT_HALF_LIGHTNESS ? "normal" : "light";
  return {
    ...base,
    slot: slotKey(name, half),
    half,
    hue: { name, offset },
    distance: Math.abs(offset),
  };
}

/**
 * Saturation level of a set of saturations.
 * - Close together (a cluster): the midst, pulled towards the higher end.
 * - Spread out (no cluster): the single value closest to 50 %.
 */
function resolveSaturation(sats: number[]): number {
  if (sats.length === 0) return DEFAULT_SATURATION;
  const lo = Math.min(...sats);
  const hi = Math.max(...sats);

  let sat: number;
  if (hi - lo <= SATURATION_CLUSTER) {
    sat = (mean(sats) + hi) / 2;
  } else {
    sat = sats.reduce((best, s) => {
      const d = Math.abs(s - 50);
      const bestD = Math.abs(best - 50);
      return d < bestD || (d === bestD && s > best) ? s : best;
    });
  }
  return clamp(sat, MIN_SATURATION, MAX_SATURATION);
}

/**
 * Hue offset (from the canonical hue) for each of the six chromatic slots,
 * in `CHROMATIC_SLOTS` order.
 *
 * `evidence` are the chromatic locks the hue behaviour is read from; slots in
 * `exact` are locked in the half being built and keep their own offset.
 * - Locks agree (offset spread within `HUE_DIVERGENCE`): every free slot gets
 *   the average offset, i.e. the palette rotates uniformly.
 * - Locks diverge: free slots interpolate between the offsets of the nearest
 *   locked hues on either side (locks sharing a slot are averaged first).
 * - Finally, free slots are pushed apart where needed so that no two
 *   neighbouring hues end up closer than `MIN_HUE_SPACING`.
 */
function resolveHueOffsets(
  evidence: Lock[],
  exact: Map<ChromaticName, number>,
): number[] {
  const perSlot = new Map<ChromaticName, number[]>();
  for (const lock of evidence) {
    if (!lock.hue) continue;
    const list = perSlot.get(lock.hue.name) ?? [];
    list.push(lock.hue.offset);
    perSlot.set(lock.hue.name, list);
  }
  const anchors = new Map<number, number>(); // slot index → averaged offset
  CHROMATIC_SLOTS.forEach((name, i) => {
    const list = perSlot.get(name);
    if (list) anchors.set(i, mean(list));
  });

  const n = CHROMATIC_SLOTS.length;
  const offsets: number[] = new Array(n).fill(0);

  if (anchors.size > 0) {
    const values = [...anchors.values()];
    const diverges = Math.max(...values) - Math.min(...values) > HUE_DIVERGENCE;
    const uniform = mean(values);

    for (let i = 0; i < n; i++) {
      if (!diverges) {
        offsets[i] = uniform;
        continue;
      }
      const own = anchors.get(i);
      if (own !== undefined) {
        offsets[i] = own;
        continue;
      }
      let prev = i;
      let distPrev = 0;
      do {
        prev = (prev + n - 1) % n;
        distPrev += HUE_STEP;
      } while (!anchors.has(prev));
      let next = i;
      let distNext = 0;
      do {
        next = (next + 1) % n;
        distNext += HUE_STEP;
      } while (!anchors.has(next));
      offsets[i] =
        (anchors.get(prev)! * distNext + anchors.get(next)! * distPrev) /
        (distPrev + distNext);
    }
  }

  const locked = CHROMATIC_SLOTS.map((name) => exact.has(name));
  CHROMATIC_SLOTS.forEach((name, i) => {
    if (locked[i]) offsets[i] = exact.get(name)!;
  });

  // Neighbouring hues are HUE_STEP + (d[i+1] − d[i]) apart (also across the
  // 360° wrap), so the spacing rule is a plain bound on the offset difference.
  const margin = HUE_STEP - MIN_HUE_SPACING;
  for (let pass = 0; pass < n; pass++) {
    for (let i = 0; i < n; i++) {
      if (locked[i]) continue;
      const lo = offsets[(i + n - 1) % n] - margin;
      const hi = offsets[(i + 1) % n] + margin;
      offsets[i] = lo > hi ? (lo + hi) / 2 : clamp(offsets[i], lo, hi);
    }
  }
  return offsets;
}

/** Lightness of the generated normal and light hues. */
function resolveLightness(
  normalLs: number[],
  lightLs: number[],
  isDark: boolean,
): { normal: number; light: number } {
  const N = (l: number) => clamp(l, 28, 62);
  const B = (l: number) => clamp(l, 48, 80);

  let normal: number;
  let light: number;
  if (normalLs.length && lightLs.length) {
    normal = N(mean(normalLs));
    light = B(mean(lightLs));
    if (light - normal < MIN_NEUTRAL_GAP) light = normal + MIN_NEUTRAL_GAP;
  } else if (normalLs.length) {
    normal = N(mean(normalLs));
    light = Math.min(80, normal + 18);
  } else if (lightLs.length) {
    light = B(mean(lightLs));
    normal = Math.max(28, light - 18);
  } else if (isDark) {
    normal = 50;
    light = 68;
  } else {
    normal = 42;
    light = 60;
  }
  return { normal, light };
}

/**
 * Derive a complete 16-color ANSI palette from several colors.
 *
 * 1. The XTerm colors are split into a normal and a light half. Every given
 *    color is snapped to its nearest XTerm color (hue picks the slot,
 *    lightness the half; near-greys snap to the neutral slots) and locked
 *    there as predefined. If several colors land on one slot, the closest one
 *    wins.
 * 2. If both halves have predefined hues, each half derives its own
 *    saturation level and hue behaviour from only its own colors. Otherwise
 *    both halves share one, derived from all given colors.
 * 3. Saturation: colors with close saturation (a cluster) yield the midst,
 *    pulled to the higher end; spread-out saturations yield the one closest
 *    to 50 %.
 * 4. Hue: agreeing hue offsets rotate the free slots by their average;
 *    diverging offsets are interpolated between the locked hues, keeping a
 *    minimal spacing between neighbouring hues.
 * 5. Lightness of the free hues follows the locked ones of each half (the
 *    other half sits ±18 away), neutrals fill the ladder around locked ones.
 */
function deriveFromMultipleColors(colors: string[]): ANSIColors {
  // Snap + lock; the closest pick wins a contested slot.
  const locked = new Map<ANSIKey, Lock>();
  for (const hex of colors) {
    const lock = snapToXTerm(hex);
    const current = locked.get(lock.slot);
    if (!current || lock.distance < current.distance) {
      locked.set(lock.slot, lock);
    }
  }
  const all = [...locked.values()];
  const hued = (half?: XTermHalf) =>
    all.filter((lock) => lock.hue && (!half || lock.half === half));

  const hasNormal = hued("normal").length > 0;
  const hasLight = hued("light").length > 0;
  const perHalf = hasNormal && hasLight;
  const evidence = (half: XTermHalf) => (perHalf ? hued(half) : hued());

  const isDark = mean(all.map((lock) => lock.l)) < 50;
  const lightness = resolveLightness(
    hued("normal").map((lock) => lock.l),
    hued("light").map((lock) => lock.l),
    isDark,
  );

  const out: Partial<Record<ANSIKey, Color>> = {};
  const saturations: number[] = [];

  for (const half of ["normal", "light"] as const) {
    const sat = resolveSaturation(evidence(half).map((lock) => lock.s));
    saturations.push(sat);

    const exact = new Map<ChromaticName, number>();
    for (const lock of hued(half)) exact.set(lock.hue!.name, lock.hue!.offset);
    const offsets = resolveHueOffsets(evidence(half), exact);

    CHROMATIC_SLOTS.forEach((name, i) => {
      const key = slotKey(name, half);
      const lock = locked.get(key);
      out[key] = lock
        ? makeColor(key, lock.hex)
        : hslToColor(
            key,
            XTERM_CHROMATIC_HUES[name] + offsets[i],
            sat,
            lightness[half],
          );
    });
  }

  // Neutrals: locked ones stay, the others follow the default ladder but keep
  // the order and a minimal lightness gap to their neighbours.
  const ladderDefaults = isDark ? [12, 35, 62, 88] : [14, 40, 66, 92];
  const neutralL = ACHROMATIC_LADDER.map((step, i) => {
    const lock = locked.get(step.key);
    return lock ? lock.l : ladderDefaults[i];
  });
  const free = ACHROMATIC_LADDER.map((step) => !locked.has(step.key));
  for (let i = 1; i < neutralL.length; i++) {
    if (free[i]) neutralL[i] = Math.max(neutralL[i], neutralL[i - 1] + MIN_NEUTRAL_GAP);
  }
  for (let i = neutralL.length - 2; i >= 0; i--) {
    if (free[i]) neutralL[i] = Math.min(neutralL[i], neutralL[i + 1] - MIN_NEUTRAL_GAP);
  }

  // Faint tint of the picked hues, like the single-color derivation.
  const chromatic = hued();
  const tintHue = chromatic.length
    ? circularMeanHue(
        chromatic.map((lock) => lock.h),
        chromatic.map((lock) => lock.s),
      )
    : 0;
  const tintSat = chromatic.length ? Math.round(mean(saturations) * 0.12) : 0;

  ACHROMATIC_LADDER.forEach((step, i) => {
    const lock = locked.get(step.key);
    out[step.key] = lock
      ? makeColor(step.key, lock.hex)
      : hslToColor(step.key, tintHue, tintSat, clamp(neutralL[i], 0, 100));
  });

  return out as ANSIColors;
}

// ─── Public entry point ─────────────────────────────────────────────────────

/**
 * Derive a complete 16-color ANSI palette from one or more colors (hex).
 * A single color rotates and scales the whole palette; two or more colors are
 * snapped to their nearest XTerm colors, locked, and the rest is derived from
 * how they spread (see `deriveFromMultipleColors`).
 */
export function deriveANSIPalette(colors: string[]): ANSIColors {
  if (colors.length === 0) {
    throw new Error("deriveANSIPalette needs at least one color");
  }
  return colors.length === 1
    ? deriveFromBaseColor(colors[0])
    : deriveFromMultipleColors(colors);
}
