# Data flow

```mermaid
sequenceDiagram
  participant CSV as lol/series.csv + meta/
  participant ZST as events_*.jsonl.zst
  participant B as build.py
  participant FS as frontend/public/data
  participant App as Browser app
  B->>CSV: select series by event prefix (LCS, LTA North, LTA Cross)
  loop each series
    B->>ZST: stream envelopes (no decompression to disk)
    B->>B: normalise → events, snapshots, draft
    B->>B: validate vs games.csv (valid, roster, winner)
    B->>B: build objective windows
  end
  B->>B: team profiles → league context → findings
  B->>FS: index.json, teams/{id}.json, games/{id}.json
  App->>FS: fetch index, then team / game on demand
  App->>App: playbook in localStorage → Markdown export
```

Output shapes are typed in `frontend/src/types.ts`. Window id = `<gameId>:<index>`; evidence lists are window ids; each window keeps `evidence: [{seq, eventId, at}]`.
