# User flows

## Information architecture
Sidebar: Overview · Playbook · Method & limits · Teams (filterable). Team page tabs: Findings · Objective windows · Phase tempo · Draft · Matches. Match page: Macro Decision Timeline + window list + window inspector. Hash routes (`#/team/:id/:tab`, `#/game/:id?focus=&w=`, `#/playbook/:team`, `#/method`) make every view linkable.

## Main journey (the demo)
```mermaid
flowchart LR
  A[Overview] --> B[Team · Findings]
  B -->|View evidence| C[Evidence drawer]
  C -->|row| E[Match timeline + window]
  B -->|Save| P[Playbook]
  B --> D[Matches tab] --> E
  E -->|Save with note| P
  P --> X[Export .md / Print]
```

## Secondary
- Verify a number: Objective windows table → finding → evidence → window → GRID refs.
- Swap perspective on a match to see the opponent's view.
- Method page before presenting, to state limits.
