# Demo video: recording guide

Target 2:52. Hard limit: under 3:00. Every number and click below was checked in the running app on 29 Dec 2026.

**The story:** In five 2026 games, Cloud9 Kia took a dragon within a minute of an enemy Baron, and lost all five. RiftTempo finds those games, shows the evidence and turns them into a review plan. Do not say the trade *causes* losses: teams usually lose after giving up a Baron anyway.

## Before recording
1. Start the app from the `RiftTempo/frontend` folder: `npm run dev -- --port 5179 --strictPort`
2. Open a Chrome **Incognito** window at `http://localhost:5179`. Make it full screen with Ctrl+Cmd+F.
3. In PyCharm, run `analytics/tests/test_analytics.py` (37 should pass). In WebStorm, open `frontend/src/components/components.test.tsx`, run it (9 should pass) and leave the green results showing.
4. Turn on Do Not Disturb. Close mail, chat and anything private.
5. Copy this note, ready to paste: `When Cloud9 go for dragon, check Baron. Review these five games.`
6. Press Cmd+Shift+5 → **Record Entire Screen** → Options → choose your microphone → Record.
7. Make a 10-second test first and check your voice is clear.

You can record each shot as its own clip and join them in iMovie. If you make a mistake, pause, say the sentence again and cut the bad part.

## Shots

### 1. The problem (0:00–0:23)
**Do:** Stay on the first page. Move the mouse slowly over **441 games**.

**Say:** "Before a match, League coaches need to know how the other team plays around Dragon and Baron. Today that means hours of video and a spreadsheet. RiftTempo builds it from GRID match data: 441 pro games, and every finding opens its evidence."

### 2. What stands out (0:23–0:48)
**Do:** Click **Cloud9 Kia**. Point at the green **Stands out** tags, then at **60%** and **League 50%** on the dragon card.

**Say:** "Let's scout Cloud9 the way an opponent would. RiftTempo compares them with the league and puts what stands out first. In 2026, Cloud9 secured 60 percent of dragons. The league median is 50. Every card shows its sample size and its margin of error."

### 3. The pattern (0:48–1:16)
**Do:** Set **Objective** to **Baron**. Scroll down to the card **Takes a dragon within 60s of 10% of enemy Barons** and point at it.

**Say:** "Now, Baron. Five times in 2026, an opponent took Baron and Cloud9 took a dragon within a minute. Cloud9 lost all five games. Five games is a small sample, and teams usually lose after giving up Baron anyway. So the app calls it a lead to review, not proof."

### 4. The evidence (1:16–1:31)
**Do:** Click **View evidence (49)** on that card. Point at the rows marked **●**. Click the first row, **vs LYON**.

**Say:** "So let's review it. These are all 49 Barons, and the marked rows are the five trades. One click opens the match at that exact moment."

### 5. The moment (1:31–2:01)
**Do:** Click **t-60s**, **t-15s**, then **Take**. Pause on each and point at the map.

**Say:** "Sixty seconds before Baron, nobody is near the pit. At fifteen seconds, LYON have four players there and Cloud9 have none. At the take, it's five against zero. Four seconds earlier, Cloud9 took their fourth drake, Dragon Soul. They were two thousand gold ahead, and they still lost the game."

### 6. Source (2:01–2:09)
**Do:** Click **GRID source references**.

**Say:** "Every moment keeps its GRID event IDs, so anyone can check it."

### 7. The plan (2:09–2:29)
**Do:** Paste the note into **Coaching note**. Click **Save to Cloud9 Kia playbook**. Click **Playbook** on the left. Click **Export report (.md)**.

**Say:** "I add a note, save it to the playbook, and export a report for the team. It all stays in this browser. Nothing is uploaded."

### 8. Built with JetBrains (2:29–2:52)
**Do:** Click **Cloud9 Kia**, then **Draft**, and point at **Blue side** and **Red side**. Then switch to WebStorm with the green tests.

**Say:** "Junie, JetBrains' coding agent, built this view: Cloud9 won 76 percent on blue side, and 50 on red. I ran the tests in PyCharm and WebStorm, and WebStorm found test files that were never type-checked. RiftTempo: see how your next opponent plays, with proof."

## Before uploading
- [ ] Under 3:00, voice clear, text readable
- [ ] No email address, notifications or personal tabs visible
- [ ] No music (or only music you have the rights to), no Riot or Cloud9 logos added
- [ ] YouTube: visibility **Public**, title `RiftTempo: LoL macro scouting from GRID data`
- [ ] Open the link in an Incognito window to confirm it plays
