import test from 'node:test';
import assert from 'node:assert/strict';
import { formatAmount } from '../../src/format.js';

const MAX = 2n ** 256n - 1n;

test('everything, in groups, with no zeros at the end', () => {
  assert.equal(formatAmount(0n, 18), '0');
  assert.equal(formatAmount(1500000000000000000n, 18), '1.5');
  assert.equal(formatAmount(1234567890000000000000n, 18), '1,234.56789');
  assert.equal(formatAmount(2000000n, 6), '2');
});

test('plain, without groups', () => {
  assert.equal(formatAmount(1234567890000000000000n, 18, { group: false }), '1234.56789');
});

test('fewer places: cut, never rounded', () => {
  assert.equal(formatAmount(1999n, 3, { places: 2 }), '1.99');
  assert.equal(formatAmount(1234567890000000000000n, 18, { places: 2 }), '1,234.56');
});

test('dust is shown as less than the smallest amount the places can show', () => {
  assert.equal(formatAmount(1n, 18, { places: 2 }), '<0.01');
  assert.equal(formatAmount(999999n, 6, { places: 0 }), '<1');
});

test('the largest amount, to the last digit', () => {
  assert.equal(formatAmount(MAX, 0),
    '115,792,089,237,316,195,423,570,985,008,687,907,853,269,984,665,640,564,039,457,584,007,913,129,639,935');
});

test('the wrong kind of argument', () => {
  assert.throws(() => formatAmount(1, 18), TypeError);
  assert.throws(() => formatAmount(-1n, 18), RangeError);
  assert.throws(() => formatAmount(1n, 18, { digits: 2 }), TypeError);
  assert.throws(() => formatAmount(1n, 2, { places: 3 }), RangeError);
});
