"""Cross-check the built dataset against GRID's official meta tables.

Prints aggregate checks only (no event-level data), so the output is safe to
paste into docs/data/DATA_VALIDATION_REPORT.md.

    python3 scripts/validate_data.py
"""
from __future__ import annotations

import csv
import json
import os
import statistics
import sys
from collections import Counter
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
DATA = Path(os.environ.get("STL_DATA_DIR", ROOT.parent / "stl-hackathon-2026-grid-starter"))
OUT = ROOT / "frontend" / "public" / "data"


def main() -> int:
    idx = json.loads((OUT / "index.json").read_text())
    meta = {r["game_id"]: r for r in csv.DictReader(open(DATA / "meta" / "games.csv", encoding="utf-8")) if r["title"] == "lol"}
    checks: dict[str, list] = {k: [] for k in ("in_meta", "winner", "kills", "order", "dupes", "teams")}
    stale, near_taker_t0, near_taker_m30, windows = [], [], [], 0
    fam = Counter()
    for f in sorted((OUT / "games").glob("*.json")):
        g = json.loads(f.read_text())
        m = meta.get(g["gameId"])
        checks["in_meta"].append(m is not None)
        if not m:
            continue
        checks["winner"].append(m["winner_team_id"] == g["winner"])
        scores = {m["team1_id"]: int(m["team1_score"]), m["team2_id"]: int(m["team2_score"])}
        kills = Counter(e["team"] for e in g["events"] if e["kind"] == "kill")
        checks["kills"].append(all(kills.get(t, 0) == s for t, s in scores.items()))
        checks["teams"].append(set(scores) == set(g["teams"]))
        ts = [e["t"] for e in g["events"]]
        checks["order"].append(all(a <= b for a, b in zip(ts, ts[1:])))
        ids = [e["ref"]["eventId"] for e in g["events"]]
        checks["dupes"].append(len(ids) == len(set(ids)))
        for w in g["windows"]:
            windows += 1
            fam[w["family"]] += 1
            for off, st in w["state"].items():
                if st:
                    stale.append(st["staleness"])
            if w["securedBy"] and w["state"].get("0"):
                near_taker_t0.append(w["state"]["0"]["teams"][w["securedBy"]]["near"])
            if w["securedBy"] and w["state"].get("-30"):
                near_taker_m30.append(w["state"]["-30"]["teams"][w["securedBy"]]["near"])
    unavailable = sum(1 for f in (OUT / "games").glob("*.json") for w in json.loads(f.read_text())["windows"]
                      for st in w["state"].values() if st is None)

    def line(name, xs):
        ok = sum(xs)
        print(f"- {name}: {ok}/{len(xs)} {'PASS' if ok == len(xs) else 'CHECK'}")
        return ok == len(xs)

    print(f"Games in build: {idx['gamesIncluded']} · windows: {windows} · skipped: {len(idx['skipped'])}")
    results = [
        line("game present in GRID meta/games.csv", checks["in_meta"]),
        line("winner equals meta winner_team_id", checks["winner"]),
        line("kills per team equal meta final score", checks["kills"]),
        line("team ids equal meta team ids", checks["teams"]),
        line("events in non-decreasing clock order", checks["order"]),
        line("no duplicate GRID event ids", checks["dupes"]),
    ]
    print(f"- windows by type: {dict(fam)}")
    print(f"- snapshot staleness (s): median {statistics.median(stale)}, p95 {sorted(stale)[int(len(stale) * .95)]}, max {max(stale)}")
    print(f"- moments marked unavailable (>10 s stale): {unavailable} of {windows * 4}")
    print(f"- taking team: >=1 player near at take {sum(n >= 1 for n in near_taker_t0)}/{len(near_taker_t0)}; "
          f"median near at take {statistics.median(near_taker_t0)}, at t-30 {statistics.median(near_taker_m30)}")
    return 0 if all(results) else 1


if __name__ == "__main__":
    sys.exit(main())
