# Integration test report — 5 Dec 2026

- **Ingestion → analytics → JSON:** full build over 174 series: 441 games, 3,737 windows, 15 teams, 16 documented exclusions, 22–24 s.
- **Analytics vs official data:** `scripts/validate_data.py` — 6/6 checks pass on 441/441 games (presence in meta, winner, per-team kills = final score, team ids, clock ordering, no duplicate event ids). Sanity: taking team had ≥1 player near at the take in 3,723/3,730 windows.
- **JSON → frontend:** Playwright loads real index/team/game files; component tests cover fetch errors (404, non-JSON).
- **Filters and queries:** findings by kind/objective, match search, timeline kind filters, window type filter — exercised in E2E/perf runs.
- **Persistence:** playbook survives page reload (E2E).
- Not covered: other leagues' data (not downloaded locally).
