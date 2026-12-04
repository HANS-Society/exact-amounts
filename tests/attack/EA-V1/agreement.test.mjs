// EA-V1: the clauses the two functions share, checked on both at once: B1 (decimals), B4 (pure), the one spelling
// formatAmount writes among the many parseAmount reads (P4 to P6, F7), and F4 after the fix of EA-A2-1.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { inspect } from 'node:util';
import { formatAmount } from '../../../src/format.js';
import { parseAmount } from '../../../src/parse.js';
import { DECIMALS, MAX, everySize, written } from './reference.mjs';

/** What a call does: 'answer', or the kind of error it throws. */
function verdict(call) {
  try {
    call();
    return 'answer';
  } catch (error) {
    if (error instanceof TypeError) return 'TypeError';
    return error instanceof RangeError ? 'RangeError' : `another error: ${error}`;
  }
}

test('B1: both functions give the same verdict on every decimals, before any later rule is looked at', () => {
  const decimalsLike = { toString: () => '18', valueOf: () => 18 };
  const cases = [
    ...[...DECIMALS, -0].map((decimals) => [decimals, 'answer']),
    ...['18', '', 18n, 1.5, -0.5, 36.000001, Number.MIN_VALUE, NaN, Infinity, -Infinity, undefined, null, true, false,
      [18], {}, decimalsLike, new Number(18), Symbol('18'), () => 18].map((decimals) => [decimals, 'TypeError']),
    ...[-1, 37, 100, 2 ** 31, 2 ** 32 + 18, 2 ** 53, 1e21, 1e300, Number.MAX_VALUE, -Number.MAX_VALUE,
      Number.MIN_SAFE_INTEGER].map((decimals) => [decimals, 'RangeError']),
  ];
  for (const [decimals, expected] of cases) {
    const name = inspect(decimals);
    assert.equal(verdict(() => parseAmount('1', decimals)), expected, `parseAmount, ${name}`);
    assert.equal(verdict(() => formatAmount(1n, decimals)), expected, `formatAmount, ${name}`);
    if (expected === 'answer') continue;
    // B3: a broken decimals decides before the shape of the text, the range of units and the options do.
    assert.equal(verdict(() => parseAmount('x'.repeat(121), decimals)), expected, `P2 before P3 and P4, ${name}`);
    assert.equal(verdict(() => formatAmount(-1n, decimals)), expected, `F2 before F3, ${name}`);
    assert.equal(verdict(() => formatAmount(1n, decimals, null)), expected, `F2 before F4, ${name}`);
    assert.equal(verdict(() => formatAmount(1n, decimals, { places: 1.5 })), expected, `F2 before F5, ${name}`);
  }
  assert.equal(verdict(() => parseAmount('1')), 'TypeError');
  assert.equal(verdict(() => formatAmount(1n)), 'TypeError');
});

test('P4 to P6 and F7: every spelling of an amount reads to the same units, and one of them is written', () => {
  for (const units of everySize()) {
    for (const decimals of DECIMALS) {
      const grouped = written(units, decimals, true);
      const plain = written(units, decimals, false);
      const where = `${units} at ${decimals} decimals`;
      if (formatAmount(units, decimals) !== grouped) assert.fail(`${where} is not written ${grouped}`);
      if (formatAmount(units, decimals, { group: false }) !== plain) assert.fail(`${where} is not written ${plain}`);
      for (const text of [grouped, plain]) {
        const [whole, fraction = ''] = text.split('.');
        const missing = decimals - fraction.length;
        for (const zeros of [0, 1, 2, missing, missing + 1, missing + 3]) {
          const spelling = zeros === 0 ? text : `${whole}.${fraction}${'0'.repeat(zeros)}`;
          if (spelling.length > 120) continue;
          if (parseAmount(spelling, decimals) !== units) assert.fail(`${where} is not read from ${spelling}`);
        }
      }
    }
  }
});

