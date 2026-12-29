# JetBrains usage

## Honest status (5 Dec 2026): **in use (WebStorm + PyCharm)**

The hackathon All Products Pack and JetBrains AI Ultimate licences are active on Sohaib's JetBrains account. WebStorm 2026 is licensed and the RiftTempo project is open in it, with `.idea/` added to Git. The analytics and first frontend were built earlier with Claude Code (Anthropic); IDE work is logged below. Test counts are those on the day; the suites have grown since.

## Usage log
| Date | Tool | Work done | Evidence |
|---|---|---|---|
| 5 Dec 2026 | WebStorm | Opened RiftTempo; added `.idea/` project settings to Git (`workspace.xml` stays ignored) | `.idea/` in repo |
| 5 Dec 2026 | WebStorm test runner (Vitest) | Ran `lib.test.ts` (9/9 pass) and `components.test.tsx` (3/3 pass) from the IDE's Run button | `screenshots/08-webstorm-vitest-run.jpg` (the component run, with the six type errors before the fix) |
| 5 Dec 2026 | WebStorm TypeScript inspection | Flagged TS2339 on jest-dom matchers in `components.test.tsx`. Root cause: test files were excluded from every tsconfig, so `tsc -b` never type-checked them. Added `frontend/tsconfig.test.json` (tests + jest-dom/vitest types) referenced from `tsconfig.json`; `tsc -b` passes and now covers both test files; 12/12 tests pass | `frontend/tsconfig.test.json` |
| 5 Dec 2026 | PyCharm 2026.3 (pytest runner) | Opened RiftTempo, set the project `.venv` (Python 3.14.7) as interpreter, ran `analytics/tests/test_analytics.py`: 20/20 passed | `screenshots/09-pycharm-pytest-run.png` |

## Related fixes made outside the IDE (Claude Code), same day
- Cleared all 5 oxlint warnings: moved `frameAt` to `src/lib/frames.ts`, split `usePlaybook` into `src/lib/usePlaybook.ts` + `playbookCtx.ts`, made `glyph` private, rewrote `useAsync` to tag results by deps key (no setState inside the effect). oxlint 0 warnings, `tsc -b` clean, 12/12 Vitest, 5/5 Playwright.
- Playwright moved to port 5187 with `reuseExistingServer: false` after it silently tested another local app already on 5180.

Do not fill this table with anything that did not happen.
