# AI-powered workflow story — RiftTempo

**In short:** Junie built RiftTempo's two main coach pages, the match brief and the Fearless Draft view. Claude Code wrote Junie's tasks, started its runs, recounted its numbers with separate code and sent work back when it was not good enough. Sohaib set the goals and approved the plan.

| | Fearless Draft view | One-page match brief |
|---|---|---|
| **Task** | [JUNIE_TASK_2](docs/JUNIE_TASK_2_FEARLESS.md): how a draft changes from game 1 to games 3–5, and what each player has left | [JUNIE_TASK_3](docs/JUNIE_TASK_3_BRIEF.md): one printable page, made by fixed rules |
| **What Junie did** | Analytics, planner page and 4 tests, about 5 minutes | Rules, page, print styles and 17 tests, about 9 minutes |
| **What went wrong** | A label overlapped a bar | Bars printed empty, win records appeared twice, plain layout. The key question sat at the bottom because the task Claude Code wrote put it there |
| **How it was fixed** | Sent back to Junie, about 1 minute | Sent back with five review points, about 3 minutes |
| **Second review** | An independent AI reviewer, acting as a judge, found that the planner refused "ksante" for K'Sante, because the task asked for strict matching. Junie fixed it | The same reviewer found no evidence button on the trade check, and a question that made no sense for teams below the league. Both came from the task text. Junie fixed both |
| **Proof** | 546 of 546 values match a separate recount | 274 of 274 checks pass for all 26 briefs, each on one A4 page |

**What we learned:** tests can pass while a page is still poor. Every automated check of the first brief passed. Looking at the printed page is what showed the empty bars.

![Match brief](screenshots/11-match-brief.png)

> Everything below describes work that actually happened. The full dated log is in [docs/JETBRAINS_USAGE.md](docs/JETBRAINS_USAGE.md).

## Tools that actually contributed
- **Claude Code** (Anthropic, Opus model, Claude desktop app): research, data inspection, analytics, UI, tests and docs, working directly in the project folder, with the developer reviewing and directing.
- **WebStorm 2026.3** (frontend: tests, TypeScript inspections) and **PyCharm 2026.3** (Python analytics: pytest runner), licensed through the hackathon All Products Pack.
- **Junie CLI** (JetBrains): wrote three features with their tests: the Fearless Draft view, the one-page match brief and draft results by map side.
- **JetBrains Air:** installed, not used.

No productivity percentages are claimed: none were measured.

## How the work went
1. **Rules first.** The AI read the Official Rules in a browser (automated fetches were blocked with HTTP 403, so it switched to the in-app browser instead of guessing) and pulled out the gate that matters most: a JetBrains tool is pass/fail.
2. **Data before features.** Before writing analytics, it streamed one Cloud9 Kia series and counted event types and fields. The key discovery, that *every* in-game GRID event carries the game clock and all ten players' positions, is what made objective windows possible. It also checked what is *missing* (wards, roles) and wrote those into the product as stated limits.
3. **Licence-aware setup.** The GRID README and AGENTS.md say data must never be committed. The AI cloned the data next to the project, git-ignored all derived output, and checked `git add -n .` before declaring the repo safe.
4. **Tests that found real bugs.**
   - A synthetic-feed unit test showed a respawned player still marked dead: snapshots were taken *before* applying the event. Fixed by applying events first, matching GRID's post-event state.
   - A cross-check script compared every game against GRID's official tables (winner, team IDs, per-team kills = final score): 441/441 pass.
   - Investigating "skipped" games showed 9 real games dropped because substitutions listed an 11th player.
5. **Catching statistical traps.** The first build showed every team-vs-league comparison at exactly 50%. The AI recognised this as a symmetry artefact (every objective has two sides) and replaced it with the spread of per-team rates.
6. **Ten reviewers, then fixes.** On 28 Dec, ten separate Claude Code agents each checked one area without being allowed to edit. An independent recount of the raw feeds showed that 148 of 228 Atakhan takes were missing because one of three event names was not mapped. All earlier tests and checks had passed. Another reviewer broke the code on purpose and showed the tests did not notice, so the suite grew from 36 to 59 tests.
7. **Human-reviewed decisions.** Scope, the GO decision, honesty rules (labels, minimum samples, no causal language), and anything public (publishing, video, Devpost) stay with the developer.

## Evidence in the repo
Unit tests `analytics/tests/test_analytics.py`, validation script `scripts/validate_data.py`, reports in `docs/testing/`, decisions in `docs/DECISION_LOG.md`.

## JetBrains section
The core analytics and first UI were written with Claude Code before the IDEs were set up. The JetBrains IDEs then did review and verification work, which found a real problem:

1. **WebStorm found a type-checking gap the CLI hid.** Opening `components.test.tsx` showed six TS2339 errors (`toBeInTheDocument` does not exist). `tsc -b` passed, because every tsconfig excluded the test files, so they were never type-checked. A first fix (a stand-alone `.d.ts`) did not clear the IDE errors; the real fix was `frontend/tsconfig.test.json`, which covers the tests with jest-dom types and is referenced from `tsconfig.json`. After restarting the TypeScript service the errors cleared, and `tsc -b` now checks both test files.
2. **WebStorm test runner.** All 12 Vitest tests of that day ran green from the IDE: 9 in `lib.test.ts`, 3 in `components.test.tsx`. `screenshots/08-webstorm-vitest-run.jpg` shows the component run, with the six type errors before the fix.
3. **PyCharm test runner.** With the project `.venv` (Python 3.14.7) as interpreter, all 20 analytics tests of that day passed in PyCharm's pytest runner (`screenshots/09-pycharm-pytest-run.png`).
4. **Project settings committed.** `.idea/` from WebStorm/PyCharm is in the repo; personal `workspace.xml` is ignored.
5. **Junie built a feature.** On 29 Dec, Junie CLI added blue-side and red-side results to the Draft tab. Claude Code wrote the task (`docs/JUNIE_TASK.md`) and the guidelines (`.junie/AGENTS.md`) and started the run; Junie changed six files in one run of about two and a half minutes, including two new tests. The code was kept exactly as Junie wrote it. Claude Code then recounted the numbers separately for every team, period and side: 52 of 52 matched.

6. **Two draft and briefing features, with review.** Later on 29 Dec we re-read the Category 2 page and saw that entries must support draft preparation, where RiftTempo was thin. Junie then built the Fearless Draft view and the match brief in five more runs, three of them fixes after review (see the table at the top).
7. **The new tests in the JetBrains IDEs.** On 29 Dec the current suites ran green in both IDEs: 40 in PyCharm (`screenshots/14-pycharm-40-tests.png`) and 15 component tests in WebStorm (`screenshots/13-webstorm-15-tests.png`). Claude Code pressed Run at Sohaib's request.

On 5 Dec, outside the IDE: the 5 lint warnings were fixed with Claude Code, and Playwright was found to be silently testing a different local app on port 5180, so it moved to its own port (5187) and stopped reusing existing servers.
