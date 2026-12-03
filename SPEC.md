# Exact amounts

HANS shows token balances on many screens, and members type amounts into some of them. On chain an amount is a whole
number of base units: with 18 decimals, 1.5 UBAI is 1,500,000,000,000,000,000 units. This competition builds the two
functions that stand between a person and that number. One reads what a member typed. One writes units as text.
Neither may lose or invent a single unit, at any size.

Two pure functions, no packages. An amount is a `bigint` from the first digit to the last, never a `number`.

## 1. Both functions

B1. `decimals` says how many of the amount's digits come after the point. It is a whole number from 0 to 36. A
`decimals` that is not an integer (`Number.isInteger(decimals)` is false: `'18'`, `18n`, `1.5`, `NaN`, `undefined`)
throws a `TypeError`. An integer outside 0 to 36 throws a `RangeError`.

B2. An amount is at least 0 and at most MAX, which is 2^256 − 1.

B3. When more than one rule is broken, the rule that comes first in that function's list decides what is thrown.

B4. Pure. The same arguments give the same answer on any machine: nothing depends on the locale, the time zone or the
clock, nothing global is read or changed, and the arguments are left as they were.

## 2. `parseAmount(text, decimals)` in `src/parse.js`

Returns the amount as a `bigint`.

P1. A `text` that is not a string throws a `TypeError`.

P2. `decimals`, by B1.

P3. A `text` longer than 120 characters (its `length`) throws a `RangeError`.

P4. Shape. `text` is WHOLE, or WHOLE, a point (`.`) and FRACTION, and nothing else, or a `RangeError` is thrown.

- WHOLE is `0`; or a digit from 1 to 9 followed by any number of digits; or the same written in groups: one to three
  digits, the first from 1 to 9, then a comma and exactly three digits, one or more times (`1,000`, `12,345,678`).
  Grouping is all or nothing: `1,2345`, `1234,567` and `1,000000` are refused.
- FRACTION is one or more digits, with no commas.
- A digit is one of the ten characters `0` to `9` (U+0030 to U+0039) and no other.

So these are all refused: the empty string, `.5`, `5.`, `01`, `00`, `0,000`, `+1`, `-1`, `1e3`, `0x10`, `1_000`,
`1 000`, a space or a line break before or after (` 1`, `1 `, `1\n`), `1.2.3`, `1.000,5`, and digits of other
scripts (`١٢٣`, `１２３`).

P5. It never rounds. FRACTION may have more digits than `decimals` only when every digit past `decimals` is `0`:
with 2 decimals, `1.500` is 150 units and `1.505` throws a `RangeError`.

P6. The answer is WHOLE × 10^`decimals`, plus FRACTION read as the digits after the point. Above MAX it throws a
`RangeError`.

| `text` | `decimals` | answer |
|---|---|---|
| `0` | 18 | `0n` |
| `1.5` | 18 | `1500000000000000000n` |
| `1,234.56` | 2 | `123456n` |
| `0.000001` | 6 | `1n` |
| `7` | 0 | `7n` |
| `7.0` | 0 | `7n` |

## 3. `formatAmount(units, decimals, options)` in `src/format.js`

Returns text.

F1. A `units` that is not a `bigint` throws a `TypeError`.

F2. `decimals`, by B1.

F3. `units` below 0 or above MAX throws a `RangeError`.

F4. `options` is optional: not given, or `undefined`, means every default. Anything else must be an object whose
prototype is `Object.prototype` or `null`, or a `TypeError` is thrown (so `null`, an array, a function, a `Map`, a
`Date` and a class instance are refused). Only its own enumerable string keys count (what `Object.keys` lists). The
keys allowed are `places` and `group`; any other key throws a `TypeError`, whatever its value. An allowed key whose
value is `undefined` counts as not given.

F5. `places` is how many digits to show after the point, at most: an integer from 0 to `decimals`. The default is
`decimals`, which shows everything. Not an integer (`Number.isInteger` is false): `TypeError`. An integer outside 0 to
`decimals`: `RangeError`.

F6. `group` is `true` (the default) or `false`. Anything else: `TypeError`.

F7. The text is WHOLE, or WHOLE, a point and FRACTION, in the shape of P4.

- WHOLE is `units` divided by 10^`decimals`, without its remainder: in groups of three with commas when `group` is
  `true`, plain when it is `false`.
- FRACTION is the first `places` digits after the point, cut and never rounded (`1.999` at 2 places is `1.99`), with
  the zeros at its end removed. When no digit is left there is no point either.

F8. Dust. When `units` is above 0 and F7 would write `0`, the answer is `<` followed by the smallest amount `places`
can show: `<0.01` at 2 places, `<0.001` at 3, `<1` at 0. This is the only text `formatAmount` writes that
`parseAmount` refuses.

| `units` | `decimals` | `options` | text |
|---|---|---|---|
| `0n` | 18 | | `0` |
| `1500000000000000000n` | 18 | | `1.5` |
| `1234567890000000000000n` | 18 | | `1,234.56789` |
| `1234567890000000000000n` | 18 | `{ group: false }` | `1234.56789` |
| `1234567890000000000000n` | 18 | `{ places: 2 }` | `1,234.56` |
| `1999n` | 3 | `{ places: 2 }` | `1.99` |
| `2000000n` | 6 | | `2` |
| `1n` | 18 | `{ places: 2 }` | `<0.01` |
| `999999n` | 6 | `{ places: 0 }` | `<1` |

## 4. Together

T1. Nothing is lost. For every amount and every `decimals`, `parseAmount(formatAmount(units, decimals), decimals)`
is `units` again, and the same holds with `{ group: false }`.

T2. Nothing is invented. With any `places`, a text that does not start with `<` reads back to an amount that is not
above `units`, and below it by less than one step of the last place shown: `units − parseAmount(text, decimals)` is
at least 0 and less than 10^(`decimals` − `places`).
