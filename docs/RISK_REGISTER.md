# Risk register

| Risk | Likelihood | Impact | Mitigation | Owner |
|---|---|---|---|---|
| No genuine JetBrains usage → fails stage 1 | High until done | Critical | Install + use PyCharm/WebStorm this week; commit `.idea` | Sohaib |
| GRID data accidentally committed | Low | Critical (licence breach) | `.gitignore`, pre-push `git ls-files` check, sibling folder | Both |
| Mac disk full (4.9 GB free on 5 Dec) | High | High (builds/recording fail) | Free space before recording video; avoid full data clone | Sohaib |
| Judges can't run it (data setup) | Medium | Medium | README sparse-clone recipe; video shows it working; screenshots | Claude |
| Overclaiming insights | Low | High (credibility) | Labels, CI, min n, Method page | Claude |
| Video > 3 min or uses Riot/C9 logos/music | Medium | Medium | Script timed to 2:45; original visuals only; royalty-free or no music | Sohaib |
| Free licence codes unavailable | Medium | Medium | Free trials of PyCharm/WebStorm | Sohaib |
| Scope creep | Medium | Medium | Scope rule in PRODUCT_SCOPE | Both |
