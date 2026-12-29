# Competition research — Cloud9 × JetBrains: Sky's The Limit 2026

Research date: 5 December 2026. Official Rules read directly at https://cloud9.devpost.com/rules (in-app browser). Automated fetches of devpost.com return HTTP 403, so the Overview, Submission Specifics and Updates pages were not re-read in this session; points taken from an earlier same-day read of those pages are marked **(earlier read)**.

## Verified from the Official Rules

| Item | Rule |
|---|---|
| Submission period | 17 Nov 2026 11:00 PT → **12 Jan 2027 11:00 PT** (= 13 Jan 2027 00:00 PKT) |
| Judging | 27 Jan 2027 15:00 PT → 3 Feb 2027 15:00 PT |
| Winners | on or around 8 Feb 2027 12:00 PT |
| Required tech | At least one JetBrains tool: an IDE (IntelliJ IDEA, PyCharm, WebStorm, Rider, DataGrip), JetBrains Air, or Junie |
| Category 2 | "Macro Scouting & Draft Management System… eliminates spreadsheet chaos, elevates macro strategy, or accelerates pre-match preparation… GRID data optional." Blueprints: automated Macro Scouting Tool, or Modular Draft Organizer (Fearless Draft) — or your own |
| New work | Must be new or significantly updated after 17 Nov 2026 |
| Riot content | Must follow Riot developer policies; original names, artwork and presentation |
| Repo | Public GitHub/GitLab/Bitbucket, all source and run instructions, open-source LICENSE detectable in the About section; committing `.idea`/`.junie`/`.air` encouraged |
| Demo | Website → working link; otherwise a judge-accessible build (a repo with install instructions qualifies) |
| Video | < 3 min, public on YouTube, shows it running, no third-party trademarks or copyrighted music without permission |
| Text | Features + which JetBrains tool was used |
| Methodology | Short write-up of approach and how it solves the category problem |
| Bonus | Best AI-Powered Workflow Story: URL to a write-up (e.g. `AI_SHOWCASE.md`) on using JetBrains IDEs / Junie / Air |
| Free tools | 1 All Products Pack code + 1 AI Ultimate code per registrant, while supplies last; student licences not valid |
| Eligibility | Age of majority; excluded: Brazil, Quebec, Russia, Crimea, Cuba, Iran, North Korea, OFAC-sanctioned; staff of Cloud9/Devpost/JetBrains/GRID |

## Judging (earlier read of the Rules' judging section)

Stage 1 pass/fail: fits the theme and reasonably uses a JetBrains tool. Stage 2, equally weighted: Technological Implementation (JetBrains use), Design, Potential Impact, Quality of the Idea, Presentation. Ties broken in that order. **Implication:** genuine, visible JetBrains use is both a gate and the first tie-breaker — met with WebStorm and PyCharm; more use would help (see `docs/JETBRAINS_USAGE.md`).

## Strategy

1. Pass stage 1: do real work in PyCharm/WebStorm (or Junie) and commit `.idea`/`.junie`.
2. Design + Impact: a complete analyst workflow (scout → evidence → timeline → playbook → export), not charts.
3. Idea: evidence-traceable objective windows; explicit Observed/Calculated/Association labels.
4. Presentation: < 3 min video of the real flow (script in `docs/submission/DEMO_SCRIPT.md`).

## Submission checklist

- [ ] JetBrains tool installed and used; `.idea` (and `.junie` if used) committed
- [ ] Public repo, MIT LICENSE visible, no GRID data (`git ls-files` check)
- [ ] README install steps verified from a clean clone
- [ ] YouTube video < 3:00, public, no Riot/Cloud9 logos or copyrighted music
- [ ] Devpost text, methodology, testing instructions (`docs/submission/`)
- [ ] Bonus URL → `AI_SHOWCASE.md`

## Unresolved

- Exact delivery of free licence codes (check Devpost dashboard / email).
- Updates page content not re-verified in this session.
- Whether judges have the GRID repo locally (they do per GRID README: "Judges get the data from this repository").
