"""Team-level macro profiles and evidence-linked findings.

Every finding carries:
- ``kind``: "observed" (a count of recorded events), "calculated" (a metric
  derived by a documented formula) or "association" (two measures that move
  together; never presented as cause and effect).
- ``evidence``: exactly the objective windows in the sample, and ``highlight``:
  exactly the ones counted in ``stat.k``, so the UI can open each one.
- ``league``: the same measure pooled over every team in the period, and
  ``standsOut``: whether that league value lies outside the team's 95% interval
  (only judged from STANDOUT_SAMPLE cases up).
- the sample size and a reliability label. Findings with fewer than
  MIN_SAMPLE windows are not generated at all.
"""
from __future__ import annotations

import math
from collections import Counter

from .stats import med, rate, reliability
from .windows import gold_diff, setup_edge

MIN_SAMPLE = 5
STANDOUT_SAMPLE = 25  # small samples are never called out as unusual
BEHIND_GOLD = -1000
TRADE_GAP = 60
FAMILY_LABEL = {"dragon": "dragon", "grubs": "Void Grub", "herald": "Rift Herald",
                "baron": "Baron", "atakhan": "Atakhan", "elder": "Elder Dragon"}
PHASES = (("early", 0, 840), ("mid", 840, 1500), ("late", 1500, 10_000))

Side = tuple[dict, str]  # (window, team it is seen from)


def pct(x: float | None) -> str:
    return "–" if x is None else f"{math.floor(x * 100 + 0.5)}%"  # half up, like the app


def team_windows(windows: list[dict], team: str) -> list[dict]:
    return [w for w in windows if team in w["takes"]]


def _took(side: Side) -> bool:
    return side[0]["securedBy"] == side[1]


def _ids(sides: list[Side]) -> list[str]:
    return [w["id"] for w, _ in sides]


def measures(sides: list[Side]) -> dict[str, tuple[list[Side], list[Side]]]:
    """The four objective measures as (cases counted, sample). Used for one team and,
    unchanged, for the pooled league value, so the two are always comparable."""
    known = [s for s in sides if setup_edge(*s) is not None]
    edge = [s for s in known if setup_edge(*s) > 0]
    no_edge = [s for s in known if setup_edge(*s) <= 0]
    behind = [s for s in sides if (g := gold_diff(*s)) is not None and g < BEHIND_GOLD]
    return {
        "secured": ([s for s in sides if _took(s)], sides),
        "setupEdge": (edge, known),
        "secureWithEdge": ([s for s in edge if _took(s)], edge),
        "secureWithoutEdge": ([s for s in no_edge if _took(s)], no_edge),
        "securedWhileBehind": ([s for s in behind if _took(s)], behind),
    }


def objective_profile(windows: list[dict], team: str) -> dict:
    by_family: dict[str, dict] = {}
    mine = team_windows(windows, team)
    firsts = _first_ids(mine)
    for fam in FAMILY_LABEL:
        ws = [w for w in mine if w["family"] == fam]
        if not ws:
            continue
        ms = measures([(w, team) for w in ws])
        known = [w for w, _ in ms["setupEdge"][1]]
        by_family[fam] = {
            "windows": [w["id"] for w in ws],
            **{name: rate(len(hit), len(sample)) for name, (hit, sample) in ms.items()},
            "ids": {name: {"hit": _ids(hit), "sample": _ids(sample)} for name, (hit, sample) in ms.items()},
            "medianNearOwn": med([w["state"]["-30"]["teams"][team]["near"] for w in known]),
            "medianNearOpp": med([w["state"]["-30"]["teams"][_other(w, team)]["near"] for w in known]),
            "medianFirstTake": med([w["t"] for w in ws if w["id"] in firsts]),
            "medianGoldDiff": med([gold_diff(w, team) for w in ws]),
            "killsFor": sum(w["kills"][team] for w in ws),
            "killsAgainst": sum(w["kills"][_other(w, team)] for w in ws),
        }
    return by_family


def _other(w: dict, team: str) -> str:
    return next(t for t in w["takes"] if t != team)


