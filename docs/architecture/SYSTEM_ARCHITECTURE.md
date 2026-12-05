# System architecture

```mermaid
flowchart LR
  subgraph Local disk
    G[(GRID starter clone<br/>../stl-hackathon-2026-grid-starter)]
  end
  subgraph analytics [analytics/ · Python 3.14 stdlib]
    I[ingest.py<br/>stream .zst, normalise, snapshots] --> W[windows.py<br/>objective windows]
    W --> P[patterns.py + stats.py<br/>profiles, findings, Wilson CI]
    P --> B[build.py<br/>write JSON]
  end
  subgraph frontend [frontend/ · React + TS + Vite]
    D[(public/data/*.json<br/>git-ignored)] --> UI[Team · Timeline · Evidence · Playbook]
    UI <--> LS[(localStorage<br/>playbook)]
  end
  G --> I
  B --> D
  UI --> MD[Markdown report download]
```

Two parts, one direction of data flow, no server. The analytics step is a batch job; the app is static files served by Vite (dev) or any static server (`vite preview`). Nothing leaves the machine.

**Modules**
- `ingest.py` — streams envelopes, handles sessions and `!` rollbacks, keeps roster, a position/net-worth/dead-set snapshot per clock second, and normalised events with GRID refs.
- `windows.py` — groups takes, reads snapshots at offsets, computes near/alive/gold/kills/structures; marks stale moments unavailable.
- `patterns.py` / `stats.py` — per-team profiles, involvement, phase tempo, draft, findings (min n = 5), league context.
- `build.py` — orchestrates, validates games against `meta/games.csv`, writes `index.json`, `teams/*.json`, `games/*.json`.
- Frontend — hash router, data loader with cache and typed errors, components listed in the design system.
