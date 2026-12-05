# Methodology

**Approach.** Treat each epic objective as a decision moment and rebuild the map around it from GRID data, then count what repeats per team, keeping every number traceable.

**Objective window.** t0 = clock of `player-completed-slay*`. Location = slayer's recorded position. Void Grub takes ≤ 60 s apart form one camp; `securedBy` = team with more takes (split if equal). For offsets −60, −30, −15, 0 s: latest position snapshot at or before t0+offset; if older than 10 s → unavailable. Per team: `near` = alive players within 2,500 units of the location; `alive`; team net worth. Kills and structures are counted from t0−90 to tEnd+30.

**Team profile (per objective type).** secured = windows taken / windows; setupEdge = windows with own near > opp near at t−30 / windows with a t−30 snapshot; secureWithEdge / secureWithoutEdge; securedWhileBehind (net worth deficit > 1,000 at t−60); medians of near counts, gold diff and first-take time.

**Statistics.** Rates carry a 95% Wilson interval. Reliability: <5 insufficient (no finding), 5–9 low, 10–24 moderate, ≥25 solid. League context = range of per-team secure rates among teams with ≥10 windows (a pooled rate would be 50% by construction).

**Labels.** Observed (counts), Calculated (formula), Association (two measures co-occur; confounders like gold, timers, draft, side not controlled).

**Why this solves the category problem.** It replaces the analyst's spreadsheet of "objective setups" with an automatically built, verifiable one and connects it to a prep document.

**Known limits.** Event-driven positions (median 0 s, p95 7 s staleness at the moments used), location proxy, no vision, no roles, no spawn timers, NA leagues only in the current local build.