def _first_ids(windows: list[dict]) -> set[str]:
    """Ids of the first window of each objective type in each game."""
    first: dict[tuple[str, str], dict] = {}
    for w in windows:
        key = (w["gameId"], w["family"])
        if key not in first or w["t"] < first[key]["t"]:
            first[key] = w
    return {w["id"] for w in first.values()}


# --- cross-map measures -------------------------------------------------------

def baron_trades(windows: list[dict], team: str) -> tuple[list[dict], list[dict]]:
    """(answered, all) Barons taken by the opponent; answered = `team` also took a
    dragon or Elder within TRADE_GAP seconds before or after."""
    mine = team_windows(windows, team)
    lost = [w for w in mine if w["family"] == "baron" and w["securedBy"] == _other(w, team)]
    drakes = [w for w in mine if w["family"] in ("dragon", "elder") and w["securedBy"] == team]
    answered = [b for b in lost if any(d["gameId"] == b["gameId"] and abs(d["t"] - b["t"]) <= TRADE_GAP
                                       for d in drakes)]
    return answered, lost


def soul_games(windows: list[dict], team: str, winners: dict[str, str]) -> tuple[list[dict], list[dict]]:
    """(won, all) windows in which `team` took its fourth drake (Dragon Soul)."""
    souls = [w for w in team_windows(windows, team) if w["soul"] and w["securedBy"] == team]
    return [w for w in souls if winners.get(w["gameId"]) == team], souls


def cross_map(windows: list[dict], team: str, winners: dict[str, str]) -> dict:
    answered, lost = baron_trades(windows, team)
    won, souls = soul_games(windows, team, winners)
    answered_games = {w["gameId"] for w in answered}
    return {
        "baronTrade": {**rate(len(answered), len(lost)), "hit": [w["id"] for w in answered],
                       "sample": [w["id"] for w in lost], "games": len(answered_games),
                       "gamesWon": sum(winners.get(g) == team for g in answered_games)},
        "soulWins": {**rate(len(won), len(souls)), "hit": [w["id"] for w in won],
                     "sample": [w["id"] for w in souls]},
    }


def player_involvement(windows: list[dict], team: str, players: dict[str, dict],
                       played: dict[str, set[str]], latest_game: str | None = None) -> list[dict]:
    """How often each player was already near the pit 30 s before objectives the team secured.

    Each player is measured only over games they played. t−30 is used rather than the
    take itself because the take location is the last-hitting player's own position,
    which would count that player as present by definition."""
    secured = [w for w in team_windows(windows, team) if w["securedBy"] == team and w["state"].get("-30")]
    out = []
    for pid, p in players.items():
        sample = [w for w in secured if pid in played.get(w["gameId"], ())]
        if not sample:
            continue
        hit = [w for w in sample if pid in w["state"]["-30"]["teams"][team]["nearPlayers"]]
        out.append({"player": pid, "name": p.get("name", pid), **rate(len(hit), len(sample)),
                    "current": pid in played.get(latest_game, ()),
                    "hit": [w["id"] for w in hit], "sample": [w["id"] for w in sample]})
    return sorted(out, key=lambda r: (not r["current"], -r["rate"], -r["n"]))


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


STAT_KEYS = ("k", "n", "rate", "ci", "reliability")


def _finding(id_: str, kind: str, family: str | None, title: str, detail: str, stat: dict, sample: list[str],
             hit: list[str], marked: str, league: float | None = None, compare: dict | None = None) -> dict:
    f = {"id": id_, "kind": kind, "family": family, "title": title, "detail": detail,
         "stat": {k: stat[k] for k in STAT_KEYS}, "evidence": sample, "highlight": hit, "highlightLabel": marked,
         "league": league,
         "standsOut": league is not None and stat["n"] >= STANDOUT_SAMPLE and not (stat["ci"][0] <= league <= stat["ci"][1])}
    if compare:
        f["compare"] = compare
    return f


