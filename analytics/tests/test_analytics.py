"""Unit tests on hand-written fixtures (synthetic test inputs, not match data)."""
import io
import json
import math
from pathlib import Path

import pytest

from rifttempo import ingest, patterns
from rifttempo.ingest import Game, Snapshot, classify_objective, parse_series
from rifttempo.build import build
from rifttempo.patterns import (cross_map, draft_summary, findings, league_baseline, objective_profile,
                                pct, phase_tempo, player_involvement)
from rifttempo.stats import rate, reliability, wilson
from rifttempo.windows import (MAX_STALENESS, alive_count, build_windows, gold_diff, group_objectives, near_count,
                               setup_edge, snapshot_at)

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
    ("slayRiftHerald", ("herald", "Rift Herald")),
    ("slayVoraciousAtakhan", ("atakhan", "Atakhan")),
    ("slayRuinousAtakhan", ("atakhan", "Atakhan")),
    ("slayThornboundAtakhan", ("atakhan", "Atakhan")),
    ("slayDragon", None),  # GRID also emits this generic twin of every drake take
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
    s.pos["a1"], s.pos["a2"] = (12500, 4000), (12501, 4000)
    assert near_count(s, g, A, (10000, 4000)) == 1  # 2,500 units is near, 2,501 is not


# --- windows -----------------------------------------------------------------

def test_grubs_grouped_into_camps():
    g = make_game(objectives=[(360, "grubs", A, [1, 1]), (380, "grubs", B, [1, 1]),
                              (395, "grubs", A, [1, 1]), (700, "grubs", A, [1, 1])])
    groups = group_objectives(g)
    assert [len(x) for x in groups] == [3, 1]


def test_other_objective_does_not_split_a_grub_camp():
    g = make_game(objectives=[(360, "grubs", A, [1, 1]), (370, "dragon", B, [1, 1]), (380, "grubs", A, [1, 1])])
    assert [[e["t"] for e in x] for x in group_objectives(g)] == [[360, 380], [370]]


def test_alive_counts_only_players_on_the_map():
    g = make_game()
    g.players["a5"] = {"name": "Sub", "team": A, "champion": None, "slot": 5}
    assert alive_count(snap(0, 0, 0, dead=("a0",)), g, A) == 4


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
    by = {f["id"].split(":")[-1]: f for f in fs}
    assert {k: f["kind"] for k, f in by.items()} == {
        "secure": "observed", "edge": "calculated", "assoc": "association"}
    assert by["secure"]["title"] == "Secures 57% of dragon windows"
    assert by["assoc"]["title"] == "Dragon take rate: 86% with a numbers edge vs 29% without"
    assert "not cause and effect" in by["assoc"]["detail"]
    all_ids = [w["id"] for w in ws]
    took = [w["id"] for w in ws if w["securedBy"] == A]
    assert by["secure"]["evidence"] == all_ids and by["secure"]["highlight"] == took
    assert by["edge"]["highlight"] == all_ids[:7]
    assert by["assoc"]["evidence"] == all_ids and by["assoc"]["highlight"] == all_ids[:6]


def test_percentages_round_like_the_app():
    assert [pct(x) for x in (0.125, 0.5, 0.005, None)] == ["13%", "50%", "1%", "–"]


def test_evidence_leaves_out_windows_without_a_snapshot():
    ws = windows_for_profile(6, 1, 2, 5)
    ws[0]["state"]["-30"] = None
    fs = findings(A, "Alpha", objective_profile(ws, A), {}, [])
    for f in fs:
        assert len(f["highlight"]) == f["stat"]["k"]
        assert len(f["evidence"]) == f["stat"]["n"] + f.get("compare", {"n": 0})["n"]
    assert ws[0]["id"] not in next(f for f in fs if f["id"].endswith(":edge"))["evidence"]


def test_gold_sign_and_behind_condition():
    loc = [10000.0, 4000.0]
    ws = []
    for i, (net, taker) in enumerate([((5000, 9000), A)] * 2 + [((5000, 9000), B)] * 3 + [((9000, 5000), A)] * 4):
        g = make_game(objectives=[(600, "dragon", taker, loc)], snaps=[snap(t, 1, 1, net=net) for t in range(500, 621, 2)])
        g.game_id = f"g{i}"
        ws += build_windows(g)
    assert gold_diff(ws[0], A) == -4000 and gold_diff(ws[0], B) == 4000
    behind = objective_profile(ws, A)["dragon"]["securedWhileBehind"]
    assert (behind["k"], behind["n"]) == (2, 5)


