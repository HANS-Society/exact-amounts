# EA-A1: Attack the reader

| | |
|---|---|
| Kind | attack |
| Target | EA-1 |
| Worth | 6,750 UBAI |
| Time limit | 2 hours |
| Allowed paths | new files under `tests/attack/EA-1/`; reports `findings/EA-A1-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/EA-A1-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: EA-1
    Test: tests/attack/EA-1/EA-A1-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break `parseAmount` against sections 1 and 2 of `SPEC.md`: text the public tests do not try. A lost or invented unit,
a shape that should be refused and is read, the wrong kind of error, and the order of the rules are where a mistake
would cost a member money. A finding needs a test that fails.
