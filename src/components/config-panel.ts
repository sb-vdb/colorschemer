import type { ANSIKey, ColorRef, ColorScheme } from "../types";
import { ANSI_KEYS } from "../types";
import {
  deriveANSIPalette,
  deriveOppositeTheme,
  hexToHSL,
  isANSIKey,
  isValidHex,
  makeColor,
  nearestXTermKey,
  normalizeHex,
  resolveColor,
} from "../color-utils";
import { ConfigState } from "../state";
import { openExportModal } from "./export-modal";

/**
 * Flag that prevents the state-change subscription from triggering a full
 * rebuild when the config panel itself is the source of the change.
 */
let _isInternalUpdate = false;

function withInternal(fn: () => void) {
  _isInternalUpdate = true;
  fn();
  _isInternalUpdate = false;
}

// Persisted tab so rebuilds don't reset the user's active tab.
let _activeTab: "ansi" | "layout" | "syntax" = "ansi";

// ─── ANSI color row ─────────────────────────────────────────────────────────

function createANSIRow(key: ANSIKey, scheme: ColorScheme): HTMLElement {
  const color = scheme.ansi[key];
  const row = document.createElement("div");
  row.className = "ansi-row";

  const picker = document.createElement("input");
  picker.type = "color";
  picker.className = "color-picker";
  picker.value = color.hex;
  picker.title = key;

  const label = document.createElement("span");
  label.className = "color-name";
  label.textContent = key;

  const hexInput = document.createElement("input");
  hexInput.type = "text";
  hexInput.className = "hex-input";
  hexInput.value = color.hex;
  hexInput.maxLength = 7;
  hexInput.spellcheck = false;

  picker.addEventListener("input", () => {
    hexInput.value = picker.value;
    withInternal(() =>
      ConfigState.update(["ansi", key], makeColor(key, picker.value)),
    );
  });

  hexInput.addEventListener("change", () => {
    const raw = hexInput.value.startsWith("#")
      ? hexInput.value
      : "#" + hexInput.value;
    if (isValidHex(raw)) {
      const norm = normalizeHex(raw);
      hexInput.value = norm;
      picker.value = norm;
      withInternal(() =>
        ConfigState.update(["ansi", key], makeColor(key, norm)),
      );
    } else {
      hexInput.value = color.hex; // revert
    }
  });

  row.appendChild(picker);
  row.appendChild(label);
  row.appendChild(hexInput);
  return row;
}

// ─── ColorRef row (used by Layout & Syntax) ──────────────────────────────────

