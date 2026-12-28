# Demo video: recording guide

Target 2:40. Hard limit: under 3:00. Every number below was checked against the running app on 28 Dec 2026.

## Before recording
1. Start the app from the `RiftTempo/frontend` folder: `npm run dev -- --port 5179 --strictPort`
2. Open a Chrome **Incognito** window at `http://localhost:5179` (empty playbook, no personal tabs). Make it full screen with Ctrl+Cmd+F, and use Cmd+minus until the whole page width fits.
3. Open WebStorm with `frontend/src/components/components.test.tsx`, and run the tests so the green results show.
4. Turn on Do Not Disturb. Close mail, chat and anything else private.
5. Press Cmd+Shift+5 → **Record Entire Screen** → Options → choose your microphone → Record.
6. Do one 10-second test first and check your voice is clear.

Record each shot as its own clip if that is easier; join them afterwards in iMovie. If you make a mistake, pause, then say the sentence again and cut the bad part.

## Shots

### 1. Overview (0:00–0:18)
**Do:** Stay on the first page. Move the mouse slowly over 441 games.

**Say:** "Before a match, analysts ask: how does this team play around Dragon, Herald and Baron? Answering that can take hours of video and a spreadsheet. RiftTempo does it from GRID data, for 441 pro games, and every finding opens its evidence."

### 2. Findings (0:18–0:42)
**Do:** Click **Cloud9 Kia**. Point at the third card, with the yellow **Association** label.

**Say:** "Say we're preparing to face Cloud9 Kia. Each finding is labelled observed, calculated or association, with its sample size and 95 percent interval. Here, they take 81 percent of dragons when they have more players near the pit thirty seconds before, and 42 percent when they don't. That's an association, not a cause, and the app says so."

### 3. Evidence (0:42–0:58)
**Do:** Click **View evidence (663)** on that card. Scroll the list a little, then return to the top.

**Say:** "I don't have to trust that number. All 663 dragon windows are here, with the match, the time and how many players were near."

### 4. Timeline (0:58–1:38)
**Do:** Click the first row, **vs LYON, 3 Oct 2026, G4**. In **Objective windows**, click **22:06 Baron Nashor**. Click **t-60s**, **t-15s**, then **Take**, pausing on each.

**Say:** "This is the Macro Decision Timeline: gold difference, kills, towers and every objective. At 22:02, Cloud9 take a drake. Four seconds later, LYON take Baron. Sixty seconds before, nobody is near the pit. At fifteen seconds, LYON have four players there. At the take it's five against zero. Cloud9 got a drake, LYON got Baron, and you can see how it happened."

### 5. Source references (1:38–1:50)
**Do:** Click **GRID source references**.

**Say:** "Every window keeps the GRID sequence numbers and event IDs, so an analyst can check it against the source."

### 6. Playbook (1:50–2:18)
**Do:** In **Coaching note**, type `Watch Baron when they go bot for drake`. Click **Save to Cloud9 Kia playbook**. Click **Playbook** on the left. Add the checklist item `Review last 3 Baron setups`. Click **Export report (.md)**.

**Say:** "I add a note for the players and save it to the playbook. Then I add a checklist item and export the preparation report in one click. It's all stored in this browser. Nothing is uploaded."

### 7. Limits and JetBrains (2:18–2:40)
**Do:** Click **Method & Limits** and scroll to **What the data cannot tell you**. Then switch to WebStorm with the green tests.

**Say:** "RiftTempo also says what the data can't show: vision, roles and intent. The tests were run in WebStorm and PyCharm, and WebStorm caught that the test files were never being type-checked. All 441 games were also checked against GRID's official results. This is RiftTempo."

## Before uploading
- [ ] Under 3:00, voice clear, text readable
- [ ] No email address, notifications or personal tabs visible
- [ ] No music (or only music you have the rights to), no Riot or Cloud9 logos added
- [ ] YouTube: visibility **Public**, title `RiftTempo: LoL macro scouting from GRID data`
- [ ] Open the link in an Incognito window to confirm it plays
