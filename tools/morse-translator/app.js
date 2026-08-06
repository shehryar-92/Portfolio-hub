import { MORSE_MAP, textToMorse, morseToText } from './morse.js';

const textInput = document.getElementById('textInput');
const morseInput = document.getElementById('morseInput');
const clearBtn = document.getElementById('clearBtn');
const themeToggle = document.getElementById('themeToggle');
const referenceToggle = document.getElementById('referenceToggle');
const referenceBody = document.getElementById('referenceBody');

textInput.addEventListener('input', () => {
  morseInput.value = textToMorse(textInput.value);
});

morseInput.addEventListener('input', () => {
  textInput.value = morseToText(morseInput.value);
});

clearBtn.addEventListener('click', () => {
  textInput.value = '';
  morseInput.value = '';
  textInput.focus();
});

document.querySelectorAll('[data-copy]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const targetId = btn.getAttribute('data-copy');
    const value = document.getElementById(targetId).value;
    if (!value) return;
    try {
      await navigator.clipboard.writeText(value);
      const original = btn.textContent;
      btn.textContent = 'Copied';
      btn.classList.add('copied');
      setTimeout(() => {
        btn.textContent = original;
        btn.classList.remove('copied');
      }, 1200);
    } catch {
      // Clipboard access denied or unavailable; fail silently.
    }
  });
});

function applyTheme(theme) {
  document.documentElement.setAttribute('data-theme', theme);
  localStorage.setItem('morse-theme', theme);
}

const storedTheme = localStorage.getItem('morse-theme');
const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
applyTheme(storedTheme || (prefersDark ? 'dark' : 'light'));

themeToggle.addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  applyTheme(current === 'dark' ? 'light' : 'dark');
});

referenceToggle.addEventListener('click', () => {
  const expanded = referenceToggle.getAttribute('aria-expanded') === 'true';
  referenceToggle.setAttribute('aria-expanded', String(!expanded));
  referenceBody.hidden = expanded;
});

const order = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789'.split('');
referenceBody.innerHTML = order
  .map((char) => `
    <div class="ref-item">
      <span class="ref-char">${char}</span>
      <span class="ref-code">${MORSE_MAP[char]}</span>
    </div>
  `)
  .join('');

