// EA-V1: section 4, T2, with F7 and F8, at every decimals and every places, in groups and plain.
// What formatAmount may write is worked out by division in reference.mjs, then read back with parseAmount.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatAmount } from '../../../src/format.js';
import { parseAmount } from '../../../src/parse.js';
import { DECIMALS, MAX, everySize, written } from './reference.mjs';

/**
 * One amount at one decimals and one places. The text must be the amount cut at the last place shown (F7), read back
 * to exactly that (T2), or be dust (F8) when the cut leaves nothing of an amount above 0. Returns 'dust' or 'shown'.
 */
function check(units, decimals, places) {
  const step = 10n ** BigInt(decimals - places);
  const kept = units - (units % step);
  const plain = formatAmount(units, decimals, { places, group: false });
  const grouped = formatAmount(units, decimals, { places, group: true });
  const where = `${units} at ${decimals} decimals and ${places} places`;
  if (units > 0n && kept === 0n) {
    const smallest = places === 0 ? '1' : `0.${'0'.repeat(places - 1)}1`;
    if (plain !== `<${smallest}` || grouped !== plain) assert.fail(`${where}: dust is written ${grouped} or ${plain}`);
    if (parseAmount(smallest, decimals) !== step) assert.fail(`${where}: ${smallest} is not one step`);
    return 'dust';
  }
  if (plain !== written(kept, decimals, false)) assert.fail(`${where}: written ${plain}`);
  if (grouped !== written(kept, decimals, true)) assert.fail(`${where}: written ${grouped}`);
  for (const text of [plain, grouped]) {
    const back = parseAmount(text, decimals);
    if (back > units || units - back >= step || back !== kept) assert.fail(`${where}: ${text} reads as ${back}`);
  }
  return 'shown';
}

test('T2 and F8: the amounts around one step of the last place shown, at every decimals and places', () => {
  const seen = { dust: 0, shown: 0 };
  for (const decimals of DECIMALS) {
    const one = 10n ** BigInt(decimals);
    for (let places = 0; places <= decimals; places += 1) {
      const step = 10n ** BigInt(decimals - places);
      const around = [0n, 1n, step - 1n, step, step + 1n, 2n * step - 1n, 10n * step - 1n, 1000n * step - 1n,
        one - 1n, one, one + 1n, 1000n * one - 1n, 1000n * one, MAX - (MAX % step) - 1n, MAX - (MAX % step), MAX];
      for (const units of around) seen[check(units, decimals, places)] += 1;
    }
  }
  // 703 pairs of decimals and places. Dust needs a step above one unit: every pair but the 37 that show everything.
  assert.equal(seen.dust > 666, true);
  assert.equal(seen.shown > 8000, true);
});

test('T2: amounts of every size, at every decimals and places, read back as the amount cut at the last place', () => {
  const amounts = everySize().filter((_, index) => index % 8 === 0);
  assert.equal(amounts.length > 150, true);
  const seen = { dust: 0, shown: 0 };
  for (const units of amounts) {
    for (const decimals of DECIMALS) {
      for (let places = 0; places <= decimals; places += 1) seen[check(units, decimals, places)] += 1;
    }
  }
  assert.equal(seen.dust > 0 && seen.shown > seen.dust, true);
});

test('F8: dust is refused by parseAmount at every decimals, and is the only text of formatAmount that is', () => {
  for (const decimals of DECIMALS) {
    for (let places = 0; places <= decimals; places += 1) {
      const step = 10n ** BigInt(decimals - places);
      for (const units of [1n, step - 1n, step, MAX]) {
        if (units === 0n) continue;
        const text = formatAmount(units, decimals, { places });
        if (text.startsWith('<')) {
          assert.equal(units < step, true, `${units} at ${decimals} decimals and ${places} places is not dust`);
          assert.throws(() => parseAmount(text, decimals), RangeError, text);
        } else {
          assert.equal(units >= step, true, `${units} at ${decimals} decimals and ${places} places is dust`);
          assert.equal(typeof parseAmount(text, decimals), 'bigint', text);
        }
      }
    }
  }
  for (const decimals of DECIMALS) {
    for (const text of ['<1', '<0.1', '<0', '< 1', '<', '1<', '<<1']) {
      assert.throws(() => parseAmount(text, decimals), RangeError, text);
    }
  }
});

test('T2: zero is never dust and the largest amount never grows, at every decimals and places', () => {
  for (const decimals of DECIMALS) {
    for (let places = 0; places <= decimals; places += 1) {
      for (const group of [true, false]) {
        assert.equal(formatAmount(0n, decimals, { places, group }), '0');
        const shown = parseAmount(formatAmount(MAX, decimals, { places, group }), decimals);
        assert.equal(shown <= MAX && MAX - shown < 10n ** BigInt(decimals - places), true);
      }
    }
  }
});
