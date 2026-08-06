/**
 * utils.js
 * Small, pure functions with no DOM dependencies.
 * Kept separate so test.js can exercise them directly.
 */

/** Format a whole number of seconds as HH:MM:SS. Negative/garbage input -> 00:00:00. */
function formatTime(totalSeconds) {
  const safe = Number.isFinite(totalSeconds) && totalSeconds > 0 ? Math.floor(totalSeconds) : 0;
  const h = String(Math.floor(safe / 3600)).padStart(2, '0');
  const m = String(Math.floor((safe % 3600) / 60)).padStart(2, '0');
  const s = String(Math.floor(safe % 60)).padStart(2, '0');
  return `${h}:${m}:${s}`;
}

/** Count words in a string. Empty/whitespace-only -> 0. */
function countWords(text) {
  const trimmed = (text || '').trim();
  if (trimmed.length === 0) return 0;
  return trimmed.split(/\s+/).length;
}

/** Count characters (matches what the user sees, not including trailing whitespace padding). */
function countChars(text) {
  return (text || '').trim().length;
}

/** Decide whether a leading space is needed before appending newText to existingText. */
function needsLeadingSpace(existingText) {
  const text = existingText || '';
  if (text.length === 0) return false;
  return !/\s$/.test(text);
}

/**
 * Pure function that decides which controls should be enabled/disabled,
 * given the current app state. Kept outside the DOM so it's directly testable.
 * @param {{supported: boolean, recognizing: boolean, hasText: boolean, permissionDenied: boolean}} state
 */
function getButtonState(state) {
  const supported = !!state.supported;
  const recognizing = !!state.recognizing;
  const hasText = !!state.hasText;
  const permissionDenied = !!state.permissionDenied;

  return {
    startDisabled: !supported || recognizing || permissionDenied,
    stopDisabled: !recognizing,
    deleteDisabled: recognizing || !hasText,
    copyDisabled: !hasText,
    downloadDisabled: !hasText,
  };
}

// Export for Node-based test runs, and also attach to window for the browser test page.
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { formatTime, countWords, countChars, needsLeadingSpace, getButtonState };
}
if (typeof window !== 'undefined') {
  window.NotepadUtils = { formatTime, countWords, countChars, needsLeadingSpace, getButtonState };
}