function createColorRefRow(
  label: string,
  initial: ColorRef,
  onChange: (ref: ColorRef) => void,
): HTMLElement {
  const row = document.createElement("div");
  row.className = "color-ref-row";

  const lbl = document.createElement("label");
  lbl.className = "ref-label";
  lbl.textContent = label;
  row.appendChild(lbl);

  const swatch = document.createElement("span");
  swatch.className = "ref-swatch";
  row.appendChild(swatch);

  const select = document.createElement("select");
  select.className = "ansi-ref-select";

  ANSI_KEYS.forEach((k) => {
    const opt = document.createElement("option");
    opt.value = k;
    opt.textContent = k;
    select.appendChild(opt);
  });
  const customOpt = document.createElement("option");
  customOpt.value = "custom";
  customOpt.textContent = "Custom…";
  select.appendChild(customOpt);
  row.appendChild(select);

  const picker = document.createElement("input");
  picker.type = "color";
  picker.className = "color-picker small";
  row.appendChild(picker);

  const hexInput = document.createElement("input");
  hexInput.type = "text";
  hexInput.className = "hex-input small";
  hexInput.maxLength = 7;
  hexInput.spellcheck = false;
  row.appendChild(hexInput);

  let currentRef: ColorRef = initial;

  function applySwatch(ref: ColorRef) {
    if (isANSIKey(ref)) {
      swatch.style.setProperty("background-color", `var(--cs-ansi-${ref})`);
    } else {
      swatch.style.backgroundColor = ref.hex;
    }
  }

  function applyUI(ref: ColorRef) {
    if (isANSIKey(ref)) {
      select.value = ref;
      picker.style.display = "none";
      hexInput.style.display = "none";
    } else {
      select.value = "custom";
      picker.style.display = "";
      hexInput.style.display = "";
      picker.value = ref.hex;
      hexInput.value = ref.hex;
    }
    applySwatch(ref);
  }

  applyUI(initial);

  select.addEventListener("change", () => {
    if (select.value === "custom") {
      const hex = resolveColor(currentRef, ConfigState.current.ansi).hex;
      picker.style.display = "";
      hexInput.style.display = "";
      picker.value = hex;
      hexInput.value = hex;
      currentRef = makeColor("custom", hex);
    } else {
      picker.style.display = "none";
      hexInput.style.display = "none";
      currentRef = select.value as ANSIKey;
    }
    applySwatch(currentRef);
    withInternal(() => onChange(currentRef));
  });

  picker.addEventListener("input", () => {
    hexInput.value = picker.value;
    currentRef = makeColor("custom", picker.value);
    swatch.style.backgroundColor = picker.value;
    withInternal(() => onChange(currentRef));
  });

  hexInput.addEventListener("change", () => {
    const raw = hexInput.value.startsWith("#")
      ? hexInput.value
      : "#" + hexInput.value;
    if (isValidHex(raw)) {
      const norm = normalizeHex(raw);
      hexInput.value = norm;
      picker.value = norm;
      currentRef = makeColor("custom", norm);
      swatch.style.backgroundColor = norm;
      withInternal(() => onChange(currentRef));
    } else {
      if (isANSIKey(currentRef)) {
        hexInput.style.display = "none";
        picker.style.display = "none";
      } else {
        hexInput.value = currentRef.hex;
        picker.value = currentRef.hex;
      }
    }
  });

  return row;
}

// ─── Tab content builders ────────────────────────────────────────────────────

function createPaletteDeriver(): HTMLElement {
  const section = document.createElement("div");
  section.className = "deriver-section";

  const heading = document.createElement("div");
  heading.className = "deriver-heading";
  heading.textContent = "Palette Deriver";
  section.appendChild(heading);

  const hint = document.createElement("p");
  hint.className = "section-hint";
  hint.style.paddingBottom = "0.4rem";
  hint.textContent =
    "Pick a base color — saturation locks, hues spread relative to the nearest xterm color, lightness scales for dark/light mode.";
  section.appendChild(hint);

  const pickerRow = document.createElement("div");
  pickerRow.className = "deriver-row";

  const picker = document.createElement("input");
  picker.type = "color";
  picker.className = "color-picker";
  picker.value = ConfigState.current.ansi.blue.hex;

  const hexInput = document.createElement("input");
  hexInput.type = "text";
  hexInput.className = "hex-input";
  hexInput.value = picker.value;
  hexInput.maxLength = 7;
  hexInput.spellcheck = false;

  const badge = document.createElement("span");
  badge.className = "deriver-badge";

  function updateBadge(hex: string) {
    const { h, l } = hexToHSL(hex);
    const nearest = nearestXTermKey(h);
    const mode = l < 50 ? "dark" : "light";
    badge.textContent = `≈ ${nearest} · ${mode}`;
  }
  updateBadge(picker.value);

  picker.addEventListener("input", () => {
    hexInput.value = picker.value;
    updateBadge(picker.value);
  });

  hexInput.addEventListener("change", () => {
    const raw = hexInput.value.startsWith("#")
      ? hexInput.value
      : "#" + hexInput.value;
    if (isValidHex(raw)) {
      const norm = normalizeHex(raw);
      picker.value = norm;
      hexInput.value = norm;
      updateBadge(norm);
    } else {
      hexInput.value = picker.value;
    }
  });

  const deriveBtn = document.createElement("button");
  deriveBtn.className = "btn accent deriver-btn";
  deriveBtn.textContent = "Derive Palette";
  deriveBtn.addEventListener("click", () => {
    const palette = deriveANSIPalette(picker.value);
    ConfigState.update(["ansi"], palette);
  });

  pickerRow.appendChild(picker);
  pickerRow.appendChild(hexInput);
  pickerRow.appendChild(badge);
  section.appendChild(pickerRow);
  section.appendChild(deriveBtn);

  return section;
}