test('B4: neither function looks at the clock or the locale: both answer the same with those switched off', () => {
  const calls = () => [
    formatAmount(MAX, 18),
    formatAmount(1234567891n, 3, { places: 1, group: false }),
    formatAmount(1n, 18, { places: 2 }),
    parseAmount('1,234,567.891', 3),
    parseAmount('0.000001', 6),
    verdict(() => parseAmount('1.505', 2)),
    verdict(() => formatAmount(1n, 2, { places: 3 })),
  ];
  const before = calls();
  const consulted = [];
  const owners = [[Date, 'now'], [BigInt.prototype, 'toLocaleString'], [Number.prototype, 'toLocaleString'],
    [Object.prototype, 'toLocaleString'], [Array.prototype, 'toLocaleString'], [String.prototype, 'localeCompare'],
    [String.prototype, 'toLocaleUpperCase'], [String.prototype, 'toLocaleLowerCase']];
  if (typeof Intl === 'object') owners.push([Intl, 'NumberFormat'], [Intl, 'DateTimeFormat'], [Intl, 'Collator']);
  const saved = owners.map(([owner, name]) => [owner, name, Object.getOwnPropertyDescriptor(owner, name)]);
  let during;
  try {
    for (const [owner, name] of saved) {
      const value = () => {
        consulted.push(name);
        throw new Error(`${name} was called`);
      };
      Object.defineProperty(owner, name, { value, configurable: true, writable: true });
    }
    during = calls();
  } finally {
    for (const [owner, name, descriptor] of saved) Object.defineProperty(owner, name, descriptor);
  }
  assert.deepEqual(consulted, []);
  assert.deepEqual(during, before);
  assert.deepEqual(before, [`${written(MAX, 18, true)}`, '1234567.8', '<0.01', 1234567891n, 1n, 'RangeError',
    'RangeError']);
});

test('B4: a call leaves its arguments and the last match of a regular expression as they were, on both', () => {
  const options = { places: 2, group: false };
  const bare = Object.assign(Object.create(null), { places: 0 });
  const shape = (value) => JSON.stringify(Object.getOwnPropertyDescriptors(value));
  const before = [shape(options), shape(bare), Object.isExtensible(options), Object.isExtensible(bare)];
  /(un)(touched)/.exec('untouched');
  const text = formatAmount(123456789n, 4, options);
  const units = parseAmount(text, 4);
  const whole = formatAmount(units, 4, bare);
  const refusals = [verdict(() => parseAmount(`${text}1`, 2)), verdict(() => formatAmount(units, 4, { places: 5 }))];
  // Read before any assertion runs, so only the four calls above stand between the match and this line.
  const statics = [RegExp.lastMatch, RegExp.$1, RegExp.$2];
  const after = [shape(options), shape(bare), Object.isExtensible(options), Object.isExtensible(bare)];
  assert.deepEqual([text, units, whole], ['12345.67', 123456700n, '12,345']);
  assert.deepEqual(refusals, ['RangeError', 'RangeError']);
  assert.deepEqual(statics, ['untouched', 'un', 'touched']);
  assert.deepEqual(after, before);
});

test('F4 after the fix of EA-A2-1: a plain object behind a proxy is still read, an array behind one is refused', () => {
  const units = 1234567890000000000000n;
  assert.equal(formatAmount(units, 18, new Proxy({ places: 2, group: false }, {})), '1234.56');
  assert.equal(formatAmount(units, 18, new Proxy(Object.create(null), {})), '1,234.56789');
  assert.equal(formatAmount(units, 18, { __proto__: null, places: 0 }), '1,234');
  for (const options of [new Proxy([], {}), new Proxy(Object.setPrototypeOf([], null), {}), new Proxy(() => {}, {})]) {
    assert.throws(() => formatAmount(units, 18, options), TypeError);
  }
  // The keys of an array are not option names, so a filled array was refused before the fix and still is.
  const named = Object.setPrototypeOf(Object.assign([], { places: 2 }), null);
  assert.throws(() => formatAmount(units, 18, Object.setPrototypeOf([2], null)), TypeError);
  assert.throws(() => formatAmount(units, 18, named), TypeError);
});
