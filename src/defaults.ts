import { makeColor } from "./color-utils";
import type { ColorScheme, ANSIColors } from "./types";

const ansi: ANSIColors = {
  black:   makeColor("black",   "#282c34"),
  red:     makeColor("red",     "#e06c75"),
  green:   makeColor("green",   "#98c379"),
  yellow:  makeColor("yellow",  "#e5c07b"),
  blue:    makeColor("blue",    "#61afef"),
  purple:  makeColor("purple",  "#c678dd"),
  cyan:    makeColor("cyan",    "#56b6c2"),
  lgray:   makeColor("lgray",   "#abb2bf"),
  gray:    makeColor("gray",    "#5c6370"),
  lred:    makeColor("lred",    "#be5046"),
  lgreen:  makeColor("lgreen",  "#98c379"),
  lyellow: makeColor("lyellow", "#e5c07b"),
  lblue:   makeColor("lblue",   "#61afef"),
  lpurple: makeColor("lpurple", "#c678dd"),
  lcyan:   makeColor("lcyan",   "#56b6c2"),
  white:   makeColor("white",   "#dcdfe4"),
};

export const DEFAULT_SCHEME: ColorScheme = {
  name: "One Dark",
  ansi,
  layout: {
    general:    { bg: "black",  fg: "lgray", active: "blue"  },
    panels:     { bg: "black",  fg: "lgray", active: "blue"  },
    sidebars:   { bg: "black",  fg: "lgray", active: "blue"  },
    tabs:       { bg: "black",  fg: "gray",  active: "lgray" },
    statusbars: { bg: "blue",   fg: "black", active: "white" },
    borders:    { color: "gray", opacity: 0.4 },
    selection:  { bg: "blue",   fg: "white", active: "white" },
  },
  syntax: {
    keywords:    "purple",
    types:       "yellow",
    functions:   "blue",
    methods:     "blue",
    variables:   "lred",
    constants:   "yellow",
    strings:     "green",
    numbers:     "yellow",
    comments:    "gray",
    operators:   "cyan",
    punctuation: "lgray",
  },
};
