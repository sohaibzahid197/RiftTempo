# Data licence and compliance

The GRID starter data is proprietary, licensed only to build, demo, submit and have judged a hackathon project, during the Hackathon Period. No redistribution, no commercial use, no use after the hackathon, no models used outside the project.

| Layer | Where | In git? |
|---|---|---|
| Original authorised source | `../stl-hackathon-2026-grid-starter/` (sibling folder) | Never |
| Local processing output (event-level, game files) | `frontend/public/data/`, `frontend/dist/` | Never (`.gitignore`) |
| Aggregate results shown to judges (screenshots, numbers in docs) | `screenshots/`, `docs/` | Yes — the licence allows showing results, statistics and charts to judges; the README calls screenshots and aggregate results fine to commit |
| Online demo: team statistics, draft counts and five excerpts of 2 to 3 minutes, one Baron-for-dragon trade each (positions, kills, towers, objectives, gold) | `gh-pages` branch, made by `scripts/build_demo.py` | Only on `gh-pages`. Licence section 4(b) allows small excerpts; see below |
| Test fixtures | `analytics/tests/`, `frontend/src/**/*.test.*` | Yes — hand-written synthetic values, labelled, not match data |

Controls:
- `.gitignore` covers `*.zst`, `*.jsonl`, `*.parquet`, `*.sqlite`, `*.duckdb`, the data repo name and `frontend/public/data/`.
- Pre-push check (run before every push):
  ```bash
  git ls-files | grep -Ei '\.(zst|jsonl|parquet|sqlite|duckdb)$|stl-hackathon-2026-grid-starter|public/data'
  ```
  must print nothing. Verified with `git add -n .` on 5 Dec 2026: no data files would be staged.
- The local app has no server and sends no data anywhere. The online demo is a separate static build with only the fields named in `scripts/build_demo.py`; `scripts/check_demo.py` stops the build if anything else is in it.
- Organiser answers on public demos: [statistics](https://cloud9.devpost.com/forum_topics/45930-hosting-a-public-demo-with-aggregate-stats-derived-from-grid-data-allowed) and [a short replay excerpt with positions](https://cloud9.devpost.com/forum_topics/46150-category-2-lol-public-demo-with-a-short-replay-excerpt-riot-portraits-and-llm-summaries). Both were allowed, as long as the original GRID files are not published. Read on 29 Dec 2026.
- Data was processed by Claude Code during development as the licence's AI-tools clause permits; the licence requires the AI-training opt-out to be on, which the user must confirm on their Claude account.
- No Riot artwork or logos: the minimap is an original schematic drawn with SVG strokes; the brand mark is original.
- Screenshots show in-game nicknames and team names as recorded by GRID; no real names exist in the data.
- Footer credits: GRID as the data source, and the notice text from the Riot Games general policies.
