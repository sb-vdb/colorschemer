import type { ANSIKey, ColorScheme } from "../../types";
import { ansiDisplayName, isValidHex, makeColor, normalizeHex } from "../../color-utils";
import { ConfigState } from "../../state";
import { createPaletteGenerator } from "./palette-generator";
import { withInternal } from "./shared";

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

/**
 * "Base palette" group with the 2 x 8 matrix and the Generate Palette row,
 * shown at the top of the General tab. Kept as a direct child of the pane like
 * the Accent/Status groups: the `.layout-section:last-child` rule would
 * otherwise strip its bottom border.
 */
export function createPaletteSection(scheme: ColorScheme): HTMLElement {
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
