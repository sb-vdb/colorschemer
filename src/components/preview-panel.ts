/**
 * Preview panel — a fake code editor that is styled entirely via the CSS
 * custom properties set by main.ts whenever the color scheme changes.
 */
export function mountPreviewPanel(container: HTMLElement): void {
  container.className = "preview-panel";

  const wrapper = document.createElement("div");
  wrapper.className = "editor-window";

  // ── Title bar ────────────────────────────────────────────────────────────
  const titlebar = document.createElement("div");
  titlebar.className = "editor-titlebar";
  titlebar.innerHTML = `
    <span class="traffic-dot dot-red"></span>
    <span class="traffic-dot dot-yellow"></span>
    <span class="traffic-dot dot-green"></span>
    <span class="editor-title">colorschemer — main.ts</span>
  `;
  wrapper.appendChild(titlebar);

  // ── Body (sidebar + editor) ──────────────────────────────────────────────
  const body = document.createElement("div");
  body.className = "editor-body";

  // Sidebar
  const sidebar = document.createElement("div");
  sidebar.className = "editor-sidebar";
  sidebar.innerHTML = `
    <div class="sidebar-heading">EXPLORER</div>
    <div class="file-tree">
      <div class="tree-folder open">&#9662; src</div>
      <div class="tree-file active">&#160;&#160;main.ts</div>
      <div class="tree-file">&#160;&#160;types.ts</div>
      <div class="tree-file">&#160;&#160;state.ts</div>
      <div class="tree-file">&#160;&#160;defaults.ts</div>
      <div class="tree-folder">&#9656; components</div>
      <div class="tree-folder">&#9656; exporters</div>
      <div class="tree-file top-level">index.html</div>
      <div class="tree-file top-level">package.json</div>
    </div>
  `;
  body.appendChild(sidebar);

  // Editor main
  const editorMain = document.createElement("div");
  editorMain.className = "editor-main";

  // Tab bar
  const tabBar = document.createElement("div");
  tabBar.className = "editor-tabbar";
  tabBar.innerHTML = `
    <div class="editor-tab active">main.ts</div>
    <div class="editor-tab">state.ts</div>
    <div class="editor-tab">types.ts</div>
  `;
  editorMain.appendChild(tabBar);

  // Code area — hand-crafted spans covering all syntax categories
  const codeArea = document.createElement("div");
  codeArea.className = "code-area";
  codeArea.innerHTML = buildCodeHTML();
  editorMain.appendChild(codeArea);

  // Status bar
  const statusbar = document.createElement("div");
  statusbar.className = "editor-statusbar";
  statusbar.innerHTML = `
    <span class="status-left">
      <span class="status-item">&#9711; main</span>
    </span>
    <span class="status-right">
      <span class="status-item">TypeScript</span>
      <span class="status-item">UTF-8</span>
      <span class="status-item">Ln 1, Col 1</span>
    </span>
  `;
  editorMain.appendChild(statusbar);

  body.appendChild(editorMain);
  wrapper.appendChild(body);
  container.appendChild(wrapper);
}

// ─── Syntax-highlighted fake code ────────────────────────────────────────────

function kw(t: string)     { return `<span class="tok-kw">${t}</span>`; }
function ty(t: string)     { return `<span class="tok-type">${t}</span>`; }
function fn_(t: string)    { return `<span class="tok-fn">${t}</span>`; }
function mt(t: string)     { return `<span class="tok-method">${t}</span>`; }
function va(t: string)     { return `<span class="tok-var">${t}</span>`; }
function cn(t: string)     { return `<span class="tok-const">${t}</span>`; }
function st(t: string)     { return `<span class="tok-str">${t}</span>`; }
function nu(t: string)     { return `<span class="tok-num">${t}</span>`; }
function cm(t: string)     { return `<span class="tok-comment">${t}</span>`; }
function op(t: string)     { return `<span class="tok-op">${t}</span>`; }
function pu(t: string)     { return `<span class="tok-punct">${t}</span>`; }

function line(content: string): string {
  return `<div class="code-line">${content}</div>`;
}

