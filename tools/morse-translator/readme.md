# Morse Code Translator

A little two-way translator between plain text and morse code. Type in one side, see it converted on the other, live.

## How to use it

Just open `index.html` in your browser. No build step, no install, nothing to run.

- Type in the **Text** panel and the **Morse code** panel updates as you go.
- Or type/paste morse (dots and dashes, letters separated by spaces, words separated by ` / `) into the **Morse code** panel and it decodes back into text.
- Copy either side with the Copy button.
- Clear both panels at once with the Clear button at the bottom.
- There's a light/dark toggle up top, and a collapsible morse alphabet cheat sheet down at the bottom if you forget what a letter looks like.

## What's unsupported

Any character without a morse mapping (weird symbols, emoji, etc.) just gets skipped quietly rather than throwing an error at you. Same goes for morse tokens that don't match anything real — they get dropped.

## Files

- `morse.js` — the actual encode/decode logic. Zero DOM stuff in here, so it's easy to test on its own.
- `morse.test.js` — tests for the logic above, run with Node's built-in test runner.
- `app.js` — wires the logic up to the page (typing, copy buttons, theme toggle, clear button, building the reference grid).
- `index.html` / `styles.css` — the actual page and how it looks.

## Running the tests

```
node --test
```

All 14 tests should pass. They cover the basics (encoding/decoding words and sentences), edge cases (empty strings, whitespace-only input), and the "skip unsupported stuff silently" behavior.

## Design notes

Went with a telegraph/tickertape kind of feel for this one — brass/amber accents, a dotted "wire" line at the top, and the morse panel has a subtle ruled-paper look like old ticker tape. Didn't add audio playback for this one, keeping it a purely visual translator.