def findings(team: str, team_name: str, profile: dict, league: dict, involvement: list[dict],
             cross: dict | None = None) -> list[dict]:
    """All findings with enough cases, those furthest outside the league value first."""
    out = []
    for fam, p in profile.items():
        label = FAMILY_LABEL[fam]
        base = league.get(fam, {})
        lg = {k: (base.get(k) or {}).get("rate") for k in
              ("setupEdge", "secureWithEdge", "secureWithoutEdge", "securedWhileBehind")}
        ids = p["ids"]
        sec = p["secured"]
        if sec["n"] >= MIN_SAMPLE:
            rng = base.get("teamSecureRange")
            league_txt = (f" Across {base['teamsCompared']} teams with 10+ windows, rates range "
                          f"{pct(rng[0])}–{pct(rng[1])}." if rng else "")
            out.append(_finding(
                f"{team}:{fam}:secure", "observed", fam,
                f"Secures {pct(sec['rate'])} of {label} windows",
                f"{team_name} took {sec['k']} of {sec['n']} {label} windows "
                f"(95% CI {pct(sec['ci'][0])}–{pct(sec['ci'][1])}).{league_txt}",
                sec, ids["secured"]["sample"], ids["secured"]["hit"], f"were taken by {team_name}",
                base.get("medianTeamSecureRate")))
        edge = p["setupEdge"]
        if edge["n"] >= MIN_SAMPLE:
            out.append(_finding(
                f"{team}:{fam}:edge", "calculated", fam,
                f"Outnumbers the opponent near the {label} pit 30s before in {pct(edge['rate'])} of windows",
                f"In {edge['k']} of {edge['n']} {label} windows with a usable position snapshot, "
                f"more {team_name} players were alive within 2,500 units of the take location at t−30s "
                f"(median {p['medianNearOwn']:g} vs {p['medianNearOpp']:g}).",
                edge, ids["setupEdge"]["sample"], ids["setupEdge"]["hit"],
                f"had more {team_name} players near at t−30s", lg["setupEdge"]))
        a, b = p["secureWithEdge"], p["secureWithoutEdge"]
        if a["n"] >= MIN_SAMPLE and b["n"] >= MIN_SAMPLE:
            all_teams = (f" All teams in this period: {pct(lg['secureWithEdge'])} vs {pct(lg['secureWithoutEdge'])}."
                         if lg["secureWithEdge"] is not None else "")
            out.append(_finding(
                f"{team}:{fam}:assoc", "association", fam,
                f"{label[0].upper() + label[1:]} take rate: {pct(a['rate'])} with a numbers edge vs {pct(b['rate'])} without",
                f"Association only, not cause and effect: {a['k']}/{a['n']} taken when {team_name} "
                f"had more players nearby at t−30s, {b['k']}/{b['n']} when level or outnumbered.{all_teams} "
                f"Gold state, timers and draft are not controlled for.",
                a, ids["setupEdge"]["sample"], ids["secureWithEdge"]["hit"],
                f"were taken by {team_name} with a numbers edge", lg["secureWithEdge"], b))
        bh = p["securedWhileBehind"]
        if bh["n"] >= MIN_SAMPLE:
            out.append(_finding(
                f"{team}:{fam}:behind", "calculated", fam,
                f"Takes {pct(bh['rate'])} of {label} windows when >1k gold behind",
                f"{bh['k']} of {bh['n']} {label} windows where {team_name} trailed by more than "
                f"1,000 team net worth 60s before the take.",
                bh, ids["securedWhileBehind"]["sample"], ids["securedWhileBehind"]["hit"],
                f"were taken by {team_name}", lg["securedWhileBehind"]))
    if cross:
        lx = league.get("crossMap", {})
        tr = cross["baronTrade"]
        if tr["n"] >= MIN_SAMPLE:
            all_won, no_trade = lx.get("baronTradeGames"), lx.get("baronNoTradeGames")
            won = (f" {team_name} won {tr['gamesWon']} of the {tr['games']} games where that happened"
                   + (f"; all teams won {all_won['k']} of {all_won['n']}, and {no_trade['k']} of {no_trade['n']} "
                      "when they gave up a Baron without one." if all_won else ".")
                   + (" Few cases: a lead to review on video." if tr["games"] < 10 else "")
                   if tr["games"] else "")
            out.append(_finding(
                f"{team}:baronTrade", "calculated", "baron",
                f"Takes a dragon within 60s of {pct(tr['rate'])} of enemy Barons",
                f"Opponents took {tr['n']} Barons. In {tr['k']} of them {team_name} took a dragon or Elder "
                f"within 60s before or after.{won}",
                tr, tr["sample"], tr["hit"], f"had a {team_name} dragon within 60s",
                (lx.get("baronTrade") or {}).get("rate")))
        so = cross["soulWins"]
        if so["n"] >= MIN_SAMPLE:
            out.append(_finding(
                f"{team}:soulWins", "association", "dragon",
                f"Wins {pct(so['rate'])} of games after taking Dragon Soul",
                f"{team_name} took a fourth drake in {so['n']} games and won {so['k']} of them. "
                f"Association only: teams that reach Soul are often already ahead.",
                so, so["sample"], so["hit"], f"are games {team_name} went on to win",
                (lx.get("soulWins") or {}).get("rate")))
    top = next((r for r in involvement if r["current"] and r["n"] >= MIN_SAMPLE), None)
    if top:
        out.append(_finding(
            f"{team}:involvement", "calculated", None,
            f"{top['name']} is already near the pit 30s before {pct(top['rate'])} of secured objectives",
            f"{top['name']} was alive within 2,500 units of the take location at t−30s in {top['k']} of "
            f"{top['n']} objectives {team_name} secured in games they played: the highest share in the latest lineup.",
            top, top["sample"], top["hit"], f"had {top['name']} near at t−30s"))
    return sorted(out, key=lambda f: (not f["standsOut"], f["stat"]["n"] < STANDOUT_SAMPLE,
                                      -abs(f["stat"]["rate"] - f["league"]) if f["league"] is not None else 0))


