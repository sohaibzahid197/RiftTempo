"""Team-level macro profiles and evidence-linked findings.

Every finding carries:
- ``kind``: "observed" (a count of recorded events), "calculated" (a metric
  derived by a documented formula) or "association" (two measures that move
  together; never presented as cause and effect).
- ``evidence``: the objective-window ids that make up the numerator and
  denominator, so the UI can open each one.
- the sample size and a reliability label. Findings with fewer than
  MIN_SAMPLE windows are not generated at all.
"""
from __future__ import annotations

from collections import Counter, defaultdict

from .stats import med, rate, reliability
from .windows import gold_diff, setup_edge

MIN_SAMPLE = 5
FAMILY_LABEL = {"dragon": "dragon", "grubs": "Void Grub", "herald": "Rift Herald",
                "baron": "Baron", "atakhan": "Atakhan", "elder": "Elder Dragon"}
PHASES = (("early", 0, 840), ("mid", 840, 1500), ("late", 1500, 10_000))


def pct(x: float | None) -> str:
    return "–" if x is None else f"{round(x * 100)}%"


def team_windows(windows: list[dict], team: str) -> list[dict]:
    return [w for w in windows if team in w["takes"]]


def objective_profile(windows: list[dict], team: str, league: dict | None = None) -> dict:
    by_family: dict[str, dict] = {}
    for fam in FAMILY_LABEL:
        ws = [w for w in team_windows(windows, team) if w["family"] == fam]
        if not ws:
            continue
        secured = [w for w in ws if w["securedBy"] == team]
        known = [w for w in ws if setup_edge(w, team) is not None]
        edge_pos = [w for w in known if setup_edge(w, team) > 0]
        edge_non = [w for w in known if setup_edge(w, team) <= 0]
        behind = [w for w in ws if (gold_diff(w, team) or 0) < -1000 and gold_diff(w, team) is not None]
        by_family[fam] = {
            "windows": [w["id"] for w in ws],
            "secured": rate(len(secured), len(ws)),
            "securedIds": [w["id"] for w in secured],
            "setupEdge": rate(len(edge_pos), len(known)),
            "setupEdgeIds": [w["id"] for w in edge_pos],
            "secureWithEdge": rate(sum(w["securedBy"] == team for w in edge_pos), len(edge_pos)),
            "secureWithoutEdge": rate(sum(w["securedBy"] == team for w in edge_non), len(edge_non)),
            "securedWhileBehind": rate(sum(w["securedBy"] == team for w in behind), len(behind)),
            "behindIds": [w["id"] for w in behind],
            "medianNearOwn": med([w["state"]["-30"]["teams"][team]["near"] for w in known]),
            "medianNearOpp": med([w["state"]["-30"]["teams"][_other(w, team)]["near"] for w in known]),
            "medianFirstTake": med([w["t"] for w in ws if w["family"] == fam and _is_first(w, windows)]),
            "medianGoldDiff": med([gold_diff(w, team) for w in ws]),
            "killsFor": sum(w["kills"][team] for w in ws),
            "killsAgainst": sum(w["kills"][_other(w, team)] for w in ws),
        }
    return by_family


def _other(w: dict, team: str) -> str:
    return next(t for t in w["takes"] if t != team)


def _is_first(w: dict, windows: list[dict]) -> bool:
    same = [x for x in windows if x["gameId"] == w["gameId"] and x["family"] == w["family"]]
    return min(same, key=lambda x: x["t"])["id"] == w["id"]


def player_involvement(windows: list[dict], team: str, players: dict[str, dict]) -> list[dict]:
    """How often each player was near the objective at t0 in the team's secured windows."""
    secured = [w for w in team_windows(windows, team) if w["securedBy"] == team and w["state"].get("0")]
    counts: Counter[str] = Counter()
    ids: dict[str, list[str]] = defaultdict(list)
    for w in secured:
        for pid in w["state"]["0"]["teams"][team]["nearPlayers"]:
            counts[pid] += 1
            ids[pid].append(w["id"])
    out = []
    for pid, c in counts.most_common():
        p = players.get(pid, {})
        out.append({"player": pid, "name": p.get("name", pid), **rate(c, len(secured)), "windows": ids[pid]})
    return out


def phase_tempo(games: list[dict], team: str) -> dict:
    """Kills, structures and epic objectives per game in each phase."""
    res = {}
    for name, lo, hi in PHASES:
        k = s = o = 0
        played = 0
        for g in games:
            if g["duration"] <= lo:
                continue
            played += 1
            for e in g["events"]:
                if not (lo <= e["t"] < hi) or e.get("team") != team:
                    continue
                k += e["kind"] == "kill"
                s += e["kind"] in ("tower", "inhibitor")
                o += e["kind"] == "objective"
        res[name] = {"games": played,
                     "killsPerGame": k / played if played else None,
                     "structuresPerGame": s / played if played else None,
                     "objectivesPerGame": o / played if played else None}
    return res


