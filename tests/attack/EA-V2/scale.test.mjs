import assert from 'node:assert/strict';
import test from 'node:test';
import { formatAmount } from '../../../src/format.js';
import { parseAmount } from '../../../src/parse.js';

const MAX = (1n << 256n) - 1n;

test('complementary balances round-trip at all 37 scales and every uint256 bit width', () => {
  let units = 0n;
  for (let width = 0; width <= 256; width += 1) {
    for (let decimals = 0; decimals <= 36; decimals += 1) {
      const rest = MAX - units;
      const plain = formatAmount(units, decimals, { group: false });
      const grouped = formatAmount(rest, decimals);
      const left = parseAmount(plain, decimals);
      const right = parseAmount(grouped, decimals);
      assert.equal(left, units);
      assert.equal(right, rest);
      assert.equal(left + right, MAX);
    }
    // An alternating bit pattern preserves interior high and low bits at each width.
    units = (units << 1n) | BigInt((width + 1) % 2);
  }
});

test('rescaling the base unit by ten preserves display text and truncation', () => {
  for (let decimals = 0; decimals < 36; decimals += 1) {
    for (let places = 0; places <= decimals; places += 1) {
      const step = 10n ** BigInt(decimals - places);
      for (const units of [0n, 7n, 307n * step + step / 2n, MAX / 10n]) {
        const options = Object.freeze({ places, group: (places + decimals) % 2 === 0 });
        const text = formatAmount(units, decimals, options);
        assert.equal(formatAmount(10n * units, decimals + 1, options), text);
        if (units > 0n && units < step) {
          const minimum = places === 0 ? '1' : '0.' + '0'.repeat(places - 1) + '1';
          assert.equal(text, '<' + minimum);
          assert.throws(() => parseAmount(text, decimals + 1), RangeError);
        } else {
          const kept = units - units % step;
          assert.equal(parseAmount(text, decimals), kept);
          assert.equal(parseAmount(text, decimals + 1), 10n * kept);
        }
      }
    }
  }
});

test('a label remains unchanged across its base-unit interval and advances at the next boundary', () => {
  for (let decimals = 1; decimals <= 36; decimals += 1) {
    const one = 10n ** BigInt(decimals);
    for (let places = 0; places < decimals; places += 1) {
      const step = 10n ** BigInt(decimals - places);
      const boundary = 1_002_003n * one;
      const options = { places };
      const label = formatAmount(boundary, decimals, options);
      assert.equal(label, '1,002,003');
      assert.equal(formatAmount(boundary + step - 1n, decimals, options), label);
      for (const [input, expected] of [[boundary - 1n, boundary - step], [boundary + step, boundary + step]]) {
        const neighbor = formatAmount(input, decimals, options);
        assert.notEqual(neighbor, label);
        assert.equal(parseAmount(neighbor, decimals), expected);
        assert.equal(formatAmount(expected, decimals, options), neighbor);
      }
    }
  }
});
