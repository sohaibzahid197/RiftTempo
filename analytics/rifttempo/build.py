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
from .patterns import (PHASES, cross_map, draft_summary, findings, league_baseline, objective_profile,
                       phase_tempo, player_involvement)
from .windows import build_windows

ROOT = Path(__file__).resolve().parents[2]
DEFAULT_EVENTS = ("LCS", "LTA North", "LTA Cross")
MIN_TEAM_GAMES = 5
SNAPSHOT_STEP = 3  # seconds between stored replay frames


def game_record(g: Game, series_row: dict, windows: list[dict]) -> dict:
    # Always keep the exact snapshots the window tables use, so map and table agree.
    needed = {w["t"] + int(off) - st["staleness"] for w in windows for off, st in w["state"].items() if st}
    frames, last = [], -999
    for s in g.snapshots:
        if s.t - last >= SNAPSHOT_STEP or s.t in needed:
            frames.append({"t": s.t, "p": {pid: [round(x), round(y)] for pid, (x, y) in s.pos.items()},
                           "d": sorted(s.dead), "n": s.net})
            last = s.t
    return {
        "gameId": g.game_id, "seriesId": g.series_id, "number": g.number,
        "event": series_row["event"], "stage": series_row["stage"], "date": series_row["scheduled_start"],
        "teams": g.teams, "players": g.players, "rosterSource": g.roster_source, "winner": g.winner, "duration": g.duration,
        "draft": g.draft, "events": g.events, "windows": windows, "frames": frames,
    }


def period_report(games: list[dict], team_names: dict[str, str]) -> tuple[dict, dict, dict[str, dict]]:
    """League context, league tempo and one report per team for a set of games."""
    windows = [w for g in games for w in g["windows"]]
    winners = {g["gameId"]: g["winner"] for g in games}
    by_team: dict[str, list[dict]] = defaultdict(list)
    for g in sorted(games, key=lambda x: (x["date"], x["number"])):
        for tid in g["teams"]:
            by_team[tid].append(g)
    by_team = {t: tg for t, tg in by_team.items() if len(tg) >= MIN_TEAM_GAMES}
    team_ws = {t: [w for g in tg for w in g["windows"]] for t, tg in by_team.items()}
    profiles = {t: objective_profile(ws, t) for t, ws in team_ws.items()}
    league = league_baseline(windows, profiles, winners)
    tempos = {t: phase_tempo(tg, t) for t, tg in by_team.items()}
    league_tempo = {}
    for name, _, _ in PHASES:
        league_tempo[name] = {}
        for k in ("killsPerGame", "structuresPerGame", "objectivesPerGame"):
            vals = [t[name][k] for t in tempos.values() if t[name][k] is not None]
            league_tempo[name][k] = sum(vals) / len(vals) if vals else None
    reports = {}
    for tid, tg in by_team.items():
        name = team_names.get(tid) or tg[-1]["teams"][tid]["name"]
        players = {pid: p for g in tg for pid, p in g["players"].items() if p["team"] == tid}
        played = {g["gameId"]: {pid for pid, p in g["players"].items() if p["team"] == tid} for g in tg}
        inv = player_involvement(team_ws[tid], tid, players, played, tg[-1]["gameId"])
        cross = cross_map(team_ws[tid], tid, winners)
        reports[tid] = {
            "games": len(tg), "wins": sum(g["winner"] == tid for g in tg),
            "profile": {fam: {k: v for k, v in p.items() if k != "ids"} for fam, p in profiles[tid].items()},
            "involvement": [{k: v for k, v in r.items() if k not in ("hit", "sample")} for r in inv],
            "tempo": tempos[tid], "draft": draft_summary(tg, tid, games),
            "findings": findings(tid, name, profiles[tid], league, inv, cross),
        }
    return league, league_tempo, reports


