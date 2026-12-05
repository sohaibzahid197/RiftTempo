# Security report — 5 Dec 2026

| Check | Result |
|---|---|
| `npm audit` | 0 vulnerabilities |
| Python dependencies | Runtime: none (stdlib). Dev: pytest only |
| Secret scan (api key/token/password/private-key patterns, excluding deps) | No secrets found (only false positives: `js-tokens` package, "design tokens" comment) |
| `.env` files | None; `.env*` ignored |
| Unsafe HTML sinks (`dangerouslySetInnerHTML`, `innerHTML`, `eval`) | None |
| User input | Notes/checklist rendered as React text (escaped); Markdown export is a text file; route params are URI-encoded before fetch |
| Network | App fetches only its own `/data/*.json`; no external requests, no telemetry |
| Local file access | Build reads only the configured data directory and writes only `frontend/public/data` |
| Licensed data in git | `git add -n .` stages 46 files, none matching data patterns |
| Lint (oxlint) | 0 warnings, 0 errors |

Before publishing: re-run the `git ls-files` data check in `docs/data/DATA_LICENSE_AND_COMPLIANCE.md`.
