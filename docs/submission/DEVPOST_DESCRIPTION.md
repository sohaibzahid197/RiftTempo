# Devpost submission text

**Name:** RiftTempo
**Tagline:** See how your next opponent drafts and plays the map, with the evidence one click away.
**Live demo:** https://sohaibzahid197.github.io/RiftTempo/
**Category:** Category 2 — LoL Macro Scouting & Draft Management System

## Inspiration
Analysts prepare for a League match by scrubbing VODs and logging objective setups in spreadsheets. The work is slow, hard to check and hard to share. We wanted a tool that builds that spreadsheet automatically, and never asks a coach to trust a number they can't open.

## What it does
**Match brief.** One printable page for the head coach: one question to decide, three points with sample sizes and league values, and a draft point. It uses fixed rules, not AI text.

**Fearless Draft.** How an opponent's picks, bans and results change from game 1 to game 2 and games 3–5. In a live series, a coach marks the champions already used and sees what each opposing player has left. It also lists the bans and picks that repeat in every group, and the ones that appear only in games 3–5.

**Macro evidence.** RiftTempo turns GRID event data into objective windows: for every Dragon, Void Grub camp, Herald, Baron, Atakhan and Elder it records who was within 2,500 units of the pit 60, 30 and 15 seconds before and at the take, who was alive, the gold difference, and the kills and towers around it. Across a team's games it reports what repeats (e.g. how often they outnumber the opponent at the pit 30 s out, and how their take rate differs with and without that edge), labelled Observed, Calculated or Association, with sample size, 95% interval and the league value, so what is unusual about this team comes first. It also finds cross-map patterns: in 2026, Cloud9 Kia took a dragon within 60 seconds of an enemy Baron in five games and lost all five. The app adds the context a coach needs: all teams won 7 of 37 such games, and 29 of 194 when they gave up a Baron without a dragon, so this is a lead to review on video, not proof that the trade is wrong. Every finding opens the exact windows behind it, and every window opens a Macro Decision Timeline and a schematic minimap with the GRID event references. Coaches save findings and moments to a playbook, add notes and a checklist, and export a preparation report.

## How we built it
Python (standard library only) streams the GRID `.jsonl.zst` feeds, normalises events, keeps a per-second snapshot of all ten positions, and computes windows, profiles and findings into static JSON. A React + TypeScript app (custom SVG timeline and minimap) reads it; there is no server and nothing leaves the machine. **JetBrains:** we used WebStorm and PyCharm to review and verify the code. WebStorm's TypeScript inspection caught a real gap: our test files were excluded from every tsconfig, so the command-line type check never saw them. We added a test tsconfig so they are checked now. We ran the frontend tests from WebStorm's test runner and the analytics tests from PyCharm's pytest runner. The `.idea/` settings are in the repo, and the full log is in `docs/JETBRAINS_USAGE.md`. **Junie** wrote three features with their tests: the Fearless Draft view, the match brief and draft results by map side. Each started from a written task and project guidelines (`.junie/AGENTS.md`). We recounted its numbers with separate code. When its first match brief printed empty bars, we sent it back and Junie fixed it. The rest of the main code was written with Claude Code; `AI_SHOWCASE.md` explains who did what.

## Methodology
See `docs/architecture/METHODOLOGY.md` (window definition, metrics, Wilson intervals, labels, limits).

## Challenges
Positions only update when an event fires, so moments with a snapshot older than 10 s are shown as unavailable instead of estimated. A pooled league rate was always 50% by symmetry; we replaced it with the median and spread of team rates. An independent recount of the raw feeds showed we were missing one of three Atakhan event names; fixing it added 148 takes. We validated all 441 games against GRID's official tables (winner, teams, kills).

## Accomplishments
A full analyst workflow on real pro data, 91 automated tests plus a data-correctness check, and every finding opens the exact windows behind it.

## What we learned
Honest labels and sample sizes are a feature, not a disclaimer.

## What's next
Head-to-head filtering, more leagues, spawn-timer-aware windows, shared playbooks.

## Built with
python, react, typescript, vite, svg, pytest, vitest, playwright, grid, webstorm, pycharm, junie, claude-code

## Testing instructions for judges
**Quickest:** open https://sohaibzahid197.github.io/RiftTempo/ (no sign-in). Click "Start with the Cloud9 Kia brief", then View evidence in the trade check, then the Draft tab. The demo holds statistics for all 441 games and five short match excerpts.

**Full version:** follow README → Data setup (sparse clone of the official GRID starter next to the repo) → `npm install && npm run data && npm run dev`. No accounts or keys. Demo flow: pick Cloud9 Kia → Objective: Baron → "Takes a dragon within 60s of 10% of enemy Barons" → View evidence → first match → t-60s, t-15s, Take → Save → Playbook → Export. The full match data is not in the repo or the demo, to respect the data licence.
