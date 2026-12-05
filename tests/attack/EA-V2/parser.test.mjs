import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseAmount } from '../../../src/parse.js';

test('P4: a long whole permits either all its grouping separators or none of them', () => {
  const groups = ['12', '003', '400', '056', '700', '080', '900', '021'];
  const expected = 1200340005670008090002105n;
  const all = (1 << (groups.length - 1)) - 1;
  for (let mask = 0; mask <= all; mask += 1) {
    let whole = groups[0];
    for (let i = 1; i < groups.length; i += 1) {
      if (mask & (1 << (i - 1))) whole += ',';
      whole += groups[i];
    }
    const text = whole + '.050';
    if (mask === 0 || mask === all) assert.equal(parseAmount(text, 2), expected, text);
    else assert.throws(() => parseAmount(text, 2), RangeError, text);
  }
});

test('P3, P5, P6: the 120-character spelling distinguishes MAX from both neighbours at every scale', () => {
  const max = (1n << 256n) - 1n;
  for (let decimals = 0; decimals <= 36; decimals += 1) {
    const scale = 10n ** BigInt(decimals);
    for (const units of [max - 1n, max, max + 1n]) {
      const whole = (units / scale).toString();
      const fraction = decimals === 0 ? '' : (units % scale).toString().padStart(decimals, '0');
      const text = (whole + '.' + fraction).padEnd(120, '0');
      if (units <= max) assert.equal(parseAmount(text, decimals), units);
      else assert.throws(() => parseAmount(text, decimals), RangeError);
      assert.throws(() => parseAmount(text + '0', decimals), RangeError);
    }
  }
});

test('P5: a single nonzero digit anywhere in the discarded tail is significant', () => {
  for (const decimals of [0, 3, 17, 35, 36]) {
    const prefix = '3,704.' + '1'.repeat(decimals);
    const zeros = '0'.repeat(120 - prefix.length);
    assert.equal(parseAmount(prefix + zeros, decimals), BigInt('3704' + '1'.repeat(decimals)));
    for (let at = 0; at < zeros.length; at += 1) {
      const tail = zeros.slice(0, at) + '8' + zeros.slice(at + 1);
      assert.throws(() => parseAmount(prefix + tail, decimals), RangeError, 'tail position ' + at);
    }
  }
});

test('B1, B3, P1, P2: argument checks do not inspect conversion hooks', () => {
  let conversions = 0;
  const input = Object.freeze({
    get [Symbol.toPrimitive]() { conversions += 1; return () => 0; },
  });
  assert.throws(() => parseAmount(input, -1), TypeError);
  assert.throws(() => parseAmount('9'.repeat(121), input), TypeError);
  assert.throws(() => parseAmount('4,000.1', Number.MIN_VALUE), TypeError);
  assert.throws(() => parseAmount('4,000.1', Number.MAX_VALUE), RangeError);
  assert.equal(conversions, 0);
});

test('B4: parsing preserves the caller\'s left and right match contexts across an entire session', () => {
  /ab(c(d))/.exec('left-abcd-right');
  const state = () => [RegExp.leftContext, RegExp.rightContext, RegExp.lastParen, RegExp.$1, RegExp.$2];
  const before = state();
  const values = [];
  for (const [text, decimals] of [['.1', 3], ['7,000.02100', 3], ['0.0001', 3], ['999', 1.5], ['0', -0]]) {
    try {
      values.push(parseAmount(text, decimals));
    } catch (error) {
      values.push(error.constructor);
    }
  }
  const after = state();
  assert.deepEqual(values, [RangeError, 7000021n, RangeError, TypeError, 0n]);
  assert.deepEqual(after, before);
});
