# Screen specifications (as built; screenshots in `/screenshots`)

**Overview (01).** Problem headline, 4 stat tiles (games, windows, teams, exclusions), team cards. Error state with the `npm run data` hint when data is missing.

**Findings (02).** Filter by kind and objective. Card: kind badge, objective tag, reliability chip, title, RateBar (+ comparison tick for associations), plain-language detail, "View evidence (n)", "Save to playbook" (disabled once saved). Empty state if no finding reaches n ≥ 5.

**Evidence drawer (03).** Right drawer, Esc/backdrop closes. Formula box, then one row per window: ● if in numerator, match link, objective, time, near at t−30, taken-by tag, GRID seq numbers.

**Objective windows (04).** Table per objective type + league range + "who is at the pit" bars.

**Match timeline (05).** Header with event/stage/date/length/winner and Swap perspective. Filters (kills/towers/inhibitors/objectives). SVG timeline: gold diff, focus lane, opponent lane, objective lane with lettered markers, window bands; 5-min ticks. Below: window list (filterable) and inspector: moment selector (−60/−30/−15/take), schematic minimap with near-radius ring and dead players dashed, moment table, near-player chips, events in window, collapsible GRID refs, note + save.

**Playbook (06).** Opponent selector; observation cards with editable notes; analyst note input; checklist; live Markdown preview; Copy / Export / Print.

**Phase tempo (07).** Three phase cards with team vs league bars. **Draft:** three ranked lists. **Matches:** searchable table with Timeline links. **Method:** definitions and limits.

States: loading spinner with label; red alert error with hint; dashed empty boxes with next step.
