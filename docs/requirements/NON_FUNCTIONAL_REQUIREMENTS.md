# Non-functional requirements

- **Local-first, zero cost:** no backend, no cloud, no paid API. Python stdlib analytics + static React app.
- **Reproducible:** same input → same output; no randomness in analytics.
- **Traceable:** every displayed metric links to window ids and GRID event refs.
- **Honest:** labels for observed/calculated/association; small samples flagged; unavailable data shown as such.
- **Performance:** pages interactive < 3 s; evidence drawer for 600+ windows < 15 s (measured 0.42 s).
- **Licence safety:** no GRID data or derivatives in git.
- **Accessibility basics:** keyboard focus rings, labelled controls, ARIA roles on dialog/tabs/alerts, contrast-checked dark palette.
- **Maintainability:** analytics functions pure and unit-tested; UI typed (TypeScript strict-ish config).
- **Portability:** macOS-tested; needs Python 3.14+ (or `pip install zstandard` on older) and Node 20+.
