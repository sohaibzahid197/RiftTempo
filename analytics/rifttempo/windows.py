"""Objective windows: what the map looked like before and around each epic objective.

Definitions (also in docs/architecture/METHODOLOGY.md):
- Objective time t0 = game clock of the GRID ``player-completed-slay*`` event.
- Objective location = position of the player credited with the take at t0
  (an observed position; the slayer stands next to the monster).
- "Near" = alive and within NEAR_RADIUS Summoner's Rift units of that location.
- Void Grub takes are grouped into one camp window when within GRUB_GAP s.
- Map state at an offset uses the latest position snapshot at or before that
  time. Its age is reported as ``staleness``; offsets whose snapshot is older
  than MAX_STALENESS are marked unavailable instead of guessed.
"""
from __future__ import annotations

import bisect
import math

from .ingest import Game, Snapshot

NEAR_RADIUS = 2500.0
OFFSETS = (-60, -30, -15, 0)
WINDOW_BEFORE = 90
WINDOW_AFTER = 30
GRUB_GAP = 60
MAX_STALENESS = 10
SOUL_DRAKES = 4  # a team's fourth elemental drake gives it Dragon Soul


def snapshot_at(game: Game, t: int) -> Snapshot | None:
    ts = [s.t for s in game.snapshots]
    i = bisect.bisect_right(ts, t) - 1
    return game.snapshots[i] if i >= 0 else None


def near_players(snap: Snapshot, game: Game, team: str, loc: tuple[float, float],
                 radius: float = NEAR_RADIUS) -> list[str]:
    out = []
    for pid, (x, y) in snap.pos.items():
        info = game.players.get(pid)
        if not info or info["team"] != team or pid in snap.dead:
            continue
        if math.hypot(x - loc[0], y - loc[1]) <= radius:
            out.append(pid)
    return sorted(out)


def near_count(snap: Snapshot, game: Game, team: str, loc: tuple[float, float], radius: float = NEAR_RADIUS) -> int:
    return len(near_players(snap, game, team, loc, radius))


def alive_count(snap: Snapshot, game: Game, team: str) -> int:
    return sum(1 for pid, p in game.players.items() if p["team"] == team and pid in snap.pos and pid not in snap.dead)


def group_objectives(game: Game) -> list[list[dict]]:
    """Group consecutive Void Grub takes into camps; every other take is its own group."""
    groups: list[list[dict]] = []
    camp: list[dict] | None = None  # latest grub camp; other takes in between do not split it
    for ev in sorted((e for e in game.events if e["kind"] == "objective"), key=lambda e: e["t"]):
        if ev["family"] == "grubs" and camp and ev["t"] - camp[-1]["t"] <= GRUB_GAP:
            camp.append(ev)
            continue
        groups.append([ev])
        if ev["family"] == "grubs":
            camp = groups[-1]
    return groups


def build_windows(game: Game) -> list[dict]:
    windows = []
    team_ids = list(game.teams)
    if len(team_ids) != 2:
        return windows
    drakes = dict.fromkeys(team_ids, 0)
    for idx, grp in enumerate(group_objectives(game)):
        first, last = grp[0], grp[-1]
        t0 = first["t"]
        loc = first.get("pos")
        takes = {tid: sum(1 for e in grp if e["team"] == tid) for tid in team_ids}
        secured_by = max(takes, key=takes.get) if takes[team_ids[0]] != takes[team_ids[1]] else None
        soul = False
        if first["family"] == "dragon" and secured_by:
            drakes[secured_by] += 1
            soul = drakes[secured_by] == SOUL_DRAKES
        state = {}
        for off in OFFSETS:
            snap = snapshot_at(game, t0 + off)
            if snap is None or loc is None or (t0 + off) - snap.t > MAX_STALENESS:
                state[str(off)] = None
                continue
            state[str(off)] = {
                "staleness": (t0 + off) - snap.t,
                "teams": {tid: {"near": near_count(snap, game, tid, loc),
                                "nearPlayers": near_players(snap, game, tid, loc),
                                "alive": alive_count(snap, game, tid),
                                "netWorth": snap.net.get(tid)} for tid in team_ids},
            }
        lo, hi = t0 - WINDOW_BEFORE, last["t"] + WINDOW_AFTER
        in_window = [e for e in game.events if lo <= e["t"] <= hi]
        kills = {tid: sum(1 for e in in_window if e["kind"] == "kill" and e["team"] == tid) for tid in team_ids}
        structures = {tid: sum(1 for e in in_window if e["kind"] in ("tower", "inhibitor") and e["team"] == tid)
                      for tid in team_ids}
        windows.append({
            "id": f"{game.game_id}:{idx}",
            "gameId": game.game_id,
            "seriesId": game.series_id,
            "family": first["family"],
            "label": first["label"],
            "t": t0,
            "tEnd": last["t"],
            "location": loc,
            "takes": takes,
            "securedBy": secured_by,
            "soul": soul,
            "state": state,
            "kills": kills,
            "structures": structures,
            "evidence": [e["ref"] for e in grp],
            "contextEvents": [e["ref"]["eventId"] for e in in_window],
        })
    return windows


def setup_edge(window: dict, team: str, offset: int = -30) -> int | None:
    """Players near the objective for `team` minus the opponent at an offset; None if unknown."""
    st = window["state"].get(str(offset))
    if not st:
        return None
    other = next(t for t in st["teams"] if t != team)
    return st["teams"][team]["near"] - st["teams"][other]["near"]


def gold_diff(window: dict, team: str, offset: int = -60) -> int | None:
    st = window["state"].get(str(offset))
    if not st:
        return None
    other = next(t for t in st["teams"] if t != team)
    a, b = st["teams"][team]["netWorth"], st["teams"][other]["netWorth"]
    return None if a is None or b is None else a - b
