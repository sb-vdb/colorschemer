import type { ColorScheme } from "../types";
import { resolveColor, hexToHSL, hexWithOpacity } from "../color-utils";
import { resolveSurface } from "../areas";

/** Structural shape of a VS Code color theme JSON file. */
export type VSCodeTheme = {
  $schema: string;
  name: string;
  type: "dark" | "light";
  colors: Record<string, string>;
  tokenColors: {
    name: string;
    scope: string[];
    settings: { foreground: string; fontStyle?: string };
  }[];
};

/** Replaces/appends a 2-digit hex alpha on a `#rrggbb[aa]` color. */
const withAA = (hex: string, aa: string) => hex.slice(0, 7) + aa;

/** Builds the VS Code color theme object from a colorschemer ColorScheme. */
export function toVSCodeTheme(scheme: ColorScheme): VSCodeTheme {
  const { ansi, layout, syntax, accent, status } = scheme;
  const r = (ref: Parameters<typeof resolveColor>[0]) =>
    resolveColor(ref, ansi).hex;
  const ro = (ref: Parameters<typeof resolveColor>[0], opacity: number) =>
    hexWithOpacity(r(ref), opacity);

  const editor = resolveSurface(scheme, "editor");
  const panels = resolveSurface(scheme, "panels");
  const panelsFocus = resolveSurface(scheme, "panels", "focus");
  const sidebars = resolveSurface(scheme, "sidebars");
  const sidebarsHover = resolveSurface(scheme, "sidebars", "hover");
  const sidebarsSelected = resolveSurface(scheme, "sidebars", "selected");
  const tabs = resolveSurface(scheme, "tabs");
  const tabsHover = resolveSurface(scheme, "tabs", "hover");
  const tabsActive = resolveSurface(scheme, "tabs", "active");
  const statusbar = resolveSurface(scheme, "statusbar");
  const buttons = resolveSurface(scheme, "buttons");
  const buttonsHover = resolveSurface(scheme, "buttons", "hover");
  const selection = resolveSurface(scheme, "selection");

  const border = r(layout.borders.color);
  const primary = r(accent.primary);
  const cursor = r(accent.cursor);
  const link = r(accent.link);

  const type: "dark" | "light" = hexToHSL(editor.bg).l < 50 ? "dark" : "light";

  return {
    $schema: "vscode://schemas/color-theme",
    name: `${scheme.name} (colorschemer)`,
    type,
    colors: {
      "editor.background": editor.bg,
      "editor.foreground": editor.fg,
      "editorCursor.foreground": cursor,
      "editor.lineHighlightBackground": withAA(panels.bg, "40"),
      "editor.selectionBackground": withAA(selection.bg, "66"),
      "editor.selectionForeground": selection.fg,
      "editor.selectionHighlightBackground": withAA(selection.bg, "40"),
      "editorLineNumber.foreground": withAA(editor.fg, "55"),
      "editorLineNumber.activeForeground": editor.fg,
      "editorIndentGuide.background1": withAA(border, "55"),
      "editorIndentGuide.activeBackground1": border,
      "editorRuler.foreground": withAA(border, "55"),

      "panel.background": panels.bg,
      "panel.foreground": panels.fg,
      "panel.border": ro(layout.borders.color, layout.borders.opacity),
      focusBorder: panelsFocus.border,

      "tab.activeBackground": tabsActive.bg,
      "tab.activeForeground": tabsActive.fg,
      "tab.activeBorderTop": primary,
      "tab.inactiveBackground": tabs.bg,
      "tab.inactiveForeground": tabs.fg,
      "tab.hoverBackground": tabsHover.bg,
      "tab.hoverForeground": tabsHover.fg,
      "editorGroupHeader.tabsBackground": tabs.bg,

      "sideBar.background": sidebars.bg,
      "sideBar.foreground": sidebars.fg,
      "sideBarTitle.foreground": sidebars.fg,
      "activityBar.background": sidebars.bg,
      "activityBar.foreground": sidebars.fg,
      "activityBar.activeBorder": primary,

      "statusBar.background": statusbar.bg,
      "statusBar.foreground": statusbar.fg,

      "titleBar.activeBackground": panels.bg,
      "titleBar.activeForeground": editor.fg,

      "button.background": buttons.bg,
      "button.foreground": buttons.fg,
      "button.hoverBackground": buttonsHover.bg,

      contrastBorder: ro(layout.borders.color, layout.borders.opacity),
      "widget.border": ro(layout.borders.color, layout.borders.opacity * 0.6),

      "scrollbarSlider.background": withAA(border, "80"),
      "scrollbarSlider.hoverBackground": border,
      "scrollbarSlider.activeBackground": primary,

      "list.hoverBackground": sidebarsHover.bg,
      "list.activeSelectionBackground": sidebarsSelected.bg,
      "list.activeSelectionForeground": sidebarsSelected.fg,
      "list.inactiveSelectionBackground": withAA(sidebarsSelected.bg, "99"),

      foreground: editor.fg,
      descriptionForeground: withAA(editor.fg, "99"),
      "input.placeholderForeground": withAA(editor.fg, "66"),
      disabledForeground: withAA(editor.fg, "44"),
      "textLink.foreground": link,
      "textLink.activeForeground": link,

      errorForeground: r(status.error),
      "editorError.foreground": r(status.error),
      "editorWarning.foreground": r(status.warning),
      "editorInfo.foreground": r(status.info),
      "editorGutter.addedBackground": r(status.success),
      "editorGutter.modifiedBackground": r(status.info),
      "editorGutter.deletedBackground": r(status.error),

      "terminal.background": editor.bg,
      "terminal.foreground": editor.fg,
      "terminal.ansiBlack": ansi.black.hex,
      "terminal.ansiRed": ansi.red.hex,
      "terminal.ansiGreen": ansi.green.hex,
      "terminal.ansiYellow": ansi.yellow.hex,
      "terminal.ansiBlue": ansi.blue.hex,
      "terminal.ansiMagenta": ansi.purple.hex,
      "terminal.ansiCyan": ansi.cyan.hex,
      "terminal.ansiWhite": ansi.lgray.hex,
      "terminal.ansiBrightBlack": ansi.gray.hex,
      "terminal.ansiBrightRed": ansi.lred.hex,
      "terminal.ansiBrightGreen": ansi.lgreen.hex,
      "terminal.ansiBrightYellow": ansi.lyellow.hex,
      "terminal.ansiBrightBlue": ansi.lblue.hex,
      "terminal.ansiBrightMagenta": ansi.lpurple.hex,
      "terminal.ansiBrightCyan": ansi.lcyan.hex,
      "terminal.ansiBrightWhite": ansi.white.hex,
    },
    tokenColors: [
      {
        name: "Comment",
        scope: ["comment", "punctuation.definition.comment"],
        settings: { foreground: r(syntax.comments), fontStyle: "italic" },
      },
      {
        name: "Keyword",
        scope: ["keyword", "keyword.control", "storage"],
        settings: { foreground: r(syntax.keywords) },
      },
      {
        name: "Type",
        scope: ["storage.type", "entity.name.type", "support.type"],
        settings: { foreground: r(syntax.types) },
      },
      {
        name: "Function",
        scope: ["entity.name.function", "support.function"],
        settings: { foreground: r(syntax.functions) },
      },
      {
        name: "Method",
        scope: [
          "entity.name.function.member",
          "meta.function-call.method",
          "variable.function",
        ],
        settings: { foreground: r(syntax.methods) },
      },
      {
        name: "Variable",
        scope: ["variable", "variable.other"],
        settings: { foreground: r(syntax.variables) },
      },
      {
        name: "Variable special",
        scope: ["variable.language", "variable.parameter"],
        settings: { foreground: r(syntax.variables), fontStyle: "italic" },
      },
      {
        name: "Constant",
        scope: [
          "constant",
          "constant.language",
          "constant.other",
          "variable.other.constant",
        ],
        settings: { foreground: r(syntax.constants) },
      },
      {
        name: "String",
        scope: ["string"],
        settings: { foreground: r(syntax.strings) },
      },
      {
        name: "Number",
        scope: ["constant.numeric"],
        settings: { foreground: r(syntax.numbers) },
      },
      {
        name: "Operator",
        scope: ["keyword.operator"],
        settings: { foreground: r(syntax.operators) },
      },
      {
        name: "Punctuation",
        scope: ["punctuation"],
        settings: { foreground: r(syntax.punctuation) },
      },
      {
        name: "Tag",
        scope: ["entity.name.tag", "punctuation.definition.tag"],
        settings: { foreground: r(syntax.keywords) },
      },
      {
        name: "Attribute",
        scope: ["entity.other.attribute-name"],
        settings: { foreground: r(syntax.variables) },
      },
      {
        name: "Property",
        scope: ["variable.other.property", "support.type.property-name"],
        settings: { foreground: r(syntax.variables) },
      },
    ],
  };
}

/** JSON string form of the theme, used for the copy-pastable export snippet. */
export function toVSCode(scheme: ColorScheme): string {
  return JSON.stringify(toVSCodeTheme(scheme), null, 2);
}
