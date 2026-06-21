import type { Color, ColorRef, ANSIColors, ANSIKey } from "./types";

export function hexToHSL(hex: string): { h: number; s: number; l: number } {
  const raw = hex.replace("#", "");
  let r = 0, g = 0, b = 0;
  if (raw.length === 3) {
    r = parseInt(raw[0] + raw[0], 16);
    g = parseInt(raw[1] + raw[1], 16);
    b = parseInt(raw[2] + raw[2], 16);
  } else {
    r = parseInt(raw.slice(0, 2), 16);
    g = parseInt(raw.slice(2, 4), 16);
    b = parseInt(raw.slice(4, 6), 16);
  }
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b);
  let hue = 0, sat = 0;
  const lit = (max + min) / 2;
  if (max !== min) {
    const d = max - min;
    sat = lit > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: hue = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: hue = ((b - r) / d + 2) / 6; break;
      case b: hue = ((r - g) / d + 4) / 6; break;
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
    return "#" + raw.split("").map(c => c + c).join("").toLowerCase();
  }
  return "#" + raw.toLowerCase().padStart(6, "0");
}

export function isValidHex(hex: string): boolean {
  return /^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(hex.trim());
}

export function isANSIKey(ref: ColorRef): ref is ANSIKey {
  return typeof ref === "string";
}

export function resolveColor(ref: ColorRef, ansi: ANSIColors): Color {
  if (isANSIKey(ref)) return ansi[ref];
  return ref;
}

/** Returns a CSS hex color string with an appended 2-digit alpha (e.g. #rrggbbaa). */
export function hexWithOpacity(hex: string, opacity: number): string {
  const alpha = Math.round(Math.max(0, Math.min(1, opacity)) * 255)
    .toString(16)
    .padStart(2, "0");
  return hex + alpha;
}
