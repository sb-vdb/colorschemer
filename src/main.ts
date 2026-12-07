import { ConfigState } from "./state";
import { DEFAULT_SCHEME } from "./defaults";
import { loadSavedScheme } from "./storage";
import { resolveColor } from "./color-utils";
import { ANSI_KEYS, AREA_KEYS, SURFACE_PROPS, SURFACE_STATES } from "./types";
import type { ColorRef, ColorScheme } from "./types";
import { resolveSurface } from "./areas";
import { mountConfigPanel } from "./components/config-panel/config-panel";
import { mountPreviewPanel } from "./components/preview-panel";
import { initExportModal } from "./components/export-modal";
import "./coloris/coloris.js";

// ─── CSS custom property bridge ──────────────────────────────────────────────────────────────

/**
 * Emits, for every layout area:
 *   --cs-<area>-<prop>            base surface
 *   --cs-<area>-<state>-<prop>    state surface (override or derived)
 * plus --cs-accent-* and --cs-status-* and the palette/syntax variables.
 */
function applyCSSVars(scheme: ColorScheme): void {
  const root = document.documentElement;
  const { ansi, layout, syntax, accent, status } = scheme;
  const r = (ref: ColorRef) => resolveColor(ref, ansi).hex;
  const set = (name: string, value: string) =>
    root.style.setProperty(`--cs-${name}`, value);

  // ANSI palette
  for (const key of ANSI_KEYS) set(`ansi-${key}`, ansi[key].hex);

  // Layout areas
  for (const area of AREA_KEYS) {
    const base = resolveSurface(scheme, area);
    for (const prop of SURFACE_PROPS) set(`${area}-${prop}`, base[prop]);
    for (const state of SURFACE_STATES) {
      const surface = resolveSurface(scheme, area, state);
      for (const prop of SURFACE_PROPS)
        set(`${area}-${state}-${prop}`, surface[prop]);
    }
  }
  set("borders-color", r(layout.borders.color));

  // Accent & status
  for (const [key, ref] of Object.entries(accent)) set(`accent-${key}`, r(ref));
  for (const [key, ref] of Object.entries(status)) set(`status-${key}`, r(ref));

  // Syntax
  for (const [key, ref] of Object.entries(syntax)) set(`syntax-${key}`, r(ref));
}

// ─── Bootstrap ───────────────────────────────────────────────────────────────

ConfigState.init(loadSavedScheme() ?? DEFAULT_SCHEME);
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
