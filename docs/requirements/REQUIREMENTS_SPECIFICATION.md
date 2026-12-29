# Requirements specification

**Users:** LoL coaches, team analysts, scouting staff, strategy researchers.
**Problem:** turn large amounts of match data into reliable, verifiable, shareable macro preparation.

## Modules and priority
| ID | Module | Priority | Status |
|---|---|---|---|
| M-A | Team Intelligence Workspace (team list, record, coverage, match history) | P0 | Done |
| M-B | Macro Decision Timeline (gold track, kills, structures, objective markers, window bands, filters) | P0 | Done |
| M-C | Objective Window Analysis (near/alive/gold at −60/−30/−15/0, minimap, events, GRID refs) | P0 | Done |
| M-D | Pattern Discovery (per-objective profile, findings with labels, n, CI, min-sample rule) | P0 | Done |
| M-E | Evidence Inspector (drawer listing every window behind a finding, linking to timeline) | P0 | Done |
| M-F | Coaching Playbook (save finding/window, notes, analyst notes, checklist, Markdown export, print) | P0 | Done |
| M-G | Draft context (picks, bans by/against) | P1 | Done (counts, record per pick, all games or 2026) |
| — | League comparison, "Stands out", recent-games period | P1 | Done |
| — | Dragon Soul and Baron-for-dragon trades | P1 | Done |
| — | Phase tempo vs league | P1 | Done |
| — | Method & limits page | P1 | Done |
| — | Head-to-head filter (team vs one opponent) | P1 | Not started |
| — | Fearless Draft organizer | P2 | Not planned |
| — | Optional local-LLM narrative | P2 | Not planned (deterministic text is used) |

## Functional requirements
FR1 Build the dataset locally from the GRID clone in one command. FR2 Exclude invalid/incomplete games and report why. FR3 Every finding states kind, n, rate, 95% CI. FR4 No finding with n < 5. FR5 Every finding opens its evidence windows. FR6 Every window shows GRID sequence numbers and event ids. FR7 Playbook persists locally and exports Markdown. FR8 Missing or stale data is shown as unavailable, never estimated.