function buildANSITab(scheme: ColorScheme): HTMLElement {
  const pane = document.createElement("div");
  pane.className = "tab-pane";
  pane.dataset["tab"] = "ansi";

  pane.appendChild(createPaletteDeriver());

  const rowsHint = document.createElement("p");
  rowsHint.className = "section-hint";
  rowsHint.style.paddingTop = "0.5rem";
  rowsHint.textContent =
    "Base palette — 16 terminal colors. Layout and Syntax fields inherit from these by default.";
  pane.appendChild(rowsHint);

  ANSI_KEYS.forEach((key) => {
    pane.appendChild(createANSIRow(key, scheme));
  });

  return pane;
}

function buildLayoutTab(scheme: ColorScheme): HTMLElement {
  const pane = document.createElement("div");
  pane.className = "tab-pane";
  pane.dataset["tab"] = "layout";

  const areas: { key: keyof typeof scheme.layout; label: string }[] = [
    { key: "general", label: "General" },
    { key: "panels", label: "Panels" },
    { key: "sidebars", label: "Sidebars" },
    { key: "tabs", label: "Tabs" },
    { key: "statusbars", label: "Status Bar" },
    { key: "selection", label: "Selection" },
  ];

  areas.forEach(({ key, label }) => {
    const area = scheme.layout[key] as {
      bg: ColorRef;
      fg: ColorRef;
      active: ColorRef;
    };
    const section = document.createElement("div");
    section.className = "layout-section";

    const heading = document.createElement("h4");
    heading.className = "section-title";
    heading.textContent = label;
    section.appendChild(heading);

    section.appendChild(
      createColorRefRow("bg", area.bg, (ref) =>
        ConfigState.update(["layout", key, "bg"], ref),
      ),
    );
    section.appendChild(
      createColorRefRow("fg", area.fg, (ref) =>
        ConfigState.update(["layout", key, "fg"], ref),
      ),
    );
    section.appendChild(
      createColorRefRow("active", area.active, (ref) =>
        ConfigState.update(["layout", key, "active"], ref),
      ),
    );

    pane.appendChild(section);
  });

  // Borders (OpaqueColor)
  const bordersSection = document.createElement("div");
  bordersSection.className = "layout-section";
  const bHeading = document.createElement("h4");
  bHeading.className = "section-title";
  bHeading.textContent = "Borders";
  bordersSection.appendChild(bHeading);
  bordersSection.appendChild(
    createColorRefRow("color", scheme.layout.borders.color, (ref) =>
      ConfigState.update(["layout", "borders", "color"], ref),
    ),
  );

  // Opacity slider
  const opacityRow = document.createElement("div");
  opacityRow.className = "color-ref-row";
  const opLbl = document.createElement("label");
  opLbl.className = "ref-label";
  opLbl.textContent = "opacity";
  const opSlider = document.createElement("input");
  opSlider.type = "range";
  opSlider.className = "opacity-slider";
  opSlider.min = "0";
  opSlider.max = "1";
  opSlider.step = "0.05";
  opSlider.value = String(scheme.layout.borders.opacity);
  const opValue = document.createElement("span");
  opValue.className = "opacity-value";
  opValue.textContent = scheme.layout.borders.opacity.toFixed(2);
  opSlider.addEventListener("input", () => {
    const val = parseFloat(opSlider.value);
    opValue.textContent = val.toFixed(2);
    withInternal(() =>
      ConfigState.update(["layout", "borders", "opacity"], val),
    );
  });
  opacityRow.appendChild(opLbl);
  opacityRow.appendChild(opSlider);
  opacityRow.appendChild(opValue);
  bordersSection.appendChild(opacityRow);

  pane.appendChild(bordersSection);
  return pane;
}

