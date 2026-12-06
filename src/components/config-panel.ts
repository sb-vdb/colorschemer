import type { ANSIKey, ColorRef, ColorScheme } from "../types";
import { ANSI_KEYS, AREA_KEYS, SURFACE_STATES } from "../types";
import { AREA_SPECS, deriveSurface } from "../areas";
import {
  ansiDisplayName,
  deriveOppositeTheme,
  isANSIKey,
  isValidHex,
  makeColor,
  normalizeHex,
  resolveColor,
} from "../color-utils";
import { deriveANSIPalette } from "../palette-deriver";
import { ConfigState } from "../state";
import { saveScheme } from "../storage";
import { openExportModal } from "./export-modal";
import {
  createColorOptionHeader,
  createColorOptionList,
} from "./color-option-list";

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
type TabId = "general" | "layout" | "syntax";
let _activeTab: TabId = "general";

/**
 * Refreshers for "Auto" swatches (which show a derived color). They are re-run
 * after every in-panel change so the swatches follow edits made in other rows
 * without rebuilding the panel (which would close an open color picker).
 */
const _autoRefreshers = new Set<() => void>();

// ─── ANSI palette matrix ────────────────────────────────────────────────────

/**
 * View-only layout of the 16 ANSI colors as a 2 x 8 matrix (rows: normal / light,
 * columns: B/W, gray and the six hues). State and ColorScheme keep the canonical
 * ANSI order; only the presentation is rearranged here.
 */
const PALETTE_COLUMNS: { title: string; normal: ANSIKey; light: ANSIKey }[] = [
  { title: "B/W", normal: "black", light: "white" },
  { title: "gray", normal: "gray", light: "lgray" },
  { title: "red", normal: "red", light: "lred" },
  { title: "green", normal: "green", light: "lgreen" },
  { title: "yellow", normal: "yellow", light: "lyellow" },
  { title: "blue", normal: "blue", light: "lblue" },
  { title: "purple", normal: "purple", light: "lpurple" },
  { title: "cyan", normal: "cyan", light: "lcyan" },
];

function createPaletteSquare(key: ANSIKey, scheme: ColorScheme): HTMLElement {
  const color = scheme.ansi[key];

  // A read-only input styled as a square: Coloris binds to it via
  // [data-coloris] and writes the picked value back into it.
  const square = document.createElement("input");
  square.type = "text";
  square.className = "palette-square";
  square.dataset.coloris = "";
  square.value = color.hex;
  square.readOnly = true;
  square.spellcheck = false;
  square.title = `${ansiDisplayName(key)} ${color.hex}`;
  square.setAttribute("aria-label", ansiDisplayName(key));
  square.style.backgroundColor = color.hex;

  const toHex = () =>
    square.value.startsWith("#") ? square.value : "#" + square.value;

  // Live preview while the picker is being dragged.
  square.addEventListener("input", () => {
    const raw = toHex();
    if (isValidHex(raw)) square.style.backgroundColor = normalizeHex(raw);
  });

  square.addEventListener("change", () => {
    const raw = toHex();
    if (isValidHex(raw)) {
      const norm = normalizeHex(raw);
      square.value = norm;
      square.style.backgroundColor = norm;
      square.title = `${ansiDisplayName(key)} ${norm}`;
      withInternal(() =>
        ConfigState.update(["ansi", key], makeColor(key, norm)),
      );
    } else {
      square.value = color.hex; // revert
      square.style.backgroundColor = color.hex;
    }
  });

  // The input can't hold children, so the checkbox (only visible while colors
  // are being selected for derivation) overlays it from a wrapping cell.
  const cell = document.createElement("div");
  cell.className = "palette-cell";
  cell.appendChild(square);

  const check = document.createElement("input");
  check.type = "checkbox";
  check.className = "palette-check";
  check.dataset["ansiKey"] = key;
  check.title = `Use ${ansiDisplayName(key)} for derivation`;
  check.setAttribute("aria-label", `Select ${ansiDisplayName(key)}`);
  cell.appendChild(check);

  return cell;
}

function createPaletteMatrix(scheme: ColorScheme): HTMLElement {
  const grid = document.createElement("div");
  grid.className = "palette-matrix";

  const heading = (text: string, className: string) => {
    const el = document.createElement("span");
    el.className = `palette-heading ${className}`;
    el.textContent = text;
    return el;
  };

  // Header row: empty corner + column titles.
  grid.appendChild(document.createElement("span"));
  for (const col of PALETTE_COLUMNS) {
    grid.appendChild(heading(col.title, "palette-col-heading"));
  }

  for (const rowId of ["normal", "light"] as const) {
    grid.appendChild(heading(rowId, "palette-row-heading"));
    for (const col of PALETTE_COLUMNS) {
      grid.appendChild(createPaletteSquare(col[rowId], scheme));
    }
  }

  return grid;
}

