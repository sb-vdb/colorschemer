import type { ColorScheme } from "./types";

/**
 * localStorage persistence for the "saved default" color scheme.
 * Exactly one record is kept: each save overwrites the previous one.
 */
const SAVED_SCHEME_KEY = "colorschemer.savedScheme";

export function saveScheme(scheme: ColorScheme): void {
  localStorage.setItem(SAVED_SCHEME_KEY, JSON.stringify(scheme));
}

export function loadSavedScheme(): ColorScheme | null {
  const raw = localStorage.getItem(SAVED_SCHEME_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw) as ColorScheme;
  } catch {
    // Corrupt entry — treat as if nothing was saved.
    localStorage.removeItem(SAVED_SCHEME_KEY);
    return null;
  }
}