# Junie task 3: one-page match brief

Follow `.junie/AGENTS.md`. Make the smallest change that meets this list, and touch only the files named here. Python does not change.

**Why:** a head coach has one minute. They need one printable page: what stands out about this opponent, the evidence, one draft point, and one question to decide. Every line comes from a fixed rule and a stored number. No AI text and no advice about what will win.

## 1. Rules
Add `frontend/src/lib/brief.ts` with a pure function `buildBrief(report: TeamReport, ctx: PeriodContext, teamName: string): Brief`. No React in this file.

- **Points (up to 3).** Look at `report.findings` in their stored order (what stands out already comes first). Skip a finding when `league` is null or `stat.n < 10`. Take the first finding of each `family`, so one objective cannot fill the page; `family: null` counts as its own family. Take findings with `standsOut` first, then fill up to 3 with the rest, and mark each point `standsOut: boolean`.
- **Trade check.** From the finding whose id ends in `:baronTrade`, if present: its rate (`stat`), its `league` value, and from `ctx.league.crossMap` the league-wide win records `baronTradeGames` (with the trade) and `baronNoTradeGames` (without). Null when the finding is missing.
- **Draft point.** From `report.draft.fearless.byGame`: the first pick of `g1` and the first pick of `g3`, each with count, wins and the number of games in that group. Null when either group has under 5 games or no picks.
- **Question.** One string chosen by the first point only, from the part of the finding id after the team id. `<objective>` is `FAMILY_NAME` in lower case, except Baron, Atakhan and Rift Herald. "More often" or "less often" compares `stat.rate` with `league`:
  - `:secure` → "<team> take <objective> <more|less> often than the league. Do we contest it, or trade for something else on the map?"
  - `:edge` → "<team> have more players near <objective> 30 seconds before the take <more|less> often than the league. Do we arrive earlier, or avoid that fight?"
  - `:behind` → "When behind in gold, <team> take <objective> <more|less> often than the league. When we are ahead, how do we guard it?"
  - `:assoc` → "<team>'s <objective> takes go together with having more players there. Can we be there first?"
  - `:baronTrade` → "When we take Baron, how do we stop a dragon trade on the other side?"
  - `:soulWins` → "How do we stop <team> reaching Dragon Soul?"
  - no points, or any other id → "Too few cases for a clear question. Which recent games should we watch?"

## 2. App
- Add the types in `frontend/src/types.ts` (including the `crossMap` rates in `PeriodContext`).
- Add `frontend/src/components/MatchBrief.tsx`. Add a "Match brief" tab in `frontend/src/components/TeamView.tsx` directly after "Findings" (tab id `brief`). It follows the "All games" / "2026 only" switch.
- The page shows, in order: "Match brief: <team>", the period label and game count; the points as numbered items with title, `RateBar` with league value, `ReliabilityChip`, and a tag "Stands out" or "Close to league, still worth a look"; "Baron-for-dragon trade check" with the team rate against the league, both win records written as "7 of 37 (19%)", and the line "Counts only. This does not show that the trade causes wins or losses."; "Draft point"; "Decide before the match" with the question; and the line "Made by fixed rules from recorded GRID events. No AI text."
- Each point has a "View evidence" button that opens the existing `EvidenceDrawer`.
- A "Print brief" button calls `window.print()`. Printed, the brief must fit on one A4 page with dark text on white: hide the sidebar, tabs, period switch, page header buttons and all buttons. Reuse the existing `@media print` block in `frontend/src/index.css`, and keep the playbook print working.
- Show a short message when there are no points. Works with a keyboard and at 375 px width.

## 3. Tests
- `frontend/src/lib/lib.test.ts`: every rule above, including one finding per family, the fill-up order, the n and league limits, both missing blocks, and each question.
- `frontend/src/components/components.test.tsx`: opens the tab, checks the points, trade check, draft point and question, opens the evidence, calls print, and follows the period switch.

## Done when
All checks in `.junie/AGENTS.md` pass. Finish with a short summary of the files changed. Do not commit.

## Review round 1 (after the first run)
The rules and numbers are right and must not change (`frontend/src/lib/brief.ts` stays as it is). Fix the page only:
1. **Printed bars are empty**, because browsers drop background colours. Add `print-color-adjust: exact` for the bars in the brief, with a dark fill that is clear on white paper.
2. **The question is buried.** Move "Decide before the match" directly under the title, in a highlighted card, with the question in larger text.
3. **The page looks like plain text.** Put each of the three points in its own `.card`, side by side on wide screens and stacked below 1100 px, and the trade check and draft point in two cards side by side below them. Use the full page width. In print, keep one A4 page.
4. **Win records appear twice.** Show each one once, as the text "7 of 37 (19%)" without a second bar. Label them "All teams, games won with the trade" and "All teams, games won without it", and add "after giving up a Baron" once above them.
5. **Clearer wording.** Trade rate line: "<team> took a dragon within 60 seconds of <k> of <n> enemy Barons". Draft lines: "Game 1: <champion>, picked in <count> of <games> games, won <wins>".
Update the tests for the new text. Run the checks. Do not commit.
