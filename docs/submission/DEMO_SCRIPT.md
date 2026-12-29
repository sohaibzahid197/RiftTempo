# Demo video: recording guide

Target 2:52. Hard limit: under 2:55. Every number and click below was checked in the running app on 29 Dec 2026.

**The story:** a coach scouts Cloud9 Kia. The brief gives one question to decide, the evidence shows the exact moment, and the Fearless view shows what is left to pick. Do not say the Baron trade *causes* losses: teams usually lose after giving up a Baron anyway. Do not call it a special Cloud9 habit either: Cloud9 does it after 10% of enemy Barons, and the league figure is 12%.

## Before recording
1. Start the app from the `RiftTempo/frontend` folder: `npm run dev -- --port 5179 --strictPort`
2. Open a Chrome **Incognito** window at `http://localhost:5179`. Make it full screen with Ctrl+Cmd+F.
3. In PyCharm, run `analytics/tests/test_analytics.py` (40 should pass). In WebStorm, open `frontend/src/components/components.test.tsx`, run it (15 should pass) and leave the green results showing. Shot 8 shows this result. Both passed on 29 Dec; run them again if you closed the windows.
4. Open a second Chrome Incognito window at `https://sohaibzahid197.github.io/RiftTempo/` for the end of shot 8. Check that the address bar is visible. In full screen, use **View → Always Show Toolbar in Full Screen** if it is hidden.
5. Turn on Do Not Disturb. Close mail, chat, other projects and anything private.
6. Press Cmd+Shift+5 → **Record Entire Screen** → Options → choose your microphone → Record.
7. Make a 10-second test first and check your voice is clear.

You can record each shot as its own clip and join them in iMovie. If you make a mistake, pause, say the sentence again and cut the bad part.

## Shots

### 1. The problem (0:00–0:20)
**Do:** Stay on the first page. Move the mouse slowly over **441 games**.

**Say:** "I'm Sohaib, and this is RiftTempo. Before a match, League coaches spend hours on video and spreadsheets to learn how the next opponent drafts and plays the map. RiftTempo does that counting for them, from GRID data: 441 pro games."

### 2. The brief (0:20–0:46)
**Do:** Click **Cloud9 Kia**, then **Match brief**. Point at the green question while you read it, then at **62%** and **League 46%** on the first card.

**Say:** "Let's scout Cloud9 the way an opponent would. This is the match brief, one page to print. It asks one question: Cloud9 take Rift Herald more than the league, so do we contest it, or trade? Cloud9 take 62 percent. The league figure is 46. These are fixed rules, not AI guesses."

### 3. The pattern (0:46–1:08)
**Do:** Stay on the brief. Point at **Baron-for-dragon trade check**, then at **7 of 37**. Scroll only if you cannot see the card.

**Say:** "The brief also has a Baron trade to check. Five times in 2026, an opponent took Baron and Cloud9 took a dragon within a minute. Cloud9 lost all five games. Across all teams, only 7 of 37 such games were won. So it's a lead to review, not proof."

### 4. The evidence (1:08–1:17)
**Do:** In the same card, click **View evidence**. Point at the rows marked **●**. Click the first row, **vs LYON**.

**Say:** "So let's review it. The marked rows are those five trades, and one click opens the exact moment."

### 5. The moment (1:17–1:49)
**Do:** Click **t-60s**, **t-15s**, then **Take**. Pause on each and point at the map. At the end, click **Save to Cloud9 Kia playbook**.

**Say:** "Sixty seconds before Baron, nobody is near the pit. At fifteen seconds, LYON have four players there and Cloud9 have none. At the take, it's five against zero. Four seconds earlier, Cloud9 took their fourth drake, Dragon Soul. They were two thousand gold ahead, and they still lost the game. So Cloud9's own coach can ask: was the Soul worth the Baron?"

### 6. The draft (1:49–2:16)
**Do:** Click **Cloud9 Kia** on the left, then **Draft**. Point at **Ezreal** under Game 1, **Sejuani** under Games 3–5, then **Repeats and changes**. Scroll to **What is left**. Type **Ezreal**, press Enter, type **Corki**, press Enter. Point at **Tactical**.

**Say:** "Next, the draft. In Fearless, a picked champion is gone for the whole series. In game one, Cloud9 pick Ezreal most. In games three to five, it's Sejuani. Karma is a common ban in every group. Now I mark Ezreal and Corki as used. Tactical has ten of twelve recorded champions left."

### 7. The report (2:16–2:25)
**Do:** Click **Playbook** on the left. Click **Export report (.md)**.

**Say:** "The moment I saved is in the playbook, and I can export a report for the team."

### 8. Built with JetBrains (2:25–2:52)
**Do:** Show Junie's saved result for the match brief (2:25). Show the first printed brief with empty bars, labelled **Before** (2:31), then the fixed one, labelled **After** (2:34). Show the green tests in PyCharm, then WebStorm (2:38). When you say "You can try the live demo now", show the live demo with its address until the end.

**Say:** "Junie, JetBrains' coding agent, built the match brief and the Fearless view. Its first brief printed empty bars, so we sent it back, and Junie fixed it. The tests also run in PyCharm and WebStorm. You can try the live demo now. RiftTempo: see how your next opponent plays, with proof."

## Before uploading
- [ ] Under 2:55, voice clear, text readable
- [ ] No email address, notifications, other projects or personal tabs visible
- [ ] No music (or only music you have the rights to), no Riot or Cloud9 logos added
- [ ] The live demo link works, because shot 8 mentions it
- [ ] YouTube: visibility **Public**, title `RiftTempo: LoL macro scouting from GRID data`
- [ ] Open the link in an Incognito window to confirm it plays