def test_stands_out_needs_a_big_sample_and_a_league_value_outside_the_interval():
    def secure(n_take, n_lose, league_rate):
        p = objective_profile(windows_for_profile(n_take, n_lose, 0, 0), A)
        return next(f for f in findings(A, "Alpha", p, {"dragon": {"medianTeamSecureRate": league_rate}}, [])
                    if f["id"].endswith(":secure"))
    assert secure(28, 2, 0.5)["standsOut"] is True
    assert secure(28, 2, 0.9)["standsOut"] is False  # league inside the interval
    assert secure(9, 1, 0.1)["standsOut"] is False  # only 10 cases


def test_league_baseline_pools_both_sides():
    ws = windows_for_profile(6, 1, 2, 5)
    lg = league_baseline(ws, {t: objective_profile(ws, t) for t in (A, B)}, {})["dragon"]
    # every window has exactly one side with the edge: 6 + 5 of 14 took it
    assert (lg["secureWithEdge"]["k"], lg["secureWithEdge"]["n"]) == (11, 14)
    assert lg["teamSecureRange"] == pytest.approx([6 / 14, 8 / 14])
    assert lg["medianTeamSecureRate"] == pytest.approx(0.5)
    # a single team with enough windows is not a league to compare with
    alone = league_baseline(ws, {A: objective_profile(ws, A)}, {})["dragon"]
    assert "medianTeamSecureRate" not in alone and "teamSecureRange" not in alone


def test_dragon_soul_and_baron_trade():
    loc = [10000.0, 4000.0]
    objs = [(300 * i, "dragon", A, loc) for i in (1, 2, 3)] + [(1322, "dragon", A, loc), (1326, "baron", B, loc),
                                                              (2000, "baron", B, loc), (2061, "dragon", A, loc)]
    ws = build_windows(make_game(objectives=objs))
    assert [w["t"] for w in ws if w["soul"]] == [1322]
    x = cross_map(ws, A, {"g1": B})
    assert (x["baronTrade"]["k"], x["baronTrade"]["n"], x["baronTrade"]["gamesWon"]) == (1, 2, 0)
    assert x["baronTrade"]["hit"] == [w["id"] for w in ws if w["t"] == 1326]
    assert (x["soulWins"]["k"], x["soulWins"]["n"]) == (0, 1)
    assert cross_map(ws, B, {"g1": B})["baronTrade"]["n"] == 0
    lg = league_baseline(ws, {}, {"g1": B})["crossMap"]
    assert (lg["baronTradeGames"]["k"], lg["baronTradeGames"]["n"]) == (0, 1)
    assert lg["baronNoTradeGames"]["n"] == 0
    # Beta gives up a Baron with no dragon near it, and still wins
    ws = build_windows(make_game(objectives=[(1500, "baron", A, loc), (1600, "dragon", B, loc)]))
    lg = league_baseline(ws, {}, {"g1": B})["crossMap"]
    assert (lg["baronNoTradeGames"]["k"], lg["baronNoTradeGames"]["n"], lg["baronTradeGames"]["n"]) == (1, 1, 0)


def test_no_findings_below_min_sample():
    ws = windows_for_profile(2, 1, 0, 1)
    p = objective_profile(ws, A)
    assert findings(A, "Alpha", p, {}, []) == []


def test_player_involvement_counts_only_secured():
    ws = windows_for_profile(3, 2, 0, 0)
    mine = {pid: p for pid, p in make_game().players.items() if p["team"] == A}
    everyone = {f"g{i}": set(mine) for i in range(5)}
    rows = {x["player"]: x for x in player_involvement(ws, A, mine, everyone, "g4")}
    assert rows["a0"]["k"] == 3 and rows["a0"]["n"] == 3
    assert rows["a4"]["k"] == 0  # far away at t-30


def test_player_involvement_ignores_games_not_played():
    ws = windows_for_profile(3, 0, 0, 0)
    mine = {pid: p for pid, p in make_game().players.items() if p["team"] == A}
    played = {"g0": set(mine), "g1": set(mine) - {"a0"}, "g2": set(mine) - {"a0"}}
    rows = player_involvement(ws, A, mine, played, "g2")
    a0 = next(r for r in rows if r["player"] == "a0")
    assert (a0["k"], a0["n"], a0["current"]) == (1, 1, False)
    assert rows[-1]["player"] == "a0"  # latest lineup comes first


