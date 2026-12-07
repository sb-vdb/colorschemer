import type { ANSIKey, ColorScheme } from "../../types";
import { deriveOppositeTheme } from "../../color-utils";
import { ConfigState } from "../../state";
import { saveScheme } from "../../storage";
import { openExportModal } from "../export-modal";
import { withInternal } from "./shared";

// ─── Export Dropdown ──────────────────────────────────────────────────
function createExportDropdown(): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "export-dropdown";

  const toggleBtn = document.createElement("button");
  toggleBtn.className = "icon-btn accent export-dropdown-toggle";
  toggleBtn.title = "Export to app format";
  toggleBtn.textContent = "⧉ Export to...";
  toggleBtn.setAttribute("aria-haspopup", "true");
  toggleBtn.setAttribute("aria-expanded", "false");

  const menu = document.createElement("div");
  menu.className = "export-dropdown-menu";

  const formats: { format: "ghostty" | "zed" | "vscode"; label: string }[] = [
    { format: "ghostty", label: "Ghostty" },
    { format: "zed", label: "Zed" },
    { format: "vscode", label: "VS Code" },
  ];

  const closeMenu = () => {
    menu.classList.remove("open");
    toggleBtn.setAttribute("aria-expanded", "false");
  };

  formats.forEach(({ format, label }) => {
    const item = document.createElement("button");
    item.className = "export-dropdown-item";
    item.textContent = label;
    item.addEventListener("click", () => {
      const tab = document.querySelector<HTMLElement>(
        `.export-tab[data-format="${format}"]`,
      );
      tab?.click();
      openExportModal(ConfigState.current);
      closeMenu();
    });
    menu.appendChild(item);
  });

  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = menu.classList.toggle("open");
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
  });

  document.addEventListener("click", (e) => {
    if (!wrapper.contains(e.target as Node)) {
      closeMenu();
    }
  });

  wrapper.appendChild(toggleBtn);
  wrapper.appendChild(menu);
  return wrapper;
}

// ─── Config Panel Themes ─────────────────────────────────────────────
// The visual theme of the config panel itself (not the scheme being edited).
// Each theme overrides the --app-* CSS variables on #config-panel via its
// data-panel-theme attribute; see style.css.

interface PanelThemeDef {
  id: string;
  label: string;
}

const PANEL_THEMES: PanelThemeDef[] = [
  { id: "solarized", label: "Solarized" },
  { id: "neutral", label: "Neutral" },
];

const PANEL_THEME_STORAGE_KEY = "colorschemer.panelTheme";

function getStoredPanelThemeIndex(): number {
  const stored = localStorage.getItem(PANEL_THEME_STORAGE_KEY);
  const idx = PANEL_THEMES.findIndex((t) => t.id === stored);
  return idx >= 0 ? idx : 0;
}

function createPanelThemeSwitcher(container: HTMLElement): HTMLElement {
  let idx = getStoredPanelThemeIndex();

  const item = document.createElement("button");
  item.className = "export-dropdown-item";
  item.title = "Click to switch between panel themes";

  const applyTheme = () => {
    const theme = PANEL_THEMES[idx];
    container.dataset["panelTheme"] = theme.id;
    localStorage.setItem(PANEL_THEME_STORAGE_KEY, theme.id);
    item.textContent = `\u2600  switch solarized`;
  };

  item.addEventListener("click", () => {
    idx = (idx + 1) % PANEL_THEMES.length;
    applyTheme();
  });

  applyTheme();
  return item;
}

// ─── App Settings Dropdown ────────────────────────────────────────────
function createAppSettingsDropdown(container: HTMLElement): HTMLElement {
  const wrapper = document.createElement("div");
  wrapper.className = "app-settings-dropdown";

  const toggleBtn = document.createElement("button");
  toggleBtn.className = "icon-btn";
  toggleBtn.title = "App settings";
  toggleBtn.textContent = "\u2699"; // ⚙
  toggleBtn.setAttribute("aria-haspopup", "true");
  toggleBtn.setAttribute("aria-expanded", "false");

  const menu = document.createElement("div");
  menu.className = "export-dropdown-menu";

  menu.appendChild(createPanelThemeSwitcher(container));

  const closeMenu = () => {
    menu.classList.remove("open");
    toggleBtn.setAttribute("aria-expanded", "false");
  };

  toggleBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    const isOpen = menu.classList.toggle("open");
    toggleBtn.setAttribute("aria-expanded", String(isOpen));
  });

  document.addEventListener("click", (e) => {
    if (!wrapper.contains(e.target as Node)) {
      closeMenu();
    }
  });

  wrapper.appendChild(toggleBtn);
  wrapper.appendChild(menu);
  return wrapper;
}

