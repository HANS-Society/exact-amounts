// EA-V1-1: F4 names a Map and a Date among the options that are refused. formatAmount still reads both as options
// once their prototype is null or Object.prototype: the fix of EA-A2-1 closed that way in for arrays only.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { formatAmount } from '../../../src/format.js';

const PROTOTYPES = [null, Object.prototype];

test('F4 refuses a Map whose prototype is null or Object.prototype', () => {
  for (const prototype of PROTOTYPES) {
    const options = Object.setPrototypeOf(new Map([['places', 0]]), prototype);
    assert.equal(Map.prototype.get.call(options, 'places'), 0, 'it is still a Map');
    assert.throws(() => formatAmount(125n, 2, options), TypeError);
  }
});

test('F4 refuses a Date whose prototype is null or Object.prototype', () => {
  for (const prototype of PROTOTYPES) {
    const options = Object.setPrototypeOf(new Date(0), prototype);
    assert.equal(Date.prototype.getTime.call(options), 0, 'it is still a Date');
    assert.throws(() => formatAmount(125n, 2, options), TypeError);
  }
});

test('F4 refuses such a Map and such a Date when they carry an option of their own', () => {
  for (const prototype of PROTOTYPES) {
    const map = Object.setPrototypeOf(Object.assign(new Map(), { places: 0 }), prototype);
    const date = Object.setPrototypeOf(Object.assign(new Date(0), { group: false }), prototype);
    assert.throws(() => formatAmount(199n, 2, map), TypeError);
    assert.throws(() => formatAmount(123456n, 2, date), TypeError);
  }
});
