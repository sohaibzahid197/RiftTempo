# Final QA report — 28 Dec 2026

| Suite | Result |
|---|---|
| pytest (analytics) | 36/36 pass |
| Data validation vs GRID meta | 6/6 checks pass on 441/441 games |
| Vitest (unit + component) | 18/18 pass |
| Playwright (workflow, errors, performance) | 5/5 pass in installed Chrome |
| `tsc -b`, oxlint, `vite build` | pass, 0 warnings |
| Finding consistency | every finding's evidence and marks equal its n and k |

## Independent review
Ten separate AI review passes (Claude Code) covered statistics, raw data, tests, exploratory use, design, fresh install, rules, documentation, code and judging. They found real defects, all fixed the same day: missing Atakhan takes, wrong evidence marks, a player rate divided by games not played, a broken README data command, lost notes with two tabs, and blank pages after damaged storage or malformed links.

## Known limits
1. Only Chrome is tested. Phone layout was checked at 390 px for overflow only.
2. Minimap names can overlap when players stack; hover titles and the list beside it give the names.
3. Local data covers the LCS and LTA events only; the code supports other leagues.
