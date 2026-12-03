Kind: bug
Severity: low
Rule: SPEC.md section 3, F4 explicitly lists an array among the options values that throw TypeError.
Target: EA-2
Test: tests/attack/EA-2/EA-A2-1.test.mjs

# The writer accepts an empty array with a null prototype

Changing an array's prototype leaves its array identity intact. An empty array has no enumerable keys, so
checking only the prototype and the keys lets this value through both checks. For 125 base units at two decimals,
the formatter returns `1.25` where F4 requires a `TypeError`.

This affects validation of an unusual options value. The amount displayed in this example is correct. A null
prototype is also valid for a plain options object, so that case should continue to work.
