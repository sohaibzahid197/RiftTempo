# RiftTempo guidelines for Junie

RiftTempo is a local League of Legends scouting app: Python analytics (standard library only) build JSON, a React + TypeScript app reads it. No backend.

## Never
- Never commit, push, or run any `git` command that changes the repo. The developer reviews and commits.
- Never add data files to Git. `frontend/public/data/` and the sibling folder `../stl-hackathon-2026-grid-starter/` hold licensed GRID data: do not copy, upload or edit them by hand.
- Never add a dependency, a network call, or anything that needs an account or payment.
- Never invent numbers. Show a dash when there is no data.
- No causal claims. Say what happened together, not what caused what.

## Style
- Python: small pure functions in `analytics/rifttempo/`, type hints, short docstrings.
- TypeScript: types in `frontend/src/types.ts`; reuse components from `frontend/src/components/ui.tsx` and existing CSS classes.
- Rates use `rate()` in Python and `RateBar` in the UI, so k/n and the 95% interval are always shown.
- Test data is synthetic, never copied from GRID.

## Checks (run from the repo root)
- `(cd analytics && ../.venv/bin/pytest -q)`
- `(cd frontend && npx tsc -b && npm run lint && npm test)`
- Rebuild the local data after a Python change: `(cd frontend && npm run data)` (about 30 s)