def test_phase_tempo_and_draft():
    games = [{"number": 1, "players": {}, "duration": 1000, "events": [{"t": 100, "kind": "kill", "team": A},
                                                                       {"t": 900, "kind": "tower", "team": A},
                                                                       {"t": 950, "kind": "kill", "team": B}],
              "teams": {A: {"side": "blue"}, B: {"side": "red"}},
              "draft": [{"team": A, "action": "pick", "champion": "X"},
                        {"team": B, "action": "ban", "champion": "Y"}], "winner": A}]
    t = phase_tempo(games, A)
    assert t["early"]["killsPerGame"] == 1 and t["mid"]["structuresPerGame"] == 1
    assert t["late"]["games"] == 0 and t["late"]["killsPerGame"] is None
    d = draft_summary(games, A, games)
    assert d["picks"][0] == {"champion": "X", "count": 1, "games": 1, "wins": 1} and d["bannedAgainst"][0]["champion"] == "Y"


def test_draft_summary_by_side():
    def game(blue, red, winner, champions):
        return {"number": 1, "players": {}, "teams": {blue: {"side": "blue"}, red: {"side": "red"}}, "winner": winner,
                "draft": [{"team": A, "action": "pick", "champion": c} for c in champions]}

    games = [game(A, B, A, ["Zed", "Ahri", "Bard", "Caitlyn", "Diana"]),
             game(A, B, B, ["Zed", "Ahri", "Ezreal"]), game(B, A, A, ["Lux"])]
    games[1]["draft"] += [{"team": A, "action": "ban", "champion": "Banned"},
                          {"team": B, "action": "pick", "champion": "Opponent"}]
    league_games = games + [game("C", "D", "D", [])]
    sides = draft_summary(games, A, league_games)["bySide"]
    assert sides["blue"]["record"] == rate(1, 2)
    assert sides["red"]["record"] == rate(1, 1)
    assert sides["blue"]["league"] == rate(1, 4)
    assert sides["red"]["league"] == rate(3, 4)
    assert sides["blue"]["picks"] == [
        {"champion": "Ahri", "count": 2, "wins": 1}, {"champion": "Zed", "count": 2, "wins": 1},
        {"champion": "Bard", "count": 1, "wins": 1}, {"champion": "Caitlyn", "count": 1, "wins": 1},
        {"champion": "Diana", "count": 1, "wins": 1},
    ]
    assert sides["red"]["picks"] == [{"champion": "Lux", "count": 1, "wins": 1}]
    empty = draft_summary(games[:2], A, league_games)["bySide"]["red"]
    assert empty == {"record": rate(0, 0), "league": rate(3, 4), "picks": []}
    assert draft_summary([], A, [])["bySide"]["blue"]["league"] == rate(0, 0)


