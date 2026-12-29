"""The hosted demo must hold only what scripts/build_demo.py names. All data here is synthetic."""
import json
import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[2] / "scripts"))
import build_demo  # noqa: E402
import check_demo  # noqa: E402

GAME = "00000000-0000-4000-8000-000000000001"
OTHER = "00000000-0000-4000-8000-000000000002"
TEAM = build_demo.FOCUS_TEAM


def window(i, family, t):
    return {"id": f"{GAME}:{i}", "gameId": GAME, "family": family, "t": t, "tEnd": t}


@pytest.fixture
def demo(tmp_path):
    src, out = tmp_path / "src", tmp_path / "site" / "data"
    for d in ("teams", "games"):
        (src / d).mkdir(parents=True)
    game = {"gameId": GAME, "seriesId": "1", "number": 1, "teams": {TEAM: {}}, "players": {}, "winner": TEAM, "duration": 2000,
            "secret": "x", "draft": [{"champion": "Zed"}],
            "windows": [window(0, "dragon", 300), window(1, "dragon", 1000), window(2, "baron", 1040), window(3, "herald", 1050)],
            "events": [{"t": t} for t in (100, 909, 910, 1070, 1071, 1900)],
            "frames": [{"t": t} for t in range(0, 2000, 10)]}
    (src / "games" / f"{GAME}.json").write_text(json.dumps(game))
    trade = {"id": f"{TEAM}:baronTrade", "title": "Trade", "secret": "x", "evidence": [f"{GAME}:2", f"{OTHER}:0"], "highlight": [f"{GAME}:2"]}
    other = {"id": f"{TEAM}:baron:secure", "title": "Secure", "evidence": [f"{GAME}:2"], "highlight": []}
    report = {"games": 1, "wins": 1, "secret": "x", "profile": {"baron": {"windows": ["a", "b"], "killsFor": 1, "secret": "x"}}, "findings": [trade, other]}
    team = {"teamId": TEAM, "name": "Team", "matches": [{"gameId": GAME}], "periods": {"all": report, "recent": report}}
    (src / "teams" / f"{TEAM}.json").write_text(json.dumps(team))
    (src / "index.json").write_text(json.dumps({"gamesIncluded": 1, "secret": "x", "teams": [{"teamId": TEAM}],
                                                "skipped": [{"series": "9", "game": OTHER, "reason": "incomplete roster"}]}))
    build_demo.build(src, out)
    return out


def test_demo_keeps_only_short_excerpts_and_named_fields(demo):
    assert "secret" not in "".join(f.read_text() for f in demo.rglob("*.json"))
    g = json.loads((demo / "games" / f"{GAME}.json").read_text())
    assert [(w["id"], w["family"]) for w in g["windows"]] == [(f"{GAME}:0", "dragon"), (f"{GAME}:1", "baron")]
    assert g["excerpt"] == {"from": 910, "to": 1070} and g["draft"] == []
    assert [e["t"] for e in g["events"]] == [910, 1070]
    assert (g["frames"][0]["t"], g["frames"][-1]["t"]) == (910, 1070)


def test_demo_team_has_totals_but_no_match_list_or_other_evidence(demo):
    t = json.loads((demo / "teams" / f"{TEAM}.json").read_text())
    trade, secure = t["periods"]["recent"]["findings"]
    assert t["matches"] == [] and t["periods"]["all"]["profile"]["baron"] == {"killsFor": 1, "windows": [], "windowTotal": 2}
    assert trade["evidence"] == trade["highlight"] == [f"{GAME}:1"] and trade["evidenceTotal"] == 2
    assert secure["evidence"] == [] and secure["evidenceTotal"] == 1
    assert t["periods"]["all"]["findings"][0]["evidence"] == []
    index = json.loads((demo / "index.json").read_text())
    assert index["skipped"] == [{"reason": "incomplete roster"}] and index["demo"] == {"games": 1}


def test_checker_passes_the_demo_and_catches_leaks(demo):
    site = demo.parent
    assert check_demo.problems(site) == []
    path = demo / "games" / f"{GAME}.json"
    good = path.read_text()
    path.write_text(json.dumps({**json.loads(good), "frames": [{"t": 5}]}))
    assert "outside its excerpt" in check_demo.problems(site)[0]
    full = json.loads(good)
    del full["excerpt"]
    path.write_text(json.dumps(full))
    assert "not a short excerpt" in check_demo.problems(site)[0]
    path.write_text(good)
    (site / "events_1_grid.jsonl.zst").write_text("someone@example.com /Users/someone/")
    assert len(check_demo.problems(site)) == 3
