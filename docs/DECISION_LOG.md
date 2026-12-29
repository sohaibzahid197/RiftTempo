# Decision log

| Date | Decision | Reason |
|---|---|---|
| 5 Dec | GO on objective windows | Every in-game event carries clock + all 10 positions + team net worth (verified) |
| 5 Dec | NA leagues only locally | Cloud9 Kia's league; 89 MB vs 1.4 GB; disk nearly full |
| 5 Dec | Data repo as sibling, outputs git-ignored | Licence forbids committing data or derivatives |
| 5 Dec | No backend; static JSON | Read-only precomputed data, simpler, faster |
| 5 Dec | Python stdlib only | `compression.zstd` in 3.14; counting needs no pandas |
| 5 Dec | Location = slayer position, radius 2,500 | Observed, per-take; no hardcoded pit coordinates |
| 5 Dec | Stale > 10 s → unavailable | Never estimate positions |
| 5 Dec | Replace pooled league rate with team-rate range | Pooled rate is ~50% by symmetry, meaningless |
| 5 Dec | Min sample 5; Wilson CI; reliability chip | Avoid small-sample claims |
| 5 Dec | Association label + confounder text | Avoid causal language |
| 5 Dec | Accept ≥10 players per game | Substitutions list an 11th player; 9 real games were wrongly dropped |
| 5 Dec | No AI in the product | Deterministic text can't invent facts; no paid API |
| 5 Dec | Focus/opponent colours, not blue/red | Analyst thinks "us vs them", side shown separately |
| 5 Dec | Draft = counts only (P1) | Supports prep without distracting from macro core |
| 28 Dec | Compare every finding with the league and rank by difference | "More players near means more dragons" is true of every team; coaches need what is different |
| 28 Dec | Default to the latest year | Atakhan and old rosters do not matter for the next match |
| 28 Dec | Player setup measured at t−30, only over games played | At the take, the last hitter is "near" by definition; absent players were diluted |
| 28 Dec | Evidence list = exact sample, ● = exact count | The marks used to show the comparison group instead of the counted rows |
| 29 Dec | Add a Fearless Draft view and a match brief | The Category 2 page says entries must show draft support; ours was thin |
| 29 Dec | Host a demo with aggregates and five short excerpts | Organisers allow a public demo; full games stay local to respect the licence |
| 29 Dec | Demo evidence only for the Baron trade finding | Five lost games would be a skewed sample for any other finding |
