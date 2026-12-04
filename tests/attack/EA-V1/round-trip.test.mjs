import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatAmount } from '../../../src/format.js';
import { parseAmount } from '../../../src/parse.js';

const MAX = (1n << 256n) - 1n;

test('T1: the smallest and largest amounts read back unchanged at every decimals, grouped and plain', () => {
  for (let decimals = 0; decimals <= 36; decimals += 1) {
    for (const units of [0n, 1n, MAX - 1n, MAX]) {
      assert.equal(parseAmount(formatAmount(units, decimals), decimals), units);
      assert.equal(parseAmount(formatAmount(units, decimals, { group: false }), decimals), units);
    }
  }
});
