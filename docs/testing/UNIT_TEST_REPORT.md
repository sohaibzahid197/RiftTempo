# Unit test report — 29 Dec 2026, macOS arm64

**Analytics (pytest, Python 3.14.7): 43 passed, 0 failed.** Fearless Draft counts, the hosted demo's data limits and leak checker, objective classification (every Atakhan form), Wilson interval, near radius boundary, snapshot lookup, grub camps, window metrics and evidence refs, stale snapshots, gold sign, exact finding titles, labels and evidence ids, league pooling, the "Stands out" rule, Dragon Soul, Baron trades, player setup, feed parsing (rollback, respawn, executions, clock steps, second session, draft, towers), and the whole build on a tiny synthetic dataset.

**Frontend (Vitest, jsdom): 41 passed, 0 failed.** Match brief rules and page, Fearless planner, format, router (including malformed links), replay frame lookup, playbook logic and damaged storage, Markdown export, findings filter and period switch, evidence marks and focus, window inspector numbers and map orientation, notes typed after saving, storage-refused warning, error state.

**Do the tests notice breakage?** 20 deliberate one-line faults (reversed gold, wrong radius, swapped picks and bans, flipped map, wrong evidence marks and so on) were put into a copy: 19 were caught, a test was added for the last one, and a repeat run caught all 20. An earlier review had shown that the previous suite missed most faults of this kind.
