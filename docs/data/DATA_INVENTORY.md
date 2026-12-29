# Data inventory

- **Source:** official `cloud9esports/stl-hackathon-2026-grid-starter` (GRID feeds © GRID eSports GmbH and Riot Games; meta © Cloud9).
- **Local copy:** `../stl-hackathon-2026-grid-starter` — a *sibling* of the project, never inside it. Sparse, shallow clone: `meta/`, docs, `lol/series.csv` and the 174 series files (LCS 2026 Splits 1–3 + Promotion, LTA North 2025 Splits 1–3, LTA Cross-Conference 2025). ~89 MB compressed.
- **Not downloaded:** the other 571 LoL series (LCK, LEC, LTA South) and all VALORANT data — not needed; disk space is tight. Add more with `git sparse-checkout add` and `--events`.
- **Corpus used:** 174 series → 441 games, 3,870 objective windows, 15 teams with ≥5 games (Cloud9 Kia: 142 games).
- **Derived output:** `frontend/public/data/` (index, 15 team files, 441 game files, ~53 MB). Git-ignored — it is event-level and counts as Data under the licence.
