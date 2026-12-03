// EA-A1-1: parseAmount changes global state (B4) and leaves the text it was given in it.
// Every successful match of a regular expression writes the static properties of the global RegExp.

import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parseAmount } from '../../../src/parse.js';

const statics = () => ({ input: RegExp.input, lastMatch: RegExp.lastMatch, first: RegExp.$1, second: RegExp.$2 });

test('parseAmount leaves the RegExp statics as they were (B4)', () => {
  /(pro)(be)/.test('probe');
  const before = statics();
  const amount = parseAmount('1,234.56', 2);
  const after = statics();
  assert.equal(amount, 123456n);
  assert.deepEqual(after, before);
});

test('the text given to parseAmount cannot be read back from a global afterwards (B4)', () => {
  /(pro)(be)/.test('probe');
  parseAmount('987,654,321.123456', 6);
  const left = Object.values(statics()).join(' ');
  assert.ok(!left.includes('987'), `the statics hold: ${left}`);
});
