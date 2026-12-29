# Devpost submission text

**Name:** RiftTempo
**Tagline:** See how your next opponent drafts and plays the map, with the evidence one click away.
**Live demo:** https://sohaibzahid197.github.io/RiftTempo/
**Code:** https://github.com/sohaibzahid197/RiftTempo
**Category:** Category 2 — LoL Macro Scouting & Draft Management System

## Inspiration
Analysts prepare for a League match by scrubbing VODs and logging objective setups in spreadsheets. The work is slow, hard to check and hard to share. We wanted a tool that builds that spreadsheet automatically, and never asks a coach to trust a number they can't open.

## What it does
**Match brief.** One printable page for the head coach: one question to decide, three points with sample sizes and league values, and a draft point. It uses fixed rules, not AI text.

**Fearless Draft.** How an opponent's picks, bans and results change from game 1 to game 2 and games 3–5. In a live series, a coach marks the champions already used and sees what each opposing player has left. It also lists the bans and picks that repeat in every group, and the ones that appear only in games 3–5. Example, Cloud9 Kia in 2026: Ezreal is their most picked champion in game 1 (9 of 27 games), Sejuani in games 3–5 (5 of 24).

**Macro evidence.** RiftTempo turns GRID event data into objective windows: for every Dragon, Void Grub camp, Herald, Baron, Atakhan and Elder it records who was within 2,500 units of the pit 60, 30 and 15 seconds before and at the take, who was alive, the gold difference, and the kills and towers around it. Across a team's games it reports what repeats (e.g. how often they outnumber the opponent at the pit 30 s out, and how their take rate differs with and without that edge), labelled Observed, Calculated or Association, with sample size, 95% interval and the league value, so what is unusual about this team comes first. It also finds cross-map patterns: in 2026, Cloud9 Kia took a dragon within 60 seconds of an enemy Baron in five games and lost all five. The app adds the context a coach needs: all teams won 7 of 37 such games, and 29 of 194 when they gave up a Baron without a dragon, so this is a lead to review on video, not proof that the trade is wrong. In the full local version, every finding opens the exact windows behind it, and every window opens a Macro Decision Timeline and a schematic minimap with the GRID event references. Coaches save findings and moments to a playbook, add notes and a checklist, and export a preparation report.