function buildSyntaxTab(scheme: ColorScheme): HTMLElement {
  const pane = document.createElement("div");
  pane.className = "tab-pane";
  pane.dataset["tab"] = "syntax";

  const syntaxKeys = Object.keys(
    scheme.syntax,
  ) as (keyof typeof scheme.syntax)[];

  syntaxKeys.forEach((key) => {
    pane.appendChild(
      createColorRefRow(key, scheme.syntax[key], (ref) =>
        ConfigState.update(["syntax", key], ref),
      ),
    );
  });

  return pane;
}

// ─── Theme Switcher ───────────────────────────────────────────────────

function createThemeSwitcher(): HTMLElement {
  const section = document.createElement("div");
  section.className = "theme-switcher-section";

  const heading = document.createElement("div");
  heading.className = "deriver-heading";
  heading.textContent = "Theme Switcher";
  section.appendChild(heading);

  const hint = document.createElement("p");
  hint.className = "section-hint";
  hint.textContent =
    "Flip Layout & Syntax colors between dark and light — ANSI references swap to their bright/dim counterpart, custom colors have lightness inverted (saturation locked).";
  section.appendChild(hint);

  const row = document.createElement("div");
  row.className = "deriver-row theme-switcher-row";

  const badge = document.createElement("span");
  badge.className = "deriver-badge";

  function updateBadge() {
    const scheme = ConfigState.current;
    const bgColor = resolveColor(scheme.layout.general.bg, scheme.ansi);
    const isDark = bgColor.l < 50;
    badge.textContent = isDark ? "🌙 dark → ☀️ light" : "☀️ light → 🌙 dark";
  }
  updateBadge();

  const switchBtn = document.createElement("button");
  switchBtn.className = "btn accent deriver-btn";
  switchBtn.textContent = "⇅ Invert Theme";
  switchBtn.addEventListener("click", () => {
    const derived = deriveOppositeTheme(ConfigState.current);
    // patch applies layout + syntax in a single undo/redo history entry
    ConfigState.patch(derived);
  });

  row.appendChild(badge);
  section.appendChild(row);
  section.appendChild(switchBtn);

  return section;
}

// ─── Full panel builder ──────────────────────────────────────────────

