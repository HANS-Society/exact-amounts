# EA-1: Read an amount

| | |
|---|---|
| Kind | build |
| Worth | 29,250 UBAI |
| Time limit | 3 hours |
| Depends on | none |
| Allowed paths | `src/parse.js`, `tests/unit/parse.test.mjs` |
| Packages | none |
| Tests to pass | `tests/public/parse.test.mjs` |

Write `parseAmount(text, decimals)` in `src/parse.js` as sections 1 and 2 of `SPEC.md` describe. Keep the export as it
is. Add your own tests in `tests/unit/parse.test.mjs`.

Amounts are `bigint` from the first digit to the last: a `number` anywhere on the way loses units.