def league_baseline(all_windows: list[dict], profiles: dict[str, dict], winners: dict[str, str]) -> dict:
    """Period-level context, pooled over both sides of every window.

    A pooled secure rate is always ~50% (every window has two sides), so secure rates
    are compared with the spread and median of per-team rates instead."""
    out: dict = {}
    firsts = _first_ids(all_windows)
    for fam in FAMILY_LABEL:
        ws = [w for w in all_windows if w["family"] == fam]
        if not ws:
            continue
        ms = measures([(w, t) for w in ws for t in w["takes"]])
        at_take = [w for w in ws if w["state"].get("0")]
        entry = {"windows": len(ws),
                 "medianFirstTake": med([w["t"] for w in ws if w["id"] in firsts]),
                 **{k: rate(len(ms[k][0]), len(ms[k][1])) for k in
                    ("setupEdge", "secureWithEdge", "secureWithoutEdge", "securedWhileBehind")},
                 "contestedShare": rate(sum(all(v["near"] >= 2 for v in w["state"]["0"]["teams"].values())
                                            for w in at_take), len(at_take))}
        rates = [p[fam]["secured"]["rate"] for p in profiles.values()
                 if fam in p and p[fam]["secured"]["n"] >= 10]
        if len(rates) > 1:  # one team is not a league
            entry["teamSecureRange"] = [min(rates), max(rates)]
            entry["medianTeamSecureRate"] = med(rates)
            entry["teamsCompared"] = len(rates)
        out[fam] = entry
    by_game: dict[str, list[dict]] = {}
    for w in all_windows:
        by_game.setdefault(w["gameId"], []).append(w)
    totals = Counter()
    for ws in by_game.values():
        for t in ws[0]["takes"]:
            for name, (hit, sample) in (("trade", baron_trades(ws, t)), ("soul", soul_games(ws, t, winners))):
                totals[name, "k"] += len(hit)
                totals[name, "n"] += len(sample)
            answered, lost = baron_trades(ws, t)  # one game: compare with giving up Baron for nothing
            if lost:
                kind = "tradeGames" if answered else "noTradeGames"
                totals[kind, "n"] += 1
                totals[kind, "k"] += winners.get(ws[0]["gameId"]) == t
    out["crossMap"] = {"baronTrade": rate(totals["trade", "k"], totals["trade", "n"]),
                       "baronTradeGames": rate(totals["tradeGames", "k"], totals["tradeGames", "n"]),
                       "baronNoTradeGames": rate(totals["noTradeGames", "k"], totals["noTradeGames", "n"]),
                       "soulWins": rate(totals["soul", "k"], totals["soul", "n"])}
    return out


