# EA-2: Write an amount

| | |
|---|---|
| Kind | build |
| Worth | 29,250 UBAI |
| Time limit | 3 hours |
| Depends on | none |
| Allowed paths | `src/format.js`, `tests/unit/format.test.mjs` |
| Packages | none |
| Tests to pass | `tests/public/format.test.mjs` |

Write `formatAmount(units, decimals, options)` in `src/format.js` as sections 1 and 3 of `SPEC.md` describe. Keep the
export as it is. Add your own tests in `tests/unit/format.test.mjs`.

Amounts are `bigint` from the first digit to the last, and the text never shows more than the member has: cut, never
round up.
