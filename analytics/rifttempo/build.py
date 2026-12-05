"""Build RiftTempo's local dataset from a local clone of the GRID starter repo.

Usage:
    STL_DATA_DIR=../stl-hackathon-2026-grid-starter python -m rifttempo.build

Writes JSON to frontend/public/data/ (git-ignored: it contains derived event
data, which the data licence forbids committing or redistributing).
"""
from __future__ import annotations

import argparse
import csv
import json
import os
import time
from collections import defaultdict
from pathlib import Path

from .ingest import Game, load_index, load_rosters, parse_series
from .patterns import (draft_summary, findings, league_baseline, objective_profile,
                       phase_tempo, player_involvement)
from .windows import build_windows

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_EVENTS = ("LCS", "LTA North", "LTA Cross")
MIN_TEAM_GAMES = 5
SNAPSHOT_STEP = 3  # seconds between stored replay frames


def game_record(g: Game, series_row: dict, windows: list[dict]) -> dict:
    frames, last = [], -999
    for s in g.snapshots:
        if s.t - last >= SNAPSHOT_STEP:
            frames.append({"t": s.t, "p": {pid: [round(x), round(y)] for pid, (x, y) in s.pos.items()},
                           "d": sorted(s.dead), "n": s.net})
            last = s.t
    return {
        "gameId": g.game_id, "seriesId": g.series_id, "number": g.number,
        "event": series_row["event"], "stage": series_row["stage"], "date": series_row["scheduled_start"],
        "teams": g.teams, "players": g.players, "rosterSource": g.roster_source, "winner": g.winner, "duration": g.duration,
        "draft": g.draft, "events": g.events, "windows": windows, "frames": frames,
    }


def build(data_dir: Path, out_dir: Path, events: tuple[str, ...] = DEFAULT_EVENTS, limit: int | None = None) -> dict:
    started = time.perf_counter()
    valid = {(r["series_id"], r["game_id"]): r["session_valid"] == "True"
             for r in csv.DictReader(open(data_dir / "meta" / "games.csv", encoding="utf-8"))
             if r["title"] == "lol"}
    team_names = {r["team_id"]: r["name"].strip()
                  for r in csv.DictReader(open(data_dir / "meta" / "teams.csv", encoding="utf-8"))
                  if r["title"] == "lol"}
    rows = load_index(data_dir, events)[:limit]
    rosters = load_rosters(data_dir)
    games: list[dict] = []
    skipped: list[dict] = []
    for row in rows:
        try:
            parsed = parse_series(data_dir / row["file"], row["series_id"], rosters)
        except Exception as exc:  # keep going; report it
            skipped.append({"series": row["series_id"], "reason": f"parse error: {exc}"})
            continue
        for g in parsed:
            reason = None
            if len(g.teams) != 2 or len(g.players) < 10:
                reason = "incomplete roster"
            elif not g.winner:
                reason = "no recorded winner"
            elif not valid.get((g.series_id, g.game_id), False):
                reason = "GRID marked session invalid"
            elif len(g.snapshots) < 50:
                reason = "too few position snapshots"
            if reason:
                skipped.append({"series": g.series_id, "game": g.game_id, "reason": reason})
                continue
            games.append(game_record(g, row, build_windows(g)))

    all_windows = [w for g in games for w in g["windows"]]
    by_team: dict[str, list[dict]] = defaultdict(list)
    for g in games:
        for tid in g["teams"]:
            by_team[tid].append(g)
    profiles = {tid: objective_profile([w for g in tg for w in g["windows"]], tid)
                for tid, tg in by_team.items() if len(tg) >= MIN_TEAM_GAMES}
    league = league_baseline(all_windows, profiles)

    (out_dir / "games").mkdir(parents=True, exist_ok=True)
    (out_dir / "teams").mkdir(parents=True, exist_ok=True)
    for g in games:
        (out_dir / "games" / f"{g['gameId']}.json").write_text(json.dumps(g, separators=(",", ":")))

    team_index = []
    for tid, tg in by_team.items():
        if len(tg) < MIN_TEAM_GAMES:
            continue
        name = team_names.get(tid) or tg[-1]["teams"][tid]["name"]
        windows = [w for g in tg for w in g["windows"]]
        players = {pid: p for g in tg for pid, p in g["players"].items() if p["team"] == tid}
        profile = profiles[tid]
        inv = player_involvement(windows, tid, players)
        wins = sum(g["winner"] == tid for g in tg)
        team = {
            "teamId": tid, "name": name, "games": len(tg), "wins": wins,
            "profile": profile, "involvement": inv, "tempo": phase_tempo(tg, tid),
            "draft": draft_summary(tg, tid), "findings": findings(tid, name, profile, league, inv),
            "matches": [{"gameId": g["gameId"], "seriesId": g["seriesId"], "number": g["number"],
                         "date": g["date"], "event": g["event"], "stage": g["stage"],
                         "opponent": next(o for o in g["teams"] if o != tid),
                         "opponentName": team_names.get(next(o for o in g["teams"] if o != tid))
                         or g["teams"][next(o for o in g["teams"] if o != tid)]["name"],
                         "side": g["teams"][tid]["side"], "won": g["winner"] == tid,
                         "duration": g["duration"], "windows": len(g["windows"])}
                        for g in sorted(tg, key=lambda x: (x["date"], x["number"]), reverse=True)],
        }
        (out_dir / "teams" / f"{tid}.json").write_text(json.dumps(team, separators=(",", ":")))
        team_index.append({"teamId": tid, "name": name, "games": len(tg), "wins": wins,
                           "lastPlayed": max(g["date"] for g in tg)})

    league_tempo = {}
    for name in ("early", "mid", "late"):
        vals = [phase_tempo(by_team[t], t)[name] for t in by_team if len(by_team[t]) >= MIN_TEAM_GAMES]
        league_tempo[name] = {k: (sum(v[k] for v in vals if v[k] is not None) / len(vals)) if vals else None
                              for k in ("killsPerGame", "structuresPerGame", "objectivesPerGame")}
    index = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "source": "GRID series event feeds (Sky's The Limit 2026 starter), processed locally",
        "events": list(events),
        "seriesProcessed": len(rows), "gamesIncluded": len(games), "skipped": skipped,
        "windows": len(all_windows), "league": league, "leagueTempo": league_tempo,
        "teams": sorted(team_index, key=lambda t: (-t["games"], t["name"])),
        "buildSeconds": round(time.perf_counter() - started, 2),
    }
    (out_dir / "index.json").write_text(json.dumps(index, indent=1))
    return index


def main() -> None:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--data-dir", default=os.environ.get("STL_DATA_DIR", str(ROOT.parent / "stl-hackathon-2026-grid-starter")))
    ap.add_argument("--out", default=str(ROOT / "frontend" / "public" / "data"))
    ap.add_argument("--events", nargs="*", default=list(DEFAULT_EVENTS))
    ap.add_argument("--limit", type=int)
    a = ap.parse_args()
    idx = build(Path(a.data_dir), Path(a.out), tuple(a.events), a.limit)
    print(f"series={idx['seriesProcessed']} games={idx['gamesIncluded']} skipped={len(idx['skipped'])} "
          f"windows={idx['windows']} teams={len(idx['teams'])} in {idx['buildSeconds']}s")


if __name__ == "__main__":
    main()
