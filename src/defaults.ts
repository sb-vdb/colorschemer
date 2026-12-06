import { makeColor } from "./color-utils";
import type { ColorScheme, ANSIColors } from "./types";

const ansi: ANSIColors = {
  black: makeColor("black", "#282c34"),
  red: makeColor("red", "#e06c75"),
  green: makeColor("green", "#98c379"),
  yellow: makeColor("yellow", "#e5c07b"),
  blue: makeColor("blue", "#61afef"),
  purple: makeColor("purple", "#c678dd"),
  cyan: makeColor("cyan", "#56b6c2"),
  lgray: makeColor("lgray", "#abb2bf"),
  gray: makeColor("gray", "#5c6370"),
  lred: makeColor("lred", "#be5046"),
  lgreen: makeColor("lgreen", "#98c379"),
  lyellow: makeColor("lyellow", "#e5c07b"),
  lblue: makeColor("lblue", "#61afef"),
  lpurple: makeColor("lpurple", "#c678dd"),
  lcyan: makeColor("lcyan", "#56b6c2"),
  white: makeColor("white", "#dcdfe4"),
};

export const DEFAULT_SCHEME: ColorScheme = {
  name: "Default (One Dark)",
  ansi,
  layout: {
    editor: { base: { bg: "black", fg: "lgray" } },
    panels: { base: { bg: "black", fg: "lgray" } },
    sidebars: { base: { bg: "black", fg: "lgray" } },
    tabs: {
      base: { bg: "black", fg: "gray" },
      states: { active: { bg: "black", fg: "lgray" } },
    },
    statusbar: { base: { bg: "blue", fg: "black" } },
    buttons: { base: { bg: "blue", fg: "black" } },
    selection: { base: { bg: "blue", fg: "white" } },
    borders: { color: "gray", opacity: 0.4 },
  },
  accent: {
    primary: "blue",
    cursor: "blue",
    link: "blue",
  },
  status: {
    error: "red",
    warning: "yellow",
    success: "green",
    info: "blue",
  },
  syntax: {
    keywords: "purple",
    types: "yellow",
    functions: "blue",
    methods: "blue",
    variables: "lred",
    constants: "yellow",
    strings: "green",
    numbers: "yellow",
    comments: "gray",
    operators: "cyan",
    punctuation: "lgray",
  },
};
