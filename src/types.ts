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

export type ColoredArea = {
  bg: ColorRef;
  fg: ColorRef;
  active: ColorRef;
};

export type OpaqueColor = {
  color: ColorRef;
  opacity: number;
};

export type LayoutColors = {
  general: ColoredArea;
  panels: ColoredArea;
  sidebars: ColoredArea;
  tabs: ColoredArea;
  statusbars: ColoredArea;
  borders: OpaqueColor;
  selection: ColoredArea;
};

export type ColorScheme = {
  name: string;
  ansi: ANSIColors;
  syntax: SyntaxColors;
  layout: LayoutColors;
};
