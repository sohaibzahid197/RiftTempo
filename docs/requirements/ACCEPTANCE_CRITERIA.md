# Acceptance criteria (P0) — with how each is verified

| # | Criterion | Verified by | Result |
|---|---|---|---|
| AC1 | `npm run data` builds from the sibling GRID clone in < 60 s | manual run | 22–24 s ✅ |
| AC2 | 100% of built games match GRID meta winner, team ids and kill totals | `scripts/validate_data.py` | 441/441 ✅ |
| AC3 | Each finding shows kind badge, rate, k/n, 95% CI, reliability chip | component test + E2E | ✅ |
| AC4 | No finding is generated from < 5 cases | `test_no_findings_below_min_sample` | ✅ |
| AC5 | "View evidence" lists every window id in the finding | EvidenceDrawer + E2E step 4 | ✅ |
| AC6 | Timeline renders all kills/structures/objectives; filters hide kinds | perf E2E (kills filter → 0 kill marks) | ✅ |
| AC7 | Window inspector shows near/alive/gold at 4 moments; stale (>10 s) moments show "No snapshot" | unit test + UI | ✅ |
| AC8 | Inspector shows GRID seq + event id for the take | E2E step 7 | ✅ |
| AC9 | Save finding and window with a note; playbook persists across reload | E2E steps 5, 8, reload | ✅ |
| AC10 | Checklist add/toggle; Markdown export downloads `rifttempo-<team>-prep.md` containing entries and checklist | E2E steps 9–10, unit test | ✅ |
| AC11 | Error state (not crash) for unknown team / missing data | E2E + component test | ✅ |
| AC12 | Team, timeline pages interactive < 3 s locally | perf E2E | 0.1–0.23 s ✅ |
