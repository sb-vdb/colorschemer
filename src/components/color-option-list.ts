export interface ColorOption {
  id: string;
  /** Any CSS color value, e.g. "#ff0000" or "var(--cs-ansi-red)". */
  color: string;
  /** Shown as tooltip / accessible name only. */
  title: string;
  /** Adds extra spacing before this option. */
  separated?: boolean;
  /** Invisible, non-interactive spacer that keeps columns aligned across rows. */
  placeholder?: boolean;
}

export interface ColorOptionList {
  element: HTMLElement;
  setSelected(id: string): void;
  setColor(id: string, color: string): void;
}

/**
 * Column titles ("Color palette" / "Custom") that line up with the columns of
 * the rows built by `createColorOptionList` inside a `.color-ref-row`.
 * `paletteCount` is the number of non-separated options. With `withAuto`, an
 * additional leading "Auto" column is added (for rows that can fall back to a
 * derived value).
 */
export function createColorOptionHeader(
  paletteCount: number,
  withAuto = false,
): HTMLElement {
  const header = document.createElement("div");
  header.className = "color-option-header";

  const spacer = document.createElement("span");
  spacer.className = "ref-label";
  header.appendChild(spacer);

  const cols = document.createElement("div");
  cols.className = "color-option-list";

  if (withAuto) {
    const auto = document.createElement("span");
    auto.className = "color-option-title";
    auto.textContent = "Auto";
    auto.style.width = "var(--color-option-size)";
    cols.appendChild(auto);
  }

  const palette = document.createElement("span");
  palette.className = "color-option-title" + (withAuto ? " separated" : "");
  palette.textContent = "Color palette";
  palette.style.width = `calc(${paletteCount} * var(--color-option-size) + ${paletteCount - 1} * var(--color-option-gap))`;

  const custom = document.createElement("span");
  custom.className = "color-option-title separated";
  custom.textContent = "Custom";
  custom.style.width = "var(--color-option-size)";

  cols.append(palette, custom);
  header.appendChild(cols);
  return header;
}

/**
 * Horizontal list of square, unlabeled color buttons acting as a single-choice
 * selector. `onSelect` fires on every click, including on the already-selected
 * option, so callers can react to re-clicks (e.g. to reopen a color picker).
 */
export function createColorOptionList(
  options: ColorOption[],
  selectedId: string,
  onSelect: (id: string) => void,
): ColorOptionList {
  const element = document.createElement("div");
  element.className = "color-option-list";
  element.setAttribute("role", "radiogroup");

  const buttons = new Map<string, HTMLButtonElement>();

  for (const opt of options) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "color-option";
    if (opt.separated) btn.classList.add("separated");
    if (opt.placeholder) {
      btn.classList.add("placeholder");
      btn.disabled = true;
      btn.tabIndex = -1;
      btn.setAttribute("aria-hidden", "true");
    }
    btn.title = opt.title;
    btn.setAttribute("role", "radio");
    btn.setAttribute("aria-label", opt.title);
    btn.style.backgroundColor = opt.color;
    btn.addEventListener("click", () => onSelect(opt.id));
    buttons.set(opt.id, btn);
    element.appendChild(btn);
  }

  function setSelected(id: string) {
    buttons.forEach((btn, key) => {
      const active = key === id;
      btn.classList.toggle("selected", active);
      btn.setAttribute("aria-checked", String(active));
    });
  }

  function setColor(id: string, color: string) {
    const btn = buttons.get(id);
    if (btn) btn.style.backgroundColor = color;
  }

  setSelected(selectedId);
  return { element, setSelected, setColor };
}
