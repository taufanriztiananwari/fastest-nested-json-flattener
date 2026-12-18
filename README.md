# Fastest Nested JSON Flattener to Dotted CSV

[![make.fun bounty](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![rank](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/taufanriztiananwari/fastest-nested-json-flattener/rank.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)
[![reward](https://make.fun/badge/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce/taufanriztiananwari/fastest-nested-json-flattener/reward.svg)](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce)

Entry for the make.fun bounty
[Fastest Nested JSON Flattener to Dotted CSV](https://make.fun/bounty/u-bryanphan-fastest-nested-json-flattener-to-dotted-edb791ce):
least CPU time wins.

`main.ts` (plain JavaScript, Node.js 22 standard library only, no dependencies)
reads the single `/input/<id>.in` — a JSON array of objects — and writes
`/output/<id>.out`, a deterministic CSV table:

- nested plain objects flattened with `.`-joined keys (`user.name`, `a.b.c`),
- arrays kept as compact `JSON.stringify` strings, never flattened,
- `null` and missing fields as empty cells (a `null` still names its column,
  an empty object names none),
- all column names sorted once by JavaScript's default string order for the header,
- input row order preserved,
- RFC 4180 quoting only where a field holds a comma, quote, LF or CR
  (inner quotes doubled), LF line ends including after the last line.

Approach: one `JSON.parse`, a recursive walk that registers each column name
in a null-prototype map (so `__proto__`/`constructor` are ordinary keys) and
stores per-row column indexes with finished cell text, then a sorted-header
emit phase that writes the output in 64 KiB chunks — with a sparse line
builder for very wide tables. When `/input` is absent it falls back to
stdin → stdout, matching the listing's sample check.

Verified byte-identical against all five official kit examples (including the
812 KB practice case) and against an independent naive reference on hundreds
of generated tables.