def test_fearless_summary_groups_drafts_and_current_players():
    def player(name, team, champion, slot):
        return {"name": name, "team": team, "champion": champion, "slot": slot}

    def game(number, winner, players, picks, bans):
        draft = ([{"team": A, "action": "pick", "champion": c} for c in picks]
                 + [{"team": A, "action": "ban", "champion": c} for c in bans]
                 + [{"team": B, "action": "pick", "champion": "Opponent Pick"},
                    {"team": B, "action": "ban", "champion": "Opponent Ban"}])
        return {"number": number, "winner": winner, "players": players, "draft": draft,
                "teams": {A: {"side": "blue"}, B: {"side": "red"}}}

    games = [
        game(1, A, {"p0": player("Old name", A, "Zed", 2), "old": player("Former", A, "Bard", 0),
                    "transfer": player("Transfer", B, "EnemyOnly", 0)},
             ["Zed", "Ahri", "Bard", "Diana", "Ezreal"], ["Zyra", "Ashe", "Brand", "Corki", "Draven"]),
        game(1, A, {"p0": player("Old name", A, "Ahri", 2), "transfer": player("Transfer", A, "Riven", 0)},
             ["Zed", "Ahri", "Fizz", "Galio", "Riven"], ["Zyra", "Ashe", "Ekko", "Fiora", "Garen"]),
        game(2, B, {"p0": player("Old name", A, "Zed", 2), "transfer": player("Transfer", A, None, 0),
                    "other": player("Other", A, "Lulu", 1)}, ["Karma"], ["Leona"]),
        game(3, A, {"p0": player("Old name", A, "Ahri", 2), "transfer": player("Transfer", B, "EnemyOnly", 0),
                    "other": player("Other", A, "Sona", 1)}, ["Ahri", "Sona"], ["Nami", "Ornn"]),
        game(5, B, {"p0": player("New name", A, None, 2), "transfer": player("Transfer", A, "Riven", 0),
                    "other": player("Other", A, "Lulu", 1), "opponent": player("Opponent", B, "X", 0)},
             ["Riven", "Sona"], ["Nami", "Poppy"]),
    ]

    summary = patterns.fearless_summary(games, A)
    assert draft_summary(games, A, games)["fearless"] == summary
    assert summary["byGame"] == [
        {"key": "g1", "label": "Game 1", "record": rate(2, 2),
         "picks": [{"champion": "Ahri", "count": 2, "wins": 2},
                   {"champion": "Zed", "count": 2, "wins": 2},
                   {"champion": "Bard", "count": 1, "wins": 1},
                   {"champion": "Diana", "count": 1, "wins": 1},
                   {"champion": "Ezreal", "count": 1, "wins": 1}],
         "bans": [{"champion": "Ashe", "count": 2}, {"champion": "Zyra", "count": 2},
                  {"champion": "Brand", "count": 1}, {"champion": "Corki", "count": 1},
                  {"champion": "Draven", "count": 1}]},
        {"key": "g2", "label": "Game 2", "record": rate(0, 1),
         "picks": [{"champion": "Karma", "count": 1, "wins": 0}],
         "bans": [{"champion": "Leona", "count": 1}]},
        {"key": "g3", "label": "Games 3–5", "record": rate(1, 2),
         "picks": [{"champion": "Sona", "count": 2, "wins": 1},
                   {"champion": "Ahri", "count": 1, "wins": 1},
                   {"champion": "Riven", "count": 1, "wins": 0}],
         "bans": [{"champion": "Nami", "count": 2}, {"champion": "Ornn", "count": 1},
                  {"champion": "Poppy", "count": 1}]},
    ]
    assert summary["players"] == [
        {"player": "transfer", "name": "Transfer", "games": 3,
         "champions": [{"champion": "Riven", "count": 2, "wins": 1}]},
        {"player": "other", "name": "Other", "games": 3,
         "champions": [{"champion": "Lulu", "count": 2, "wins": 0},
                       {"champion": "Sona", "count": 1, "wins": 1}]},
        {"player": "p0", "name": "New name", "games": 5,
         "champions": [{"champion": "Ahri", "count": 2, "wins": 2},
                       {"champion": "Zed", "count": 2, "wins": 1}]},
    ]
    assert patterns.fearless_summary(games[:2], A)["byGame"][1:] == [
        {"key": key, "label": label, "record": rate(0, 0), "picks": [], "bans": []}
        for key, label in (("g2", "Game 2"), ("g3", "Games 3–5"))]


def test_fearless_summary_keeps_full_player_pool_and_all_games_from_three_onward():
    games = [{"number": n, "winner": A, "draft": [],
              "players": {"p": {"name": "Player", "team": A, "slot": 0, "champion": champion},
                          "empty": {"name": "Empty", "team": A, "slot": 1, "champion": None}}}
             for n, champion in enumerate(("Zed", "Ahri", "Bard", "Diana", "Ezreal", "Fizz"), 1)]
    summary = patterns.fearless_summary(games, A)
    assert summary["byGame"][2]["record"] == rate(4, 4)
    assert summary["players"] == [
        {"player": "p", "name": "Player", "games": 6,
         "champions": [{"champion": c, "count": 1, "wins": 1}
                       for c in ("Ahri", "Bard", "Diana", "Ezreal", "Fizz", "Zed")]},
        {"player": "empty", "name": "Empty", "games": 6, "champions": []},
    ]


def test_fearless_summary_empty():
    expected = {"byGame": [{"key": key, "label": label, "record": rate(0, 0), "picks": [], "bans": []}
                           for key, label in (("g1", "Game 1"), ("g2", "Game 2"), ("g3", "Games 3–5"))],
                "players": []}
    assert patterns.fearless_summary([], A) == expected
    assert draft_summary([], A, [])["fearless"] == expected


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


def _start(gid):
    return _ev("series-started-game", {"type": "series", "id": "s1"}, {"type": "game", "id": gid}, _state(gid, 0), True)


