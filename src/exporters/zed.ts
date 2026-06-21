import type { ColorScheme } from "../types";
import { resolveColor, hexWithOpacity } from "../color-utils";

export function toZed(scheme: ColorScheme): string {
  const { ansi, layout, syntax } = scheme;
  const r = (ref: Parameters<typeof resolveColor>[0]) =>
    resolveColor(ref, ansi).hex;
  const ro = (ref: Parameters<typeof resolveColor>[0], opacity: number) =>
    hexWithOpacity(r(ref), opacity);

  const theme = {
    $schema: "https://zed.dev/schema/themes/v0.1.0.json",
    name: `${scheme.name} (colorschemer)`,
    author: "colorschemer",
    themes: [
      {
        name: scheme.name,
        appearance: "dark",
        style: {
          // Core editor
          background: r(layout.general.bg),
          foreground: r(layout.general.fg),
          "editor.background": r(layout.general.bg),
          "editor.foreground": r(layout.general.fg),
          "editor.active_line.background": r(layout.panels.bg) + "40",
          "editor.selection.background": ro(layout.selection.bg, 0.4),
          "editor.selection.border": r(layout.selection.active),
          "editor.line_number": r(layout.general.fg) + "55",
          "editor.active_line_number": r(layout.general.fg),
          "editor.indent_guide": r(layout.borders.color) + "55",
          "editor.indent_guide_active": r(layout.borders.color),
          "editor.wrap_guide": r(layout.borders.color) + "55",

          // Panels & UI chrome
          "panel.background": r(layout.panels.bg),
          "panel.focused_border": r(layout.panels.active),
          "pane.focused_border": r(layout.panels.active),

          // Tab bar
          "tab_bar.background": r(layout.tabs.bg),
          "tab.active_background": r(layout.general.bg),
          "tab.inactive_background": r(layout.tabs.bg),
          "tab.active_foreground": r(layout.tabs.active),
          "tab.inactive_foreground": r(layout.tabs.fg),

          // Sidebar / project panel
          "sidebar.background": r(layout.sidebars.bg),
          "project_panel.background": r(layout.sidebars.bg),
          "project_panel.foreground": r(layout.sidebars.fg),

          // Status bar
          "status_bar.background": r(layout.statusbars.bg),

          // Title bar
          "title_bar.background": r(layout.panels.bg),

          // Borders
          border: ro(layout.borders.color, layout.borders.opacity),
          "border.variant": ro(layout.borders.color, layout.borders.opacity * 0.6),
          "border.focused": r(layout.panels.active),
          "border.selected": r(layout.panels.active),

          // Scrollbar
          "scrollbar.thumb.background": r(layout.borders.color) + "80",
          "scrollbar.thumb.hover_background": r(layout.borders.color),
          "scrollbar.track.background": r(layout.panels.bg),

          // Interactive elements
          "element.background": r(layout.panels.bg),
          "element.hover": r(layout.general.fg) + "18",
          "element.selected": ro(layout.selection.bg, 0.3),
          "element.active": ro(layout.selection.bg, 0.5),

          // Text
          text: r(layout.general.fg),
          "text.muted": r(layout.general.fg) + "99",
          "text.placeholder": r(layout.general.fg) + "66",
          "text.disabled": r(layout.general.fg) + "44",
          "text.accent": r(layout.panels.active),

          // Terminal ANSI
          "terminal.background": r(layout.general.bg),
          "terminal.foreground": r(layout.general.fg),
          "terminal.ansi.black":          ansi.black.hex,
          "terminal.ansi.red":            ansi.red.hex,
          "terminal.ansi.green":          ansi.green.hex,
          "terminal.ansi.yellow":         ansi.yellow.hex,
          "terminal.ansi.blue":           ansi.blue.hex,
          "terminal.ansi.magenta":        ansi.purple.hex,
          "terminal.ansi.cyan":           ansi.cyan.hex,
          "terminal.ansi.white":          ansi.lgray.hex,
          "terminal.ansi.bright_black":   ansi.gray.hex,
          "terminal.ansi.bright_red":     ansi.lred.hex,
          "terminal.ansi.bright_green":   ansi.lgreen.hex,
          "terminal.ansi.bright_yellow":  ansi.lyellow.hex,
          "terminal.ansi.bright_blue":    ansi.lblue.hex,
          "terminal.ansi.bright_magenta": ansi.lpurple.hex,
          "terminal.ansi.bright_cyan":    ansi.lcyan.hex,
          "terminal.ansi.bright_white":   ansi.white.hex,

          // Syntax highlighting
          syntax: {
            keyword:          { color: r(syntax.keywords),    font_style: null,     font_weight: null },
            type:             { color: r(syntax.types),       font_style: null,     font_weight: null },
            "type.builtin":   { color: r(syntax.types),       font_style: null,     font_weight: null },
            function:         { color: r(syntax.functions),   font_style: null,     font_weight: null },
            "function.method":{ color: r(syntax.methods),     font_style: null,     font_weight: null },
            variable:         { color: r(syntax.variables),   font_style: null,     font_weight: null },
            "variable.special":{ color: r(syntax.variables),  font_style: "italic", font_weight: null },
            constant:         { color: r(syntax.constants),   font_style: null,     font_weight: null },
            string:           { color: r(syntax.strings),     font_style: null,     font_weight: null },
            number:           { color: r(syntax.numbers),     font_style: null,     font_weight: null },
            comment:          { color: r(syntax.comments),    font_style: "italic", font_weight: null },
            operator:         { color: r(syntax.operators),   font_style: null,     font_weight: null },
            punctuation:      { color: r(syntax.punctuation), font_style: null,     font_weight: null },
            tag:              { color: r(syntax.keywords),    font_style: null,     font_weight: null },
            attribute:        { color: r(syntax.variables),   font_style: null,     font_weight: null },
            property:         { color: r(syntax.variables),   font_style: null,     font_weight: null },
          },
        },
      },
    ],
  };

  return JSON.stringify(theme, null, 2);
}
