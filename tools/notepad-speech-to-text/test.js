/**
 * test.js
 * Lightweight, dependency-free test cases for utils.js.
 * Open tests.html in a browser to run these and see pass/fail results.
 * (No test framework required — just plain assertions and a tiny runner.)
 */

const results = [];

function test(name, fn) {
  try {
    fn();
    results.push({ name, pass: true });
  } catch (err) {
    results.push({ name, pass: false, error: err.message });
  }
}

function assertEqual(actual, expected, label) {
  const a = JSON.stringify(actual);
  const e = JSON.stringify(expected);
  if (a !== e) {
    throw new Error(`${label || 'assertEqual'}: expected ${e}, got ${a}`);
  }
}

const { formatTime, countWords, countChars, needsLeadingSpace, getButtonState } = window.NotepadUtils;

// ---------- formatTime ----------
test('formatTime: zero seconds', () => {
  assertEqual(formatTime(0), '00:00:00');
});

test('formatTime: under a minute', () => {
  assertEqual(formatTime(45), '00:00:45');
});

test('formatTime: exactly one hour', () => {
  assertEqual(formatTime(3600), '01:00:00');
});

test('formatTime: hours, minutes, and seconds combined', () => {
  assertEqual(formatTime(3725), '01:02:05');
});

test('formatTime: negative input clamps to zero (edge case)', () => {
  assertEqual(formatTime(-5), '00:00:00');
});

test('formatTime: non-numeric input clamps to zero (edge case)', () => {
  assertEqual(formatTime(NaN), '00:00:00');
});

test('formatTime: fractional seconds are floored', () => {
  assertEqual(formatTime(59.9), '00:00:59');
});

// ---------- countWords ----------
test('countWords: empty string is zero words', () => {
  assertEqual(countWords(''), 0);
});

test('countWords: whitespace-only string is zero words (edge case)', () => {
  assertEqual(countWords('   \n\t  '), 0);
});

test('countWords: single word', () => {
  assertEqual(countWords('hello'), 1);
});

test('countWords: multiple words with extra spaces', () => {
  assertEqual(countWords('  hello   world  '), 2);
});

test('countWords: null/undefined input does not throw (edge case)', () => {
  assertEqual(countWords(null), 0);
  assertEqual(countWords(undefined), 0);
});

// ---------- countChars ----------
test('countChars: empty string', () => {
  assertEqual(countChars(''), 0);
});

test('countChars: trims surrounding whitespace before counting', () => {
  assertEqual(countChars('  hi  '), 2);
});

// ---------- needsLeadingSpace ----------
test('needsLeadingSpace: empty existing text needs no leading space', () => {
  assertEqual(needsLeadingSpace(''), false);
});

test('needsLeadingSpace: text ending without whitespace needs a space', () => {
  assertEqual(needsLeadingSpace('hello'), true);
});

test('needsLeadingSpace: text already ending in whitespace needs none', () => {
  assertEqual(needsLeadingSpace('hello '), false);
});

test('needsLeadingSpace: text ending in newline needs none', () => {
  assertEqual(needsLeadingSpace('hello\n'), false);
});

// ---------- getButtonState ----------
test('getButtonState: fresh page, browser supported, no text', () => {
  const s = getButtonState({ supported: true, recognizing: false, hasText: false, permissionDenied: false });
  assertEqual(s, {
    startDisabled: false,
    stopDisabled: true,
    deleteDisabled: true,
    copyDisabled: true,
    downloadDisabled: true,
  });
});

test('getButtonState: unsupported browser disables Start even with no other state (edge case)', () => {
  const s = getButtonState({ supported: false, recognizing: false, hasText: false, permissionDenied: false });
  assertEqual(s.startDisabled, true);
});

test('getButtonState: currently recording disables Start and Delete, enables Stop', () => {
  const s = getButtonState({ supported: true, recognizing: true, hasText: true, permissionDenied: false });
  assertEqual(s.startDisabled, true);
  assertEqual(s.stopDisabled, false);
  assertEqual(s.deleteDisabled, true, 'cannot delete mid-recording');
});

test('getButtonState: permission denied keeps Start disabled (edge case: mic blocked)', () => {
  const s = getButtonState({ supported: true, recognizing: false, hasText: false, permissionDenied: true });
  assertEqual(s.startDisabled, true);
});

test('getButtonState: has text but not recording enables Copy/Download/Delete', () => {
  const s = getButtonState({ supported: true, recognizing: false, hasText: true, permissionDenied: false });
  assertEqual(s.copyDisabled, false);
  assertEqual(s.downloadDisabled, false);
  assertEqual(s.deleteDisabled, false);
});

test('getButtonState: no text disables Copy/Download even if supported and idle', () => {
  const s = getButtonState({ supported: true, recognizing: false, hasText: false, permissionDenied: false });
  assertEqual(s.copyDisabled, true);
  assertEqual(s.downloadDisabled, true);
});

// ---------- Render results into the page ----------
window.addEventListener('DOMContentLoaded', () => {
  const list = document.getElementById('results');
  const summary = document.getElementById('summary');
  let passCount = 0;

  results.forEach((r) => {
    const li = document.createElement('li');
    li.className = r.pass ? 'pass' : 'fail';
    li.textContent = r.pass ? `PASS \u2014 ${r.name}` : `FAIL \u2014 ${r.name}: ${r.error}`;
    list.appendChild(li);
    if (r.pass) passCount += 1;
  });

  summary.textContent = `${passCount} / ${results.length} tests passed`;
  summary.className = passCount === results.length ? 'all-pass' : 'has-fail';
});
