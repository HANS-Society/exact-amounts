import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseAmount } from '../../src/parse.js';

test('grouped and ungrouped amounts retain units above Number precision', () => {
  const exact = 9007199254740993000000000000000001n;
  assert.equal(parseAmount('9,007,199,254,740,993.000000000000000001', 18), exact);
  assert.equal(parseAmount('9007199254740993.000000000000000001', 18), exact);
});

test('only zero digits beyond the declared precision are allowed', () => {
  assert.equal(parseAmount('7.000', 0), 7n);
  assert.equal(parseAmount('0.' + '0'.repeat(35) + '100', 36), 1n);
  assert.throws(() => parseAmount('0.' + '0'.repeat(36) + '1', 36), RangeError);
  assert.throws(() => parseAmount('7.01', 0), RangeError);
});

test('rejects noncanonical integer, grouping, and newline spellings', () => {
  for (const text of ['1\n', '1\r\n', '1\u2028', '00', '0,123', '1234,567', '1,000,00', '1.0,000', '\u0661']) {
    assert.throws(() => parseAmount(text, 18), RangeError, JSON.stringify(text));
  }
});

test('validates argument types before inspecting amount syntax or length', () => {
  assert.throws(() => parseAmount(1n, -1), TypeError);
  assert.throws(() => parseAmount('x'.repeat(121), '18'), TypeError);
  assert.throws(() => parseAmount('1', 1.5), TypeError);
  assert.throws(() => parseAmount('1', -1), RangeError);
  assert.throws(() => parseAmount('1', 37), RangeError);
});

test('enforces the input length and uint256 boundaries exactly', () => {
  const max = (1n << 256n) - 1n;
  assert.equal(parseAmount(String(max), 0), max);
  assert.equal(parseAmount(String(max - 1n), 0), max - 1n);
  assert.throws(() => parseAmount(String(max + 1n), 0), RangeError);
  assert.equal(parseAmount('0.' + '0'.repeat(118), 0), 0n);
  assert.throws(() => parseAmount('0.' + '0'.repeat(119), 0), RangeError);
});

test('a rejected amount also preserves the previous regular expression match', () => {
  for (const text of ['1,23.00', '1.001', String(1n << 256n)]) {
    /(keep)(me)/.exec('before-keepme-after');
    const before = [RegExp.input, RegExp.lastMatch, RegExp.$1, RegExp.$2];
    let failure;
    try {
      parseAmount(text, 2);
    } catch (error) {
      failure = error;
    }
    const after = [RegExp.input, RegExp.lastMatch, RegExp.$1, RegExp.$2];
    assert.ok(failure instanceof RangeError, text);
    assert.deepEqual(after, before);
  }
});
