import type { ColorScheme } from "../types";
import { toGhostty } from "../exporters/ghostty";
import { toZed } from "../exporters/zed";

type ExportFormat = "ghostty" | "zed";

let _modal: HTMLDialogElement | null = null;

export function initExportModal(dialog: HTMLDialogElement): void {
  _modal = dialog;
  dialog.innerHTML = "";

  const container = document.createElement("div");
  container.className = "export-modal-inner";

  // Header
  const header = document.createElement("div");
  header.className = "export-modal-header";

  const title = document.createElement("h2");
  title.textContent = "Export";
  header.appendChild(title);

  const closeBtn = document.createElement("button");
  closeBtn.className = "icon-btn";
  closeBtn.title = "Close";
  closeBtn.textContent = "✕";
  closeBtn.addEventListener("click", () => dialog.close());
  header.appendChild(closeBtn);

  container.appendChild(header);

  // Format tabs
  const tabs = document.createElement("div");
  tabs.className = "export-tabs";

  const formats: { id: ExportFormat; label: string }[] = [
    { id: "ghostty", label: "Ghostty" },
    { id: "zed",     label: "Zed"     },
  ];

  let activeFormat: ExportFormat = "ghostty";

  const pre = document.createElement("pre");
  pre.className = "export-output";

  function renderOutput(scheme: ColorScheme) {
    pre.textContent = activeFormat === "ghostty" ? toGhostty(scheme) : toZed(scheme);
  }

  formats.forEach(({ id, label }) => {
    const btn = document.createElement("button");
    btn.className = "export-tab" + (id === activeFormat ? " active" : "");
    btn.textContent = label;
    btn.dataset["format"] = id;
    btn.addEventListener("click", () => {
      activeFormat = id;
      tabs.querySelectorAll(".export-tab").forEach(b =>
        b.classList.toggle("active", (b as HTMLElement).dataset["format"] === id)
      );
      renderOutput(_currentScheme!);
    });
    tabs.appendChild(btn);
  });

  container.appendChild(tabs);

  // Copy button
  const actions = document.createElement("div");
  actions.className = "export-actions";
  const copyBtn = document.createElement("button");
  copyBtn.className = "btn";
  copyBtn.textContent = "Copy to clipboard";
  copyBtn.addEventListener("click", () => {
    navigator.clipboard.writeText(pre.textContent ?? "").then(() => {
      copyBtn.textContent = "Copied!";
      setTimeout(() => { copyBtn.textContent = "Copy to clipboard"; }, 1500);
    });
  });
  actions.appendChild(copyBtn);
  container.appendChild(actions);

  container.appendChild(pre);
  dialog.appendChild(container);

  dialog.addEventListener("click", (e) => {
    if (e.target === dialog) dialog.close();
  });
}

let _currentScheme: ColorScheme | null = null;

export function openExportModal(scheme: ColorScheme): void {
  if (!_modal) return;
  _currentScheme = scheme;

  // Re-render output for the current active tab
  const activeFmt = (_modal.querySelector(".export-tab.active") as HTMLElement | null)
    ?.dataset["format"] as ExportFormat | undefined ?? "ghostty";
  const pre = _modal.querySelector<HTMLPreElement>(".export-output");
  if (pre) {
    pre.textContent = activeFmt === "ghostty" ? toGhostty(scheme) : toZed(scheme);
  }

  _modal.showModal();
}
