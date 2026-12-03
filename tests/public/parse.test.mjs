import test from 'node:test';
import assert from 'node:assert/strict';
import { parseAmount } from '../../src/parse.js';

test('whole amounts and fractions, to the unit', () => {
  assert.equal(parseAmount('0', 18), 0n);
  assert.equal(parseAmount('1.5', 18), 1500000000000000000n);
  assert.equal(parseAmount('0.000001', 6), 1n);
  assert.equal(parseAmount('7', 0), 7n);
});

test('groups of three with commas', () => {
  assert.equal(parseAmount('1,234.56', 2), 123456n);
  assert.equal(parseAmount('12,345,678', 0), 12345678n);
});

test('zeros past the last decimal are read; any other digit there is refused', () => {
  assert.equal(parseAmount('7.0', 0), 7n);
  assert.equal(parseAmount('1.500', 2), 150n);
  assert.throws(() => parseAmount('1.505', 2), RangeError);
});

test('an amount larger than a number can hold, exactly', () => {
  assert.equal(parseAmount('123,456,789,012,345,678.123456789012345678', 18), 123456789012345678123456789012345678n);
});

test('text that is not an amount is refused', () => {
  for (const text of ['', '.5', '5.', '01', '+1', '-1', '1e3', ' 1', '1,2345', '1.2.3']) {
    assert.throws(() => parseAmount(text, 18), RangeError, JSON.stringify(text));
  }
});

test('the wrong kind of argument', () => {
  assert.throws(() => parseAmount(15, 18), TypeError);
  assert.throws(() => parseAmount('1', '18'), TypeError);
  assert.throws(() => parseAmount('1', 37), RangeError);
});