// ─── ColorRef row (used by Layout & Syntax) ──────────────────────────────────
// ─── ColorRef row (used by Layout, Accent, Status & Syntax) ────────────────────────────────────────

interface ColorRefRowOptions {
  /**
   * Makes the value optional: an extra "Auto" choice (value `undefined`) is
   * offered, whose swatch shows the color currently derived by this getter.
   */
  auto?: () => string;
  /** Reserve the Auto column without offering it, to keep rows aligned. */
  reserveAuto?: boolean;
}

function createColorRefRow(
  label: string,
  initial: ColorRef | undefined,
  onChange: (ref: ColorRef | undefined) => void,
  opts: ColorRefRowOptions = {},
): HTMLElement {
  const row = document.createElement("div");
  row.className = "color-ref-row";

  const lbl = document.createElement("label");
  lbl.className = "ref-label";
  lbl.textContent = label;
  row.appendChild(lbl);

  const CUSTOM_ID = "custom";
  const AUTO_ID = "auto";
  const { auto } = opts;
  const hasAutoColumn = !!auto || !!opts.reserveAuto;
  const ansi = () => ConfigState.current.ansi;
  const hexOf = (ref: ColorRef | undefined) =>
    ref === undefined ? (auto?.() ?? "#000000") : resolveColor(ref, ansi()).hex;

  const selectedId = (ref: ColorRef | undefined) =>
    ref === undefined ? AUTO_ID : isANSIKey(ref) ? ref : CUSTOM_ID;

  const optionList = createColorOptionList(
    [
      ...(hasAutoColumn
        ? [
            {
              id: AUTO_ID,
              color: auto?.() ?? "transparent",
              title: "Auto (derived)",
              placeholder: !auto,
            },
          ]
        : []),
      ...ANSI_KEYS.map((k, i) => ({
        id: k,
        color: `var(--cs-ansi-${k})`,
        title: ansiDisplayName(k),
        separated: hasAutoColumn && i === 0,
      })),
      {
        id: CUSTOM_ID,
        color: hexOf(initial),
        title: "Custom…",
        separated: true,
      },
    ],
    selectedId(initial),
    (id) => {
      if (id === AUTO_ID) {
        if (currentRef === undefined) return;
        currentRef = undefined;
        applyUI(currentRef);
        withInternal(() => onChange(undefined));
      } else if (id === CUSTOM_ID) {
        if (currentRef === undefined || isANSIKey(currentRef)) {
          const hex = hexOf(currentRef);
          currentRef = makeColor("custom", hex.slice(0, 7));
          hexInput.value = currentRef.hex;
          optionList.setColor(CUSTOM_ID, currentRef.hex);
          const ref = currentRef;
          withInternal(() => onChange(ref));
        }
        applyUI(currentRef);
        hexInput.click(); // opens the color picker
      } else {
        currentRef = id as ANSIKey;
        applyUI(currentRef);
        const ref = currentRef;
        withInternal(() => onChange(ref));
      }
    },
  );
  row.appendChild(optionList.element);

  const hexInput = document.createElement("input");
  hexInput.type = "text";
  hexInput.className = "hex-input small";
  hexInput.dataset.coloris = "";
  hexInput.maxLength = 7;
  hexInput.spellcheck = false;
  row.appendChild(hexInput);

  let currentRef: ColorRef | undefined = initial;

  function applyUI(ref: ColorRef | undefined) {
    if (ref === undefined) {
      optionList.setSelected(AUTO_ID);
      hexInput.style.display = "none";
    } else if (isANSIKey(ref)) {
      optionList.setSelected(ref);
      hexInput.style.display = "none";
    } else {
      optionList.setSelected(CUSTOM_ID);
      optionList.setColor(CUSTOM_ID, ref.hex);
      hexInput.style.display = "";
      hexInput.value = ref.hex;
    }
  }

  applyUI(initial);

  if (auto) {
    _autoRefreshers.add(() => {
      optionList.setColor(AUTO_ID, auto());
      if (currentRef === undefined) optionList.setColor(CUSTOM_ID, auto());
    });
  }

  hexInput.addEventListener("change", () => {
    const raw = hexInput.value.startsWith("#")
      ? hexInput.value
      : "#" + hexInput.value;
    if (isValidHex(raw)) {
      const norm = normalizeHex(raw);
      hexInput.value = norm;
      const ref = makeColor("custom", norm);
      currentRef = ref;
      applyUI(ref);
      withInternal(() => onChange(ref));
    } else {
      applyUI(currentRef);
    }
  });

  return row;
}

