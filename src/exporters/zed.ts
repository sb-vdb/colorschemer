import type { ColorScheme } from "../types";
import {
  resolveColor,
  hexToHSL,
  hexWithOpacity,
  mixHex,
} from "../color-utils";
import { resolveSurface } from "../areas";

/** Replaces/appends a 2-digit hex alpha on a `#rrggbb[aa]` color. */
const withAA = (hex: string, aa: string) => hex.slice(0, 7) + aa;

export function toZed(scheme: ColorScheme): string {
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
  const sidebarsActive = resolveSurface(scheme, "sidebars", "active");
  const sidebarsSelected = resolveSurface(scheme, "sidebars", "selected");
  const tabs = resolveSurface(scheme, "tabs");
  const tabsActive = resolveSurface(scheme, "tabs", "active");
  const statusbar = resolveSurface(scheme, "statusbar");
  const buttons = resolveSurface(scheme, "buttons");
  const buttonsHover = resolveSurface(scheme, "buttons", "hover");
  const buttonsActive = resolveSurface(scheme, "buttons", "active");
  const buttonsSelected = resolveSurface(scheme, "buttons", "selected");
  const buttonsDisabled = resolveSurface(scheme, "buttons", "disabled");
  const selection = resolveSurface(scheme, "selection");

  const border = r(layout.borders.color);
  const primary = r(accent.primary);
  const cursor = r(accent.cursor);

  const appearance = hexToHSL(editor.bg).l < 50 ? "dark" : "light";

  /** error/warning/success/info → Zed's `<name>`, `.background`, `.border` triple. */
  const statusEntries = (name: string, hex: string) => ({
    [name]: hex,
    [`${name}.background`]: mixHex(editor.bg, hex, 0.15),
    [`${name}.border`]: mixHex(editor.bg, hex, 0.4),
  });

  const theme = {
    $schema: "https://zed.dev/schema/themes/v0.1.0.json",
    name: `${scheme.name} (colorschemer)`,
    author: "colorschemer",
    themes: [
      {
        name: scheme.name,
        appearance,
        style: {
          // Core editor
          background: editor.bg,
          foreground: editor.fg,
          "editor.background": editor.bg,
          "editor.foreground": editor.fg,
          "editor.active_line.background": withAA(panels.bg, "40"),
          "editor.line_number": withAA(editor.fg, "55"),
          "editor.active_line_number": editor.fg,
          "editor.indent_guide": withAA(border, "55"),
          "editor.indent_guide_active": border,
          "editor.wrap_guide": withAA(border, "55"),

          // Cursor & selection
          players: [
            {
              cursor,
              background: cursor,
              selection: withAA(selection.bg, "66"),
            },
          ],

          // Panels & UI chrome
          "panel.background": panels.bg,
          "panel.focused_border": panelsFocus.border,
          "pane.focused_border": panelsFocus.border,

          // Tab bar
          "tab_bar.background": tabs.bg,
          "tab.active_background": tabsActive.bg,
          "tab.inactive_background": tabs.bg,
          "tab.active_foreground": tabsActive.fg,
          "tab.inactive_foreground": tabs.fg,

          // Sidebar / project panel
          "sidebar.background": sidebars.bg,
          "project_panel.background": sidebars.bg,
          "project_panel.foreground": sidebars.fg,

          // Status bar
          "status_bar.background": statusbar.bg,

          // Title bar
          "title_bar.background": panels.bg,

          // Borders
          border: ro(layout.borders.color, layout.borders.opacity),
          "border.variant": ro(
            layout.borders.color,
            layout.borders.opacity * 0.6,
          ),
          "border.focused": panelsFocus.border,
          "border.selected": primary,

          // Scrollbar
          "scrollbar.thumb.background": withAA(border, "80"),
          "scrollbar.thumb.hover_background": border,
          "scrollbar.track.background": panels.bg,

          // Interactive elements (buttons)
          "element.background": buttons.bg,
          "element.hover": buttonsHover.bg,
          "element.active": buttonsActive.bg,
          "element.selected": buttonsSelected.bg,
          "element.disabled": buttonsDisabled.bg,

          // Ghost elements (list items, transparent buttons)
          "ghost_element.hover": sidebarsHover.bg,
          "ghost_element.active": sidebarsActive.bg,
          "ghost_element.selected": sidebarsSelected.bg,

          // Text
          text: editor.fg,
          "text.muted": withAA(editor.fg, "99"),
          "text.placeholder": withAA(editor.fg, "66"),
          "text.disabled": withAA(editor.fg, "44"),
          "text.accent": primary,

          // Status
          ...statusEntries("error", r(status.error)),
          ...statusEntries("warning", r(status.warning)),
          ...statusEntries("success", r(status.success)),
          ...statusEntries("info", r(status.info)),
          created: r(status.success),
          modified: r(status.warning),
          deleted: r(status.error),

          // Terminal ANSI
          "terminal.background": editor.bg,
          "terminal.foreground": editor.fg,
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
