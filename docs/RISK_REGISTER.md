# Risk register

| Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|
| JetBrains usage judged too thin (pass/fail gate and first criterion) | Medium | High | WebStorm + PyCharm used and logged, `.idea` committed; three features built with Junie | Sohaib |
| GRID data accidentally committed | Low | Critical (licence breach) | `.gitignore`, pre-push `git ls-files` check, sibling folder | Both |
| Mac disk full (12 GB free on 28 Dec) | Medium | High (builds/recording fail) | Free space before recording video; avoid full data clone | Sohaib |
| Judges can't run it (data setup) | Medium | Medium | README sparse-clone recipe; video shows it working; screenshots | Claude |
| Overclaiming insights | Low | High (credibility) | Labels, CI, min n, Method page | Claude |
| Video > 3 min or uses Riot/C9 logos/music | Medium | Medium | Script timed to under 3:00; original visuals only; royalty-free or no music | Sohaib |
| Scope creep | Medium | Medium | Scope rule in PRODUCT_SCOPE | Both |
