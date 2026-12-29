"""Stream GRID League of Legends series feeds and normalise them into games.

Only the Python standard library is used (Python 3.14+ ships `compression.zstd`).
Nothing here invents data: every normalised event keeps a reference to the GRID
envelope sequence number and event id it came from.
"""
from __future__ import annotations

import json
import re
from dataclasses import dataclass, field
from pathlib import Path
from typing import Iterable, Iterator

try:  # Python 3.14+
    from compression import zstd as _zstd
except ImportError:  # pragma: no cover - documented fallback
    import zstandard as _zstd  # type: ignore

# --- event classification -------------------------------------------------

EPIC = {
    "slayBaron": ("baron", "Baron Nashor"),
    "slayRiftHerald": ("herald", "Rift Herald"),
    "slayElderDragon": ("elder", "Elder Dragon"),
    "slayVoidGrub": ("grubs", "Void Grubs"),
}
DRAKE_RE = re.compile(r"^slay(\w+)Drake$")
ATAKHAN_RE = re.compile(r"^slay\w*Atakhan$")  # Voracious, Ruinous and Thornbound forms
OBJECTIVE_FAMILIES = ("dragon", "grubs", "herald", "baron", "atakhan", "elder")


def classify_objective(action_target: str) -> tuple[str, str] | None:
    """Map a GRID objective id (e.g. ``slayCloudDrake``) to (family, label)."""
    if action_target in EPIC:
        return EPIC[action_target]
    if ATAKHAN_RE.match(action_target):
        return ("atakhan", "Atakhan")
    m = DRAKE_RE.match(action_target)
    if m:
        kind = m.group(1)
        if kind == "Elder":
            return ("elder", "Elder Dragon")
        return ("dragon", f"{kind} Drake")
    return None


def read_jsonl_zst(path: Path) -> Iterator[dict]:
    with _zstd.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            if line.strip():
                yield json.loads(line)


# --- data containers --------------------------------------------------------

@dataclass
class Snapshot:
    t: int  # game clock seconds
    pos: dict[str, tuple[float, float]]
    net: dict[str, int]  # team id -> team net worth
    dead: frozenset[str]


@dataclass
class Game:
    game_id: str
    series_id: str
    number: int = 0
    teams: dict[str, dict] = field(default_factory=dict)  # id -> {name, side}
    players: dict[str, dict] = field(default_factory=dict)  # id -> {name, team, champion, slot}
    events: list[dict] = field(default_factory=list)
    snapshots: list[Snapshot] = field(default_factory=list)
    draft: list[dict] = field(default_factory=list)
    winner: str | None = None
    duration: int = 0
    rolled_back: bool = False
    roster_source: str = "feed"


def _clock_of(event: dict, game_id: str) -> int | None:
    for g in (event.get("seriesState") or {}).get("games") or []:
        if g.get("id") == game_id and isinstance(g.get("clock"), dict):
            cs = g["clock"].get("currentSeconds")
            if isinstance(cs, (int, float)):
                return int(cs)
    return None


def _current_game_id(event: dict) -> str | None:
    games = (event.get("seriesState") or {}).get("games") or []
    if not games:
        return None
    if event.get("includesFullState"):
        live = [g for g in games if g.get("started") and not g.get("finished")]
        return (live or games)[-1].get("id")
    return games[-1].get("id")


