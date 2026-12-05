# Final QA report — 5 Dec 2026

## Results (all executed on this Mac)
| Suite | Result |
|---|---|
| pytest (analytics) | 20/20 pass |
| Data validation vs GRID meta | 6/6 checks pass on 441/441 games |
| Vitest (unit + component) | 12/12 pass |
| Playwright E2E | 3/3 pass |
| Playwright perf budgets | pass (see PERFORMANCE_REPORT) |
| `tsc -b` + `vite build` | pass |
| `npm audit` | 0 vulnerabilities |
| Clean-install (tracked files only, README steps, `npm ci`, data build, build, both test suites) | pass |

## Open issues
1. **No JetBrains tool used yet** — eligibility blocker (see `docs/JETBRAINS_USAGE.md`).
2. oxlint: 0 warnings (the earlier 5 were fixed on 5 Dec 2026; see docs/JETBRAINS_USAGE.md).
3. Minimap labels overlap when players stack; hover titles give names.
4. Only Chromium tested; responsive layout checked by eye at 800 px only.
5. Data limited to NA leagues locally (disk space); the code supports others.
6. Sidebar background ends at viewport height in full-page screenshots (cosmetic).

## Not done (needs Sohaib)
Demo video recording/upload, GitHub publish, Devpost submission, JetBrains usage.
