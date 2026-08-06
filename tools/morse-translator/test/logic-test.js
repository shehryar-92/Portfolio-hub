import { test } from 'node:test';
import assert from 'node:assert/strict';
import { textToMorse, morseToText } from '../morse.js';

test('encodes a single word', () => {
  assert.equal(textToMorse('SOS'), '... --- ...');
});

test('encodes multiple words with word gap', () => {
  assert.equal(textToMorse('HI THERE'), '.... .. / - .... . .-. .');
});

test('encoding is case-insensitive', () => {
  assert.equal(textToMorse('hi'), textToMorse('HI'));
});

test('encodes digits and punctuation', () => {
  assert.equal(textToMorse('SOS 911!'), '... --- ... / ----. .---- .---- -.-.--');
});

test('skips unsupported characters silently', () => {
  assert.equal(textToMorse('HI#THERE'), '.... .. - .... . .-. .');
});

test('encoding empty string returns empty string', () => {
  assert.equal(textToMorse(''), '');
});

test('encoding whitespace-only string returns empty string', () => {
  assert.equal(textToMorse('   '), '');
});

test('decodes a single word', () => {
  assert.equal(morseToText('... --- ...'), 'SOS');
});

test('decodes multiple words with word gap', () => {
  assert.equal(morseToText('.... .. / - .... . .-. .'), 'HI THERE');
});

test('decoding tolerates extra surrounding whitespace', () => {
  assert.equal(morseToText('  ... --- ...  '), 'SOS');
});

test('decoding empty string returns empty string', () => {
  assert.equal(morseToText(''), '');
});

test('decoding whitespace-only string returns empty string', () => {
  assert.equal(morseToText('   '), '');
});

test('decoding skips unrecognized morse tokens silently', () => {
  assert.equal(morseToText('... .-.-.-.-.- ---'), 'SO');
});

test('round trip text -> morse -> text', () => {
  const original = 'MORSE CODE 2026';
  assert.equal(morseToText(textToMorse(original)), original);
});

