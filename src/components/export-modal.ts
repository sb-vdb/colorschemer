import type { ColorScheme } from "../types";
import { toGhostty } from "../exporters/ghostty";
import { toZed } from "../exporters/zed";
import { toVSCode } from "../exporters/vscode";
import { downloadVSCodeExtensionZip } from "../exporters/vscode-extension";

type ExportFormat = "ghostty" | "zed" | "vscode";

function renderForFormat(format: ExportFormat, scheme: ColorScheme): string {
  switch (format) {
    case "ghostty":
      return toGhostty(scheme);
    case "zed":
      return toZed(scheme);
    case "vscode":
      return toVSCode(scheme);
  }
}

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
    { id: "vscode",  label: "VS Code" },
  ];

  let activeFormat: ExportFormat = "ghostty";

  const pre = document.createElement("pre");
  pre.className = "export-output";

  function renderOutput(scheme: ColorScheme) {
    pre.textContent = renderForFormat(activeFormat, scheme);
    downloadBtn.style.display = activeFormat === "vscode" ? "" : "none";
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

  const downloadBtn = document.createElement("button");
  downloadBtn.className = "btn";
  downloadBtn.textContent = "Generate & download extension";
  downloadBtn.style.display = (activeFormat as ExportFormat) === "vscode" ? "" : "none";
  downloadBtn.addEventListener("click", () => {
    if (!_currentScheme) return;
    downloadVSCodeExtensionZip(_currentScheme);
  });
  actions.appendChild(downloadBtn);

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
    pre.textContent = renderForFormat(activeFmt, scheme);
  }
  const downloadBtn = Array.from(
    _modal.querySelectorAll<HTMLButtonElement>(".export-actions .btn"),
  ).find((b) => b.textContent === "Generate & download extension");
  if (downloadBtn) {
    downloadBtn.style.display = activeFmt === "vscode" ? "" : "none";
  }

  _modal.showModal();
}
