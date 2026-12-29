# Junie task 2: Fearless Draft view

Follow `.junie/AGENTS.md`. Make the smallest change that meets this list, and touch only the files named here.

**Why:** in Fearless Draft, a champion picked by either team cannot be picked again in the same series. Coaches ask: how does this opponent's draft change in games 1, 2 and 3–5, and what does each player have left once champions are gone?

## 1. Analytics
In `analytics/rifttempo/patterns.py`, add `fearless_summary(games, team) -> dict` and return it from `draft_summary` as a new key `fearless`. Keep every existing key unchanged. `games` is already sorted from oldest to newest. It holds:
- `byGame`: a list of exactly three rows, always in this order, with `key` / `label`: `g1` / `Game 1`, `g2` / `Game 2`, `g3` / `Games 3–5`. `g3` counts every game with `game["number"] >= 3`. Each row also has:
  - `record`: `rate(wins, games)` for this team's games in that group.
  - `picks`: the team's 5 most picked champions in that group, as `{champion, count, wins}`.
  - `bans`: the team's 5 most banned champions in that group, as `{champion, count}`.
- `players`: one row for each of the team's players in its newest game, in `slot` order, as `{player, name, games, champions}`. `player` is the player id. `games` is how many of `games` they played for this team. `champions` lists every champion they played in those games as `{champion, count, wins}`. Skip a champion that is `None`.
- Sort every champion list by count (highest first), then by champion name.
- An empty `games` list gives three empty rows and no players.

## 2. App
- Add the types in `frontend/src/types.ts`.
- Add `frontend/src/components/FearlessPlanner.tsx` and show it at the top of the `Draft` function in `frontend/src/components/TeamView.tsx`, under the heading "Fearless Draft". Keep the sections below it unchanged. It must follow the "All games" / "2026 only" switch.
- **By game in the series:** three cards, one per `byGame` row. Each shows the record as a `RateBar`, a `ReliabilityChip`, the picks (count and W–L) and the bans (count). Show "No games in this group." when there are none.
- **What is left:** a series planner.
  - A text input labelled "Champion already picked in this series" with a `datalist` of every champion in `players`, and an "Add" button. Enter also adds. Ignore case, spaces at the ends and duplicates. A name that is not in the list shows "Not in this team's champion pool." and is not added.
  - Added champions appear as buttons that remove them again (accessible name "Remove <champion>"), and a "Clear series" button.
  - One card per player: name, "<left> of <total> champions left", and their top 5 champions that are still available, with count and W–L. Show "No champions left from their recorded pool." when none are left. In the same card, show how many of the player's games were on champions now gone, as "<k> of <n> games were on champions now gone".
  - "Most played and still open": the 5 champions with the highest total count across these players that are still available, with count and W–L. Do not call them recommended bans.
- One line under the section: "Counts from recorded games. A champion missing here may still be playable, and patch and opponent affect every result."
- Keep the planner state in the component only. No storage.
- Everything must work with a keyboard and at 375 px width without the page scrolling sideways. Reuse existing CSS classes; add to `frontend/src/index.css` only what is missing.

## 3. Tests
- `analytics/tests/test_analytics.py`: synthetic games covering games 1, 2, 3 and 5, a win and a loss, a tie in counts, a player who is not in the newest game, a player who changed team, and an empty list.
- `frontend/src/components/components.test.tsx`: update the shared fixture and test the three cards, adding a champion in different letter case, a duplicate, an unknown name, removing one, clearing, a player with nothing left, and the period switch.

## Done when
All checks in `.junie/AGENTS.md` pass and the local data is rebuilt. Finish with a short summary of the files changed. Do not commit.