def findings(team: str, team_name: str, profile: dict, league: dict, involvement: list[dict]) -> list[dict]:
    out = []
    for fam, p in profile.items():
        label = FAMILY_LABEL[fam]
        base = league.get(fam, {})
        sec = p["secured"]
        if sec["n"] >= MIN_SAMPLE:
            rng = base.get("teamSecureRange")
            league_txt = (f" Across {base['teamsCompared']} teams with 10+ windows, rates range "
                          f"{pct(rng[0])}–{pct(rng[1])}." if rng else "")
            out.append({
                "id": f"{team}:{fam}:secure",
                "kind": "calculated",
                "family": fam,
                "title": f"Secures {pct(sec['rate'])} of {label} windows",
                "detail": f"{team_name} took {sec['k']} of {sec['n']} {label} windows "
                          f"(95% CI {pct(sec['ci'][0])}–{pct(sec['ci'][1])}).{league_txt}",
                "stat": sec, "evidence": p["windows"], "highlight": p["securedIds"],
            })
        edge = p["setupEdge"]
        if edge["n"] >= MIN_SAMPLE:
            out.append({
                "id": f"{team}:{fam}:edge",
                "kind": "observed",
                "family": fam,
                "title": f"Outnumbers the opponent near the {label} pit 30s before in {pct(edge['rate'])} of windows",
                "detail": f"In {edge['k']} of {edge['n']} {label} windows with a usable position snapshot, "
                          f"more {team_name} players were alive within 2,500 units of the take location at t−30s "
                          f"(median {p['medianNearOwn']} vs {p['medianNearOpp']}).",
                "stat": edge, "evidence": p["windows"], "highlight": p["setupEdgeIds"],
            })
        a, b = p["secureWithEdge"], p["secureWithoutEdge"]
        if a["n"] >= MIN_SAMPLE and b["n"] >= MIN_SAMPLE:
            out.append({
                "id": f"{team}:{fam}:assoc",
                "kind": "association",
                "family": fam,
                "title": f"{label} take rate: {pct(a['rate'])} with a numbers edge vs {pct(b['rate'])} without",
                "detail": f"Association only, not cause and effect: {a['k']}/{a['n']} taken when {team_name} "
                          f"had more players nearby at t−30s, {b['k']}/{b['n']} otherwise. Gold state, "
                          f"timers and draft are not controlled for.",
                "stat": a, "compare": b, "evidence": p["windows"], "highlight": p["setupEdgeIds"],
            })
        bh = p["securedWhileBehind"]
        if bh["n"] >= MIN_SAMPLE:
            out.append({
                "id": f"{team}:{fam}:behind",
                "kind": "calculated",
                "family": fam,
                "title": f"Takes {pct(bh['rate'])} of {label} windows when >1k gold behind",
                "detail": f"{bh['k']} of {bh['n']} {label} windows where {team_name} trailed by more than "
                          f"1,000 team net worth 60s before the take.",
                "stat": bh, "evidence": p["behindIds"],
            })
    if involvement:
        top = involvement[0]
        if top["n"] >= MIN_SAMPLE:
            out.append({
                "id": f"{team}:involvement",
                "kind": "observed",
                "family": None,
                "title": f"{top['name']} is at the pit for {pct(top['rate'])} of secured objectives",
                "detail": f"{top['name']} was alive within 2,500 units of the take location in {top['k']} of "
                          f"{top['n']} objective windows {team_name} secured.",
                "stat": {k: top[k] for k in ('k', 'n', 'rate', 'ci', 'reliability')},
                "evidence": top["windows"],
            })
    return out


def league_baseline(all_windows: list[dict], profiles: dict[str, dict] | None = None) -> dict:
    """Corpus-level context. A pooled secure rate is always ~50% (every window has two
    sides), so the useful comparison is the spread of per-team rates, plus pooled
    setup-edge figures that do not have that symmetry."""
    out = {}
    for fam in FAMILY_LABEL:
        ws = [w for w in all_windows if w["family"] == fam]
        if not ws:
            continue
        known = [(w, t) for w in ws for t in w["takes"] if setup_edge(w, t) is not None]
        edge = [(w, t) for w, t in known if setup_edge(w, t) > 0]
        entry = {"windows": len(ws),
                 "medianFirstTake": med([w["t"] for w in ws if _is_first(w, all_windows)]),
                 "secureWithEdge": rate(sum(w["securedBy"] == t for w, t in edge), len(edge)),
                 "contestedShare": rate(sum(1 for w in ws if w["state"].get("0") and
                                            all(v["near"] >= 2 for v in w["state"]["0"]["teams"].values())),
                                        sum(1 for w in ws if w["state"].get("0")))}
        if profiles:
            rates = [p[fam]["secured"]["rate"] for p in profiles.values()
                     if fam in p and p[fam]["secured"]["n"] >= 10]
            if rates:
                entry["teamSecureRange"] = [min(rates), max(rates)]
                entry["teamsCompared"] = len(rates)
        out[fam] = entry
    return out


def draft_summary(games: list[dict], team: str) -> dict:
    picks, bans_by, bans_vs = Counter(), Counter(), Counter()
    for g in games:
        for d in g["draft"]:
            if d["team"] == team:
                (picks if d["action"] == "pick" else bans_by)[d["champion"]] += 1
            elif d["action"] == "ban":
                bans_vs[d["champion"]] += 1
    n = len(games)
    fmt = lambda c: [{"champion": k, "count": v, "games": n} for k, v in c.most_common(10)]
    return {"games": n, "picks": fmt(picks), "bans": fmt(bans_by), "bannedAgainst": fmt(bans_vs),
            "reliability": reliability(n)}
