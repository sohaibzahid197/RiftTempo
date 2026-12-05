"""Unit tests on hand-written fixtures (synthetic test inputs, not match data)."""
import io
import json
import math
from pathlib import Path

import pytest

from rifttempo import ingest
from rifttempo.ingest import Game, Snapshot, classify_objective, parse_series
from rifttempo.patterns import findings, objective_profile, player_involvement, phase_tempo, draft_summary
from rifttempo.stats import rate, reliability, wilson
from rifttempo.windows import build_windows, group_objectives, near_count, setup_edge, snapshot_at, MAX_STALENESS

A, B = "tA", "tB"


def make_game(objectives=(), kills=(), snaps=None):
    g = Game("g1", "s1", number=1)
    g.teams = {A: {"name": "Alpha", "side": "blue"}, B: {"name": "Beta", "side": "red"}}
    for i in range(5):
        g.players[f"a{i}"] = {"name": f"A{i}", "team": A, "champion": None, "slot": i}
        g.players[f"b{i}"] = {"name": f"B{i}", "team": B, "champion": None, "slot": i}
    g.snapshots = snaps if snaps is not None else []
    for n, (t, fam, team, pos) in enumerate(objectives):
        g.events.append({"t": t, "kind": "objective", "family": fam, "label": fam, "team": team,
                         "player": "a0", "pos": pos, "ref": {"seq": n, "eventId": f"o{n}", "at": ""}})
    for n, (t, team) in enumerate(kills):
        g.events.append({"t": t, "kind": "kill", "team": team, "player": "a1", "victim": "b1",
                         "pos": None, "ref": {"seq": 100 + n, "eventId": f"k{n}", "at": ""}})
    return g


def snap(t, near_a, near_b, loc=(10000, 4000), dead=(), net=(1000, 1000)):
    pos = {}
    for i in range(5):
        pos[f"a{i}"] = loc if i < near_a else (0, 0)
        pos[f"b{i}"] = (loc[0] + 100, loc[1]) if i < near_b else (14000, 14000)
    return Snapshot(t, pos, {A: net[0], B: net[1]}, frozenset(dead))


# --- classification --------------------------------------------------------

@pytest.mark.parametrize("raw,expected", [
    ("slayCloudDrake", ("dragon", "Cloud Drake")),
    ("slayHextechDrake", ("dragon", "Hextech Drake")),
    ("slayElderDrake", ("elder", "Elder Dragon")),
    ("slayBaron", ("baron", "Baron Nashor")),
    ("slayVoidGrub", ("grubs", "Void Grubs")),
    ("slayVoraciousAtakhan", ("atakhan", "Atakhan")),
    ("slayRiftScuttlerTop", None),
])
def test_classify_objective(raw, expected):
    assert classify_objective(raw) == expected


# --- statistics --------------------------------------------------------------

def test_wilson_bounds_and_empty():
    lo, hi = wilson(8, 10)
    assert 0.44 < lo < 0.5 and 0.94 < hi < 0.97
    assert wilson(0, 0) is None
    assert wilson(0, 5)[0] == 0.0


def test_reliability_labels():
    assert [reliability(n) for n in (0, 4, 5, 9, 10, 24, 25)] == [
        "insufficient", "insufficient", "low", "low", "moderate", "moderate", "solid"]
    assert rate(0, 0)["rate"] is None


# --- snapshots & proximity ---------------------------------------------------

def test_snapshot_at_uses_latest_not_future():
    g = make_game(snaps=[snap(10, 0, 0), snap(20, 0, 0)])
    assert snapshot_at(g, 5) is None
    assert snapshot_at(g, 19).t == 10
    assert snapshot_at(g, 20).t == 20


def test_near_count_excludes_dead_and_far():
    s = snap(0, 3, 2, dead=("a0",))
    g = make_game()
    assert near_count(s, g, A, (10000, 4000)) == 2  # a0 dead, a3/a4 far
    assert near_count(s, g, B, (10000, 4000)) == 2


# --- windows -----------------------------------------------------------------

