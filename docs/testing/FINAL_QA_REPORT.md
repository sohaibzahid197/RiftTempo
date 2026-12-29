# Final QA report — 29 Dec 2026

| Suite | Result |
|---|---|
| pytest (analytics) | 43/43 pass |
| Data validation vs GRID meta | 6/6 checks pass on 441/441 games |
| Vitest (unit + component) | 41/41 pass |
| Playwright (workflow, errors, performance) | 5/5 pass in installed Chrome |
| Playwright, hosted demo (every team and tab, all five excerpts, desktop and phone) | 2/2 pass in installed Chrome |
| `scripts/check_demo.py` (unexpected files, long excerpts, private text) | Pass |
| `tsc -b`, oxlint, `vite build` | pass, 0 warnings |
| Finding consistency | every finding's evidence and marks equal its n and k |

## Independent review
Ten separate AI review passes (Claude Code) covered statistics, raw data, tests, exploratory use, design, fresh install, rules, documentation, code and judging. They found real defects, all fixed on 28 Dec: missing Atakhan takes, wrong evidence marks, a player rate divided by games not played, a broken README data command, lost notes with two tabs, and blank pages after damaged storage or malformed links.

## Known limits
1. Only Chrome is tested. Phone layout was checked at 390 px for overflow only.
2. Minimap names can overlap when players stack; hover titles and the list beside it give the names.
3. Local data covers the LCS and LTA events only; the code supports other leagues.
