# Methodology

**Approach.** Treat each epic objective as a decision moment and rebuild the map around it from GRID data, then count what repeats per team, keeping every number traceable.

**Objective window.** t0 = clock of `player-completed-slay*`. Location = slayer's recorded position. Void Grub takes ≤ 60 s apart form one camp, even if another objective falls in between; `securedBy` = team with more takes (split if equal). For offsets −60, −30, −15, 0 s: latest position snapshot at or before t0+offset; if older than 10 s → unavailable. Per team: `near` = alive players within 2,500 units of the location; `alive` (on the map and not dead, including deaths to towers, minions and monsters); team net worth. Kills and structures are counted from t0−90 to tEnd+30.

**Team profile (per objective type).** secured = windows taken / windows; setupEdge = windows with own near > opp near at t−30 / windows with a t−30 snapshot; secureWithEdge / secureWithoutEdge; securedWhileBehind (net worth deficit > 1,000 at t−60); medians of near counts, gold diff and first-take time.

**Cross-map measures.** Dragon Soul = a team's fourth elemental drake in a game. Baron trade = the opponent took Baron and the team took a dragon or Elder within 60 s before or after; the finding also gives the team's record in those games next to all teams' record, with and without the trade, because giving up a Baron is bad either way.

**Player setup.** Share of the team's secured objectives, in games that player played, where they were near at t−30. The take itself is not used, because the location is the last-hitting player's own position and would count that player by definition.

**Fearless Draft.** Games are grouped by GRID's official game number: 1, 2, and 3 or later. Picks and bans are counts, with the record in games where the champion was picked. A player's pool is every champion they played for this team in the period, for the lineup of its latest game. "Left" means not marked as used in the planner; it does not say what a player can or will play.

**Match brief.** Findings with a league value and 10+ cases, in stored order (what stands out first), one per objective type, up to three. The question is a fixed sentence chosen by the first finding. The draft point compares the most picked champion in game 1 and in games 3–5, when both groups have 5+ games.

**Periods.** Every report is built twice: all games, and the latest calendar year only (the default, because rosters, patches and objectives change).

**Statistics.** Rates carry a 95% Wilson interval. Reliability: <5 insufficient (no finding), 5–9 low, 10–24 moderate, ≥25 solid. League value = the same measure pooled over all teams in the period, this one included; for secure rates, the median and range of per-team rates among teams with ≥10 windows (a pooled rate would be 50% by construction). "Stands out" = the league value is outside the team's 95% interval with ≥25 cases. Teams have about 20 findings each, so some stand out by chance; it orders what to look at first and is not a significance test. Windows from the same game are not independent, which the interval does not model.

**Labels.** Observed (counts of recorded events, e.g. who took it), Calculated (depends on a definition above: near, behind, within 60 s), Association (two measures co-occur; confounders like gold, timers, draft, side not controlled).

**Why this solves the category problem.** It replaces the analyst's spreadsheet of "objective setups" with an automatically built, verifiable one and connects it to a prep document.

**Known limits.** Event-driven positions (median 0 s, p95 7 s staleness at the moments used), location proxy, no vision, no roles, no spawn timers, contests that ended without a take are invisible, "without an edge" combines level and outnumbered, LCS, LTA North and LTA Cross-Conference only in the current local build.
