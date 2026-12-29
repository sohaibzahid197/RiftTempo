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

**Say:** "Hi, I'm Sohaib. This is RiftTempo. Before a match, coaches watch hours of video. They want to know how the next team plays. RiftTempo does the counting. It uses GRID data from 441 pro games."

### 2. The brief (0:20–0:46)
**Do:** Click **Cloud9 Kia**, then **Match brief**. Point at the green question while you read it, then at **62%** and **League 46%** on the first card.

**Say:** "Let's study Cloud9. This is the match brief. It is one page. It asks one question. Do we fight for Rift Herald, or trade? Cloud9 take 62 percent. The league figure is 46. These are fixed rules, not AI guesses."

### 3. The pattern (0:46–1:08)
**Do:** Stay on the brief. Point at **Baron-for-dragon trade check**, then at **7 of 37**. Scroll only if you cannot see the card.

**Say:** "Now, the Baron trade. Five times in 2026, the enemy took Baron. Cloud9 took a dragon at almost the same time. Cloud9 lost all five games. All teams won only 7 of 37 games like this. This is not proof, but we should check it."

### 4. The evidence (1:08–1:17)
**Do:** In the same card, click **View evidence**. Point at the rows marked **●**. Click the first row, **vs LYON**.

**Say:** "These are the five trades. One click opens the real moment."

### 5. The moment (1:17–1:49)
**Do:** Click **t-60s**, **t-15s**, then **Take**. Pause on each and point at the map. At the end, click **Save to Cloud9 Kia playbook**.

**Say:** "One minute before Baron, nobody is near. At 15 seconds, LYON have four players there. Cloud9 have none. At the take, it is five against zero. Just before that, Cloud9 took Dragon Soul. They were ahead in gold, but they lost the game. Was the Soul worth the Baron?"

### 6. The draft (1:49–2:16)
**Do:** Click **Cloud9 Kia** on the left, then **Draft**. Point at **Ezreal** under Game 1, **Sejuani** under Games 3–5, then **Repeats and changes**. Scroll to **What is left**. Type **Ezreal**, press Enter, type **Corki**, press Enter. Point at **Tactical**.

**Say:** "Next, the draft. In Fearless, a picked champion is gone for the series. In game one, Cloud9 pick Ezreal most. In games three to five, it is Sejuani. Karma is often banned. I mark Ezreal and Corki as used. Tactical has ten of twelve champions left."

### 7. The report (2:16–2:25)
**Do:** Click **Playbook** on the left. Click **Export report (.md)**.

**Say:** "My saved moment is in the playbook. I can export a report for the team."

### 8. Built with JetBrains (2:25–2:52)
**Do:** Show Junie's saved result for the match brief (2:25). Show the first printed brief with empty bars, labelled **Before** (2:31), then the fixed one, labelled **After** (2:34). Show the green tests in PyCharm, then WebStorm (2:38). When you say "You can try the live demo now", show the live demo with its address until the end.

**Say:** "Junie, from JetBrains, built the brief and the Fearless view. The first printed bars were empty. We sent it back. Junie fixed it. The tests pass in PyCharm and WebStorm. You can try the live demo now. RiftTempo. Know your next opponent, with proof."

## Before uploading
- [ ] Under 2:55, voice clear, text readable
- [ ] No email address, notifications, other projects or personal tabs visible
- [ ] No music (or only music you have the rights to), no Riot or Cloud9 logos added
- [ ] The live demo link works, because shot 8 mentions it
- [ ] YouTube: visibility **Public**, title `RiftTempo: LoL macro scouting from GRID data`
- [ ] Open the link in an Incognito window to confirm it plays
