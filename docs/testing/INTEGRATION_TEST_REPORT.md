# Integration test report — 28 Dec 2026

- **Ingestion → analytics → JSON:** full build over 174 series: 441 games, 3,870 windows, 15 teams, 16 documented exclusions, 23–31 s.
- **Analytics vs official data:** `scripts/validate_data.py` — 6/6 checks pass on 441/441 games (presence in meta, winner, per-team kills = final score, team ids, clock ordering, no duplicate event ids). Sanity: taking team had ≥1 player near at the take in 3,856/3,863 windows.
- **JSON → frontend:** Playwright loads real index/team/game files; a component test covers a 404.
- **Filters and queries:** findings by kind and period (component test) and the timeline kill filter (perf run). Match search and the window type filter have no automated test.
- **Persistence:** playbook survives page reload (E2E).
- Not covered: other leagues' data (not downloaded locally).