def test_parse_series_towers_executions_clock_and_second_session(tmp_path, monkeypatch):
    feed = {"id": "f", "type": "grid-started-feed", "actor": {}, "target": {}}
    team, game = {"type": "team", "id": A}, {"type": "game", "id": "g"}
    draft = {"id": "Ahri", "type": "character", "state": {"name": "Ahri"}}
    envs = [
        _env(1, 0, [feed]),
        _env(2, 0, [_start("g")]),
        _env(3, 0, [_ev("team-picked-character", team, draft, _state("g", 0))]),
        _env(4, 0, [_ev("team-banned-character", team, draft, _state("g", 0))]),
        _env(5, 101, [_ev("player-destroyed-tower", {"type": "player", "id": "a0"},
                          {"type": "tower", "id": "red-top-1"}, _state("g", 101), eid="tower")]),
        _env(6, 100, [_ev("team-killed-player", {"type": "team", "id": B}, {"type": "player", "id": "a2"}, _state("g", 100))]),
        _env(7, 150, [_ev("team-won-game", team, game, _state("g", 150))]),
        _env(8, 99999, [_ev("game-respawned-player", game, {"type": "player", "id": "a2"}, _state("g", 99999))]),
        _env(9, 0, [feed]),
        _env(10, 0, [_start("replayed")]),
    ]
    monkeypatch.setattr(ingest, "read_jsonl_zst", lambda p: iter(envs))
    (g,) = parse_series(tmp_path / "x", "s1")  # the second feed session is ignored
    assert [(e["kind"], e["team"]) for e in g.events] == [("tower", A)]  # an execution is not a kill
    assert [d["action"] for d in g.draft] == ["pick", "ban"]
    assert [s.t for s in g.snapshots] == [100, 101, 150]  # ordered, and nothing after the game ended
    assert "a2" in g.snapshots[0].dead and g.duration == 150


# --- whole build on a tiny synthetic dataset ---------------------------------------

def _tiny_dataset(root: Path, monkeypatch):
    (root / "meta").mkdir(parents=True)
    (root / "lol").mkdir()
    n = 6
    (root / "lol" / "series.csv").write_text("series_id,event,stage,scheduled_start,file\n" + "".join(
        f"s{i},LCS,Week 1,2026-01-0{i + 1}T00:00:00Z,lol/s{i}.jsonl.zst\n" for i in range(n)))
    for i in range(n):
        (root / "lol" / f"s{i}.jsonl.zst").write_text("")
    (root / "meta" / "games.csv").write_text("title,series_id,game_id,game_number,session_valid\n" + "".join(
        f"lol,s{i},g{i},3,{i != 5}\n" for i in range(n)))
    (root / "meta" / "teams.csv").write_text(f"title,team_id,name\nlol,{A},Alpha\nlol,{B},Beta\n")
    (root / "meta" / "rosters.csv").write_text(
        "title,session,game_id,team_id,team_name,side,player_id,player_name,character_name\n")

    def parse(path, series_id, rosters):
        g = make_game(objectives=[(600, "dragon", A, [10000.0, 4000.0])], snaps=[snap(t, 4, 1) for t in range(500, 621)])
        g.game_id, g.series_id, g.winner, g.duration = f"g{series_id[1:]}", series_id, A, 700
        return [g]
    monkeypatch.setattr("rifttempo.build.parse_series", parse)


def test_build_writes_consistent_output_and_removes_stale_games(tmp_path, monkeypatch):
    _tiny_dataset(tmp_path / "in", monkeypatch)
    out = tmp_path / "out"
    (out / "games").mkdir(parents=True)
    (out / "games" / "stale.json").write_text("{}")
    idx = build(tmp_path / "in", out, ("LCS",))
    assert idx["gamesIncluded"] == 5 and idx["windows"] == 5
    assert [s["reason"] for s in idx["skipped"]] == ["GRID marked session invalid"]
    assert sorted(f.name for f in (out / "games").iterdir()) == [f"g{i}.json" for i in range(5)]
    g = json.loads((out / "games" / "g0.json").read_text())
    assert g["number"] == 3  # GRID's official number, not the feed order
    w = g["windows"][0]
    frame_times = {f["t"] for f in g["frames"]}
    assert all(w["t"] + int(off) - st["staleness"] in frame_times for off, st in w["state"].items() if st)
    team = json.loads((out / "teams" / f"{A}.json").read_text())
    assert team["periods"]["all"]["wins"] == 5 and team["matches"][0]["gameId"] == "g4"
    assert team["periods"]["recent"]["games"] == 5


def test_build_without_usable_games_keeps_existing_output(tmp_path, monkeypatch):
    _tiny_dataset(tmp_path / "in", monkeypatch)
    out = tmp_path / "out"
    (out / "games").mkdir(parents=True)
    (out / "games" / "keep.json").write_text("{}")
    with pytest.raises(SystemExit, match="Nothing was written"):
        build(tmp_path / "in", out, ("LEC",))
    assert (out / "games" / "keep.json").exists()
