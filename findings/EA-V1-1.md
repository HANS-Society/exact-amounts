Kind: bug
Severity: low
Rule: SPEC.md section 3, F4: a `Map` and a `Date` are named among the options values that throw a `TypeError`.
Target: EA-2
Test: tests/attack/EA-V1/EA-V1-1.test.mjs

# The writer still reads a Map or a Date as options when its prototype is null or Object.prototype

F4 lists what is refused as options: `null`, an array, a function, a `Map`, a `Date` and a class instance.
`formatAmount` decides this from `typeof`, `Array.isArray` and the prototype alone (`src/format.js`, lines 29 to 35).
A `Map` or a `Date` keeps what makes it one when its prototype is replaced: `Map.prototype.get.call(value, key)` and
`Date.prototype.getTime.call(value)` still work on it. So a `Map` or a `Date` whose prototype is `null` or
`Object.prototype` passes every check, and is read as an options object.

| Call | F4 | On `main` |
|---|---|---|
| `formatAmount(125n, 2, Object.setPrototypeOf(new Map(), null))` | `TypeError` | `1.25` |
| `formatAmount(125n, 2, Object.setPrototypeOf(new Date(0), Object.prototype))` | `TypeError` | `1.25` |
| `formatAmount(199n, 2, map)`, where `map` is such a `Map` with an own key `places` of `0` | `TypeError` | `1` |

This is the case of EA-A2-1 for the next two values of the same list. Its fix (EA-F2) added `Array.isArray`, which
closes it for arrays only. `tests/unit/format.test.mjs` tries a `Map` and a `Date` only with the prototypes they
start with.

The amount written is right in every case tried here. The fault is in which options values are refused, so the
severity is low, as it was for EA-A2-1. Plain objects, objects with a `null` prototype and plain objects behind a
`Proxy` are read today and should still be; `tests/attack/EA-V1/agreement.test.mjs` holds that in place.

## Steps

1. `const options = Object.setPrototypeOf(new Map([['places', 0]]), null);`
2. `Map.prototype.get.call(options, 'places')` is `0`: the value is still a `Map`.
3. `formatAmount(125n, 2, options)` returns `1.25`. F4 asks for a `TypeError`.

## Where the fix is

The prototype cannot tell these values apart: it is the one thing about them that was changed. What stays is the
value's own kind. `Map.prototype.has.call(options, 0)` throws for anything that is not a `Map`, and
`Date.prototype.getTime.call(options)` throws for anything that is not a `Date`, so a call that does not throw means
the value is one. Neither call uses a regular expression or changes anything global (B4).
