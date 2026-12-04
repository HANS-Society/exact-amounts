// EA-V1: section 4, T1. Nothing is lost at any size from 0 to the largest amount, at any decimals, in groups or
// plain. The amounts come from reference.mjs: by bits, by decimal digits, by the zeros at their end, and a fixed run.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatAmount } from '../../../src/format.js';
import { parseAmount } from '../../../src/parse.js';
import { DECIMALS, MAX, byBits, byDigits, byRun, byZeros } from './reference.mjs';

/** T1 for one amount at every decimals: no options, `group: true` and `group: false` all read back to the amount. */
function readsBack(units) {
  for (const decimals of DECIMALS) {
    for (const options of [undefined, { group: true }, { group: false }]) {
      const text = formatAmount(units, decimals, options);
      const back = parseAmount(text, decimals);
      if (back !== units) assert.fail(`${units} at ${decimals} decimals is written ${text} and read as ${back}`);
    }
  }
}

test('T1: the smallest and largest amounts read back unchanged at every decimals, grouped and plain', () => {
  for (const units of [0n, 1n, MAX - 1n, MAX]) readsBack(units);
});

test('T1: every amount from 0 to 3,000, one unit at a time, at every decimals', () => {
  for (let units = 0n; units <= 3000n; units += 1n) readsBack(units);
});

test('T1: every power of two up to 2^256, with the amount just below and just above it', () => {
  const amounts = byBits();
  assert.equal(amounts[0], 0n);
  assert.equal(amounts.includes(MAX), true);
  assert.equal(amounts.length > 760, true);
  for (const units of amounts) readsBack(units);
});

test('T1: every count of digits from 1 to 78, at its smallest, its largest and in between', () => {
  const amounts = byDigits();
  for (let count = 1; count <= 78; count += 1) {
    assert.equal(amounts.some((units) => String(units).length === count), true, `no amount of ${count} digits`);
  }
  for (const units of amounts) readsBack(units);
});

test('T1: zeros at the end of an amount, at every position, are neither dropped nor added', () => {
  const amounts = byZeros();
  assert.equal(amounts.includes(10n ** 77n), true);
  for (const units of amounts) readsBack(units);
});

test('T1: a fixed run of 2,000 amounts of every length in bits', () => {
  const amounts = byRun(2000);
  assert.equal(amounts.length > 1900, true);
  for (const units of amounts) readsBack(units);
});