function buildPanel(container: HTMLElement, scheme: ColorScheme): void {
  container.innerHTML = "";

  // ── Header ──────────────────────────────────────────────────────────────────
  const header = document.createElement("div");
  header.className = "panel-header";

  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.className = "scheme-name-input";
  nameInput.value = scheme.name;
  nameInput.placeholder = "Scheme name";
  nameInput.addEventListener("change", () => {
    withInternal(() => ConfigState.update(["name"], nameInput.value));
  });
  header.appendChild(nameInput);

  const historyBtns = document.createElement("div");
  historyBtns.className = "history-btns";

  const undoBtn = document.createElement("button");
  undoBtn.className = "icon-btn";
  undoBtn.title = "Undo (Ctrl+Z)";
  undoBtn.textContent = "↺";
  undoBtn.disabled = !ConfigState.canUndo;
  undoBtn.addEventListener("click", () => ConfigState.undo());

  const redoBtn = document.createElement("button");
  redoBtn.className = "icon-btn";
  redoBtn.title = "Redo (Ctrl+Y)";
  redoBtn.textContent = "↻";
  redoBtn.disabled = !ConfigState.canRedo;
  redoBtn.addEventListener("click", () => ConfigState.redo());

  historyBtns.appendChild(undoBtn);
  historyBtns.appendChild(redoBtn);
  header.appendChild(historyBtns);
  container.appendChild(header);

  // ── Tabs ─────────────────────────────────────────────────────────────────────
  const tabBar = document.createElement("div");
  tabBar.className = "panel-tabs";

  const tabDefs: { id: "ansi" | "layout" | "syntax"; label: string }[] = [
    { id: "ansi", label: "ANSI" },
    { id: "layout", label: "Layout" },
    { id: "syntax", label: "Syntax" },
  ];

  const panes: HTMLElement[] = [
    buildANSITab(scheme),
    buildLayoutTab(scheme),
    buildSyntaxTab(scheme),
  ];

  tabDefs.forEach(({ id, label }, i) => {
    const btn = document.createElement("button");
    btn.className = "tab-btn" + (id === _activeTab ? " active" : "");
    btn.textContent = label;
    btn.dataset["tab"] = id;
    btn.addEventListener("click", () => {
      _activeTab = id;
      tabBar
        .querySelectorAll(".tab-btn")
        .forEach((b) =>
          b.classList.toggle(
            "active",
            (b as HTMLElement).dataset["tab"] === id,
          ),
        );
      panes.forEach((p) =>
        p.classList.toggle("active", p.dataset["tab"] === id),
      );
    });
    tabBar.appendChild(btn);
    void i; // used below
  });
  container.appendChild(tabBar);

  // ── Tab content ──────────────────────────────────────────────────────────────
  const tabContent = document.createElement("div");
  tabContent.className = "tab-content";
  panes.forEach((p) => {
    if (p.dataset["tab"] === _activeTab) p.classList.add("active");
    tabContent.appendChild(p);
  });
  container.appendChild(tabContent);

  // ── Footer (import / export JSON + export targets) ────────────────────────
  const footer = document.createElement("div");
  footer.className = "panel-footer";

  const jsonBtns = document.createElement("div");
  jsonBtns.className = "footer-row";

  const importBtn = document.createElement("button");
  importBtn.className = "btn secondary";
  importBtn.textContent = "Import JSON";
  const fileInput = document.createElement("input");
  fileInput.type = "file";
  fileInput.accept = ".json,application/json";
  fileInput.style.display = "none";
  fileInput.addEventListener("change", () => {
    const file = fileInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        ConfigState.importJSON(e.target!.result as string);
      } catch {
        alert("Could not parse JSON file.");
      }
    };
    reader.readAsText(file);
    fileInput.value = "";
  });
  importBtn.addEventListener("click", () => fileInput.click());
  document.body.appendChild(fileInput);

  const exportJsonBtn = document.createElement("button");
  exportJsonBtn.className = "btn secondary";
  exportJsonBtn.textContent = "Export JSON";
  exportJsonBtn.addEventListener("click", () => {
    const json = ConfigState.exportJSON();
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${ConfigState.current.name.replace(/\s+/g, "-").toLowerCase()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  });

  jsonBtns.appendChild(importBtn);
  jsonBtns.appendChild(exportJsonBtn);
  footer.appendChild(jsonBtns);

  const exportBtns = document.createElement("div");
  exportBtns.className = "footer-row";

  // Theme switcher — above the export target buttons
  const themeSwitcherRow = document.createElement("div");
  themeSwitcherRow.className = "footer-row";
  themeSwitcherRow.appendChild(createThemeSwitcher());
  footer.appendChild(themeSwitcherRow);

  const exportGhosttyBtn = document.createElement("button");
  exportGhosttyBtn.className = "btn accent";
  exportGhosttyBtn.textContent = "Export Ghostty";
  exportGhosttyBtn.addEventListener("click", () => {
    // Switch modal to ghostty tab before opening
    const ghosttyTab = document.querySelector<HTMLElement>(
      '.export-tab[data-format="ghostty"]',
    );
    ghosttyTab?.click();
    openExportModal(ConfigState.current);
  });

  const exportZedBtn = document.createElement("button");
  exportZedBtn.className = "btn accent";
  exportZedBtn.textContent = "Export Zed";
  exportZedBtn.addEventListener("click", () => {
    const zedTab = document.querySelector<HTMLElement>(
      '.export-tab[data-format="zed"]',
    );
    zedTab?.click();
    openExportModal(ConfigState.current);
  });

  exportBtns.appendChild(exportGhosttyBtn);
  exportBtns.appendChild(exportZedBtn);
  footer.appendChild(exportBtns);

  container.appendChild(footer);
}

// ─── Public API ──────────────────────────────────────────────────────────────

export function mountConfigPanel(container: HTMLElement): void {
  buildPanel(container, ConfigState.current);

  ConfigState.subscribe((scheme) => {
    if (!_isInternalUpdate) {
      // External change (undo / redo / import) — rebuild the whole panel.
      buildPanel(container, scheme);
    }
  });
}
