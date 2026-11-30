import type {
  AreaKey,
  ColorScheme,
  SurfaceProp,
  SurfaceState,
} from "./types";
import { SURFACE_PROPS } from "./types";
import { hexWithOpacity, mixHex, resolveColor } from "./color-utils";

// ─── Area specs ─────────────────────────────────────────────────────────────

/**
 * - `pane`:    large container; activation (focus) changes its border.
 * - `control`: small interactive element; activation changes bg/fg.
 * - `plain`:   no states of its own, base surface only.
 */
export type AreaKind = "pane" | "control" | "plain";

export type AreaSpec = {
  label: string;
  kind: AreaKind;
  /**
   * The (state, property) pairs offered for override in the UI. The data model
   * allows overriding any pair; this only controls what is exposed.
   */
  editable: Partial<Record<SurfaceState, SurfaceProp[]>>;
};

export const AREA_SPECS: Record<AreaKey, AreaSpec> = {
  editor: { label: "Editor", kind: "plain", editable: {} },
  panels: { label: "Panels", kind: "pane", editable: { focus: ["border"] } },
  sidebars: {
    label: "Sidebars",
    kind: "pane",
    editable: { focus: ["border"], selected: ["bg"] },
  },
  tabs: {
    label: "Tabs",
    kind: "control",
    editable: { hover: ["bg"], active: ["bg", "fg"] },
  },
  statusbar: { label: "Status Bar", kind: "plain", editable: {} },
  buttons: {
    label: "Buttons",
    kind: "control",
    editable: { hover: ["bg"], active: ["bg", "fg"] },
  },
  selection: { label: "Selection", kind: "plain", editable: {} },
};

// ─── State derivation ───────────────────────────────────────────────────────

/**
 * Mix ratios used when deriving states from the base surface. Keeping them in
 * one place makes the derived look consistent across all areas and exporters.
 */
export const STATE_MIX = {
  hover: 0.08,
  active: 0.16,
  selected: 0.25,
  disabledFg: 0.4,
} as const;

/** A fully resolved surface. Values are `#rrggbb` or `#rrggbbaa`. */
export type ResolvedSurface = Record<SurfaceProp, string>;

function resolveBase(scheme: ColorScheme, key: AreaKey): ResolvedSurface {
  const { ansi, layout } = scheme;
  const { base } = layout[key];
  const borders = layout.borders;
  return {
    bg: resolveColor(base.bg, ansi).hex,
    fg: resolveColor(base.fg, ansi).hex,
    border: base.border
      ? resolveColor(base.border, ansi).hex
      : hexWithOpacity(
          resolveColor(borders.color, ansi).hex,
          borders.opacity,
        ),
  };
}

/** The surface a state yields without any user overrides applied. */
export function deriveSurface(
  scheme: ColorScheme,
  key: AreaKey,
  state?: SurfaceState,
): ResolvedSurface {
  const base = resolveBase(scheme, key);
  if (!state) return base;

  const accent = resolveColor(scheme.accent.primary, scheme.ansi).hex;
  switch (state) {
    case "hover":
      return { ...base, bg: mixHex(base.bg, base.fg, STATE_MIX.hover) };
    case "active":
      return { ...base, bg: mixHex(base.bg, base.fg, STATE_MIX.active) };
    case "focus":
      return { ...base, border: accent };
    case "selected":
      return { ...base, bg: mixHex(base.bg, accent, STATE_MIX.selected) };
    case "disabled":
      return { ...base, fg: mixHex(base.bg, base.fg, STATE_MIX.disabledFg) };
  }
}

/**
 * Resolves an area to concrete colors for a state: explicit user overrides
 * win, everything else is derived. Without a state this is the base surface.
 * This is the single entry point exporters and the preview should use.
 */
export function resolveSurface(
  scheme: ColorScheme,
  key: AreaKey,
  state?: SurfaceState,
): ResolvedSurface {
  const derived = deriveSurface(scheme, key, state);
  if (!state) return derived;

  const overrides = scheme.layout[key].states?.[state];
  if (!overrides) return derived;

  const out = { ...derived };
  for (const prop of SURFACE_PROPS) {
    const ref = overrides[prop];
    if (ref !== undefined) out[prop] = resolveColor(ref, scheme.ansi).hex;
  }
  return out;
}
