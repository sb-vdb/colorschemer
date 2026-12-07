import type { ColorRef, ColorScheme } from "../../types";
import { ANSI_KEYS } from "../../types";
import { ConfigState } from "../../state";
import { createColorOptionHeader } from "./color-option-list";
import { createColorRefRow } from "./color-ref-row";

/**
 * The Accent and Status groups of ColorRefs shown on the General tab, below
 * the base palette. Kept as direct children of the pane like the palette
 * section: the `.layout-section:last-child` rule would otherwise strip the
 * last section's bottom border.
 */
export function createThemeConfigSections(scheme: ColorScheme): HTMLElement[] {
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

  return groups.map(({ id, title, hint }) => {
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

    return section;
  });
}

export function buildSyntaxTab(scheme: ColorScheme): HTMLElement {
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
