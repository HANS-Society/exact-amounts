import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatAmount } from '../../../src/format.js';

test('adjacent uint256 balances at 36 decimals differ only at full precision', () => {
  const max = (1n << 256n) - 1n;
  const whole = '115,792,089,237,316,195,423,570,985,008,687,907,853,269';
  const first35 = '98466564056403945758400791312963993';
  assert.equal(formatAmount(max, 36), whole + '.' + first35 + '5');
  assert.equal(formatAmount(max - 1n, 36), whole + '.' + first35 + '4');
  for (const units of [max - 1n, max]) {
    assert.equal(formatAmount(units, 36, { places: 35 }), whole + '.' + first35);
  }
});

test('cutting the fraction below one million never carries into the next comma group', () => {
  const million = 1_000_000n * 10n ** 36n;
  assert.equal(formatAmount(million - 1n, 36, { places: 3 }), '999,999.999');
  assert.equal(formatAmount(million - 1n, 36, { places: 0 }), '999,999');
  assert.equal(formatAmount(million, 36, { places: 3 }), '1,000,000');
  assert.equal(formatAmount(million + 1n, 36, { places: 3, group: false }), '1000000');
});

test('zero, dust and a visible unit stay distinct at every display precision', () => {
  for (let places = 0; places < 36; places += 1) {
    const step = 10n ** BigInt(36 - places);
    const visible = places === 0 ? '1' : '0.' + '0'.repeat(places - 1) + '1';
    const options = Object.freeze({ places, group: false });
    assert.equal(formatAmount(0n, 36, options), '0');
    assert.equal(formatAmount(step - 1n, 36, options), '<' + visible);
    assert.equal(formatAmount(step, 36, options), visible);
    assert.equal(formatAmount(step + 1n, 36, options), visible);
  }
});

test('unknown keys and invalid places win before the value of group is read', () => {
  let reads = 0;
  const options = {
    get group() {
      reads += 1;
      return true;
    },
    places: 2,
    unexpected: undefined,
  };
  assert.throws(() => formatAmount(1n, 1, options), TypeError);
  delete options.unexpected;
  assert.throws(() => formatAmount(1n, 1, options), RangeError);
  assert.equal(reads, 0);
});
