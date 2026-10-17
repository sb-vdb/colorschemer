import type { ColorScheme } from "../types";
import { resolveColor, hexWithOpacity } from "../color-utils";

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

/** Builds the VS Code color theme object from a colorschemer ColorScheme. */
export function toVSCodeTheme(scheme: ColorScheme): VSCodeTheme {
  const { ansi, layout, syntax } = scheme;
  const r = (ref: Parameters<typeof resolveColor>[0]) =>
    resolveColor(ref, ansi).hex;
  const ro = (ref: Parameters<typeof resolveColor>[0], opacity: number) =>
    hexWithOpacity(r(ref), opacity);

  const bg = resolveColor(layout.general.bg, ansi);
  const type: "dark" | "light" = bg.l < 50 ? "dark" : "light";

  return {
    $schema: "vscode://schemas/color-theme",
    name: `${scheme.name} (colorschemer)`,
    type,
    colors: {
      "editor.background": r(layout.general.bg),
      "editor.foreground": r(layout.general.fg),
      "editorCursor.foreground": r(layout.general.active),
      "editor.lineHighlightBackground": ro(layout.panels.bg, 0.25),
      "editor.selectionBackground": ro(layout.selection.bg, 0.4),
      "editor.selectionForeground": r(layout.selection.fg),
      "editor.selectionHighlightBackground": ro(layout.selection.active, 0.25),
      "editorLineNumber.foreground": r(layout.general.fg) + "55",
      "editorLineNumber.activeForeground": r(layout.general.fg),
      "editorIndentGuide.background1": r(layout.borders.color) + "55",
      "editorIndentGuide.activeBackground1": r(layout.borders.color),
      "editorRuler.foreground": r(layout.borders.color) + "55",

      "panel.background": r(layout.panels.bg),
      "panel.border": ro(layout.borders.color, layout.borders.opacity),
      focusBorder: r(layout.panels.active),

      "tab.activeBackground": r(layout.general.bg),
      "tab.inactiveBackground": r(layout.tabs.bg),
      "tab.activeForeground": r(layout.tabs.active),
      "tab.inactiveForeground": r(layout.tabs.fg),
      "editorGroupHeader.tabsBackground": r(layout.tabs.bg),

      "sideBar.background": r(layout.sidebars.bg),
      "sideBar.foreground": r(layout.sidebars.fg),
      "sideBarTitle.foreground": r(layout.sidebars.fg),
      "activityBar.background": r(layout.sidebars.bg),
      "activityBar.foreground": r(layout.sidebars.fg),

      "statusBar.background": r(layout.statusbars.bg),
      "statusBar.foreground": r(layout.statusbars.fg),

      "titleBar.activeBackground": r(layout.panels.bg),
      "titleBar.activeForeground": r(layout.general.fg),

      contrastBorder: ro(layout.borders.color, layout.borders.opacity),
      "widget.border": ro(layout.borders.color, layout.borders.opacity * 0.6),

      "scrollbarSlider.background": r(layout.borders.color) + "80",
      "scrollbarSlider.hoverBackground": r(layout.borders.color),
      "scrollbarSlider.activeBackground": r(layout.panels.active),

      "list.hoverBackground": r(layout.general.fg) + "18",
      "list.activeSelectionBackground": ro(layout.selection.bg, 0.5),
      "list.inactiveSelectionBackground": ro(layout.selection.bg, 0.3),

      foreground: r(layout.general.fg),
      descriptionForeground: r(layout.general.fg) + "99",
      "input.placeholderForeground": r(layout.general.fg) + "66",
      disabledForeground: r(layout.general.fg) + "44",
      "textLink.foreground": r(layout.panels.active),

      "terminal.background": r(layout.general.bg),
      "terminal.foreground": r(layout.general.fg),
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
