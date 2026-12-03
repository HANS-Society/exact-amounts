// EA-A1: edge cases for parseAmount that the public tests and tests/unit/parse.test.mjs do not try.
// Hidden and non-ASCII characters are built from their code points, so this file holds none of them.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspect } from 'node:util';
import { parseAmount } from '../../../src/parse.js';

const MAX = (1n << 256n) - 1n;

/** The characters at these code points. */
const chars = (...points) => String.fromCodePoint(...points);

/** The digits of a whole number with a point before the last `decimals` of them. */
function withPoint(digits, decimals) {
  if (decimals === 0) return digits;
  const point = digits.length - decimals;
  return `${digits.slice(0, point)}.${digits.slice(point)}`;
}

/** The whole part of a text in groups of three; the fraction is left as it is. */
function inGroups(text) {
  const [whole, fraction] = text.split('.');
  let grouped = whole.slice(0, whole.length % 3 || 3);
  for (let at = grouped.length; at < whole.length; at += 3) grouped += `,${whole.slice(at, at + 3)}`;
  return fraction === undefined ? grouped : `${grouped}.${fraction}`;
}

const refused = (texts, decimals) => {
  for (const text of texts) assert.throws(() => parseAmount(text, decimals), RangeError, JSON.stringify(text));
};

test('the largest amount reads to the last unit at every decimals, plain and in groups (B2, P6)', () => {
  for (let decimals = 0; decimals <= 36; decimals += 1) {
    const largest = withPoint(String(MAX), decimals);
    assert.equal(parseAmount(largest, decimals), MAX);
    assert.equal(parseAmount(inGroups(largest), decimals), MAX);
    assert.equal(parseAmount(withPoint(String(MAX - 1n), decimals), decimals), MAX - 1n);
  }
});

test('one unit above the largest amount is refused at every decimals, plain and in groups (B2, P6)', () => {
  for (let decimals = 0; decimals <= 36; decimals += 1) {
    const above = withPoint(String(MAX + 1n), decimals);
    refused([above, inGroups(above), `${above}${decimals === 0 ? '.' : ''}0`], decimals);
  }
  refused(['9'.repeat(78), '1'.concat('0'.repeat(78)), `1${',000'.repeat(26)}`], 0);
  assert.equal(parseAmount(`1${'0'.repeat(41)}`, 36), 10n ** 77n);
  refused([`1${'0'.repeat(42)}`], 36);
});

test('the limit is 120 characters of text, whatever the amount is (P3)', () => {
  const longest = `${inGroups(String(MAX))}.${'0'.repeat(16)}`;
  assert.equal(longest.length, 120);
  assert.equal(parseAmount(longest, 0), MAX);
  refused([`${longest}0`], 0);
  assert.equal(parseAmount(`1.${'0'.repeat(118)}`, 36), 10n ** 36n);
  refused([`1.${'0'.repeat(119)}`, `0.${'0'.repeat(117)}1`], 36);
});

test('zeros past the last decimal are read, and one unit there is refused (P5)', () => {
  assert.equal(parseAmount('1.50', 1), 15n);
  assert.equal(parseAmount('0.10', 1), 1n);
  assert.equal(parseAmount('0.000', 0), 0n);
  assert.equal(parseAmount('12.3400', 2), 1234n);
  assert.equal(parseAmount(`7.${'0'.repeat(36)}`, 18), 7n * 10n ** 18n);
  assert.equal(parseAmount(`0.${'0'.repeat(19)}`, 18), 0n);
  refused(['1.05', '0.01', '0.99', '1.10000000001'], 1);
  refused(['12.3401', '12.345', '0.001'], 2);
  refused([`0.${'0'.repeat(18)}1`, `0.${'0'.repeat(18)}9`, `1.${'0'.repeat(30)}1`], 18);
  refused(['0.1', '0.5', '0.9', '7.01'], 0);
});

test('every decimals from 0 to 36 moves the point by exactly that many digits (B1, P6)', () => {
  for (let decimals = 0; decimals <= 36; decimals += 1) {
    const one = 10n ** BigInt(decimals);
    assert.equal(parseAmount('1', decimals), one);
    assert.equal(parseAmount('1.0', decimals), one);
    assert.equal(parseAmount('1,000', decimals), 1000n * one);
    assert.equal(parseAmount(`0.0${'0'.repeat(decimals)}`, decimals), 0n);
    refused([`0.${'0'.repeat(decimals)}1`], decimals);
    if (decimals > 0) assert.equal(parseAmount(`0.${'0'.repeat(decimals - 1)}1`, decimals), 1n);
  }
  assert.equal(parseAmount('7.0', -0), 7n);
  refused(['7.5'], -0);
});

test('amounts that a number would get wrong are read exactly (P6)', () => {
  assert.equal(parseAmount('9007199254740993', 0), 9007199254740993n);
  assert.equal(parseAmount('4.35', 2), 435n);
  assert.equal(parseAmount('1.15', 2), 115n);
  assert.equal(parseAmount('2.675', 3), 2675n);
  assert.equal(parseAmount('0.07', 2), 7n);
  assert.equal(parseAmount('0.3', 18), 300000000000000000n);
  assert.equal(parseAmount('1.000000000000000001', 18), 1000000000000000001n);
  assert.equal(parseAmount('123456789.123456789', 9), 123456789123456789n);
  assert.equal(parseAmount('0.1', 36) + parseAmount('0.2', 36), parseAmount('0.3', 36));
});

