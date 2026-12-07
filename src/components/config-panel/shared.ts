/**
 * Flag that prevents the state-change subscription from triggering a full
 * rebuild when the config panel itself is the source of the change.
 */
export let _isInternalUpdate = false;

export function withInternal(fn: () => void) {
  _isInternalUpdate = true;
  fn();
  _isInternalUpdate = false;
}

/**
 * Refreshers for "Auto" swatches (which show a derived color). They are re-run
 * after every in-panel change so the swatches follow edits made in other rows
 * without rebuilding the panel (which would close an open color picker).
 */
export const _autoRefreshers = new Set<() => void>();