def parse_series(path: Path, series_id: str, rosters: dict[str, dict] | None = None) -> list[Game]:
    """Parse one series feed (first feed session only) into games.

    ``rosters`` (game id -> {"teams", "players"}, from meta/rosters.csv) fills in a
    roster when the feed's game-start state does not list all ten players."""
    rosters = rosters or {}
    games: dict[str, Game] = {}
    order: list[str] = []
    sessions = 0
    dead: dict[str, set[str]] = {}
    for env in read_jsonl_zst(path):
        if sessions > 1:
            break
        for ev in env["events"]:
            typ = ev["type"]
            if typ == "grid-started-feed":
                sessions += 1
                continue
            if sessions > 1:  # second sessions are documented invalid fragments
                break
            if typ == "series-!started-game":
                gid = ev["target"]["id"]
                if gid in games:
                    games[gid].rolled_back = True
                continue
            if typ == "series-started-game":
                gid = ev["target"]["id"]
                if gid not in games:
                    games[gid] = Game(gid, series_id, number=len(order) + 1)
                    order.append(gid)
                    dead[gid] = set()
                _roster_from_state(games[gid], ev)
                fb = rosters.get(gid)
                if fb and (len(games[gid].players) < 10 or len(games[gid].teams) < 2):
                    games[gid].teams = {k: dict(v) for k, v in fb["teams"].items()}
                    games[gid].players = {k: dict(v) for k, v in fb["players"].items()}
                    games[gid].roster_source = "meta/rosters.csv"
                continue
            gid = _current_game_id(ev)
            if gid is None or gid not in games:
                if typ in ("team-picked-character", "team-banned-character") and gid:
                    games.setdefault(gid, Game(gid, series_id, number=len(order) + 1))
                    if gid not in order:
                        order.append(gid)
                        dead[gid] = set()
                else:
                    continue
            game = games[gid]
            ref = {"seq": env["sequenceNumber"], "eventId": ev["id"], "at": env["occurredAt"]}
            if typ in ("team-picked-character", "team-banned-character"):
                game.draft.append({
                    "team": ev["actor"]["id"],
                    "action": "pick" if "picked" in typ else "ban",
                    "champion": ev["target"].get("state", {}).get("name")
                    or ev["target"].get("stateDelta", {}).get("name"),
                    "ref": ref,
                })
                continue
            t = _clock_of(ev, gid)
            if t is None:
                continue
            # seriesState is the state AFTER the event, so apply the event first
            _record_event(game, ev, typ, t, ref, dead[gid])
            _update_snapshot(game, ev, t, dead[gid])
            if typ == "team-won-game":
                game.winner = ev["actor"]["id"]
                game.duration = t
            elif typ == "series-ended-game" and not game.duration:
                game.duration = t
    kept = [games[g] for g in order if not games[g].rolled_back]
    for g in kept:
        _finalise(g)
    return kept


def _finalise(game: Game) -> None:
    """Order snapshots by clock, drop post-game frames and unused substitutes."""
    # The feed clock can step back a second; the later message wins for a repeated second.
    by_second = {s.t: s for s in game.snapshots if not game.duration or s.t <= game.duration}
    game.snapshots = [by_second[t] for t in sorted(by_second)]
    seen = {pid for s in game.snapshots for pid in s.pos}
    for tid in game.teams:
        listed = [pid for pid, p in game.players.items() if p["team"] == tid]
        if len(listed) > 5:
            for pid in listed:
                if pid not in seen:  # on the roster but never on the map
                    del game.players[pid]


def _roster_from_state(game: Game, ev: dict) -> None:
    for g in ev["seriesState"].get("games", []):
        if g.get("id") != game.game_id:
            continue
        for team in g.get("teams", []):
            game.teams[team["id"]] = {"name": team.get("name", "").strip(), "side": team.get("side")}
            for slot, p in enumerate(team.get("players", [])):
                ch = p.get("character") or {}
                game.players[p["id"]] = {
                    "name": (p.get("name") or "").strip(),
                    "team": team["id"],
                    "champion": ch.get("name"),
                    "slot": slot,
                }


def _update_snapshot(game: Game, ev: dict, t: int, dead: set[str]) -> None:
    pos: dict[str, tuple[float, float]] = {}
    net: dict[str, int] = {}
    for g in (ev.get("seriesState") or {}).get("games") or []:
        if g.get("id") != game.game_id:
            continue
        for team in g.get("teams") or []:
            if isinstance(team.get("netWorth"), (int, float)):
                net[team["id"]] = int(team["netWorth"])
            for p in team.get("players") or []:
                xy = p.get("position")
                if xy and "x" in xy:
                    pos[p["id"]] = (float(xy["x"]), float(xy["y"]))
    if len(pos) < 10:
        return
    snap = Snapshot(t, pos, net, frozenset(dead))
    if game.snapshots and game.snapshots[-1].t == t:
        game.snapshots[-1] = snap
    else:
        game.snapshots.append(snap)


