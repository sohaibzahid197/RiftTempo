# Unit test report — 5 Dec 2026, macOS 27.2.1 arm64

**Analytics (pytest 9.2.0, Python 3.14.7): 20 passed, 0 failed.**
Covers objective classification (7 cases), Wilson interval, reliability labels, snapshot lookup never uses future data, near-count excludes dead/far, grub camp grouping, window metrics and evidence refs, stale snapshot → unavailable, split grub camp, profile counts and association, min-sample suppression, player involvement, phase tempo and draft, feed parsing on a synthetic GRID-format feed (rollback, death/respawn, refs, no duplicate ids).

One real defect found by these tests and fixed: snapshot stored before the event was applied (dead set wrong after respawn).

**Frontend (Vitest 5.1.2, jsdom): 12 passed, 0 failed** — format helpers, router round-trip, window id split, playbook add/dedupe/edit/remove, checklist, Markdown export content, storage persistence and corrupt-storage fallback, RateBar, TeamView findings + save, TeamView 404 error state.
