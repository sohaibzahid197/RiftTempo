# RiftTempo

**Macro scouting for League of Legends coaching staff.** RiftTempo rebuilds every Dragon, Void Grub, Herald, Baron, Atakhan and Elder take in a team's games from GRID event data, as an *objective window*: who was near the pit 60, 30 and 15 seconds before, who was alive, the gold state, and the fights and towers around it. It counts what repeats across games, labels every finding as observed, calculated or association, shows its sample size, 95% interval and the league value, and links it to the objective windows and GRID events behind it. Analysts save what matters into a coaching playbook and export a preparation report.

Built for the Cloud9 × JetBrains *Sky's The Limit* Hackathon 2026, Category 2 (LoL Macro Scouting & Draft Management).

![Macro Decision Timeline](screenshots/05-macro-timeline.png)

## Features
- **Team workspace** — record, coverage, match history for 15 teams from the LCS, LTA North and LTA Cross-Conference (441 games), for all games or 2026 only.
- **Findings** — e.g. objective secure rates, numbers at the pit 30 s before, take rate with vs without a numbers edge (association, explicitly not causal), takes while gold-behind, who sets up at the pit, Baron-for-dragon trades, results after Dragon Soul. Most are compared with the league, and what stands out comes first. Generated only from 5+ cases.
- **Evidence inspector** — every finding opens the list of windows behind it; each row opens the match.
- **Macro Decision Timeline** — gold difference, both teams' kills and structures, objective markers and window bands; filters; swap perspective.
- **Objective window inspector** — schematic minimap at −60/−30/−15/0 s, near/alive/gold table, events in the window, GRID sequence numbers and event ids.
- **Coaching playbook** — save findings and windows, coaching notes, analyst notes, pre-match checklist, Markdown export, print to PDF. Stored only in your browser.
- **Context** — phase tempo vs league average, draft picks (with record), bans and results by map side, Method & limits page.

| | |
|---|---|
| ![Findings](screenshots/02-findings.png) | ![Evidence](screenshots/03-evidence.png) |
| ![Objective profile](screenshots/04-objective-profile.png) | ![Playbook](screenshots/06-playbook.png) |

## Requirements
macOS or Linux (tested on macOS; on Windows use WSL) with **Python 3.14+**, **Node.js 24.15+** (or 22.22.2+) and **git**. No accounts, keys, cloud services or paid APIs.

## Data setup (GRID data is never in this repo)
The match data is licensed for the hackathon only and must not be redistributed. Clone it **next to** this repo:

```bash
git clone https://github.com/sohaibzahid197/RiftTempo.git   # skip if you already have it
# stay in the folder that contains RiftTempo/
git clone --filter=blob:none --sparse https://github.com/cloud9esports/stl-hackathon-2026-grid-starter.git
cd stl-hackathon-2026-grid-starter
git sparse-checkout set --no-cone '/meta/' '/*.md' '/lol/series.csv'
grep -E '^[0-9]+,(LCS|LTA North|LTA Cross)' lol/series.csv | cut -d, -f6 | sed 's#^#/#' | git sparse-checkout add --stdin
```

(Or a full clone, ~1.4 GB.) Elsewhere? Set `STL_DATA_DIR=/path/to/stl-hackathon-2026-grid-starter`.

## Run
```bash
cd ../RiftTempo/frontend   # from the data folder
npm install
npm run data      # builds frontend/public/data from the GRID clone (~25-35 s)
npm run dev       # http://localhost:5173
```
Production build, after `npm run data`: `npm run build && npm run preview` (http://localhost:4173). Other leagues, after checking those files out: `cd ../analytics && python3 -m rifttempo.build --events "LEC" "LCK"` (replaces the current team list).

## Tests
From the `RiftTempo/` folder:
```bash
python3 -m venv .venv && .venv/bin/pip install pytest     # once, in RiftTempo/
cd analytics && ../.venv/bin/pytest -q                    # 37 analytics tests
cd ../frontend && npm test                                # 19 unit/component tests
npx playwright install chromium && npm run test:e2e       # 5 end-to-end + performance tests
python3 ../scripts/validate_data.py                       # checks vs GRID's official tables
```

## How it works
Python (stdlib only) streams each `.jsonl.zst` feed, keeps the roster, a per-second snapshot of all ten positions, team net worth and who is dead, and normalised events carrying their GRID sequence number and event id. It builds objective windows, team profiles and findings, and writes static JSON. The React + TypeScript app reads that JSON; there is no server. Details: [Methodology](docs/architecture/METHODOLOGY.md), [Architecture](docs/architecture/SYSTEM_ARCHITECTURE.md), [Data validation](docs/data/DATA_VALIDATION_REPORT.md).

**What it does not claim:** vision control (no ward data), player roles (not in the feed), intent, causation, predictions.

## Docs
Research `docs/research/` · Data `docs/data/` · Requirements `docs/requirements/` · Design `docs/design/` · Architecture `docs/architecture/` · Testing `docs/testing/` · Submission `docs/submission/` · [JetBrains usage](docs/JETBRAINS_USAGE.md) · [AI workflow story](AI_SHOWCASE.md) · [Status](docs/PROJECT_STATUS.md)

## Licence and credits
Code: MIT (see [LICENSE](LICENSE)). Match data provided by GRID (© GRID eSports GmbH and Riot Games, Inc.) under the hackathon data licence and not included here. League of Legends is a trademark of Riot Games, Inc. RiftTempo is not endorsed by Riot Games, Cloud9 or GRID. All visuals are original.
