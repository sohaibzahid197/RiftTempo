# Design system

Tokens live in `frontend/src/index.css` (`:root`).

| Token | Value | Use |
|---|---|---|
| `--bg` / `--bg-2` | #0d1117 / #121821 | page / sidebar, inputs |
| `--surface` / `--surface-2` | #161d27 / #1c2531 | cards / hover, selected |
| `--line`, `--line-2` | #263142, #324055 | borders, grid |
| `--text`, `--text-2`, `--muted` | #e6ebf2, #a9b4c3, #7d8a9c | text hierarchy |
| `--focus` | #34d1bf (teal) | the scouted team, primary action |
| `--opp` | #f0a23b (amber) | the opponent |
| `--observed` `--calculated` `--association` | blue / violet / yellow | finding-kind badges only |

Rules: two team colours only, always focus = teal, opponent = amber (independent of map side). Accent used for meaning, never decoration; no gradients or glows. Numbers use tabular figures. Finding rates are drawn as a bar with its 95% interval bracket. Type: system/Inter, 26/18/15/14/12 px scale. 10 px radius cards, 1 px borders. Sample-size chip on every finding; a filled "Stands out" tag when the league value is outside the interval; low/insufficient chips turn yellow.

Components: RateBar, KindBadge, ReliabilityChip, Loading, ErrorState, Empty, Timeline, MiniMap, EvidenceDrawer.
