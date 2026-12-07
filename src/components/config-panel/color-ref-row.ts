import type { ANSIKey, ColorRef } from "../../types";
import { ANSI_KEYS } from "../../types";
import {
  ansiDisplayName,
  isANSIKey,
  isValidHex,
  makeColor,
  normalizeHex,
  resolveColor,
} from "../../color-utils";
import { ConfigState } from "../../state";
import { createColorOptionList } from "./color-option-list";
import { _autoRefreshers, withInternal } from "./shared";

interface ColorRefRowOptions {
  /**
   * Makes the value optional: an extra "Auto" choice (value `undefined`) is
   * offered, whose swatch shows the color currently derived by this getter.
   */
  auto?: () => string;
  /** Reserve the Auto column without offering it, to keep rows aligned. */
  reserveAuto?: boolean;
}

export function createColorRefRow(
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