def test_grubs_grouped_into_camps():
    g = make_game(objectives=[(360, "grubs", A, [1, 1]), (380, "grubs", B, [1, 1]),
                              (395, "grubs", A, [1, 1]), (700, "grubs", A, [1, 1])])
    groups = group_objectives(g)
    assert [len(x) for x in groups] == [3, 1]


def test_window_metrics_and_evidence():
    loc = [10000.0, 4000.0]
    snaps = [snap(t, 4, 1, net=(9000, 7000)) for t in range(500, 621, 2)]
    g = make_game(objectives=[(600, "dragon", A, loc)], kills=[(590, A), (595, B), (400, A)], snaps=snaps)
    (w,) = build_windows(g)
    assert w["securedBy"] == A and w["t"] == 600
    assert w["state"]["-30"]["teams"][A]["near"] == 4
    assert setup_edge(w, A) == 3 and setup_edge(w, B) == -3
    assert w["kills"] == {A: 1, B: 1}  # the t=400 kill is outside the 90 s window
    assert w["evidence"][0]["eventId"] == "o0"


def test_stale_snapshot_marked_unavailable():
    loc = [10000.0, 4000.0]
    g = make_game(objectives=[(600, "baron", A, loc)], snaps=[snap(500, 5, 5), snap(600, 5, 5)])
    (w,) = build_windows(g)
    assert w["state"]["-30"] is None  # last snapshot 70 s old > MAX_STALENESS
    assert w["state"]["0"]["staleness"] == 0
    assert MAX_STALENESS < 70


def test_split_grub_camp_has_no_single_owner():
    g = make_game(objectives=[(360, "grubs", A, [1, 1]), (380, "grubs", B, [1, 1])])
    (w,) = build_windows(g)
    assert w["securedBy"] is None and w["takes"] == {A: 1, B: 1}


# --- patterns ------------------------------------------------------------------

def windows_for_profile(n_edge_take, n_edge_lose, n_noedge_take, n_noedge_lose):
    out = []
    loc = [10000.0, 4000.0]
    spec = ([(4, 1, A)] * n_edge_take + [(4, 1, B)] * n_edge_lose +
            [(1, 4, A)] * n_noedge_take + [(1, 4, B)] * n_noedge_lose)
    for i, (na, nb, taker) in enumerate(spec):
        g = make_game(objectives=[(600, "dragon", taker, loc)],
                      snaps=[snap(t, na, nb) for t in range(500, 621, 2)])
        g.game_id = f"g{i}"
        out += build_windows(g)
    return out


def test_profile_counts_and_association():
    ws = windows_for_profile(6, 1, 2, 5)
    p = objective_profile(ws, A)["dragon"]
    assert p["secured"]["k"] == 8 and p["secured"]["n"] == 14
    assert p["setupEdge"]["k"] == 7
    assert p["secureWithEdge"]["k"] == 6 and p["secureWithEdge"]["n"] == 7
    assert p["secureWithoutEdge"]["k"] == 2 and p["secureWithoutEdge"]["n"] == 7
    fs = findings(A, "Alpha", {"dragon": p}, {}, [])
    kinds = {f["kind"] for f in fs}
    assert kinds == {"calculated", "observed", "association"}
    assoc = next(f for f in fs if f["kind"] == "association")
    assert "not cause and effect" in assoc["detail"]
    assert all(set(f["evidence"]) <= {w["id"] for w in ws} for f in fs)


def test_no_findings_below_min_sample():
    ws = windows_for_profile(2, 1, 0, 1)
    p = objective_profile(ws, A)
    assert findings(A, "Alpha", p, {}, []) == []


def test_player_involvement_counts_only_secured():
    ws = windows_for_profile(3, 2, 0, 0)
    inv = player_involvement(ws, A, make_game().players)
    top = {x["player"]: x for x in inv}
    assert top["a0"]["k"] == 3 and top["a0"]["n"] == 3


