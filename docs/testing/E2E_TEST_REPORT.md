# E2E test report — Playwright 1.65.2, Chromium, 1440×900, 5 Dec 2026

```
✓ analyst workflow: team → finding evidence → timeline → window → playbook → export (1.7s)
✓ unknown team shows an error state, not a crash (142ms)
✓ method page states what the data cannot show (110ms)
3 passed (2.9s)
```

Workflow steps asserted: open app → select team → findings carry a kind badge → open evidence drawer with rows → save finding → open match timeline → select objective window, switch to "Take", minimap visible, GRID refs visible → add coaching note and save window → playbook shows 2 entries, add checklist item, preview contains note and item → export downloads `rifttempo-*-prep.md` with title and checklist → reload keeps entries.

Not tested: Firefox/Safari, mobile devices (layout has responsive rules, checked visually at 800 px only).
