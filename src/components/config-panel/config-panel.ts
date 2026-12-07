import type { ColorScheme } from "../../types";
import { ConfigState } from "../../state";
import { createPaletteSection } from "./base-palette";
import { buildHeader } from "./header";
import { buildLayoutTab } from "./layout-config";
import { _autoRefreshers, _isInternalUpdate } from "./shared";
import { buildSyntaxTab, createThemeConfigSections } from "./theme-config";

// Persisted tab so rebuilds don't reset the user's active tab.
type TabId = "general" | "layout" | "syntax";
let _activeTab: TabId = "general";

/** General tab: the base palette, followed by the Accent and Status groups. */
function buildGeneralTab(scheme: ColorScheme): HTMLElement {
  const pane = document.createElement("div");
  pane.className = "tab-pane";
  pane.dataset["tab"] = "general";

  pane.appendChild(createPaletteSection(scheme));
  createThemeConfigSections(scheme).forEach((section) =>
    pane.appendChild(section),
  );

  return pane;
}

// ─── Full panel builder ──────────────────────────────────────────────

function buildPanel(container: HTMLElement, scheme: ColorScheme): void {
  container.innerHTML = "";
  _autoRefreshers.clear();

  buildHeader(container, scheme);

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
