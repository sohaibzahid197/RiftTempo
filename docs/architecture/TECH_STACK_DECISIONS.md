# Tech stack decisions

| Decision | Choice | Why | Rejected |
|---|---|---|---|
| Analytics language | Python 3.14 stdlib | Built-in `compression.zstd` streams the feeds; zero install; easy to test | Pandas/NumPy — not needed for counting; adds 100 MB+ |
| Backend | None | Data is read-only and precomputed; static JSON loads in < 0.3 s | FastAPI — another process with no benefit |
| Storage | JSON files + localStorage | Simple, inspectable, git-ignorable | SQLite — no query need |
| Frontend | React 19 + TypeScript + Vite | Typed, fast dev loop, standard | — |
| Styling | Hand-written CSS tokens | Full control of a restrained look; no dependency | Tailwind — fine, but not needed for ~300 lines |
| Charts | Custom SVG | Timeline and minimap are bespoke; libraries would fight them | Chart libraries |
| Routing | 15-line hash router | Linkable views, no dependency | react-router |
| Stats | Wilson interval | Correct for small n and rates near 0/1 | Normal approx. |
| Tests | pytest, Vitest + RTL, Playwright | Unit / component / E2E coverage, all local | — |
| Docker | Not used | Native run is simpler; nothing to containerise | — |
| AI in product | None | Deterministic templated findings can't invent facts; no paid API | LLM summaries |
