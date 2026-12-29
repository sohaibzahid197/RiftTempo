"""Make the small public dataset for the hosted demo.

Usage (after `npm run data`):  python3 scripts/build_demo.py

Reads the local build in frontend/public/data and writes frontend/demo-public/data:
- index.json   league and team totals, without series or game ids of skipped games
- teams/*.json statistics and draft counts only; no match list, and evidence ids only for the one finding with excerpts
- games/*.json short excerpts around the focus team's Baron-for-dragon trades (see EXCERPT_FINDING)
Nothing is copied unless it is named here, so a new field stays private until someone adds it.
Every raw GRID file and every full game stays on this machine.
"""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SRC = ROOT / "frontend" / "public" / "data"
OUT = ROOT / "frontend" / "demo-public" / "data"
FOCUS_TEAM = "47351"  # Cloud9 Kia
PERIOD = "recent"
EXCERPT_FINDING = f"{FOCUS_TEAM}:baronTrade"
MAX_EXCERPTS = 5
TRADE_SECONDS = 60
BEFORE, AFTER = 90, 30  # the app's own window: 90 s before a take to 30 s after

INDEX_KEYS = ("generatedAt", "source", "events", "seriesProcessed", "gamesIncluded", "windows", "periods", "teams", "buildSeconds")
REPORT_KEYS = ("games", "wins", "involvement", "tempo", "draft")
PROFILE_KEYS = ("secured", "setupEdge", "secureWithEdge", "secureWithoutEdge", "securedWhileBehind", "medianNearOwn",
                "medianNearOpp", "medianFirstTake", "medianGoldDiff", "killsFor", "killsAgainst")
FINDING_KEYS = ("id", "kind", "family", "title", "detail", "stat", "compare", "highlightLabel", "league", "standsOut")
GAME_KEYS = ("gameId", "seriesId", "number", "event", "stage", "date", "teams", "players", "rosterSource", "winner", "duration")


def pick(source: dict, keys: tuple[str, ...]) -> dict:
    return {k: source[k] for k in keys if k in source}


def excerpt(game: dict, index: int) -> tuple[dict, dict[str, str]]:
    """The Baron window plus dragons within 60 s of it. Returns the trimmed game and old id -> new id."""
    baron = game["windows"][index]
    keep = [(i, w) for i, w in enumerate(game["windows"])
            if i == index or (w["family"] in ("dragon", "elder") and abs(w["t"] - baron["t"]) <= TRADE_SECONDS)]
    start = min(w["t"] for _, w in keep) - BEFORE
    end = max(w["tEnd"] for _, w in keep) + AFTER
    ids, windows = {}, []
    for new, (old, w) in enumerate(keep):
        ids[f"{game['gameId']}:{old}"] = f"{game['gameId']}:{new}"
        windows.append({**w, "id": f"{game['gameId']}:{new}"})
    return {**pick(game, GAME_KEYS), "draft": [], "windows": windows,
            "events": [e for e in game["events"] if start <= e["t"] <= end],
            "frames": [f for f in game["frames"] if start <= f["t"] <= end],
            "excerpt": {"from": start, "to": end}}, ids


def public_team(team: dict, ids: dict[str, str]) -> dict:
    periods = {}
    for key, r in team["periods"].items():
        findings = []
        for f in r["findings"]:
            # Only the finding the excerpts were chosen for: five lost games would be a skewed sample for any other.
            shown = f["highlight"] if key == PERIOD and f["id"] == EXCERPT_FINDING else []
            evidence = [ids[i] for i in shown if i in ids]
            findings.append({**pick(f, FINDING_KEYS), "evidenceTotal": len(f["evidence"]),
                             "evidence": evidence, "highlight": evidence})
        periods[key] = {**pick(r, REPORT_KEYS), "findings": findings,
                        "profile": {fam: {**pick(p, PROFILE_KEYS), "windows": [], "windowTotal": len(p["windows"])}
                                    for fam, p in r["profile"].items()}}
    return {"teamId": team["teamId"], "name": team["name"], "matches": [], "periods": periods}


def build(src: Path = SRC, out: Path = OUT) -> list[Path]:
    focus = json.loads((src / "teams" / f"{FOCUS_TEAM}.json").read_text())
    trade = next(f for f in focus["periods"][PERIOD]["findings"] if f["id"] == EXCERPT_FINDING)
    games, ids = {}, {}
    for window_id in trade["highlight"][:MAX_EXCERPTS]:
        game_id, index = window_id.rsplit(":", 1)
        if game_id in games:
            continue
        game = json.loads((src / "games" / f"{game_id}.json").read_text())
        games[game_id], new_ids = excerpt(game, int(index))
        ids.update(new_ids)

    if out.exists():
        shutil.rmtree(out)  # only this script writes here
    (out / "teams").mkdir(parents=True)
    (out / "games").mkdir()
    index = json.loads((src / "index.json").read_text())
    public_index = {**pick(index, INDEX_KEYS), "skipped": [{"reason": s["reason"]} for s in index["skipped"]],
                    "demo": {"games": len(games)}}

    def write(path: Path, data: dict) -> None:
        path.write_text(json.dumps(data, separators=(",", ":")))
    write(out / "index.json", public_index)
    for team in index["teams"]:
        data = json.loads((src / "teams" / f"{team['teamId']}.json").read_text())
        write(out / "teams" / f"{team['teamId']}.json", public_team(data, ids))
    for game_id, game in games.items():
        write(out / "games" / f"{game_id}.json", game)
    shutil.copy(ROOT / "frontend" / "public" / "favicon.svg", out.parent / "favicon.svg")
    return sorted(out.rglob("*.json"))


if __name__ == "__main__":
    if not (SRC / "index.json").exists():
        sys.exit("Build the local data first: cd frontend && npm run data")
    files = build()
    for f in files:
        print(f"{f.stat().st_size / 1024:8.1f} KB  {f.relative_to(OUT.parent)}")
    print(f"{len(files)} files, {sum(f.stat().st_size for f in files) / 1024:.0f} KB")
