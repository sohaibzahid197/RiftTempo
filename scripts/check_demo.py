"""Check the hosted demo before it is published. Exits with an error if anything unexpected is in it.

Usage (after `npm run demo`):  python3 scripts/check_demo.py [folder]
"""
from __future__ import annotations

import getpass
import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MAX_TOTAL_KB, MAX_GAMES, MAX_EXCERPT_SECONDS = 1500, 5, 180
ALLOWED = re.compile(r"index\.html|favicon\.svg|\.nojekyll|assets/index-[\w-]+\.(js|css)|data/index\.json|data/(teams/\d+|games/[0-9a-f-]{36})\.json")
PRIVATE = {
    "email address": re.compile(r"[\w.+-]+@[\w-]+\.(com|net|org|io|pk)\b", re.I),
    "computer path": re.compile(r"/Users/|/home/|/private/|[A-Z]:\\\\Users", re.I),
    "key or token": re.compile(r"(sk-[\w-]{20,}|ghp_\w{20,}|AIza[\w-]{30,}|AKIA[A-Z0-9]{16}|BEGIN [A-Z ]*PRIVATE KEY|api[_-]?key[\"']?\s*[:=]\s*[\"'][\w-]{12,})", re.I),
    "local user name": re.compile(re.escape(getpass.getuser()), re.I),
}


def problems(folder: Path) -> list[str]:
    found = []
    files = [f for f in folder.rglob("*") if f.is_file()]
    for f in files:
        name = f.relative_to(folder).as_posix()
        if not ALLOWED.fullmatch(name):
            found.append(f"unexpected file: {name}")
        text = f.read_text(encoding="utf-8", errors="replace")
        found += [f"{label} in {name}: {m.group()[:60]}" for label, rx in PRIVATE.items() if (m := rx.search(text))]
    size = sum(f.stat().st_size for f in files) / 1024
    if size > MAX_TOTAL_KB:
        found.append(f"too large: {size:.0f} KB")

    index = json.loads((folder / "data" / "index.json").read_text())
    if any(set(s) != {"reason"} for s in index["skipped"]):
        found.append("index.json names skipped games")
    games = sorted((folder / "data" / "games").glob("*.json"))
    if len(games) > MAX_GAMES:
        found.append(f"{len(games)} match excerpts, limit {MAX_GAMES}")
    ids = set()
    for f in games:
        g = json.loads(f.read_text())
        span = g.get("excerpt")
        if not span or span["to"] - span["from"] > MAX_EXCERPT_SECONDS:
            found.append(f"{f.name} is not a short excerpt")
            continue
        times = [x["t"] for x in g["events"] + g["frames"]]
        if times and (min(times) < span["from"] or max(times) > span["to"]):
            found.append(f"{f.name} holds data outside its excerpt")
        ids |= {w["id"] for w in g["windows"]}
    for f in (folder / "data" / "teams").glob("*.json"):
        t = json.loads(f.read_text())
        if t["matches"]:
            found.append(f"{f.name} holds a match list")
        for r in t["periods"].values():
            if any(p["windows"] for p in r["profile"].values()):
                found.append(f"{f.name} holds window ids")
            if any(i not in ids for x in r["findings"] for i in x["evidence"] + x["highlight"]):
                found.append(f"{f.name} points to a match that is not in the demo")
    return found


if __name__ == "__main__":
    target = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "frontend" / "demo-dist"
    issues = problems(target)
    print("\n".join(issues) or f"PASS: {sum(f.is_file() for f in target.rglob('*'))} files, nothing unexpected")
    sys.exit(bool(issues))
