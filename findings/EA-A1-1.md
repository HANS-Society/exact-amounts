Kind: bug
Severity: low
Rule: B4 (SPEC.md, section 1): "nothing global is read or changed"
Target: EA-1
Test: tests/attack/EA-1/EA-A1-1.test.mjs

# parseAmount changes the RegExp statics and leaves the typed amount in them

`parseAmount` reads the shape of `text` with `AMOUNT.exec(text)` (`src/parse.js`, line 11). Every successful match of
a regular expression writes the static properties of the global `RegExp`: `RegExp.input`, `RegExp.lastMatch`,
`RegExp.$1` to `RegExp.$9` and the rest of that family. So each call that reads an amount changes global state. B4
says that nothing global is changed.

What stays in those properties is the member's own text. After `parseAmount('1,234.56', 2)`:

| Property | Before (after `/(pro)(be)/.test('probe')`) | After |
|---|---|---|
| `RegExp.input` | `probe` | `1,234.56` |
| `RegExp.lastMatch` | `probe` | `1,234.56` |
| `RegExp.$1` | `pro` | `1,234` |
| `RegExp.$2` | `be` | `56` |

Any other code in the same realm can then read the last amount a member typed, although it was never given that
amount. It also breaks code around the call that still needs its own last match.

The answer of `parseAmount` is right in every case tried here. The fault is the side effect only, so the severity is
low.

## Steps

1. `/(pro)(be)/.test('probe')` gives the statics a known value.
2. `parseAmount('1,234.56', 2)` returns `123456n`.
3. `RegExp.input` is now `1,234.56`. It was `probe`.

## Where the fix is

Line 11 (`AMOUNT.exec`) and line 15 (`/[1-9]/.test`) are the two matches. Reading the shape with a loop over the
characters, with no regular expression, leaves the statics as they were. `src/format.js` builds its text that way for
the same reason.