// ─── Save-as-default button ──────────────────────────────────────────
function createSaveButton(): HTMLElement {
  const saveBtn = document.createElement("button");
  saveBtn.className = "icon-btn";
  saveBtn.title =
    "Save as default to your browser's storage. Simply reload page to reset to last saved default.";
  // Inline SVG floppy disk — follows the button's text color (incl. hover).
  saveBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.25" stroke-linejoin="round" aria-hidden="true">
    <path d="M2 1.5h8.5L14.5 5.5v9H2z"/>
    <path d="M4.5 1.5v3.5h7V1.5"/>
    <rect x="4.5" y="8.5" width="7" height="6"/>
  </svg>`;
  saveBtn.addEventListener("click", () => saveScheme(ConfigState.current));
  return saveBtn;
}

// ─── Theme Switcher ───────────────────────────────────────────────────
function createThemeSwitcher(): HTMLElement {
  const switchBtn = document.createElement("button");
  switchBtn.className = "icon-btn";
  switchBtn.title =
    "Invert theme — flip Layout, Accent, Status & Syntax colors between dark and light (ANSI references swap to their bright/dim counterpart, custom colors have lightness inverted)";
  switchBtn.textContent = "⇅";
  switchBtn.addEventListener("click", () => {
    const derived = deriveOppositeTheme(ConfigState.current);
    // patch applies layout + syntax in a single undo/redo history entry
    ConfigState.patch(derived);
  });
  return switchBtn;
}

// ─── Full header builder ─────────────────────────────────────────────

/** Per-character palette for the first 5 chars of the "colorschemer" logo. */
const LOGO_CHAR_COLORS: ANSIKey[] = ["red", "green", "yellow", "blue", "purple"];

/** Builds the panel header (two toolbar rows) and appends it to the container. */
export function buildHeader(container: HTMLElement, scheme: ColorScheme): void {
  // ── Header: two toolbar rows ──────────────────────────────────────────────
  const header = document.createElement("div");
  header.className = "panel-header";

  // Row 1: logo + global actions
  const row1 = document.createElement("div");
  row1.className = "panel-header-row";

  const logo = document.createElement("h1");
  logo.className = "panel-logo";
  // Color the first 5 chars ("color") with base palette colors, one per char;
  // "schemer" inherits the accent color from .panel-logo.
  LOGO_CHAR_COLORS.forEach((key, i) => {
    const span = document.createElement("span");
    span.style.color = `var(--cs-ansi-${key})`;
    span.textContent = "colorschemer"[i];
    logo.appendChild(span);
  });
  logo.appendChild(document.createTextNode("colorschemer".slice(LOGO_CHAR_COLORS.length)));
  row1.appendChild(logo);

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

  const row1Btns = document.createElement("div");
  row1Btns.className = "btn-group";
  row1Btns.appendChild(createSaveButton());
  row1Btns.appendChild(createAppSettingsDropdown(container));
  row1.appendChild(row1Btns);

  // Row 2: invert/undo/redo + theme name + import/export
  const row2 = document.createElement("div");
  row2.className = "panel-header-row";

  const row2LeftBtns = document.createElement("div");
  row2LeftBtns.className = "btn-group";
  row2LeftBtns.appendChild(createThemeSwitcher());
  row2LeftBtns.appendChild(undoBtn);
  row2LeftBtns.appendChild(redoBtn);
  row2.appendChild(row2LeftBtns);

  const nameInput = document.createElement("input");
  nameInput.type = "text";
  nameInput.id = "scheme-name-input";
  nameInput.className = "scheme-name-input";
  nameInput.value = scheme.name;
  nameInput.placeholder = "Scheme name";
  nameInput.addEventListener("change", () => {
    withInternal(() => ConfigState.update(["name"], nameInput.value));
  });
  row2.appendChild(nameInput);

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
  document.body.appendChild(fileInput);

  const importBtn = document.createElement("button");
  importBtn.className = "icon-btn";
  importBtn.title = "Import JSON";
  importBtn.textContent = "⤒";
  importBtn.addEventListener("click", () => fileInput.click());

  const exportJsonBtn = document.createElement("button");
  exportJsonBtn.className = "icon-btn";
  exportJsonBtn.title = "Export JSON";
  exportJsonBtn.textContent = "⤓";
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

  const row2RightBtns = document.createElement("div");
  row2RightBtns.className = "btn-group";
  row2RightBtns.appendChild(importBtn);
  row2RightBtns.appendChild(exportJsonBtn);
  row2RightBtns.appendChild(createExportDropdown());
  row2.appendChild(row2RightBtns);
  header.appendChild(row1);
  header.appendChild(row2);
  container.appendChild(header);
}
