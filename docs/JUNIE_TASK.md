# Junie task: blue side and red side in the Draft tab

Follow `.junie/AGENTS.md`. Make the smallest change that meets this list, and touch only the files named here.

**Why:** a coach preparing a draft needs to know how a team does on each map side and which champions they pick there. The Draft tab only shows totals.

## 1. Analytics
- In `analytics/rifttempo/patterns.py`, extend `draft_summary(games, team)` to `draft_summary(games, team, all_games)`. Keep every existing key unchanged and add `bySide`, with the keys `blue` and `red`. Each holds:
  - `record`: `rate(wins, games)` for this team's games on that side.
  - `league`: `rate(wins, games)` for every team on that side in `all_games` (each game counts once per side).
  - `picks`: the team's 5 most picked champions on that side, as `{champion, count, wins}`, sorted by count (highest first), then by champion name.
- A team's side is `game["teams"][team]["side"]`.
- In `analytics/rifttempo/build.py`, pass the period's `games` as `all_games`.

## 2. App
- Add the types in `frontend/src/types.ts`.
- In the `Draft` function in `frontend/src/components/TeamView.tsx`, add a section "By map side" above the existing three lists, with one card for Blue side and one for Red side. Each card shows:
  - the win rate as a `RateBar`, with the league value for that side;
  - the 5 picks, each with its count and W–L, in the same list style as the existing cards;
  - "No games on this side." when the team has none.
- Add one line under the section: "Side, opponent and patch all affect these results, so this is a record, not a reason."
- It must follow the "All games" / "2026 only" switch.

## 3. Tests
- `analytics/tests/test_analytics.py`: a new test with synthetic games covering both sides, a win and a loss, the league value, a tie in pick counts, and a side with no games. Update the existing `draft_summary` call.
- `frontend/src/components/components.test.tsx`: a new test that opens the Draft tab and checks both cards and the empty-side message. Update the shared fixture.

## Done when
All checks in `.junie/AGENTS.md` pass and the local data is rebuilt. Finish with a short summary of the files changed. Do not commit.
