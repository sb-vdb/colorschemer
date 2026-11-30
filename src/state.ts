import type { ColorScheme } from "./types";

type Subscriber = (scheme: ColorScheme) => void;

const _subscribers = new Set<Subscriber>();
let _history: ColorScheme[] = [];
let _offset = 0; // 0 = at latest; negative = steps back into history
const MAX_HISTORY = 50;

function _current(): ColorScheme {
  // _offset=0 → history.at(-1) (latest)
  // _offset=-1 → history.at(-2), etc.
  return _history.at(-1 + _offset)!;
}

function _notify() {
  const scheme = _current();
  _subscribers.forEach((fn) => fn(scheme));
}

export const ConfigState = {
  get current(): ColorScheme {
    return _current();
  },

  get canUndo(): boolean {
    // We can go back as long as there is a previous entry
    return _history.length >= 2 && -_offset < _history.length - 1;
  },

  get canRedo(): boolean {
    return _offset < 0;
  },

  init(scheme: ColorScheme): void {
    _history = [structuredClone(scheme)];
    _offset = 0;
    _notify();
  },

  subscribe(fn: Subscriber): () => void {
    _subscribers.add(fn);
    return () => void _subscribers.delete(fn);
  },

  /**
   * Update a nested field by path. E.g. update(["ansi", "red"], newColor).
   * Missing intermediate objects (e.g. an area's optional `states`) are
   * created. Passing `undefined` removes the field again (and prunes objects
   * that became empty), which is how an override is reset to its derived value.
   * Truncates any "future" entries if we were in the past.
   */
  update(path: string[], value: unknown): void {
    if (_offset < 0) {
      _history = _history.slice(0, _history.length + _offset + 1);
      _offset = 0;
    }
    const next = structuredClone(_current());
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const chain: any[] = [next];
    for (let i = 0; i < path.length - 1; i++) {
      const parent = chain[i];
      if (parent[path[i]] === undefined) {
        if (value === undefined) break;
        parent[path[i]] = {};
      }
      chain.push(parent[path[i]]);
    }
    if (value === undefined) {
      if (chain.length === path.length) delete chain[chain.length - 1][path[path.length - 1]];
      // Prune now-empty optional containers, but never the root-level objects.
      for (let i = chain.length - 1; i >= 2; i--) {
        if (Object.keys(chain[i]).length > 0) break;
        delete chain[i - 1][path[i - 1]];
      }
    } else {
      chain[chain.length - 1][path[path.length - 1]] = value;
    }
    _history.push(next);
    if (_history.length > MAX_HISTORY) _history.shift();
    _notify();
  },

  /**
   * Merge a partial ColorScheme into the current state in a single history step.
   * Use this when multiple top-level fields must update atomically (e.g. layout + syntax).
   */
  patch(partial: Partial<ColorScheme>): void {
    if (_offset < 0) {
      _history = _history.slice(0, _history.length + _offset + 1);
      _offset = 0;
    }
    const next = Object.assign(structuredClone(_current()), partial);
    _history.push(next);
    if (_history.length > MAX_HISTORY) _history.shift();
    _notify();
  },

  undo(): void {
    if (ConfigState.canUndo) {
      _offset -= 1;
      _notify();
    }
  },

  redo(): void {
    if (ConfigState.canRedo) {
      _offset += 1;
      _notify();
    }
  },

  exportJSON(): string {
    return JSON.stringify(_current(), null, 2);
  },

  importJSON(json: string): void {
    ConfigState.init(JSON.parse(json) as ColorScheme);
  },
};
