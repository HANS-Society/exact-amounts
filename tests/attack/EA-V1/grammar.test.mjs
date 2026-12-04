// EA-V1: P3 to P6 after the fix of EA-A1-1, which replaced the regular expression of parseAmount with loops.
// Every short text over the characters that matter is read twice: by parseAmount, and by the grammar of SPEC.md as
// reference.mjs spells it. A text one reader takes and the other refuses, or reads to another amount, fails the test.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseAmount } from '../../../src/parse.js';
import { MAX, read, written } from './reference.mjs';

/** What parseAmount answers: the amount, or the kind of error it throws. */
function answer(text, decimals) {
  try {
    return parseAmount(text, decimals);
  } catch (error) {
    return error instanceof RangeError ? 'RangeError' : `another error: ${error}`;
  }
}

/** Compares the two readers on one text, and counts it as read or refused in `seen`. */
function compare(text, decimals, seen) {
  const expected = read(text, decimals);
  const actual = answer(text, decimals);
  if (actual !== expected) {
    assert.fail(`${JSON.stringify(text)} at ${decimals} decimals: parseAmount gives ${actual}, SPEC.md ${expected}`);
  }
  seen[typeof expected === 'bigint' ? 'read' : 'refused'] += 1;
}

/** Every text made of 0 to `longest` of the `parts`, shortest first. */
function* everyText(parts, longest) {
  let texts = [''];
  yield '';
  for (let length = 1; length <= longest; length += 1) {
    const next = [];
    for (const text of texts) {
      for (const part of parts) next.push(text + part);
    }
    yield* next;
    texts = next;
  }
}

test('P4 to P6: every text of up to 7 characters over 0, 1, 7, a comma and a point, at 0, 1 and 2 decimals', () => {
  const seen = { read: 0, refused: 0 };
  for (const text of everyText(['0', '1', '7', ',', '.'], 7)) {
    for (const decimals of [0, 1, 2]) compare(text, decimals, seen);
  }
  assert.equal(seen.read + seen.refused, 3 * 97656);
  assert.equal(seen.read > 5000 && seen.refused > 250000, true, JSON.stringify(seen));
});

test('P4: every text of up to 4 characters with a sign, a space, a letter or a digit of another script in it', () => {
  // The last two are an Arabic-Indic one and a fullwidth one, built from their code points.
  const parts = ['0', '1', ',', '.', ' ', '-', '+', 'e', 'x', '_', '\n', '<', String.fromCodePoint(0x661),
    String.fromCodePoint(0xff11)];
  const seen = { read: 0, refused: 0 };
  for (const text of everyText(parts, 4)) {
    for (const decimals of [0, 18]) compare(text, decimals, seen);
    const plain = [...text].every((character) => '01,.'.includes(character));
    if (!plain && answer(text, 18) !== 'RangeError') assert.fail(`${JSON.stringify(text)} is read`);
  }
  assert.equal(seen.read > 40 && seen.refused > 80000, true, JSON.stringify(seen));
});

test('P4: whole parts of several groups: every text of up to 5 runs of digits, commas and points', () => {
  const parts = ['0', '1', '00', '12', '000', '123', '0000', '1234', ',', '.'];
  const seen = { read: 0, refused: 0 };
  for (const text of everyText(parts, 5)) {
    for (const decimals of [0, 3]) compare(text, decimals, seen);
  }
  assert.equal(seen.read > 5000 && seen.refused > 100000, true, JSON.stringify(seen));
});

test('P3 to P6: one character dropped, doubled or changed anywhere in the longest texts', () => {
  const longest = `${written(MAX, 0, true)}.${'0'.repeat(16)}`;
  assert.equal(longest.length, 120);
  const texts = [[longest, 0], [written(MAX, 0, false), 0], [written(MAX, 18, true), 18], [written(MAX, 36, true), 36],
    [written(MAX - 1n, 36, false), 36], ['1,000,000,000.000000001', 9], [`0.${'0'.repeat(118)}`, 36]];
  const seen = { read: 0, refused: 0 };
  for (const [text, decimals] of texts) {
    compare(text, decimals, seen);
    for (let at = 0; at <= text.length; at += 1) {
      const before = text.slice(0, at);
      const after = text.slice(at + 1);
      const changed = ['', text[at] ?? '', '0', '1', '9', ',', '.', ' '].map((part) => before + part + after);
      changed.push(before + (text[at] ?? '') + (text[at] ?? '') + after);
      for (const other of changed) {
        compare(other, decimals, seen);
        compare(other, 0, seen);
      }
    }
  }
  assert.equal(seen.read > 500 && seen.refused > 2000, true, JSON.stringify(seen));
});