function buildCodeHTML(): string {
  const lines: string[] = [
    line(`${kw("import")} ${pu("{")} ${fn_("makeColor")} ${pu("}")} ${kw("from")} ${st('"./color-utils"')}${pu(";")}`),
    line(`${kw("import type")} ${pu("{")} ${ty("ColorScheme")}${pu(",")} ${ty("ANSIKey")} ${pu("}")} ${kw("from")} ${st('"./types"')}${pu(";")}`),
    line(``),
    line(`${cm("// Resolves a ColorRef to its concrete hex value")}`),
    line(`${kw("function")} ${fn_("resolveRef")}${pu("(")}${va("ref")}${pu(":")} ${ty("string")}${pu(",")} ${va("scheme")}${pu(":")} ${ty("ColorScheme")}${pu("):")} ${ty("string")} ${pu("{")}`),
    line(`  ${kw("if")} ${pu("(")}${va("ref")} ${kw("in")} ${va("scheme")}${pu(".")}${va("ansi")}${pu(")")} ${pu("{")}`),
    line(`    ${kw("return")} ${va("scheme")}${pu(".")}${va("ansi")}${pu("[")}${va("ref")} ${kw("as")} ${ty("ANSIKey")}${pu("].")}${va("hex")}${pu(";")}`),
    line(`  ${pu("}")}`),
    line(`  ${kw("return")} ${va("ref")}${pu(";")}`),
    line(`${pu("}")}`),
    line(``),
    line(`${kw("const")} ${cn("DEFAULT_BG")} ${op("=")} ${st('"#282c34"')}${pu(";")}`),
    line(`${kw("const")} ${cn("DEFAULT_FG")} ${op("=")} ${st('"#abb2bf"')}${pu(";")}`),
    line(`${kw("const")} ${cn("PALETTE_SIZE")} ${op("=")} ${nu("16")}${pu(";")}`),
    line(``),
    line(`${cm("// Main renderer class")}`),
    line(`${kw("export class")} ${ty("ThemeRenderer")} ${pu("{")}`),
    line(`  ${kw("private")} ${va("scheme")}${pu(":")} ${ty("ColorScheme")}${pu(";")}`),
    line(`  ${kw("private")} ${va("root")}${pu(":")} ${ty("HTMLElement")}${pu(";")}`),
    line(``),
    line(`  ${kw("constructor")}${pu("(")}${va("root")}${pu(":")} ${ty("HTMLElement")}${pu(",")} ${va("scheme")}${pu(":")} ${ty("ColorScheme")}${pu(")")} ${pu("{")}`),
    line(`    ${kw("this")}${pu(".")}${va("root")} ${op("=")} ${va("root")}${pu(";")}`),
    line(`    ${kw("this")}${pu(".")}${va("scheme")} ${op("=")} ${va("scheme")}${pu(";")}`),
    line(`  ${pu("}")}`),
    line(``),
    line(`  ${mt("apply")}${pu("(")}${va("prop")}${pu(":")} ${ty("string")}${pu(",")} ${va("val")}${pu(":")} ${ty("string")}${pu("):")} ${ty("void")} ${pu("{")}`),
    line(`    ${kw("this")}${pu(".")}${va("root")}${pu(".")}${mt("style")}${pu(".")}${fn_("setProperty")}${pu("(")}${va("prop")}${pu(",")} ${va("val")}${pu(");")} `),
    line(`  ${pu("}")}`),
    line(``),
    line(`  ${mt("render")}${pu("():")} ${ty("void")} ${pu("{")}`),
    line(`    ${kw("const")} ${cn("bg")} ${op("=")} ${fn_("resolveRef")}${pu("(")}${kw("this")}${pu(".")}${va("scheme")}${pu(".")}${va("layout")}${pu(".")}${va("general")}${pu(".")}${va("bg")}${pu(",")} ${kw("this")}${pu(".")}${va("scheme")}${pu(");")} `),
    line(`    ${kw("const")} ${cn("fg")} ${op("=")} ${fn_("resolveRef")}${pu("(")}${kw("this")}${pu(".")}${va("scheme")}${pu(".")}${va("layout")}${pu(".")}${va("general")}${pu(".")}${va("fg")}${pu(",")} ${kw("this")}${pu(".")}${va("scheme")}${pu(");")} `),
    line(`    ${kw("this")}${pu(".")}${mt("apply")}${pu("(")}${st('"--cs-bg"')}${pu(",")} ${cn("bg")}${pu(");")} `),
    line(`    ${kw("this")}${pu(".")}${mt("apply")}${pu("(")}${st('"--cs-fg"')}${pu(",")} ${cn("fg")}${pu(");")} `),
    line(`    ${kw("for")} ${pu("(")}${kw("let")} ${va("i")} ${op("=")} ${nu("0")}${pu(";")} ${va("i")} ${op("<")} ${cn("PALETTE_SIZE")}${pu(";")} ${va("i")}${op("++")}${pu(")")} ${pu("{")}`),
    line(`      ${kw("this")}${pu(".")}${mt("apply")}${pu("(")}${st("`--cs-ansi-`")} ${op("+")} ${va("i")}${pu(",")} ${cn("DEFAULT_BG")}${pu(");")} `),
    line(`    ${pu("}")}`),
    line(`  ${pu("}")}`),
    line(`${pu("}")}`),
  ];
  return lines.join("");
}
