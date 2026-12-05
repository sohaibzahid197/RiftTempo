# Devpost submission text (draft — fill JetBrains section after real use)

**Name:** RiftTempo
**Tagline:** See how your next opponent plays the map around every objective, with the evidence one click away.
**Category:** Category 2 — LoL Macro Scouting & Draft Management System

## Inspiration
Analysts prepare for a League match by scrubbing VODs and logging objective setups in spreadsheets. The work is slow, hard to check and hard to share. We wanted a tool that builds that spreadsheet automatically, and never asks a coach to trust a number they can't open.

## What it does
RiftTempo turns GRID event data into objective windows: for every Dragon, Void Grub camp, Herald, Baron, Atakhan and Elder it records who was within 2,500 units of the pit 60, 30 and 15 seconds before and at the take, who was alive, the gold difference, and the kills and towers around it. Across a team's games it reports what repeats (e.g. how often they outnumber the opponent at the pit 30 s out, and how their take rate differs with and without that edge), labelled Observed, Calculated or Association, with sample size and 95% interval. Every finding opens the exact windows behind it, and every window opens a Macro Decision Timeline and a schematic minimap with the GRID event references. Coaches save findings and moments to a playbook, add notes and a checklist, and export a preparation report.

## How we built it
Python (standard library only) streams the GRID `.jsonl.zst` feeds, normalises events, keeps a per-second snapshot of all ten positions, and computes windows, profiles and findings into static JSON. A React + TypeScript app (custom SVG timeline and minimap) reads it; there is no server and nothing leaves the machine. **JetBrains:** _to be written from real usage._

## Methodology
See `docs/architecture/METHODOLOGY.md` (window definition, metrics, Wilson intervals, labels, limits).

## Challenges
Positions only update when an event fires, so moments with a snapshot older than 10 s are shown as unavailable instead of estimated. A pooled league rate was always 50% by symmetry; we replaced it with the spread of team rates. We validated all 441 games against GRID's official tables (winner, teams, kills).

## Accomplishments
A full analyst workflow on real pro data, 35 automated tests plus a data-correctness check, and no number in the UI without its evidence.

## What we learned
Honest labels and sample sizes are a feature, not a disclaimer.

## What's next
Head-to-head filtering, more leagues, spawn-timer-aware windows, shared playbooks.

## Built with
python, react, typescript, vite, svg, pytest, vitest, playwright, grid, (JetBrains tool)

## Testing instructions for judges
Follow README → Data setup (sparse clone of the official GRID starter next to the repo) → `npm install && npm run data && npm run dev`. No accounts or keys. Demo flow: pick Cloud9 Kia → View evidence → Matches → Timeline → pick Baron → Save → Playbook → Export.