test('grouping is all or nothing, with a comma only between full groups (P4)', () => {
  assert.equal(parseAmount('1,000', 0), 1000n);
  assert.equal(parseAmount('10,000', 0), 10000n);
  assert.equal(parseAmount('100,000', 0), 100000n);
  assert.equal(parseAmount('999,999,999', 0), 999999999n);
  assert.equal(parseAmount('1,000,000.000001', 6), 1000000000001n);
  refused([',', ',123', '1,', '1,,000', '1,00', '1,0000', '12,34', '1,234,56', '1,234,5678', '1000,000', '00,123',
    '000', '0,0', '1,000.', '1.,5', '1,.5', '1,000,', ',1,000', '1,000.000,000', '1.000.000', '1.000,5', '0,000',
    '1,000000', '1,5', '0,5'], 6);
});

test('other number shapes are refused: signs, exponents, bases, names and units (P4)', () => {
  refused(['+0', '-0', '+1.5', '-1.5', '1E3', '1e+3', '1.5e1', '0x10', '0X10', '0b1', '0o7', '1n', '0n', 'Infinity',
    'NaN', 'null', 'undefined', 'true', '.', '..', '.0', '0.', '1..5', '1/2', '50%', '$1', '1 UBAI', '1UBAI', '(1)',
    '1_000', '1 000', '1\'000', '0.5.', '00.5', '0 .5', '1 .5', '1. 5'], 18);
});

test('digits and separators of other scripts are refused (P4)', () => {
  // Arabic-Indic, fullwidth and Devanagari digits, a superscript one, a circled one, a mathematical bold one,
  // an ASCII digit before an Arabic-Indic zero, an Extended Arabic-Indic one.
  const digits = [chars(0x661, 0x662, 0x663), chars(0xff11, 0xff12, 0xff13), chars(0x967, 0x968), chars(0xb9),
    chars(0x2460), chars(0x1d7cf), `1${chars(0x660)}`, chars(0x6f1)];
  // Fullwidth and Arabic commas, the Arabic thousands separator, a right single quotation mark.
  const commas = [0xff0c, 0x60c, 0x66c, 0x2019].map((point) => `1${chars(point)}000`);
  // Fullwidth and ideographic full stops, the Arabic decimal separator, a middle dot, a one dot leader.
  const points = [0xff0e, 0x3002, 0x66b, 0xb7, 0x2024].map((point) => `1${chars(point)}5`);
  refused([...digits, ...commas, ...points], 18);
});

test('white space and invisible characters are refused wherever they are (P4)', () => {
  refused(['\t1', '1\t', '\n1', '1\r', '\r\n1', '1\v', '1\f', ' ', '\n', '1 ', '1.5 ', ' 1.5', '1\n.5'], 18);
  // No-break, thin, narrow no-break and ideographic spaces, a byte order mark, a zero width space and joiner,
  // a paragraph separator, a right-to-left override, NUL, a lone surrogate.
  for (const point of [0xa0, 0x2009, 0x202f, 0x3000, 0xfeff, 0x200b, 0x200d, 0x2029, 0x202e, 0x0, 0xd800]) {
    const hidden = chars(point);
    refused([`${hidden}1`, `1${hidden}`, `1${hidden}000`, `1.${hidden}5`, `1,000${hidden}.5`], 18);
  }
});

test('the arguments are never changed into another kind (P1, B1)', () => {
  const text = { toString: () => '1', valueOf: () => '1' };
  for (const value of [text, ['1'], new String('1'), 1, 1n, 1.5, null, undefined, true, Symbol('1')]) {
    assert.throws(() => parseAmount(value, 18), TypeError, inspect(value));
  }
  const decimals = { toString: () => '18', valueOf: () => 18 };
  for (const value of [decimals, [18], new Number(18), 18n, '18', '', null, undefined, true, NaN, Infinity, 0.5]) {
    assert.throws(() => parseAmount('1', value), TypeError, inspect(value));
  }
  for (const value of [-1, 37, 2 ** 31, 1e21, Number.MAX_SAFE_INTEGER, Number.MIN_SAFE_INTEGER]) {
    assert.throws(() => parseAmount('1', value), RangeError, inspect(value));
  }
});

test('the rule that comes first decides what is thrown (B3)', () => {
  assert.throws(() => parseAmount(null, 99), TypeError, 'P1 before the range of P2');
  assert.throws(() => parseAmount(5, -1), TypeError, 'P1 before the range of P2');
  assert.throws(() => parseAmount('', 1.5), TypeError, 'P2 before P4');
  assert.throws(() => parseAmount('abc', '18'), TypeError, 'P2 before P4');
  assert.throws(() => parseAmount('1'.repeat(121), NaN), TypeError, 'P2 before P3');
  assert.throws(() => parseAmount('1.505', 2.5), TypeError, 'P2 before P5');
  assert.throws(() => parseAmount(String(MAX + 1n), 18n), TypeError, 'P2 before P6');
});

test('the same call gives the same answer, whatever was called before it (B4)', () => {
  const calls = [['1,234.56', 2], ['0.000001', 6], ['x', 2], ['1,234.56', 2], ['1.505', 2], ['7', 0], ['', 0]];
  const answer = ([text, decimals]) => {
    try { return parseAmount(text, decimals); } catch (error) { return error.name; }
  };
  const expected = [123456n, 1n, 'RangeError', 123456n, 'RangeError', 7n, 'RangeError'];
  assert.deepEqual(calls.map(answer), expected);
  assert.deepEqual(calls.toReversed().map(answer).reverse(), expected);
  assert.deepEqual(calls.map(answer), expected);
});
