# Demo video: recording guide

Target 2:50. Hard limit: under 2:55. Every number and click below was checked in the running app on 29 Dec 2026.

**The story:** a coach scouts Cloud9 Kia. The brief gives one question to decide, the evidence shows the exact moment, and the Fearless view shows what is left to pick. Do not say the Baron trade *causes* losses: teams usually lose after giving up a Baron anyway. Do not call it a special Cloud9 habit either: Cloud9 does it after 10% of enemy Barons, and the league figure is 12%.

## Before recording
1. Start the app from the `RiftTempo/frontend` folder: `npm run dev -- --port 5179 --strictPort`
2. Open a Chrome **Incognito** window at `http://localhost:5179`. Make it full screen with Ctrl+Cmd+F.
3. In PyCharm, run `analytics/tests/test_analytics.py` (40 should pass). In WebStorm, open `frontend/src/components/components.test.tsx`, run it (15 should pass) and leave the green results showing. Shot 8 shows this result. Both passed on 29 Dec; run them again if you closed the windows.
4. Turn on Do Not Disturb. Close mail, chat, other projects and anything private.
5. Press Cmd+Shift+5 → **Record Entire Screen** → Options → choose your microphone → Record.
6. Make a 10-second test first and check your voice is clear.

You can record each shot as its own clip and join them in iMovie. If you make a mistake, pause, say the sentence again and cut the bad part.

## Shots

### 1. The problem (0:00–0:20)
**Do:** Stay on the first page. Move the mouse slowly over **441 games**.

**Say:** "I'm Sohaib, and this is RiftTempo. Before a match, League coaches spend hours on video and spreadsheets to learn how the next opponent drafts and plays the map. RiftTempo does that counting for them, from GRID data: 441 pro games."

### 2. The brief (0:20–0:46)
**Do:** Click **Cloud9 Kia**, then **Match brief**. Point at the green question, then at the three cards, then at **League 46%**. Finish on the **Baron-for-dragon trade check**.

**Say:** "Let's scout Cloud9 the way an opponent would. This is the match brief: one page to print, with one question to decide. Below it are three points, each with its sample size and the league value. Cloud9 take 62 percent of Rift Heralds. The league figure is 46. These are fixed rules, not AI guesses."

### 3. The pattern (0:46–1:08)
**Do:** Click **Findings**. Set **Objective** to **Baron**. Scroll down to the card **Takes a dragon within 60s of 10% of enemy Barons** and point at it.

**Say:** "The brief also has a Baron trade to check. Five times in 2026, an opponent took Baron and Cloud9 took a dragon within a minute. Cloud9 lost all five games. Across all teams, only 7 of 37 such games were won. So it's a lead to review, not proof."

### 4. The evidence (1:08–1:17)
**Do:** Click **View evidence (49)** on that card. Point at the rows marked **●**. Click the first row, **vs LYON**.

**Say:** "So let's review it. The marked rows are those five trades, and one click opens the exact moment."

### 5. The moment (1:17–1:48)
**Do:** Click **t-60s**, **t-15s**, then **Take**. Pause on each and point at the map. At the end, click **Save to Cloud9 Kia playbook**.

**Say:** "Sixty seconds before Baron, nobody is near the pit. At fifteen seconds, LYON have four players there and Cloud9 have none. At the take, it's five against zero. Four seconds earlier, Cloud9 took their fourth drake, Dragon Soul. They were two thousand gold ahead, and they still lost the game. So the coach can ask: was the Soul worth the Baron?"

### 6. The draft (1:48–2:15)
**Do:** Click **Cloud9 Kia** on the left, then **Draft**. Point at the three game cards, then at **Repeats and changes**. Scroll to **What is left**. Type **Ezreal**, press Enter, type **Corki**, press Enter. Point at **Tactical**.

**Say:** "Next, the draft. In Fearless, a picked champion is gone for the whole series. Here is how Cloud9 change, from game one to games three to five. Karma is a common ban in every group. Now I mark Ezreal and Corki as used. Tactical has ten of twelve recorded champions left, and I can see which ones."

### 7. The report (2:15–2:25)
**Do:** Click **Playbook** on the left. Click **Export report (.md)**.

**Say:** "The moment I saved is in the playbook, and I can export a report for the team."

### 8. Built with JetBrains (2:25–2:50)
**Do:** Switch to WebStorm with the green tests.

**Say:** "Junie, JetBrains' coding agent, built the match brief and the Fearless view, with their tests. Its first brief printed empty bars, so we sent it back, and Junie fixed it. The tests also run in PyCharm and WebStorm. You can try the live demo now. RiftTempo: see how your next opponent plays, with proof."

## Before uploading
- [ ] Under 2:55, voice clear, text readable
- [ ] No email address, notifications, other projects or personal tabs visible
- [ ] No music (or only music you have the rights to), no Riot or Cloud9 logos added
- [ ] The live demo link works, because shot 8 mentions it
- [ ] YouTube: visibility **Public**, title `RiftTempo: LoL macro scouting from GRID data`
- [ ] Open the link in an Incognito window to confirm it plays
