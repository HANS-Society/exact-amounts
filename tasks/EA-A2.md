# EA-A2: Attack the writer

| | |
|---|---|
| Kind | attack |
| Target | EA-2 |
| Worth | 6,750 UBAI |
| Time limit | 2 hours |
| Allowed paths | new files under `tests/attack/EA-2/`; reports `findings/EA-A2-<n>.md` |
| Tests to pass | at least 3 new edge-case tests that pass; each finding's test fails on `main` |

A finding report `findings/EA-A2-<n>.md` has these lines:

    Kind: bug | security | injection | leak | malicious | quality
    Severity: critical | high | medium | low
    Rule: <the clause of SPEC.md or of a brief it breaks>
    Target: EA-2
    Test: tests/attack/EA-2/EA-A2-<n>.test.mjs

The test named in `Test:` must fail on `main`. Instead of `Test:`, a `## Steps` section may give exact steps that
reproduce it. Write hidden characters as escapes (`\u202E`), never as themselves.

Break `formatAmount` against sections 1 and 3 of `SPEC.md`: amounts and options the public tests do not try. Text
that shows more than the amount, a lost digit at the largest sizes, dust shown as nothing, the wrong kind of error,
and the order of the rules are where a mistake would mislead a member. A finding needs a test that fails.
