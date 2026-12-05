# AI-powered workflow story — RiftTempo

> Draft. The JetBrains section is still empty on purpose: it will describe only work that really happens in a JetBrains tool.

## Tools that actually contributed
- **Claude Code** (Anthropic, Opus model, Claude desktop app): research, data inspection, analytics, UI, tests and docs, working directly in the project folder, with the developer reviewing and directing.
- **JetBrains IDEs / Junie / Air:** not yet used (see [docs/JETBRAINS_USAGE.md](docs/JETBRAINS_USAGE.md)).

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
6. **Human-reviewed decisions.** Scope, the GO decision, honesty rules (labels, minimum samples, no causal language), and anything public (publishing, video, Devpost) stay with the developer.

## Evidence in the repo
Unit tests `analytics/tests/test_analytics.py`, validation script `scripts/validate_data.py`, reports in `docs/testing/`, decisions in `docs/DECISION_LOG.md`.

## JetBrains section (to be written after real use)
_Pending._
