# Performance report — MacBook Air (Apple Silicon), 5 Dec 2026

| Measure | Result | Budget |
|---|---|---|
| Dataset build (174 series, 441 games) | 22–24 s | < 60 s |
| Overview interactive (dev server) | 229 ms | < 3 s |
| Team findings | 115 ms | < 3 s |
| Evidence drawer, 663 windows across 142 games | 421 ms | < 15 s |
| Match timeline render | 101 ms | < 3 s |
| Timeline kill filter toggle | 36 ms | — |
| Window selection | 60 ms | — |
| Game JSON size | median 112 KB, max 174 KB | — |
| Total derived data | ~53 MB (local only) | — |
| Production JS bundle | 266 KB (82 KB gzip) | — |

Measured by `frontend/e2e/perf.spec.ts` (single run, local disk; timings vary). Largest match tested: the longest in the corpus renders under the same budget (all 441 game files are ≤ 174 KB).