// ─── Tab content builders ────────────────────────────────────────────────────

/**
 * Inline "Generate Palette" row at the bottom of the Base palette group.
 * "Select Colors" puts the group into selection mode (`.selecting`: every
 * square shows a checkbox) and swaps itself for "Derive" / "Cancel". Derive
 * hands the colors of the checked squares to the palette deriver; Cancel just
 * leaves selection mode again.
 */
function createPaletteGenerator(group: HTMLElement): HTMLElement {
  const row = document.createElement("div");
  row.className = "palette-generate";

  const title = document.createElement("span");
  title.className = "palette-generate-title";
  title.textContent = "Generate Palette";
  row.appendChild(title);

  const actions = document.createElement("div");
  actions.className = "palette-generate-actions";
  row.appendChild(actions);

  const selectBtn = document.createElement("button");
  selectBtn.className = "btn accent";
  selectBtn.textContent = "Select Colors";

  const deriveBtn = document.createElement("button");
  deriveBtn.className = "btn accent";
  deriveBtn.textContent = "Derive";

  const cancelBtn = document.createElement("button");
  cancelBtn.className = "btn secondary";
  cancelBtn.textContent = "Cancel";

  const checks = () =>
    Array.from(group.querySelectorAll<HTMLInputElement>(".palette-check"));
  const checkedKeys = () =>
    checks()
      .filter((c) => c.checked)
      .map((c) => c.dataset["ansiKey"] as ANSIKey);

  const updateDerive = () => {
    deriveBtn.disabled = checkedKeys().length === 0;
  };

  const setSelecting = (selecting: boolean) => {
    group.classList.toggle("selecting", selecting);
    checks().forEach((c) => (c.checked = false));
    actions.replaceChildren(
      ...(selecting ? [deriveBtn, cancelBtn] : [selectBtn]),
    );
    updateDerive();
  };

  selectBtn.addEventListener("click", () => setSelecting(true));
  cancelBtn.addEventListener("click", () => setSelecting(false));
  group.addEventListener("change", (e) => {
    if ((e.target as HTMLElement).classList.contains("palette-check")) {
      updateDerive();
    }
  });

  deriveBtn.addEventListener("click", () => {
    const keys = checkedKeys();
    if (keys.length === 0) return;
    const ansi = ConfigState.current.ansi;
    // Replaces the palette; the resulting state change rebuilds the panel,
    // which also leaves selection mode.
    ConfigState.update(
      ["ansi"],
      deriveANSIPalette(keys.map((key) => ansi[key].hex)),
    );
  });

  setSelecting(false);
  return row;
}

/**
 * "Base palette" group with the 2 x 8 matrix and the Generate Palette row,
 * shown at the top of the General tab. Kept as a direct child of the pane like
 * the Accent/Status groups: the `.layout-section:last-child` rule would
 * otherwise strip its bottom border.
 */
function createPaletteSection(scheme: ColorScheme): HTMLElement {
  const group = document.createElement("div");
  group.className = "layout-section";

  const title = document.createElement("h4");
  title.className = "section-title";
  title.textContent = "Base palette";
  group.appendChild(title);

  const rowsHint = document.createElement("p");
  rowsHint.className = "section-hint";
  rowsHint.textContent =
    "16 terminal colors. Layout and Syntax fields inherit from these by default.";
  group.appendChild(rowsHint);

  group.appendChild(createPaletteMatrix(scheme));
  group.appendChild(createPaletteGenerator(group));

  return group;
}

