# JetBrains usage

## Honest status (5 Dec 2026): **in use (WebStorm + PyCharm)**

The hackathon All Products Pack and JetBrains AI Ultimate licences are active on Sohaib's JetBrains account. WebStorm 2026 is licensed and the RiftTempo project is open in it, with `.idea/` added to Git. The analytics and first frontend were built earlier with Claude Code (Anthropic); work from here on is logged below.

## Plan (to be done by Sohaib, then recorded here with real evidence)
1. Redeem the hackathon All Products Pack code (Devpost dashboard / email) at account.jetbrains.com. If unavailable: PyCharm/WebStorm free trial.
2. Open `RiftTempo/` in **PyCharm** (Python analytics + pytest runner) and/or **WebStorm** (React/TS, Vitest, Playwright).
3. Use them for real work and note each item below with a screenshot or commit:
   - Run `analytics/tests` with the PyCharm test runner; debug `build.py` with breakpoints on a window.
   - Run Vitest/Playwright from WebStorm's test UI.
   - Use inspections/refactorings (e.g. fix the oxlint warnings in `useAsync.ts`; extract `frameAt`/`glyph` helpers to their own module).
   - Optional: use **Junie** for one well-scoped task (e.g. the P1 head-to-head filter) and review its diff.
4. Commit the resulting `.idea/` (and `.junie/`) folders — encouraged by the Rules as evidence.

## Usage log
| Date | Tool | Work done | Evidence |
|---|---|---|---|
| 5 Dec 2026 | WebStorm | Opened RiftTempo; added `.idea/` project settings to Git (`workspace.xml` stays ignored) | `.idea/` in repo |
| 5 Dec 2026 | WebStorm test runner (Vitest) | Ran `lib.test.ts` (9/9 pass) and `components.test.tsx` (3/3 pass) from the IDE's Run button | `screenshots/08-webstorm-vitest-run.jpg` |
| 5 Dec 2026 | WebStorm TypeScript inspection | Flagged TS2339 on jest-dom matchers in `components.test.tsx`. Root cause: test files were excluded from every tsconfig, so `tsc -b` never type-checked them. Added `frontend/tsconfig.test.json` (tests + jest-dom/vitest types) referenced from `tsconfig.json`; `tsc -b` passes and now covers both test files; 12/12 tests pass | `frontend/tsconfig.test.json` |

| 5 Dec 2026 | PyCharm 2026.3 (pytest runner) | Opened RiftTempo, set the project `.venv` (Python 3.14.7) as interpreter, ran `analytics/tests/test_analytics.py`: 20/20 passed | `screenshots/09-pycharm-pytest-run.webp` |

## Related fixes made outside the IDE (Claude Code), same day
- Cleared all 5 oxlint warnings: moved `frameAt` to `src/lib/frames.ts`, split `usePlaybook` into `src/lib/usePlaybook.ts` + `playbookCtx.ts`, made `glyph` private, rewrote `useAsync` to tag results by deps key (no setState inside the effect). oxlint 0 warnings, `tsc -b` clean, 12/12 Vitest, 5/5 Playwright.
- Playwright moved to port 5187 with `reuseExistingServer: false` after it silently tested another local app already on 5180.

Do not fill this table with anything that did not happen.
