import { ConfigState } from "./state";
import { DEFAULT_SCHEME } from "./defaults";
import { resolveColor } from "./color-utils";
import { ANSI_KEYS } from "./types";
import type { ColorRef, ColorScheme } from "./types";
import { mountConfigPanel } from "./components/config-panel";
import { mountPreviewPanel } from "./components/preview-panel";
import { initExportModal } from "./components/export-modal";
import "./coloris/coloris.js";

// ─── CSS custom property bridge ───────────────────────────────────────────────

function applyCSSVars(scheme: ColorScheme): void {
  const root = document.documentElement;
  const { ansi, layout, syntax } = scheme;
  const r = (ref: ColorRef) => resolveColor(ref, ansi).hex;

  // ANSI palette
  for (const key of ANSI_KEYS) {
    root.style.setProperty(`--cs-ansi-${key}`, ansi[key].hex);
  }

  // Layout
  root.style.setProperty("--cs-general-bg", r(layout.general.bg));
  root.style.setProperty("--cs-general-fg", r(layout.general.fg));
  root.style.setProperty("--cs-general-active", r(layout.general.active));
  root.style.setProperty("--cs-panels-bg", r(layout.panels.bg));
  root.style.setProperty("--cs-panels-fg", r(layout.panels.fg));
  root.style.setProperty("--cs-panels-active", r(layout.panels.active));
  root.style.setProperty("--cs-sidebars-bg", r(layout.sidebars.bg));
  root.style.setProperty("--cs-sidebars-fg", r(layout.sidebars.fg));
  root.style.setProperty("--cs-sidebars-active", r(layout.sidebars.active));
  root.style.setProperty("--cs-tabs-bg", r(layout.tabs.bg));
  root.style.setProperty("--cs-tabs-fg", r(layout.tabs.fg));
  root.style.setProperty("--cs-tabs-active", r(layout.tabs.active));
  root.style.setProperty("--cs-statusbars-bg", r(layout.statusbars.bg));
  root.style.setProperty("--cs-statusbars-fg", r(layout.statusbars.fg));
  root.style.setProperty("--cs-statusbars-active", r(layout.statusbars.active));
  root.style.setProperty("--cs-borders-color", r(layout.borders.color));
  root.style.setProperty("--cs-selection-bg", r(layout.selection.bg));
  root.style.setProperty("--cs-selection-fg", r(layout.selection.fg));
  root.style.setProperty("--cs-selection-active", r(layout.selection.active));

  // Syntax
  root.style.setProperty("--cs-syntax-keywords", r(syntax.keywords));
  root.style.setProperty("--cs-syntax-types", r(syntax.types));
  root.style.setProperty("--cs-syntax-functions", r(syntax.functions));
  root.style.setProperty("--cs-syntax-methods", r(syntax.methods));
  root.style.setProperty("--cs-syntax-variables", r(syntax.variables));
  root.style.setProperty("--cs-syntax-constants", r(syntax.constants));
  root.style.setProperty("--cs-syntax-strings", r(syntax.strings));
  root.style.setProperty("--cs-syntax-numbers", r(syntax.numbers));
  root.style.setProperty("--cs-syntax-comments", r(syntax.comments));
  root.style.setProperty("--cs-syntax-operators", r(syntax.operators));
  root.style.setProperty("--cs-syntax-punctuation", r(syntax.punctuation));
}

// ─── Bootstrap ───────────────────────────────────────────────────────────────

ConfigState.init(DEFAULT_SCHEME);
ConfigState.subscribe(applyCSSVars);
applyCSSVars(ConfigState.current);

window.Coloris({
  theme: "pill",
  formatToggle: true,
  onChange: (color, _) => {
    console.log(`The new color is ${color}`);
  },
});

// Mount components
mountConfigPanel(document.getElementById("config-panel")!);
mountPreviewPanel(document.getElementById("preview-panel")!);
initExportModal(document.getElementById("export-modal") as HTMLDialogElement);

// Global keyboard shortcuts
document.addEventListener("keydown", (e) => {
  if ((e.ctrlKey || e.metaKey) && !e.shiftKey && e.key === "z") {
    e.preventDefault();
    ConfigState.undo();
  }
  if (
    (e.ctrlKey || e.metaKey) &&
    (e.key === "y" || (e.shiftKey && e.key === "z"))
  ) {
    e.preventDefault();
    ConfigState.redo();
  }
});