## How we used JetBrains tools
**Junie (JetBrains' coding agent) built the match brief and the Fearless Draft view**, the two main pages for a coach, plus draft results by map side, all with their tests. It did this in six runs on 29 December. Each feature started from a written task and the project guidelines in `.junie/AGENTS.md`. Two examples of the review work:
- Junie's first match brief printed empty bars. We sent it back with five review points and Junie fixed them.
- We recounted Junie's numbers with separate code. All 546 Fearless values and all 274 brief checks matched.

**WebStorm** found a real gap. Its TypeScript inspection showed six errors that our command-line check missed, because the test files were left out of every tsconfig. We added a test tsconfig, so they are checked now. We also ran frontend tests in its test runner.

**PyCharm** ran the Python analytics tests with its pytest runner: 40 of 40 passed on 29 December.

**Claude Code (Anthropic, not a JetBrains tool)** wrote most of the other code: the analytics, the first app, and the tests and docs that Junie did not write. It also wrote Junie's tasks, started its runs, checked the results, and pressed Run for the 29 December tests in both IDEs. Sohaib set the goals, approved the plan and decides everything that is published.

Proof: [AI_SHOWCASE.md](https://github.com/sohaibzahid197/RiftTempo/blob/main/AI_SHOWCASE.md) tells the story, [docs/JETBRAINS_USAGE.md](https://github.com/sohaibzahid197/RiftTempo/blob/main/docs/JETBRAINS_USAGE.md) is the dated log, and the `.idea/` and `.junie/` folders are in the repo.

## How we built it
Python (standard library only) streams the GRID `.jsonl.zst` feeds, normalises events, keeps a per-second snapshot of all ten positions, and computes windows, profiles and findings into static JSON. A React + TypeScript app (custom SVG timeline and minimap) reads those files.

There are two versions:
- **Local version:** you build it from your own copy of the GRID data. It has no server, and the match data stays on your computer.
- **Online demo:** a static website on GitHub Pages. It holds team statistics and draft counts from all 441 games, plus five short match excerpts of 2 to 3 minutes. It has no raw GRID files and no full matches.

In both versions, playbook notes are saved only in your browser.

## Methodology
**Approach.** We treat every big objective (Dragon, Void Grubs, Herald, Baron, Atakhan, Elder) as a decision. We rebuild the map around that moment from GRID events, then count what repeats for each team.

**What a window is.** The window is centred on the moment the objective is taken. We look 60, 30 and 15 seconds before, and at the take. For each team we record how many living players are within 2,500 map units, who is alive, and the team's gold. We count kills and towers from 90 seconds before to 30 seconds after. If the last known positions are more than 10 seconds old, we show "unavailable" instead of guessing.

**How rates are shown.** Most rates come with the count, a 95% Wilson interval and the league value. Example: Cloud9 Kia took 48 of 77 Rift Heralds in 2026, or 62% (interval 51–72%), and the league value is 46%. Under 5 cases we show no finding. 5–9 is marked low, 10–24 moderate, and 25 or more solid. A finding "stands out" only with 25 or more cases and a league value outside the interval. Every finding is labelled Observed, Calculated or Association.

**Draft.** Games are grouped by game number: 1, 2, and 3–5. We count picks, bans and results in each group. A player's pool is every champion they played for the team in that period.

**Limits.** GRID gives no ward or role data here. The objective's place is the position of the player who took it. Fights where nobody took the objective are not counted. Most teams have around 20 findings and some will stand out by chance, so a finding tells a coach what to review first. It does not prove a cause.

**Why this solves the Category 2 problem.** Coaches prepare with video and spreadsheets. RiftTempo does the counting, puts the main points on one page, shows how the draft changes through a Fearless series, and lets the coach open the moments behind a number before trusting it.

Full method: https://github.com/sohaibzahid197/RiftTempo/blob/main/docs/architecture/METHODOLOGY.md

## Challenges
Positions only update when an event fires, so moments with a snapshot older than 10 s are shown as unavailable instead of estimated. A pooled league rate was always 50% by symmetry; we replaced it with the median and spread of team rates. An independent recount of the raw feeds showed we were missing one of three Atakhan event names; fixing it added 148 takes. We validated all 441 games against GRID's official tables (winner, teams, kills).

## Accomplishments
A full analyst workflow on real pro data, 91 automated tests (43 Python, 41 frontend and 7 browser tests) plus a data-correctness check. In the full version, every finding opens the exact windows behind it.

## What we learned
Honest labels and sample sizes are a feature, not a disclaimer.

## What's next
Head-to-head filtering, more leagues, spawn-timer-aware windows, shared playbooks.

## Built with
python, react, typescript, vite, svg, pytest, vitest, playwright, grid, webstorm, pycharm, junie, claude-code

## Testing instructions for judges
**Quickest:** open https://sohaibzahid197.github.io/RiftTempo/ (no sign-in). Click "Start with the Cloud9 Kia brief", then View evidence in the trade check, then the Draft tab. The demo holds statistics from all 441 games and five short match excerpts, so only the Baron-for-dragon trade opens its match moments there.

**Full version:** follow [README → Data setup](https://github.com/sohaibzahid197/RiftTempo#readme) (sparse clone of the official GRID starter next to the repo) → `npm install && npm run data && npm run dev`. No accounts or keys. Demo flow: pick Cloud9 Kia → Objective: Baron → "Takes a dragon within 60s of 10% of enemy Barons" → View evidence → first match → t-60s, t-15s, Take → Save → Playbook → Export. The full match data is not in the repo or the demo, to respect the data licence.
