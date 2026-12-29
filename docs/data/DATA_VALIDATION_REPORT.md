# Data validation report — decision: **GO**

Run: `python3 scripts/validate_data.py` (28 Dec 2026, after `npm run data`). Output, verbatim:

```
Games in build: 441 · windows: 3870 · skipped: 16
- game present in GRID meta/games.csv: 441/441 PASS
- winner equals meta winner_team_id: 441/441 PASS
- kills per team equal meta final score: 441/441 PASS
- team ids equal meta team ids: 441/441 PASS
- events in non-decreasing clock order: 441/441 PASS
- no duplicate GRID event ids: 441/441 PASS
- windows by type: {'dragon': 2029, 'grubs': 557, 'herald': 436, 'baron': 573, 'elder': 47, 'atakhan': 228}
- snapshot staleness (s): median 0, p95 7, max 10
- moments marked unavailable (>10 s stale): 517 of 15480
- taking team: >=1 player near at take 3856/3863; median near at take 3, at t-30 1
```

## The eight questions, per match
Validated first by hand on series 2754505 (Cloud9 Kia 2–0 LYON, two games), then on all 441 games by the script.
1. Match boundaries — `series-started-game` / `team-won-game`; rolled-back games dropped. ✅
2. Teams and players — full state at game start; `meta/rosters.csv` fallback. ✅
3. Timeline — every in-game event carries the game clock. ✅
4. Objective events — `player-completed-slay*`, typed by drake. ✅
5. Link to a window — clock + slayer position + all 10 positions per event. ✅
6. Metrics — near/alive/gold/kills/structures. ✅ (cross-checked against official kill scores)
7. Repeated patterns — per team, ≥5 cases, with intervals. ✅
8. Traceability — each window stores the GRID `sequenceNumber`, event id and timestamp. ✅

## Issues found and handled
- **Missing Atakhan takes (fixed 28 Dec):** the third form, `slayThornboundAtakhan`, was not mapped, so 148 of 228 takes were dropped. Found by an independent recount of the raw feeds. All 228 are now included and each form has a test.
- **Substitutes, executions, clock steps, game numbers (fixed 28 Dec):** unused 11th players no longer count as alive; deaths without a player killer now count as deaths; snapshots are sorted when the feed clock steps back; game numbers come from GRID's own table.
- **Ordering bug (fixed):** snapshots were stored before applying the event, so a respawn snapshot still showed the player dead. Caught by a unit test; events now apply first (GRID state is post-event).
- **Roster gaps:** 9 real games had an 11th player listed (substitution/re-listing) and were wrongly skipped by an `== 10` check; now `≥ 10`.
- **16 skipped records:** draft-only placeholders with no roster and not present in `meta/games.csv`. Not real games.
- **Stale positions:** positions update only when an event fires; gaps up to about 100 s occur. Moments with a snapshot older than 10 s (3.3%) are shown as unavailable.
- **Symmetric baseline:** a pooled league "secure rate" is ~50% by construction; replaced with the spread of per-team rates.
- **Location proxy:** take location = slayer position. A ranged slayer can stand a few hundred units off the monster; the 2,500 radius absorbs this. 3,856/3,863 takes have the taking team near (sanity check).

## Unsupported assumptions (not used)
Roles, vision, intent, spawn timing, causation.

## Privacy and licence
Only in-game nicknames (no real names) exist in the data. Derived files stay local and git-ignored. See `DATA_LICENSE_AND_COMPLIANCE.md`.