function buildLayoutTab(scheme: ColorScheme): HTMLElement {
  const pane = document.createElement("div");
  pane.className = "tab-pane";
  pane.dataset["tab"] = "layout";

  const hint = document.createElement("p");
  hint.className = "section-hint";
  hint.textContent =
    "Each area has a base surface. State rows (hover, active, focus, …) are derived from it; pick a color to override, or Auto to go back to the derived value.";
  pane.appendChild(hint);

  AREA_KEYS.forEach((key) => {
    const area = scheme.layout[key];
    const spec = AREA_SPECS[key];

    const section = document.createElement("div");
    section.className = "layout-section";

    const heading = document.createElement("h4");
    heading.className = "section-title";
    heading.textContent = spec.label;
    section.appendChild(heading);
    section.appendChild(createColorOptionHeader(ANSI_KEYS.length, true));

    // Base surface: bg/fg are required, border falls back to the global one.
    section.appendChild(
      createColorRefRow(
        "bg",
        area.base.bg,
        (ref) => ConfigState.update(["layout", key, "base", "bg"], ref),
        { reserveAuto: true },
      ),
    );
    section.appendChild(
      createColorRefRow(
        "fg",
        area.base.fg,
        (ref) => ConfigState.update(["layout", key, "base", "fg"], ref),
        { reserveAuto: true },
      ),
    );
    section.appendChild(
      createColorRefRow(
        "border",
        area.base.border,
        (ref) => ConfigState.update(["layout", key, "base", "border"], ref),
        {
          auto: () =>
            resolveColor(
              ConfigState.current.layout.borders.color,
              ConfigState.current.ansi,
            ).hex,
        },
      ),
    );

    // State overrides, limited to what makes sense for this kind of area.
    SURFACE_STATES.forEach((state) => {
      const props = spec.editable[state];
      if (!props || props.length === 0) return;

      const title = document.createElement("div");
      title.className = "state-title";
      title.textContent = `on ${state}`;
      section.appendChild(title);

      props.forEach((prop) => {
        section.appendChild(
          createColorRefRow(
            prop,
            area.states?.[state]?.[prop],
            (ref) =>
              ConfigState.update(["layout", key, "states", state, prop], ref),
            {
              auto: () => deriveSurface(ConfigState.current, key, state)[prop],
            },
          ),
        );
      });
    });

    pane.appendChild(section);
  });

  // Borders (OpaqueColor)
  const bordersSection = document.createElement("div");
  bordersSection.className = "layout-section";
  const bHeading = document.createElement("h4");
  bHeading.className = "section-title";
  bHeading.textContent = "Borders";
  bordersSection.appendChild(bHeading);
  bordersSection.appendChild(createColorOptionHeader(ANSI_KEYS.length));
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

  pane.appendChild(createColorOptionHeader(ANSI_KEYS.length));

  syntaxKeys.forEach((key) => {
    pane.appendChild(
      createColorRefRow(key, scheme.syntax[key], (ref) =>
        ConfigState.update(["syntax", key], ref),
      ),
    );
  });

  return pane;
}

/** General tab: the base palette, followed by the Accent and Status groups of ColorRefs. */
function buildGeneralTab(scheme: ColorScheme): HTMLElement {
  const pane = document.createElement("div");
  pane.className = "tab-pane";
  pane.dataset["tab"] = "general";

  pane.appendChild(createPaletteSection(scheme));

  const groups: {
    id: "accent" | "status";
    title: string;
    hint: string;
  }[] = [
    {
      id: "accent",
      title: "Accent",
      hint: "Interaction colors that belong to no particular area: primary drives focus rings and selected-item tints, cursor and link are used by editors and terminals.",
    },
    {
      id: "status",
      title: "Status",
      hint: "Semantic status colors for diagnostics, version control and notifications. Exported to targets that support them.",
    },
  ];

  groups.forEach(({ id, title, hint }) => {
    const section = document.createElement("div");
    section.className = "layout-section";

    const heading = document.createElement("h4");
    heading.className = "section-title";
    heading.textContent = title;
    section.appendChild(heading);

    const hintEl = document.createElement("p");
    hintEl.className = "section-hint";
    hintEl.textContent = hint;
    section.appendChild(hintEl);

    section.appendChild(createColorOptionHeader(ANSI_KEYS.length));

    const group = scheme[id] as Record<string, ColorRef>;
    Object.keys(group).forEach((key) => {
      section.appendChild(
        createColorRefRow(key, group[key], (ref) =>
          ConfigState.update([id, key], ref),
        ),
      );
    });

    pane.appendChild(section);
  });

  return pane;
}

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
    "Save as default. Simply reload page to reset to last saved default.";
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

// ─── Full panel builder ──────────────────────────────────────────────

/** Per-character palette for the first 5 chars of the "colorschemer" logo. */
const LOGO_CHAR_COLORS: ANSIKey[] = ["red", "green", "yellow", "blue", "purple"];

function buildPanel(container: HTMLElement, scheme: ColorScheme): void {
  container.innerHTML = "";
  _autoRefreshers.clear();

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

  // ── Tabs ─────────────────────────────────────────────────────────────────────
  const tabBar = document.createElement("div");
  tabBar.className = "panel-tabs";

  const tabDefs: { id: TabId; label: string }[] = [
    { id: "general", label: "General" },
    { id: "layout", label: "Layout" },
    { id: "syntax", label: "Syntax" },
  ];

  const panes: HTMLElement[] = [
    buildGeneralTab(scheme),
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
}

// ─── Public API ──────────────────────────────────────────────────────────────

export function mountConfigPanel(container: HTMLElement): void {
  buildPanel(container, ConfigState.current);

  ConfigState.subscribe((scheme) => {
    if (!_isInternalUpdate) {
      // External change (undo / redo / import) — rebuild the whole panel.
      buildPanel(container, scheme);
    } else {
      _autoRefreshers.forEach((refresh) => refresh());
    }
  });
}
