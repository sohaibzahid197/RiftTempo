# E2E test report — Playwright 1.65.2, installed Chrome, 1440×900, 28 Dec 2026

```
✓ analyst workflow: team → finding evidence → timeline → window → playbook → export
✓ unknown team shows an error state, not a crash
✓ a malformed link does not blank the page
✓ method page states what the data cannot show
✓ performance budgets
5 passed
```

Workflow steps asserted: open app → select team → every finding carries a kind badge, k/n and interval → evidence drawer marks exactly k rows → save finding → open match timeline → select objective window, switch to "Take", minimap visible, GRID refs visible → add coaching note and save window → playbook shows 2 entries, add checklist item, preview contains note and item → export downloads `rifttempo-*-prep.md` with title and checklist → reload keeps entries.

Not tested: Firefox/Safari, mobile devices (layout has responsive rules, checked for overflow at 390 px).
