# Idea evaluation

Scores 1–10. Weights from the brief. Data scores reflect what the GRID LoL feeds actually contain (validated in `docs/data/`).

| Idea | Cat. align 15 | Original 15 | Impact 15 | Tech 15 | Solo-feasible 15 | Demo 10 | Data 10 | Compliance 5 | **Weighted** |
|---|---|---|---|---|---|---|---|---|---|
| **A. RiftTempo — objective windows + evidence + playbook** | 9 | 8 | 8 | 8 | 8 | 9 | 9 | 9 | **8.4** |
| B. Fearless Draft organizer | 9 | 5 | 7 | 5 | 9 | 7 | 7 | 9 | 7.0 |
| C. Generic team stats dashboard | 6 | 3 | 5 | 4 | 9 | 6 | 9 | 9 | 5.8 |
| D. Win-probability ML model | 6 | 5 | 4 | 8 | 5 | 6 | 6 | 6 | 5.7 |
| E. Jungle pathing reconstruction | 8 | 8 | 7 | 9 | 4 | 8 | 5 | 9 | 7.1 |

**Reasons.** A: maps directly to the "automated Macro Scouting Tool" blueprint; every event carries 10 player positions and team net worth, so windows are fully data-backed; one developer can finish it. B: useful but the official blueprint itself, so many entrants will build it (low originality). C: is exactly the "collection of charts" the brief rejects. D: low coaching value, high risk of over-claiming, licence bars models used after the hackathon. E: positions are event-driven (median gap 2 s but up to ~85 s), so early jungle paths would have gaps — risky to defend.

**Sensitivity.** Equal weights: A 8.5, E 7.3, B 7.25. Doubling solo feasibility: A 8.4, B 7.3, E 6.4. Doubling originality: A 8.4, E 7.2, B 6.7. A wins under every weighting tried.

Setup Atlas (VALORANT utility) shares nothing with A: different game, data, unit of analysis (objective window vs. ability cast), and UI.
