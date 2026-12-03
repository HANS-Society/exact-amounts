import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatAmount } from '../../../src/format.js';

test('F4 rejects an empty array even when it has a null prototype', () => {
  const options = Object.setPrototypeOf([], null);
  assert.equal(Array.isArray(options), true);
  assert.throws(() => formatAmount(125n, 2, options), TypeError);
});
