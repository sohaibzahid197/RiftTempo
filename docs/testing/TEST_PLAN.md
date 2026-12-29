# Test plan

| Layer | Tool | Location | Command |
|---|---|---|---|
| Analytics unit (parsing, classification, windows, stats, patterns, build) | pytest | `analytics/tests/` | `cd analytics && ../.venv/bin/pytest -q` |
| Data correctness vs official tables | script | `scripts/validate_data.py` | `python3 scripts/validate_data.py` |
| Frontend unit (format, router, playbook, export) | Vitest | `frontend/src/lib/lib.test.ts` | `cd frontend && npm test` |
| Component (findings, evidence, window inspector, save, error states) | Vitest + RTL | `frontend/src/components/components.test.tsx` | `npm test` |
| End-to-end analyst workflow (10 steps) + error + method | Playwright (Chromium) | `frontend/e2e/analyst-workflow.spec.ts` | `npm run test:e2e` |
| Performance budgets | Playwright | `frontend/e2e/perf.spec.ts` | `npx playwright test e2e/perf.spec.ts` |
| Security | npm audit, grep scans, git staging check | — | see SECURITY_REPORT |
| Type check / build | tsc, Vite | — | `npm run build` |

Unit fixtures are synthetic and labelled; E2E runs on the real local build and asserts structure, not specific match facts.
