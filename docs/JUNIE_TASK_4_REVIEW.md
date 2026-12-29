# Junie task 4: fixes after an independent review

Follow `.junie/AGENTS.md`. Python does not change. Touch only the files named here, plus their tests in `frontend/src/lib/lib.test.ts` and `frontend/src/components/components.test.tsx`.

1. **Trade check has no evidence** (`frontend/src/lib/brief.ts`, `frontend/src/types.ts`, `frontend/src/components/MatchBrief.tsx`). Add the finding itself to `tradeCheck` as `finding`, and show the existing `EvidenceButton` in the trade check card. It opens the same `EvidenceDrawer`.
2. **The question does not fit when a team is below the league** (`brief.ts`). Keep every "more often" question. For "less often" use:
   - `:secure` → "<team> take <objective> less often than the league. Do we force it early, or expect them to trade for something else?"
   - `:edge` → "<team> have more players near <objective> 30 seconds before the take less often than the league. Can we be there first?"
   - `:behind` → "When behind in gold, <team> take <objective> less often than the league. When we are ahead, do we force it?"
3. **The planner rejects normal typing** (`frontend/src/components/FearlessPlanner.tsx`). Match on letters and digits only, ignoring case, spaces and punctuation, so "ksante" and "jarvaniv" work. If there is no exact match, accept a start of a name that fits exactly one champion in the pool ("jarv"). If it fits several, show "More than one champion starts with that: <names>." and add nothing.
4. **Focus is lost.** After removing a champion or clearing the series, move focus to the champion input.
5. **Player games are unclear.** Each player card says "<n> games for this team" under the name, for the selected period.
6. **What repeats and what changes** (`FearlessPlanner.tsx`). Under the three "By game in the series" cards, add one card "Repeats and changes", from the top-5 lists already in `byGame` and only when all three groups have 5 or more games:
   - "Often banned in every group: <names>" for champions in all three `bans` lists, or "No champion is in the top 5 bans of every group."
   - "Often picked in every group: <names>", in the same way for `picks`.
   - "Top picks only in games 3–5: <names>" for champions in the `g3` picks that are in neither the `g1` nor the `g2` picks, or "None."
   - Add "From the top 5 of each group. A small change in counts can move a champion in or out."
7. **The evidence table is cut off on a phone** (`frontend/src/components/EvidenceDrawer.tsx`, `frontend/src/index.css`). At 375 px the last columns must be reachable by scrolling the table sideways, without the page itself scrolling sideways.

Update and add tests for each point. Run the checks in `.junie/AGENTS.md`. Finish with a short summary. Do not commit.