def build(data_dir: Path, out_dir: Path, events: tuple[str, ...] = DEFAULT_EVENTS, limit: int | None = None) -> dict:
    started = time.perf_counter()
    meta = {(r["series_id"], r["game_id"]): r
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
            official = meta.get((g.series_id, g.game_id), {})
            if len(g.teams) != 2 or len(g.players) < 10:
                reason = "incomplete roster"
            elif not g.winner:
                reason = "no recorded winner"
            elif official.get("session_valid") != "True":
                reason = "GRID marked session invalid"
            elif len(g.snapshots) < 50:
                reason = "too few position snapshots"
            if reason:
                skipped.append({"series": g.series_id, "game": g.game_id, "reason": reason})
                continue
            g.number = int(official["game_number"])  # feed order also counts draft-only placeholders
            games.append(game_record(g, row, build_windows(g)))

    if not games:
        raise SystemExit(f"No usable games found for {', '.join(events)}. Nothing was written.")
    latest_year = max(g["date"] for g in games)[:4]
    periods = {"all": ("All games", games),
               "recent": (f"{latest_year} only", [g for g in games if g["date"].startswith(latest_year)])}
    reports = {key: period_report(sel, team_names) for key, (_, sel) in periods.items()}

    for sub in ("games", "teams"):
        (out_dir / sub).mkdir(parents=True, exist_ok=True)
        for old in (out_dir / sub).glob("*.json"):  # derived output only; never leave stale games behind
            old.unlink()
    for g in games:
        (out_dir / "games" / f"{g['gameId']}.json").write_text(json.dumps(g, separators=(",", ":")))

    team_index = []
    for tid, report in reports["all"][2].items():
        tg = sorted((g for g in games if tid in g["teams"]), key=lambda x: (x["date"], x["number"]), reverse=True)
        name = team_names.get(tid) or tg[0]["teams"][tid]["name"]
        matches = []
        for g in tg:
            opp = next(o for o in g["teams"] if o != tid)
            matches.append({"gameId": g["gameId"], "seriesId": g["seriesId"], "number": g["number"],
                            "date": g["date"], "event": g["event"], "stage": g["stage"], "opponent": opp,
                            "opponentName": team_names.get(opp) or g["teams"][opp]["name"],
                            "side": g["teams"][tid]["side"], "won": g["winner"] == tid,
                            "duration": g["duration"], "windows": len(g["windows"])})
        team = {"teamId": tid, "name": name, "matches": matches,
                "periods": {key: r[2][tid] for key, r in reports.items() if tid in r[2]}}
        (out_dir / "teams" / f"{tid}.json").write_text(json.dumps(team, separators=(",", ":")))
        team_index.append({"teamId": tid, "name": name, "games": report["games"], "wins": report["wins"],
                           "lastPlayed": tg[0]["date"]})

    index = {
        "generatedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
        "source": "GRID series event feeds (Sky's The Limit 2026 starter), processed locally",
        "events": list(events),
        "seriesProcessed": len(rows), "gamesIncluded": len(games), "skipped": skipped,
        "windows": sum(len(g["windows"]) for g in games),
        "periods": {key: {"label": label, "games": len(sel), "league": reports[key][0], "leagueTempo": reports[key][1]}
                    for key, (label, sel) in periods.items()},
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
    data = Path(a.data_dir)
    if not (data / "meta" / "games.csv").exists() or not (data / "lol" / "series.csv").exists():
        ap.exit(1, f"GRID data not found at {data}. See README, Data setup, or set STL_DATA_DIR.\n")
    if not load_index(data, a.events):
        ap.exit(1, f"No match files for {', '.join(a.events)} in {data / 'lol'}. "
                   "Run the sparse-checkout step in README, Data setup.\n")
    idx = build(Path(a.data_dir), Path(a.out), tuple(a.events), a.limit)
    print(f"series={idx['seriesProcessed']} games={idx['gamesIncluded']} skipped={len(idx['skipped'])} "
          f"windows={idx['windows']} teams={len(idx['teams'])} in {idx['buildSeconds']}s")


if __name__ == "__main__":
    main()