def _actor_pos(ev: dict) -> list[float] | None:
    xy = ((ev.get("actor") or {}).get("state") or {}).get("game", {}).get("position")
    return [float(xy["x"]), float(xy["y"])] if xy else None


def _team_of_player(game: Game, pid: str, ev: dict) -> str | None:
    if pid in game.players:
        return game.players[pid]["team"]
    return ((ev.get("actor") or {}).get("state") or {}).get("teamId")


def _record_event(game: Game, ev: dict, typ: str, t: int, ref: dict, dead: set[str]) -> None:
    actor, target = ev.get("actor") or {}, ev.get("target") or {}
    base = {"t": t, "ref": ref}
    if typ == "player-killed-player":
        dead.add(target["id"])
        game.events.append({**base, "kind": "kill", "player": actor["id"],
                            "team": _team_of_player(game, actor["id"], ev),
                            "victim": target["id"], "pos": _actor_pos(ev)})
    elif typ in ("team-killed-player", "game-killed-player"):
        # Execution by minions, towers or monsters: the player is dead, but nobody gets a kill.
        dead.add(target["id"])
    elif typ == "game-respawned-player":
        dead.discard(target.get("id"))
    elif typ in ("player-destroyed-tower", "team-destroyed-tower"):
        tid = target.get("id", "")
        owner = "blue" if tid.startswith("blue") else "red" if tid.startswith("red") else None
        team = next((k for k, v in game.teams.items() if owner and v["side"] != owner), None)
        game.events.append({**base, "kind": "tower", "structure": tid, "team": team,
                            "player": actor.get("id") if actor.get("type") == "player" else None})
    elif typ in ("player-destroyed-fortifier", "team-destroyed-fortifier"):
        tid = target.get("id", "")
        owner = "blue" if tid.startswith("blue") else "red" if tid.startswith("red") else None
        team = next((k for k, v in game.teams.items() if owner and v["side"] != owner), None)
        game.events.append({**base, "kind": "inhibitor", "structure": tid, "team": team,
                            "player": actor.get("id") if actor.get("type") == "player" else None})
    elif typ.startswith("player-completed-slay"):
        obj = classify_objective(typ.removeprefix("player-completed-"))
        if obj:
            fam, label = obj
            game.events.append({**base, "kind": "objective", "family": fam, "label": label,
                                "player": actor["id"], "team": _team_of_player(game, actor["id"], ev),
                                "pos": _actor_pos(ev)})


def load_index(data_dir: Path, events: Iterable[str] | None = None) -> list[dict]:
    import csv
    rows = list(csv.DictReader(open(data_dir / "lol" / "series.csv", encoding="utf-8")))
    if events:
        rows = [r for r in rows if any(r["event"].startswith(e) for e in events)]
    return [r for r in rows if (data_dir / r["file"]).exists()]


def load_rosters(data_dir: Path) -> dict[str, dict]:
    """Official per-game rosters (meta/rosters.csv), used only as a fallback."""
    import csv
    out: dict[str, dict] = {}
    slots: dict[tuple[str, str], int] = {}
    for r in csv.DictReader(open(data_dir / "meta" / "rosters.csv", encoding="utf-8")):
        if r["title"] != "lol" or r.get("session", "1") != "1":
            continue
        g = out.setdefault(r["game_id"], {"teams": {}, "players": {}})
        g["teams"][r["team_id"]] = {"name": r["team_name"].strip(), "side": r["side"]}
        slot = slots.get((r["game_id"], r["team_id"]), 0)
        slots[(r["game_id"], r["team_id"])] = slot + 1
        g["players"][r["player_id"]] = {"name": r["player_name"].strip(), "team": r["team_id"],
                                        "champion": r["character_name"] or None, "slot": slot}
    return out
