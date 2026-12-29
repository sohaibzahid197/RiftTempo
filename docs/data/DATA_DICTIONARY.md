# Data dictionary (fields RiftTempo actually reads)

## GRID envelope / event
| Field | Use |
|---|---|
| `sequenceNumber`, `events[].id`, `occurredAt` | Evidence reference kept on every normalised event |
| `type` = `{actor}-{action}-{target}` | Classification below |
| `seriesState.games[].clock.currentSeconds` | Game clock — present on **every** in-game event (verified) |
| `seriesState.games[].teams[].players[].position {x,y}` | All 10 players' positions on every in-game event (verified) |
| `seriesState.games[].teams[].netWorth` | Team net worth → gold difference |
| `actor.state.teamId`, `actor.state.game.position` | Team of the acting player, location of a take |
| full state at `series-started-game` | Roster (name, team, side, champion) |

## Event types used
| GRID type | RiftTempo kind |
|---|---|
| `player-killed-player` | kill (victim marked dead) |
| `team-/game-killed-player` | no kill credited, victim marked dead |
| `game-respawned-player` | victim alive again |
| `player-/team-destroyed-tower` | tower (owner side from target id prefix `blue-`/`red-`) |
| `player-/team-destroyed-fortifier` | inhibitor |
| `player-completed-slay{Cloud,Infernal,Mountain,Ocean,Hextech,Chemtech}Drake` | dragon |
| `player-completed-slayElderDrake` / `slayElderDragon` | elder |
| `player-completed-slayVoidGrub` | grubs (grouped per camp, ≤60 s apart) |
| `player-completed-slayRiftHerald`, `slayBaron`, `slay{Voracious,Ruinous,Thornbound}Atakhan` | herald, baron, atakhan |
| `team-picked-character`, `team-banned-character` | draft |
| `team-won-game` | winner, duration |
| `series-!started-game` | game rolled back → dropped |

## Not in the data (so never shown)
Wards/vision, player roles, objective spawn timers as used here, per-player gold over time beyond net worth snapshots, camera/comms/intent.

## meta tables used
`games.csv` (validity flag, official game number, cross-check of winner and score), `teams.csv` (current names), `rosters.csv` (fallback roster when the start state lacks players).
