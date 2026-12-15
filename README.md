# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun competition](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/ovokai/json-flattener-20261215/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/ovokai/json-flattener-20261215/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Entry for the [make.fun bounty](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce):
flatten a JSON array of objects into one dotted-column CSV table, as fast
as possible. Nested plain objects flatten with `.` keys; arrays stay
compact JSON strings; null/missing are empty cells; the header is every
unique column name in JavaScript's default string sort; fields are
quoted exactly when they hold a comma, double quote, CR or LF (inner
quotes doubled); every line ends with one LF.

## Approach

Two passes over the `JSON.parse`d rows. Pass 1 collects column names
into a null-prototype object (so `__proto__`/`constructor` keys are
ordinary names, and a literal dotted key shares its column with the
same nested path). After sorting, pass 2 flattens each row straight
into a sparse cells array by column index — holes join as empty cells,
so no per-row map and no fill pass. Quoting is decided with `indexOf`
scans instead of a regex, and the output is written in ~64 KB pieces.

## Measured variants

On the practice example (`p1-practice`, 812 KB in, 1.46 MB out),
transform only, median of interleaved runs on the build machine; all
variants byte-identical to the reference on all five public examples:

| Variant | Design | Median |
| --- | --- | --- |
| A | per-row `Map` + `Set` columns + regex quoting, one output string | 72.7 ms |
| B | null-prototype row dictionaries + column index + fill/join | 47.7 ms |
| C (shipped) | two passes, direct-to-cells sparse array, piecewise writes | 44.8 ms |

## Run

`node main.ts` reads the single `<id>.in` file from
`$MAKEFUN_INPUT_DIR` (default `/input`) and writes `<id>.out` to
`$MAKEFUN_OUTPUT_DIR` (default `/output`). Node.js 22, standard library
only, no dependencies.
