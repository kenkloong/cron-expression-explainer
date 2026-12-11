# Cron Expression Explainer

A tiny, dependency-free tool that explains a 5-field cron expression in plain
words and lists its next five run times.

## Use it in the browser

Open `index.html` (keep `cron.js` next to it), type an expression such as
`30 9 * * MON-FRI`, and the description and upcoming runs update as you type.
Run times use your local timezone.

## Use it from Node

```js
const { describe, nextRuns } = require("./cron.js");

console.log(describe("*/15 9-17 * * MON-FRI"));
// Runs when minute 00, 15, 30, 45, hour 09, 10, ..., day of week MON, TUE, ...

console.log(nextRuns("0 0 29 2 *", 1)); // next Feb 29 midnight (searches ~2 years ahead)
```

## Supported syntax

Fields are `minute hour day-of-month month day-of-week`. Each field accepts:

- `*` — every value
- `*/15` — step values
- `9-17` — ranges, optionally with a step (`9-17/2`)
- `1,15,30` — comma-separated lists
- `JAN`-`DEC` and `SUN`-`SAT` names (day of week also accepts `0` and `7` for Sunday)

When both day-of-month and day-of-week are restricted, standard cron rules
apply: the job fires when either one matches.

No dependencies; works in any modern browser and in Node.
