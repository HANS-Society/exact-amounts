import assert from 'node:assert/strict';
import test from 'node:test';
import { formatAmount } from '../../../src/format.js';

test('rejected option containers are identified before any option value is read', () => {
  let reads = 0;
  for (const container of [[], new Map([['group', false]]), new Date(42)]) {
    Object.setPrototypeOf(container, null);
    Object.defineProperty(container, 'places', { enumerable: true, get() { reads += 1; return -1; } });
    Object.freeze(container);
    assert.throws(() => formatAmount(123n, 2, container), TypeError);
    assert.equal(Object.getPrototypeOf(container), null);
  }
  assert.equal(reads, 0);
});

test('ignored properties stay unread when the formatter checks an ordinary options object', () => {
  let reads = 0;
  const ignored = () => { reads += 1; return undefined; };
  const options = Object.create(null);
  Object.defineProperties(options, {
    [Symbol.toStringTag]: { enumerable: true, get: ignored },
    getTime: { get: ignored },
    has: { get: ignored },
    group: { get: ignored },
    places: { enumerable: true, value: 2 },
  });
  Object.freeze(options);
  const before = Object.getOwnPropertyDescriptors(options);
  assert.equal(formatAmount(1234567n, 3, options), '1,234.56');
  assert.equal(formatAmount(1n, 3, options), '<0.01');
  assert.equal(reads, 0);
  assert.deepEqual(Reflect.ownKeys(options), Reflect.ownKeys(before));
  for (const key of Reflect.ownKeys(before)) {
    assert.deepEqual(Object.getOwnPropertyDescriptor(options, key), before[key]);
  }
});

test('option validation reaches only the first broken rule in F1 through F6', () => {
  const reads = [];
  const options = Object.freeze({
    get group() { reads.push('group'); return 'yes'; },
    get places() { reads.push('places'); return 2; },
  });
  for (const [units, decimals, error] of [
    [1, -1, TypeError], [-1n, '2', TypeError], [1n, 37, RangeError], [1n << 256n, 2, RangeError],
  ]) {
    assert.throws(() => formatAmount(units, decimals, options), error);
    assert.deepEqual(reads, []);
  }
  assert.throws(() => formatAmount(1n, 1, options), RangeError);
  assert.deepEqual(reads, ['places']);
  reads.length = 0;
  assert.throws(() => formatAmount(1n, 2, options), TypeError);
  assert.deepEqual(reads, ['places', 'group']);
});
