export type Color = {
  name: string;
  hex: string;
  h: number;
  s: number;
  l: number;
};

export type ANSIColors = {
  black: Color;
  red: Color;
  green: Color;
  yellow: Color;
  blue: Color;
  purple: Color;
  cyan: Color;
  lgray: Color;
  gray: Color;
  lred: Color;
  lgreen: Color;
  lyellow: Color;
  lblue: Color;
  lpurple: Color;
  lcyan: Color;
  white: Color;
};

export type ANSIKey = keyof ANSIColors;

/** Canonical palette order (matches terminal indices 0–15). */
export const ANSI_KEYS: ANSIKey[] = [
  "black",
  "red",
  "green",
  "yellow",
  "blue",
  "purple",
  "cyan",
  "lgray",
  "gray",
  "lred",
  "lgreen",
  "lyellow",
  "lblue",
  "lpurple",
  "lcyan",
  "white",
];

/**
 * A ColorRef is either an explicit Color object (when "Custom" is chosen)
 * or a string key into ANSIColors (when the field inherits from the base palette).
 */
export type ColorRef = Color | ANSIKey;

export type SyntaxColors = {
  keywords: ColorRef;
  types: ColorRef;
  functions: ColorRef;
  methods: ColorRef;
  variables: ColorRef;
  constants: ColorRef;
  strings: ColorRef;
  numbers: ColorRef;
  comments: ColorRef;
  operators: ColorRef;
  punctuation: ColorRef;
};

export type OpaqueColor = {
  color: ColorRef;
  opacity: number;
};

// ─── Layout: areas, surfaces and states ─────────────────────────────────────

/** The properties a surface is made of. */
export const SURFACE_PROPS = ["bg", "fg", "border"] as const;
export type SurfaceProp = (typeof SURFACE_PROPS)[number];

/**
 * Interaction states an area can react to. Which properties actually change
 * in a state depends on the kind of area (see AREA_SPECS in areas.ts): large
 * panes change their border on `focus`, controls such as tabs and buttons
 * change bg/fg on `active`/`hover`.
 */
export const SURFACE_STATES = [
  "hover",
  "active",
  "focus",
  "selected",
  "disabled",
] as const;
export type SurfaceState = (typeof SURFACE_STATES)[number];

/**
 * Colors of a surface. `border` is optional; when unset it falls back to the
 * global `layout.borders` color.
 */
export type Surface = {
  bg: ColorRef;
  fg: ColorRef;
  border?: ColorRef;
};

/**
 * A colored area. `base` is always complete, so simple export targets only
 * ever need to read it. `states` holds optional per-property overrides for
 * interaction states; whatever is not overridden is derived from `base`
 * (and the accent color) — see `resolveSurface` in areas.ts.
 */
export type Area = {
  base: Surface;
  states?: Partial<Record<SurfaceState, Partial<Surface>>>;
};

export const AREA_KEYS = [
  "editor",
  "panels",
  "sidebars",
  "tabs",
  "statusbar",
  "buttons",
  "selection",
] as const;
export type AreaKey = (typeof AREA_KEYS)[number];

export type LayoutColors = Record<AreaKey, Area> & {
  /** Global border color, used wherever an area does not define its own. */
  borders: OpaqueColor;
};

// ─── Accent & status ────────────────────────────────────────────────────────

/** Interaction colors that do not belong to a particular surface. */
export type AccentColors = {
  /** Focus rings and the tint of selected items. */
  primary: ColorRef;
  cursor: ColorRef;
  link: ColorRef;
};

/** Semantic status colors (diagnostics, VCS, notifications). */
export type StatusColors = {
  error: ColorRef;
  warning: ColorRef;
  success: ColorRef;
  info: ColorRef;
};

export type ColorScheme = {
  name: string;
  ansi: ANSIColors;
  syntax: SyntaxColors;
  layout: LayoutColors;
  accent: AccentColors;
  status: StatusColors;
};
