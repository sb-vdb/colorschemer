import type { ColorScheme } from "../../types";
import { AREA_KEYS, ANSI_KEYS, SURFACE_STATES } from "../../types";
import { AREA_SPECS, deriveSurface } from "../../areas";
import { resolveColor } from "../../color-utils";
import { ConfigState } from "../../state";
import { createColorOptionHeader } from "./color-option-list";
import { createColorRefRow } from "./color-ref-row";
import { withInternal } from "./shared";

export function buildLayoutTab(scheme: ColorScheme): HTMLElement {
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