def test_phase_tempo_and_draft():
    games = [{"duration": 1000, "events": [{"t": 100, "kind": "kill", "team": A},
                                           {"t": 900, "kind": "tower", "team": A},
                                           {"t": 950, "kind": "kill", "team": B}],
              "draft": [{"team": A, "action": "pick", "champion": "X"},
                        {"team": B, "action": "ban", "champion": "Y"}]}]
    t = phase_tempo(games, A)
    assert t["early"]["killsPerGame"] == 1 and t["mid"]["structuresPerGame"] == 1
    assert t["late"]["games"] == 0 and t["late"]["killsPerGame"] is None
    d = draft_summary(games, A)
    assert d["picks"][0]["champion"] == "X" and d["bannedAgainst"][0]["champion"] == "Y"


# --- feed parsing on a synthetic GRID-format feed --------------------------------

def _env(seq, t, events):
    return {"id": f"e{seq}", "occurredAt": "2026-01-01T00:00:00Z", "seriesId": "s1",
            "sequenceNumber": seq, "events": events}


def _state(gid, t, players=True):
    teams = []
    for tid, side, pre in ((A, "blue", "a"), (B, "red", "b")):
        teams.append({"id": tid, "name": tid, "side": side, "netWorth": 500,
                      "players": [{"id": f"{pre}{i}", "name": f"{pre}{i}", "position": {"x": 1.0 * i, "y": 0.0}}
                                  for i in range(5)] if players else []})
    return {"id": "s1", "games": [{"id": gid, "clock": {"currentSeconds": t}, "teams": teams}]}


def _ev(typ, actor, target, state, full=False, eid="x"):
    a, act, tg = typ.split("-", 2)
    return {"id": eid, "type": typ, "actor": actor, "action": act, "target": target,
            "seriesState": state, "includesFullState": full}


def test_parse_series_tracks_deaths_rollbacks_and_refs(tmp_path, monkeypatch):
    envs = [
        _env(1, 0, [{"id": "f", "type": "grid-started-feed", "actor": {}, "target": {}}]),
        _env(2, 0, [_ev("series-started-game", {"type": "series", "id": "s1"}, {"type": "game", "id": "bad"},
                        _state("bad", 0), True)]),
        _env(3, 0, [_ev("series-!started-game", {"type": "series", "id": "s1"}, {"type": "game", "id": "bad"},
                        _state("bad", 0))]),
        _env(4, 0, [_ev("series-started-game", {"type": "series", "id": "s1"}, {"type": "game", "id": "g"},
                        _state("g", 0), True)]),
        _env(5, 100, [_ev("player-killed-player", {"type": "player", "id": "a0", "state": {"game": {}}},
                          {"type": "player", "id": "b0"}, _state("g", 100), eid="kill1")]),
        _env(6, 130, [_ev("player-completed-slayBaron", {"type": "player", "id": "a1",
                                                         "state": {"game": {"position": {"x": 5, "y": 5}}}},
                          {"type": "slayBaron", "id": "slayBaron"}, _state("g", 130), eid="baron1")]),
        _env(7, 140, [_ev("game-respawned-player", {"type": "game", "id": "g"}, {"type": "player", "id": "b0"},
                          _state("g", 140))]),
        _env(8, 150, [_ev("team-won-game", {"type": "team", "id": A}, {"type": "game", "id": "g"},
                          _state("g", 150))]),
    ]
    monkeypatch.setattr(ingest, "read_jsonl_zst", lambda p: iter(envs))
    (g,) = parse_series(tmp_path / "x", "s1")
    assert g.game_id == "g" and g.winner == A and g.duration == 150
    assert [e["kind"] for e in g.events] == ["kill", "objective"]
    assert g.events[1]["ref"] == {"seq": 6, "eventId": "baron1", "at": "2026-01-01T00:00:00Z"}
    at130 = next(s for s in g.snapshots if s.t == 130)
    assert "b0" in at130.dead
    assert "b0" not in next(s for s in g.snapshots if s.t == 140).dead
    assert len({e["ref"]["eventId"] for e in g.events}) == len(g.events)
