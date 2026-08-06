export const MORSE_MAP = {
  A: '.-', B: '-...', C: '-.-.', D: '-..', E: '.', F: '..-.',
  G: '--.', H: '....', I: '..', J: '.---', K: '-.-', L: '.-..',
  M: '--', N: '-.', O: '---', P: '.--.', Q: '--.-', R: '.-.',
  S: '...', T: '-', U: '..-', V: '...-', W: '.--', X: '-..-',
  Y: '-.--', Z: '--..',
  0: '-----', 1: '.----', 2: '..---', 3: '...--', 4: '....-',
  5: '.....', 6: '-....', 7: '--...', 8: '---..', 9: '----.',
  '.': '.-.-.-', ',': '--..--', '?': '..--..', "'": '.----.',
  '!': '-.-.--', '/': '-..-.', '(': '-.--.', ')': '-.--.-',
  '&': '.-...', ':': '---...', ';': '-.-.-.', '=': '-...-',
  '+': '.-.-.', '-': '-....-', '_': '..--.-', '"': '.-..-.',
  '$': '...-..-', '@': '.--.-.',
};

export const REVERSE_MORSE_MAP = Object.fromEntries(
  Object.entries(MORSE_MAP).map(([char, code]) => [code, char])
);

const WORD_GAP = ' / ';
const LETTER_GAP = ' ';

export function textToMorse(text) {
  if (!text) return '';

  return text
    .split(' ')
    .map((word) =>
      word
        .toUpperCase()
        .split('')
        .map((char) => MORSE_MAP[char])
        .filter(Boolean)
        .join(LETTER_GAP)
    )
    .filter((word) => word.length > 0)
    .join(WORD_GAP);
}

export function morseToText(morse) {
  if (!morse) return '';

  return morse
    .trim()
    .split('/')
    .map((word) =>
      word
        .trim()
        .split(/\s+/)
        .map((code) => REVERSE_MORSE_MAP[code])
        .filter(Boolean)
        .join('')
    )
    .filter((word) => word.length > 0)
    .join(' ');
}

