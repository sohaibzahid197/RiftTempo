# Product strategy

**Problem.** Before a match, an LoL analyst scrubs VODs to answer "how does this team play around Dragon, Herald, Baron?" and hand-logs the answer in spreadsheets. It is slow, hard to verify and hard to share.

**What RiftTempo does.** Turns every epic objective in a team's GRID-recorded games into an *objective window* (who was near the pit 60/30/15/0 s before, who was alive, gold state, kills and towers around it), counts what repeats across games, and keeps each number linked to the windows and GRID event references behind it. The analyst saves the findings that matter, adds coaching notes and a checklist, and exports a preparation report.

**Why not a generic dashboard.** Dashboards show totals (objective control %, KDA). They don't say *in which situations* a team takes or concedes objectives, and they don't let a coach open the five games behind a number. RiftTempo's unit is the decision moment, and every claim is clickable down to the event.

**Original.** Evidence-first scouting: Observed / Calculated / Association labels, sample-size chips and 95% intervals on every rate, and windows that degrade to "unavailable" rather than estimate.

**Why a coach would use it.** It answers the scouting question in the analyst's own vocabulary (setups, numbers at the pit, trades), shortens the "find me the examples" step to a click, and outputs something they can hand the players.

**Demonstrable.** The full flow runs locally on 441 real games (LCS 2026, LTA North/Cross 2025).

**Will not claim.** Vision/ward control (not in the feed), player roles (not in the feed), intent ("they planned to…"), causation, spawn-timer-based setup, predictions.
