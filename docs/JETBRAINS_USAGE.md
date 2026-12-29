# JetBrains usage

## Honest status (29 Dec 2026): **in use (WebStorm + PyCharm + Junie)**

The hackathon All Products Pack and JetBrains AI Ultimate licences are active on Sohaib's JetBrains account. WebStorm 2026 is licensed and the RiftTempo project is open in it, with `.idea/` added to Git. The analytics and first frontend were built earlier with Claude Code (Anthropic); IDE work is logged below. Test counts are those on the day; the suites have grown since.

## Usage log
| Date | Tool | Work done | Evidence |
|---|---|---|---|
| 5 Dec 2026 | WebStorm | Opened RiftTempo; added `.idea/` project settings to Git (`workspace.xml` stays ignored) | `.idea/` in repo |
| 5 Dec 2026 | WebStorm test runner (Vitest) | Ran `lib.test.ts` (9/9 pass) and `components.test.tsx` (3/3 pass) from the IDE's Run button | `screenshots/08-webstorm-vitest-run.jpg` (the component run, with the six type errors before the fix) |
| 5 Dec 2026 | WebStorm TypeScript inspection | Flagged TS2339 on jest-dom matchers in `components.test.tsx`. Root cause: test files were excluded from every tsconfig, so `tsc -b` never type-checked them. Added `frontend/tsconfig.test.json` (tests + jest-dom/vitest types) referenced from `tsconfig.json`; `tsc -b` passes and now covers both test files; 12/12 tests pass | `frontend/tsconfig.test.json` |
| 5 Dec 2026 | PyCharm 2026.3 (pytest runner) | Opened RiftTempo, set the project `.venv` (Python 3.14.7) as interpreter, ran `analytics/tests/test_analytics.py`: 20/20 passed | `screenshots/09-pycharm-pytest-run.png` |
| 29 Dec 2026 | Junie CLI (JetBrains AI sign-in) | Built "By map side" in the Draft tab from a written task: `draft_summary` by side, UI cards, one Python and one React test. One run, about 2.5 minutes, six files, no later edits to its code. Task written and run started by Claude Code; Sohaib signed in. Checked with a separate recount: 52/52 team, period and side results match | `docs/JUNIE_TASK.md`, `.junie/AGENTS.md`, the commit that adds the feature |
| 29 Dec 2026 | Junie CLI, run 2 | Built the Fearless Draft view from a written task: `fearless_summary`, `FearlessPlanner.tsx`, 3 Python tests and 1 React test. About 5 minutes. Separate recount of every team, period, player and champion list: 546/546 match | `docs/JUNIE_TASK_2_FEARLESS.md` |
| 29 Dec 2026 | Junie CLI, run 3 | Review found the sample-size label overlapping the rate bar. Sent back; Junie fixed it with two CSS rules in about 1 minute | `.fearless` rules in `frontend/src/index.css` |
| 29 Dec 2026 | Junie CLI, run 4 | Built the one-page match brief: rules in `brief.ts`, `MatchBrief.tsx`, print styles, 17 new tests. About 9 minutes. 274/274 checks against a separate version of the rules, for all 26 team and period pairs | `docs/JUNIE_TASK_3_BRIEF.md` |
| 29 Dec 2026 | Junie CLI, run 5 | Review found problems on the page: bars printed empty, win records shown twice, plain layout, and the coach's question at the bottom (that order came from our task, not from Junie). Sent back; fixed in about 3 minutes. The same 274 checks passed again | "Review round 1" in the task file |
| 29 Dec 2026 | Junie CLI, run 6 | An independent AI reviewer, acting as a strict judge, found seven problems, including no evidence button on the trade check, a planner that refused "ksante", and an illogical question for teams below the league. The question text and the strict name matching came from the tasks Claude Code wrote, not from Junie. Junie fixed all seven, added the "Repeats and changes" card and 4 tests, in about 4 minutes. 77/77 new checks passed and the 274 brief checks passed again | `docs/JUNIE_TASK_4_REVIEW.md` |
| 29 Dec 2026 | PyCharm 2026.3 (pytest runner) | Ran the current `analytics/tests/test_analytics.py` with the project `.venv`: 40/40 passed. Claude Code pressed Run, at Sohaib's request | `screenshots/14-pycharm-40-tests.png` (two local paths covered) |
| 29 Dec 2026 | WebStorm test runner (Vitest) | Ran the current `components.test.tsx`: 15/15 passed, including the Fearless planner tests written by Junie. Claude Code pressed Run, at Sohaib's request | `screenshots/13-webstorm-15-tests.png` |

Junie runs 2–6: Claude Code wrote the tasks, started the runs, reviewed the results and did the recounts. Junie wrote the feature code. Afterwards Claude Code replaced the evidence buttons in the brief and the findings with a shared `EvidenceButton`, needed for the hosted demo. JetBrains Air was not used.

## Related fixes made outside the IDE (Claude Code), same day
- Cleared all 5 oxlint warnings: moved `frameAt` to `src/lib/frames.ts`, split `usePlaybook` into `src/lib/usePlaybook.ts` + `playbookCtx.ts`, made `glyph` private, rewrote `useAsync` to tag results by deps key (no setState inside the effect). oxlint 0 warnings, `tsc -b` clean, 12/12 Vitest, 5/5 Playwright.
- Playwright moved to port 5187 with `reuseExistingServer: false` after it silently tested another local app already on 5180.

Do not fill this table with anything that did not happen.