def fearless_summary(games: list[dict], team: str) -> dict:
    """Draft counts by series game and champion pools for the latest lineup."""
    def ranked(counts: Counter) -> list[tuple[str, int]]:
        return sorted(counts.items(), key=lambda item: (-item[1], item[0]))

    by_game = []
    for number, key, label in ((1, "g1", "Game 1"), (2, "g2", "Game 2"), (3, "g3", "Games 3–5")):
        group = [g for g in games if g["number"] == number or (number == 3 and g["number"] >= 3)]
        picks, wins, bans = Counter(), Counter(), Counter()
        for g in group:
            for d in g["draft"]:
                if d["team"] != team:
                    continue
                if d["action"] == "pick":
                    picks[d["champion"]] += 1
                    wins[d["champion"]] += g["winner"] == team
                elif d["action"] == "ban":
                    bans[d["champion"]] += 1
        by_game.append({"key": key, "label": label,
                        "record": rate(sum(g["winner"] == team for g in group), len(group)),
                        "picks": [{"champion": c, "count": count, "wins": wins[c]}
                                  for c, count in ranked(picks)[:5]],
                        "bans": [{"champion": c, "count": count} for c, count in ranked(bans)[:5]]})

    players = []
    lineup = ((pid, p) for pid, p in games[-1]["players"].items() if p["team"] == team) if games else []
    for pid, player in sorted(lineup, key=lambda item: item[1]["slot"]):
        played = [g for g in games if pid in g["players"] and g["players"][pid]["team"] == team]
        counts, wins = Counter(), Counter()
        for g in played:
            champion = g["players"][pid]["champion"]
            if champion is not None:
                counts[champion] += 1
                wins[champion] += g["winner"] == team
        players.append({"player": pid, "name": player["name"], "games": len(played),
                        "champions": [{"champion": c, "count": count, "wins": wins[c]}
                                      for c, count in ranked(counts)]})
    return {"byGame": by_game, "players": players}


def draft_summary(games: list[dict], team: str, all_games: list[dict]) -> dict:
    """Pick, ban and win counts. Each list row says how many games it is out of."""
    picks, wins, bans_by, bans_vs = Counter(), Counter(), Counter(), Counter()
    for g in games:
        for d in g["draft"]:
            if d["team"] == team:
                if d["action"] == "pick":
                    picks[d["champion"]] += 1
                    wins[d["champion"]] += g["winner"] == team
                else:
                    bans_by[d["champion"]] += 1
            elif d["action"] == "ban":
                bans_vs[d["champion"]] += 1
    n = len(games)

    def top(c: Counter) -> list[dict]:
        return [{"champion": k, "count": v, "games": n} for k, v in c.most_common(10)]

    by_side = {}
    for side in ("blue", "red"):
        side_games = [g for g in games if g["teams"][team]["side"] == side]
        league_teams = [(g, t) for g in all_games for t, info in g["teams"].items() if info["side"] == side]
        side_picks, side_wins = Counter(), Counter()
        for g in side_games:
            for d in g["draft"]:
                if d["team"] == team and d["action"] == "pick":
                    side_picks[d["champion"]] += 1
                    side_wins[d["champion"]] += g["winner"] == team
        by_side[side] = {
            "record": rate(sum(g["winner"] == team for g in side_games), len(side_games)),
            "league": rate(sum(g["winner"] == t for g, t in league_teams), len(league_teams)),
            "picks": [{"champion": c, "count": count, "wins": side_wins[c]}
                      for c, count in sorted(side_picks.items(), key=lambda item: (-item[1], item[0]))[:5]],
        }
    return {"games": n, "picks": [{**r, "wins": wins[r["champion"]]} for r in top(picks)],
            "bans": top(bans_by), "bannedAgainst": top(bans_vs), "reliability": reliability(n), "bySide": by_side,
            "fearless": fearless_summary(games, team)}
