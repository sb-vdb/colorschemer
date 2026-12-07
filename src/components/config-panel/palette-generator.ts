import type { ANSIKey } from "../../types";
import { deriveANSIPalette } from "../../palette-deriver";
import { ConfigState } from "../../state";

/**
 * Inline "Generate Palette" row at the bottom of the Base palette group.
 * "Select Colors" puts the group into selection mode (`.selecting`: every
 * square shows a checkbox) and swaps itself for "Derive" / "Cancel". Derive
 * hands the colors of the checked squares to the palette deriver; Cancel just
 * leaves selection mode again.
 */
export function createPaletteGenerator(group: HTMLElement): HTMLElement {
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
