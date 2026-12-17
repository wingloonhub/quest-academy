# Quest Academy 🎓

A Year 4 learning app for **English, Bahasa and Maths**, built on exactly the
same stack as *The Haunted English Mansion* and *Bahasa Quest*: plain
HTML/CSS/JavaScript, no build step, GitHub → Vercel for hosting, Firebase for
email login + a cloud database.

**Sign in on any phone, tablet or computer with the same email and you get the
same players, scores, progress reports and Parent Report.**

## How it's organised

```
Subject   English · Bahasa · Maths          (the three cards on the menu)
  └ Module   e.g. English → Grammar, Maths → Operations   (+ 📊 module report)
      └ Topic    e.g. Grammar → Conjunctions, Operations → Multiplication   (+ 📊 topic report)
          └ Level   Level 1, Level 2, …     (you add these as worksheets come in)
              ├ 📝 Assessment       questions picked at random from the level's bank
              └ 📊 Progress report  score history, attempts, weak areas,
                                     last practice date, mastery status
```

There is a progress report at every step, so you can see where he's weak:

| Report | Where | Shows |
|---|---|---|
| **📊 Module report** | tap the 📊 card on every module page (e.g. Grammar) | each **topic** — average, best, levels mastered, weak areas — **weakest topic first**. *Full module report* adds the weak areas across the whole module, recent mistakes and a link to each topic report |
| **📊 Topic report** | tap the 📊 card on every topic page (e.g. Pronouns) | each **level** weakest first, and the **question types** he's weak at across the topic (e.g. *she*, *they*), weakest first. *Full topic report* adds every question type and recent mistakes |
| **📊 Progress report** | every level page | score history, attempts, weak areas, last practice date, mastery status |

| Part | Status |
|---|---|
| Login / create account / forgot password (email + password) | ✅ built |
| Cloud database — same results on every device, works offline and catches up | ✅ built |
| Players (several kids under one account) | ✅ built |
| Main menu → English · Bahasa · Maths | ✅ built |
| Dashboard: big **My points** panel (points available, what they’re worth in MYR at the admin’s cash value, on hold and used — tap it for the points history), Trophy Room and 🛍️ Shop cards | ✅ built |
| 🛍️ Shop → **Redeem cash** (parent approves on the admin page) · 📜 Points history | ✅ built — more shop items to come |
| Study Mode inside each subject: **By Module**, **By School Year** (Year 1–6) or **Quest Arena** (games) | ✅ built |
| Quest Arena → Maths → Multiple Blaster — times tables ×2 to ×10 (4 badges) · Meteor Mayhem — odd or even (3 badges) · Divide & Conquer — division, ×2 to ×11, monster fights (3 badges) · Bahasa → Kilat Kata — name the picture against the clock (4 badges) · 🏆 Trophy Room | ✅ built |
| Maths → 8 modules (Numbers & Place value, Operations, Fractions, Decimals & Percentages, Measurement, Geometry, Statistics & probability, Word problems, Mathematical reasoning) · Numbers & Place value → 2 topics (Comparing & Ordering Numbers, Odd & Even Numbers) · Operations → 6 topics (Addition, Subtraction, Multiplication, Division, Missing numbers, Mixed operations) · Fractions, Decimals & Percentages → Fractions (5 sub-topics: Understanding fractions, Fractions of quantities, Equivalent fractions, Comparing fractions, Fraction calculations), Decimals, Percentages · Measurement → Time | ✅ built |
| Maths levels ready: Numbers & Place value → Comparing & Ordering Numbers → Level 1: ascending & descending order, 2- to 4-digit (80 questions — tap the numbers into order, 15 per test) · Level 2: greater than, less than or equal to (80 multiple-choice >, <, =, 15 per test) · Odd & Even Numbers → Level 1: identify (Odd / Even multiple choice), count, patterns & reasoning (80 questions, 15 per test) · Operations → Addition → Level 1: 2- and 3-digit (50 questions, 10 per test) · Operations → Subtraction → Level 1: 2- and 3-digit, with and without borrowing (80 questions, 15 per test) · Level 2: 3–4 digits with borrowing (80 multiple-choice questions, every one needs borrowing — 3-digit once, 3-digit more than once, 4-digit − 3-digit and 4-digit − 4-digit — 15 per test) · Operations → Multiplication → Level 1: 1 digit × 1 digit (tables 2–10, 90 questions, 20 per test) · Level 2: 2 digits × 1 digit (80 questions, 15 per test) · Operations → Division → Level 1: dividing by 2 to 9, no remainders (80 questions, 15 per test) · Level 2: 2- and 3-digit, without regrouping (80 typed answers, 15 per test) · Level 3: 2- and 3-digit, with regrouping (80 typed answers, 15 per test; a wrong answer shows the short-division working) · Operations → Missing numbers → Level 1a: 3-digit addition & subtraction · Level 2a: multiplication & division, 1 to 11 times tables (80 questions each, 15 per test) · Fractions, Decimals & Percentages → Fractions → Understanding fractions → Level 2: represent fractions — tap the parts of a bar, circle or grid to shade the fraction, any parts are right (80 questions, 15 per test) · Level 1: shaded bars and circles drawn from their fractions, unshaded bars, numerators & denominators (80 questions, 15 per test) · Measurement → Time → Level 1: reading exact time · Level 2: quarter past, half past & quarter to, in words (multiple choice) · Level 3.1: minutes past & to, recognition (multiple choice) · Level 3.2: minutes past & to, application (written in words) — every question has a clock drawn from its time (80 questions each, 15 per test) · Mathematical reasoning → Equal groups → Level 1: identify groups & items in each group (80 word problems with two answer boxes, 15 per test) — not linked to a school year yet | ✅ loaded · Word problems → Addition & subtraction → Level 1: add or subtract, 2- and 3-digit numbers (80 story problems — decide whether to add or subtract, type the number; the unit such as *books* or *RM* is shown beside the box — 15 per test) |
| English → 7 modules (Grammar, Tenses & verbs, Vocabulary, Spelling, Punctuation & capitalisation, Reading comprehension, Writing) | ✅ built |
| English levels ready: Grammar → Conjunctions → Level 1: basics — and, but, or · Level 2: reason & result — because, so, since, as · Level 3: time & conditions — before, after, when, while, until, if, unless · Level 4: advanced & paired — although, though, even though, yet, either … or, neither … nor, both … and (80 typed questions each, 15 per test; the key’s “also acceptable” answers are accepted; Level 4’s paired questions have two boxes) · Grammar → Pronouns → Level 1: write the right pronoun — I, you, he, she, it, we, they (80 typed one-word answers, 15 per test) · Punctuation & capitalisation → Punctuation → Level 1: mixed full stops, questions & exclamation marks (80 multiple-choice questions, one sentence each, 15 per test — ending marks and marks inside speech; the marks are shown big with their names. Replaced the two-sentence version on 24 Oct 2026; any results from that one show as “Old Level 1 (removed)”) · Punctuation → Levels 2–6 (100 multiple-choice questions each, 15 per test, mixing the worksheet’s 4 themes): Level 2 Commas · Level 3 Apostrophes · Level 4 Quotation marks · Level 5 Colons & semicolons · Level 6 Hyphens, dashes & parentheses · Punctuation & capitalisation → Capital letters → Level 1: find the ONE word that needs a capital and type it correctly (80 sentences, 10 per test; the capital itself is checked — the keyboard gets a ⇧ key) — not linked to a school year yet. The first Conjunctions Level 1 (removed 23 Oct 2026) still shows in History & Analysis as “Old Level 1 (removed)”, and its points are kept | ✅ loaded |
| Module page → Topics + 📊 Module report (weakest topic first) · Topic page → Levels + 📊 Topic report (weakest level and question type first) · Level page → Assessment · Progress report | ✅ built — fills in as levels are added |
| Bahasa → 8 modules (Kata nama & kata ganti nama, Kata kerja & adjektif, Kata tugas, Pembentukan kata, Ayat & tatabahasa, Ejaan & Tanda baca, Pemahaman & Kosa kata, Penulisan) | ✅ built — topics and levels to come |
| Bahasa levels ready: Pembentukan kata → Kata dasar → Levels 1 to 4: kata kerja dasar bergambar, 15 random picture questions from banks of 20, 20, 18 and 16 (no word twice in a test). Imbuhan awalan, Imbuhan akhiran, Imbuhan apitan, Kata ganda, Kata majmuk and Penjodoh bilangan are waiting for their worksheets · Pemahaman & Kosa kata → Kosa kata (sub-topics) → Anggota badan → Level 1: Muka & Kepala, tap the part named in Bahasa on a drawn face (all 15 parts every test) · Level 2: the English word, tap the part and write it in Bahasa | ✅ built · Pemahaman & Kosa kata → Kosa kata → Hari dalam seminggu → Level 1: pilih & eja nama hari — 7 questions a test, every day once: choose the Bahasa word for the English day (7 shuffled choices) or hear the day and spell it (the spelling ones first) |
| More English and Maths topics, and Bahasa topics | ⏳ *coming soon* — same module → topic → level layout |
| History & Analysis, Parent Report (mastery grid for every module and level) — assessment history can't be cleared | ✅ built |
| 📋 **To do** for each subject: a card on the subject page (and a count on the menu) opens a list of 🆕 new levels (added in the last 14 days) not done yet, ⚪ levels not done yet and 🎯 levels done but not at 100% (lowest best first, with the points still to win). Each row opens its level | ✅ built |
| Assessments left part-way: saved after every answer and shown as **Unfinished** (how far he got) in History, the level, topic and module reports, the Parent Report and the AI report. Their answers count towards weak areas and mistakes, never towards a score, best, average, stars, mastery or points | ✅ built |
| Parent Report → 🤖 AI report for each subject, written by Claude: strength, weakness, details, how to improve, next steps and overall assessment, dated and saved | ✅ built (needs the setup below) |
| Installable on phones (Add to Home Screen) | ✅ built |

**Mastery status** for each level: *Not started → Needs practice → Developing →
Almost mastered → Mastered*. A level is **Mastered** when he scores **100%**,
or when the last 3 assessments in a row all score 80% or more. If a later
score drops, the status is worked out again from his latest results.

### Points

Points are earned only by **beating your own best score on a level**:

> points = (new best % − old best %) × the subject's *points per 1%*

| Attempt on a level | Score | Points at 1 per 1% |
|---|---|---|
| First try | 70% | +70 |
| Second try | 60% | 0 — below the best |
| Third try | 90% | +20 (90 − 70) |
| Fourth try | 90% | 0 — same as the best |

So repeating a level can never farm points, and one level pays at most
100 × the value — **until he's scored 100%**: after that, every replay that
scores **90% or more** earns a **+5 replay bonus** (a fixed 5, whatever the
points per 1%; none while the subject's points are switched off). This applies
to every level, now and in future (`REPLAY_BONUS` in `js/data.js`). The level
card, level page, question counter and results all say "replay: +5 for 90%+",
and each bonus shows in the points history as 🔁 Replay bonus.

**Max points are always shown** — on each level card ("up to 20 points"), in a
*Max points* box on the level page, next to the question counter during the
assessment, and on the results ("Next try: up to 20 points"). The max is
(100 − best %) × the subject's points per 1% from the admin page, so after
scoring 80% at 1 point per 1% the next try shows a max of 20. Points already earned keep the value they were earned at.

Assessment history **can't be cleared** — there's no clear button anywhere, so
scores, reports and points always add up. Deleting a whole player is on the
admin page only.

### Quest Arena (games)

Each subject's Study Mode has a third choice, **Quest Arena**. Maths has
**🎯 Multiple Blaster** (times tables ×2 to ×10, no ×1): a sum like 2 × 8 falls from the
sky and he types the answer on the number pad. The blaster fires by itself as soon as the
right answer is typed and shoots the sum down before it lands (there's no ✓ key, which
matters at 3 seconds). The sums are made up fresh every game: every table comes up in every
level, never twice in a row; no sum repeats in a game and no answer repeats in a level, so
7 × 8 and 8 × 7 can't share one. A miss shows the right answer. If the lives run out it
points him to Operations → Multiplication → Level 1.

| | Rule | Badge | Points |
|---|---|---|---|
| Lives | ❤️❤️❤️, full again at the start of every level; a wrong answer — or letting a sum land — costs one | | |
| Level 1 | 15 sums, each **takes 15 seconds to fall** | 🎯 **Blaster Cadet** (bronze) | **+50** the first win, then +5 per win |
| Level 2 | 15 more, **10 seconds to fall** | ⚡ **Blaster Ace** (silver) | **+50** the first win, then +5 per win |
| Level 3 | 15 more, **5 seconds to fall** | 💥 **Blaster Captain** (gold) | **+50** the first win, then +5 per win |
| Level 4 | 15 more, **only 3 seconds to fall** | 👑 **Master Blaster** (diamond) | **+50** the first win, then +5 per win |

Multiple Blaster replaced Beat the Clock, whose badges are gone. The points it paid stay in
the player's total (`RETIRED_GAMES` in `js/data.js`).

**☄️ Meteor Mayhem** (odd or even): numbers with 1 to 4 digits fall from the sky and he
taps **Odd** or **Even** before each one lands (keyboard: O / E or ← / →). The numbers are
made up fresh every game — never repeated within a game, never more than 3 odd or 3 even
in a row. A missed number explains itself ("4738 is even — it ends in 8"). If the lives
run out it points him to Numbers & Place value → Odd & Even Numbers → Level 1.

| | Rule | Badge | Points |
|---|---|---|---|
| Lives | ❤️❤️❤️, full again at the start of every level; a wrong tap — or letting a number land — costs one | | |
| Level 1 | 15 numbers, each **takes 10 seconds to fall** | ☄️ **Comet Catcher** (bronze) | **+50** the first win, then +5 per win |
| Level 2 | 15 more, **5 seconds to fall** | 🚀 **Rocket Ranger** (silver) | **+50** the first win, then +5 per win |
| Level 3 | 15 more, **only 3 seconds to fall** | 🪐 **Galaxy Guardian** (gold) | **+50** the first win, then +5 per win |

**🃏 Divide & Conquer** (division, ×2 to ×11, no ×1 or ÷1): a fight against a different
monster each level. His hero is a card thrower in a long coat, boy or girl to match his
player profile. A sum like 56 ÷ 7 shows above the number pad; a right answer goes in by
itself and his hero throws glowing power cards at the monster, taking one of its 12 lives.
A wrong answer or running out of time and the monster hits him, costing one of his 3 lives
(full again at the start of every level) and taking none of the monster's, so a level ends when the
monster's lives are gone. Every hit shows the cards flying or the monster's own attack
(a punch, a thrown shield or a web), a 💥 and the one hit flashing. Sums are made up fresh
every game:
all 10 tables come up in every level, never twice in a row, and a fact never repeats in a
game, so 56 ÷ 7 and 56 ÷ 8 can't both come up. If his lives run out it points him to
Operations → Division → Level 1.

| | Monster | Time | Badge | Points |
|---|---|---|---|---|
| Level 1 | Hulk, 1.5× the hero's height: attacks with a punch (12 lives) | **15 seconds** an answer | 💪 **Hulk Conqueror** (bronze) | **+50** the first win, then +5 per win |
| Level 2 | Zombie Captain America, the hero's height: attacks with a shield throw (12 lives) | **10 seconds** an answer | 🛡️ **Shield Conqueror** (silver) | **+50** the first win, then +5 per win |
| Level 3 | Zombie Spiderman: attacks with web shooting (12 lives) | **5 seconds** an answer | 🕸️ **Web Conqueror** (gold) | **+50** the first win, then +5 per win |

**⚡ Kilat Kata** (Bahasa, "Lightning Words"): a picture appears with 4 big word buttons and
he taps the right word before the clock runs out (keyboard: 1–4 or A–D). Nothing else to
read. A wrong tap or running out of time costs a life and shows the right word. Its pictures
come from the banks named in `banks` (for now the 74 Kata dasar pictures, until its own
questions arrive); each game deals 60 of them at random, and a word or picture never comes up
twice in a game. If his lives run out it points him to Pembentukan kata → Kata dasar.

| | Rule | Badge | Points |
|---|---|---|---|
| Lives | ❤️❤️❤️, full again at the start of every level; a wrong tap — or running out of time — costs one | | |
| Level 1 | 15 pictures, **12 seconds** each | 🦌 **Kancil Cerdik** (bronze) | **+50** the first win, then +5 per win |
| Level 2 | 15 more, **10 seconds** each | 🦅 **Helang Tangkas** (silver) | **+50** the first win, then +5 per win |
| Level 3 | 15 more, **8 seconds** each | 🐅 **Harimau Pantas** (gold) | **+50** the first win, then +5 per win |
| Level 4 | 15 more, **only 5 seconds** each | ⚡ **Juara Kilat** (diamond) | **+50** the first win, then +5 per win |

The Quest Arena shows each game as a tile with its badges won (like 🏅 1/3) and
the points up for grabs. Tapping a tile opens the game's page, which keeps the
words short: a table of what each level pays and its badge ("Points you can win"),
then Start. In **every game, now and in future**, winning a level opens a
popup with the points earned and one button to start the next level. There's no
way out of the popup (the phone's back button does nothing while it's open); ✕
Quit is only there during a level. The results screen shows everything won.

**Quest bonus, for every game now and in future:** winning all of a game's
levels pays a further **+50 points, once** (`QUEST_BONUS` in `js/data.js`). It's
worked out from the wins, so it arrives by itself, even for a player who won them
all before the bonus existed, and it can't be paid twice. Replaced games don't pay it.

Arena points add to the player's total; round wins are counted per device so two
devices can't double-count. A badge earned before points existed still credits
its first-win bonus. Points per round are set in `js/data.js` (`rounds[].points`).

Badges belong to the player, sync across devices (the first date earned is
kept) and live in the **🏆 Trophy Room** (on the main menu): earned badges in
colour with the date, locked ones greyed out with how to win them. They also
show in the Arena and the Parent Report. Games and
badges are set up in `js/data.js` (`GAMES`, `BADGES`).

### 🛍️ Shop and points history

The Shop is on the main menu. Everything in it is a **request a parent
approves**. Items: 💵 cash and 🎮 video game console time; more will be added.
**No item can be asked for without enough points** — Submit stays greyed out,
and the app refuses the request even if it somehow got through.

**💵 Redeem cash**

1. He types an amount in MYR (e.g. `5.00`). The screen shows how many points
   it uses, at the cash value you set on the admin page (e.g. MYR 0.10 per
   point → MYR 5.00 = 50 points).
2. **Submit** stays greyed out unless the amount is valid: more than 0, up to
   2 decimals, a whole number of points, and **no more points than he has
   available**. Tapping it asks him to confirm.
3. The points go **on hold** 🔒. On-hold points show on the menu, in the Shop
   and in the points history, and can't be spent again.
4. You **approve** or **reject** it on the admin page. Approve → the points
   are used up (remember to hand over the cash). Reject → the points go back.

**🎮 Video game console**

1. He types how many hours he wants (whole or half hours, e.g. `1` or `1.5`;
   quick buttons for ½, 1, 2… hours and "Use all"). The screen shows the points
   at the points-per-hour you set on the admin page (e.g. 50 per hour → 2 hours
   = 100 points; half an hour at an odd rate rounds up).
2. **Submit** stays greyed out unless it's valid — and never if the hours need
   **more points than he has available**. Tapping it asks him to confirm.
3. The points go **on hold** 🔒 until you **approve** (points used — let him
   play) or **reject** (points come back) on the admin page.

**Points available = earned − on hold − used − deducted.** If the cash value is 0.00 (or
the console points per hour is 0), that item is switched off and the Shop says
"ask a parent".

**📜 Points history** (tap the points panel on the menu, or the button in the
Shop) lists every change, newest first: points earned on each assessment
(old best → new best), Quest Arena wins, ⭐ bonus points from a parent (with
the reason), 🔻 points deducted by a parent (with the reason), and each
redemption — on hold, redeemed (−points) or not approved (returned).

Requests sync like everything else: if a request is approved on one device
and still pending on another, the decision wins.

### 🤖 AI reports (Parent Report)

Each subject with results has a **🤖 AI report** button in the Parent Report. Claude
reads that subject's saved results and writes a short report for parents. It opens with
**overall accuracy, top priorities and assessments reviewed**, then **1. Overall
Performance, 2. Performance by Topic** (result, status, what it tells us), **3. Weakness
Analysis** (each card shows the score and priority, the problem, the actual question,
the child's answer beside the correct answer, possible reason, how to teach and
improvement target) and **4. Recommended Practice Plan**, then how each weakness has
moved since the last report. It's dated and saved to the account, so it
shows on every device without paying again. A new one can only be made after a new
assessment, which keeps the cost down. Each new report is compared with the last one.

**Nothing in it is invented.** Accuracy and the topic table are worked out by the app.
Claude only judges each topic's status. It picks wrong answers by their number, and the
app fills in the exact question and answer, so a made-up example can't appear.

**⬇️ Download PDF** runs to as many pages as a complete analysis needs. After the main
report comes an optional appendix: question types, weakest first, and every wrong answer
by type, straight from the saved answers. It's made on the device, so nothing is sent or
charged, and it's the only place his name appears.

**What Claude sees:** the app keeps the latest 120 assessments. For the newest 20 in
each subject it keeps every question, answer and the seconds each one took; for older
ones, up to 8 wrong answers. Timing helps tell careless slips from real gaps. Timed games
save their totals and the sums missed. The child's name, your email, points and admin
notes are never sent.

**Setup (once):**

1. At console.anthropic.com create an account, add a small prepaid credit, and leave
   auto-reload off so spending can't go past it. Create an API key.
2. In Vercel → quest-academy → Settings → Environment Variables add
   `ANTHROPIC_API_KEY` (the key) and `ALLOWED_EMAILS` (the email you sign in to the
   app with). Anyone can create an account on the app, so only these emails can make
   reports. Separate several with commas.
3. Redeploy so the settings take effect.

The code is in `api/ai-report.js`; `package.json` only installs what it needs. The key
stays on Vercel. Never put it in the code, because the code is public.

### Admin page (parents only)

**Menu → 🔒 Admin** (bottom of the menu). The first time, it asks for the
account password, then you choose a **4–8 digit PIN**. After that the PIN
unlocks it on every device. The page has 4 tabs and always opens on Redemptions;
after you do something on a tab it stays on that tab.

**Redemptions**

- **approve or reject redemption requests** (the menu's Admin link and the tab
  show how many are waiting), and see past requests.

**Adjustments**

- **⭐ give bonus points** for things done outside the app — pick the player,
  type the points and a **reason** (required, e.g. "Read a book"; quick
  buttons for common ones), then confirm. The points go straight to his
  balance and show in his points history with the reason. Given one by
  mistake? Tap **Remove** on it in the list,
- **🔻 deduct points** — pick the player, type the points and a **reason**
  (required, with quick buttons for common ones), then confirm. The points come
  off his available balance and he sees the reason in his points history. You
  can't deduct more than he has available, and points on hold can't be deducted
  unless you reject that request first. "Earned" doesn't change. Deducted by
  mistake? Tap **Undo** on it in the list and the points come back.

**Setup**

- set **points per 1%** for English, Bahasa and Maths (0 switches a subject's
  points off; halves like 1.5 are fine),
- set the **💵 cash value of 1 point** in MYR with 2 decimals (e.g. 0.10 →
  1 point = MYR 0.10, so 100 points = MYR 10.00; 0.00 switches cash off).
  Requests already waiting keep the value they were made at,
- set the **🎮 points per hour** of video game console time (e.g. 50 → 1 hour
  = 50 points, 2 hours = 100; 0 switches console time off),
- see each player's points — available, on hold, used and earned,
- delete a player — the only place this can be done, and it asks for the
  admin PIN again before deleting (wrong PINs count towards the 60-second lock),
- change the PIN or lock the page. Leaving the page locks it again.

**Questions** — add assessments from Word, organise them, and remove questions. No code and no
"push code": what's added here reaches every device signed in to the account
straight away.

- **📄 Word templates** — one for each type of question, each with **⬇️ Word**
  and **📋 ChatGPT** (an instruction to paste into ChatGPT, so it writes the
  questions in that template's format): Multiple choice, Typed answers,
  Picture questions, Listening, Hear English write Bahasa, Put in order,
  Colour in — and All types in one file. They're made from `js/templates.js` by `templates/make-template.js`.
- **➕ Add a level from Word** — write the questions in a Word template, then:
  1. choose the subject and module, and the topic — or **New module**, **New
     topic**, or **New sub-topic** (inside an existing group of sub-topics, like
     Kosa kata, or a new group);
  2. give the level a title — it's numbered for you ("Level 3: …");
  3. choose the Word file → **Read the Word file**.
  The next page shows every question with its answer, picture and sound.
  Questions with a problem (no answer, an answer letter with no choice…) are
  left out and say why; untick **Add** on any other to leave it out. Set the
  **questions in each test** and the **type of assessment** (Objective = the
  child chooses or taps the answer, Subjective = types it, Mixed), try it with **▶ Try it**
  (nothing is saved, no points), then **✓ Add the level**. It shows as 🆕 New
  in the subject's To do list.
- **The template** — number every question (`1.`); choices `A.` to `H.`;
  `Answer: C` under the question (or an **Answer Key** at the end). No
  choices = a typed answer (`Also accept: …` for other right answers; a unit
  like "87 books" shows beside the box). Labelled blanks on one line make two
  or more answer boxes. A picture pasted under the question makes a picture
  question (`PICTURE: what it shows` above it says which picture goes there).
  `Spell: word` = listen and spell; `Say: word` = a 🔊 button that
  reads it aloud (in the subject's language); `Say in English: sing` reads it
  in English and `Say in Bahasa: nyanyi` in Malay — e.g. hear the English word,
  type the Bahasa one. A typed answer can list its other right forms:
  `Answer: nyanyi / menyanyi / bernyanyi`, or `Also accept: menyanyi, bernyanyi`;
  a wrong answer then shows "also right: …". Those hear-one-language, write-the-other
  questions (the Hear English, write Bahasa template) only go in **Bahasa → 🎧 Dengar &
  Terjemah**, and that module only takes them — checked when a level is added and when
  levels are dragged (`DATA.LISTEN_TRANSLATE`). The template's **➕ Add a level** opens
  Add a level already set to that module. `Clock: 3:45` and `Fraction picture: circle 3/8` make the
  app draw a clock or a shaded shape. `Correct order: a / b / c` (in the right
  order — the test mixes them up) = put in order, for numbers, words, days or
  steps. `Colour: bar, 8 parts` (or `circle, 6 parts`, `grid, 3 x 4`) with
  `Answer: 3` = tap parts to colour them in. Optional: `Explain: …`, and
  `Section A · name` lines to group questions (weak areas in the reports).
  `Correct answer: C`, `**bold**` and `- A)` (the way ChatGPT often writes)
  are read too. The templates have an example of each, and the worksheets in
  Materials are read the same way.
- **🗂️ Organise** — open a subject:
  - **⠿ Drag** a level (built-in or added) onto any topic in the subject — in
    another module too — and it moves there, at the end. Both topics are
    numbered again (Level 1, 2, 3…). Drag a topic added here onto another
    module or group (or onto a closed module's title) to move it with its
    levels. Mouse or finger. Results already done, and questions removed from
    the level, always move with it: an added level lists its old places in
    `was`, a built-in one is kept in `tree.placed` (its new topic, number and
    old places) — both become `DATA.MOVED`, the way built-in levels that
    moved keep their results.
  - **➕ New module** / **➕ Topic** / **➕ Group** / **➕ Sub-topic** make empty
    ones to drag levels into (or to choose in Add a level). Your son doesn't
    see an empty one until it has a level; a built-in topic or module emptied
    by moving its levels away is hidden from him too ("coming soon" ones stay).
  - **✏️** renames any module, group, topic or level title, built-in ones too
    (the level number stays automatic). A built-in name left empty goes back
    to the original. New names show everywhere, reports included.
  - **🗑️ Remove** (a confirm popup first) hides a module, group, topic or level
    — built-in ones too (`tree.hidden`). Everything removed waits in the
    **🗑️ Bin** at the bottom of the subject's page; **↩ Put back** returns it
    where it was, with whatever was removed with it. Results already done
    always stay in History and the reports.
  - **➕ Add questions** on any topic in the organiser (or ➕ beside a level added here):
    a popup takes a Word file as a new level, or as more questions for a level — then the
    check page, and back to the organiser. Titles typed as "Level 1: …" lose the "Level 1".
  - **➕ Add more questions** (on the page of a level added here): upload another
    Word file in the same template — any number of questions. They join the level
    (ones already in it are left out), with the same check page; each test still
    picks "Questions in each test" at random from all of them. Sections with a name
    the level already has join that weak area.
  - Tap any level to see all its questions; **Remove** takes one out of the
    tests, **Put back** returns it. A level's page can also move it (**Topic**)
    or remove it; levels added here also have their title, questions per test
    and type.

Forgot the PIN? Tap **Forgot the PIN?** and confirm the account password to
choose a new one. Five wrong PINs in a row lock the pad for 60 seconds.

#### Questions tab: one-time Firebase step

Added questions are kept in the account's own Firestore space
(`users/{id}/content` and `users/{id}/pics`), which the original database
rules don't allow yet. Once: **Firebase console → Firestore Database → Rules**,
replace everything with the contents of `firestore.rules` from this folder,
then **Publish**. Until then, adding a level says "Firebase didn't allow the
save" and nothing is added.

---

## What to upload

Upload **the contents of this `game` folder only** (the folder with `index.html`).
Don't upload the `Materials` folder.

```
game/
  index.html  vercel.json  firestore.rules  manifest.webmanifest
  service-worker.js  favicon.svg  README.md
  css/style.css
  api/...  (the AI report's server function)
  package.json
  icons/...
  img/...  (pictures used in questions)
  js/...   (including js/questions/)
```

## Step 1 — Put it on GitHub

1. Go to <https://github.com/new> and create a repository, e.g. `quest-academy`
   (Public or Private — both work with Vercel). Click **Create repository**.
2. On the new repo page click **uploading an existing file**.
3. Open the `game` folder on your PC, select **everything inside it** and drag
   it into the GitHub upload box (folders included).
4. Click **Commit changes**.

## Step 2 — Firebase (email login + cloud database)

Quest Academy uses its **own** Firebase project, separate from your other games.

1. <https://console.firebase.google.com> → **Add project** (e.g. `quest-academy`).
   Google Analytics can be skipped.
2. **Authentication** → *Get started* → **Sign-in method** → enable
   **Email/Password** → Save.
3. **Build → Firestore Database** → *Create database* → **Start in production
   mode** → location **asia-southeast1** (Singapore, closest) → *Enable*.
4. Firestore → **Rules** tab → replace everything with the contents of
   `firestore.rules` (in this folder) → **Publish**. This makes sure each
   account can only ever read and write its own data.
5. **Project settings** (gear icon) → **Your apps** → click the **`</>`** (Web)
   icon → give it a nickname → **Register app**. Firebase shows a
   `firebaseConfig = { ... }` block.
6. Open `js/firebase-config.js` and paste the 6 values between the quotes
   (apiKey, authDomain, projectId, storageBucket, messagingSenderId, appId).
   Save.
7. Re-upload **`js/firebase-config.js`** to GitHub (open the file on GitHub →
   pencil icon → paste → Commit).

> Until Step 2 is done the app still runs, but saves on one device only and
> has no login (it shows a "Try it on this device" button). Once it's done,
> **login is required** and that button disappears.

## Step 3 — Deploy on Vercel

1. <https://vercel.com> → **Add New… → Project**.
2. **Import** the repo from Step 1.
3. Leave everything default (Framework Preset: *Other*, no build command) →
   **Deploy**.
4. You get a live URL like `https://quest-academy.vercel.app`.

### One last Firebase setting (so login works on the live site)

Firebase console → **Authentication → Settings → Authorized domains → Add
domain** → paste the Vercel domain (e.g. `quest-academy.vercel.app`). Without
this, login is blocked on the live site.

## Step 4 — Use it

Open the Vercel URL, **Create an account** (the student name you type becomes
the first player), then pick a subject. Sign in with the same email on a phone
— everything follows. On a phone, use **Share → Add to Home Screen** (iPhone)
or **Install app** (Android) so it opens like a normal app.

---

## How the database works

- Each account has one document in Firestore at `users/{account id}` holding
  every player and every finished assessment (with the question-by-question
  details of the 20 most recent ones).
- Every change is saved on the device first, then synced. A sync **merges** the
  device's copy with the cloud copy — it never overwrites — so a phone and a
  computer used on the same day both keep their results.
- Sync runs after every finished assessment, when the app is reopened or comes
  back to the foreground, and when the internet comes back. The menu shows
  ☁️ *Saved to the cloud*, 📴 *Offline — will sync when back online*, etc.
- Deleting a player or clearing history is remembered, so it stays deleted on
  every device.
- An assessment in progress is saved after every answer ("unfinished", up to 30
  per player), so leaving part-way still leaves a record. When it's finished,
  the finished result replaces it on every device.
- Levels added on the admin page (📚 Questions) are kept beside it:
  `users/{id}/content/tree` (the modules, topics, levels and removed questions),
  `users/{id}/content/L_<level>` (one level's questions) and
  `users/{id}/pics/<id>` (one picture each). Each device keeps a copy, so the
  app opens offline.

---

## Adding a level (example: Maths → Operations → Addition → Level 1)

Easiest: **Admin → Questions → Add a level from Word** (above) — no code. The
steps below add a level in code instead (for question types Word can't make,
like clocks, ordering or colouring in).

Two files, same ids in both: **module → topic → level**.

**1. `js/data.js`** — add the level inside the topic (a new topic goes in the
module's `topics`, a new module in the subject's `modules`):

```js
{ id: "operations", label: "Operations", icon: "🧮", desc: "…", topics: [
    { id: "addition", label: "Addition", icon: "➕", desc: "…", levels: [
        { id: "level1", label: "Level 1", desc: "Adding 2- and 3-digit numbers", years: [3],
          catLabels: { ADD2: "2-digit sums", ADD3: "3-digit sums", MISS: "Missing numbers" } }
    ] }
] },
```

**2. `js/questions/maths.js`** — the assessment questions:

```js
window.QUESTIONS.maths = {
  operations: {            // module
    addition: {            // topic
      level1: [            // level
        { q: "What is 46 + 35?", options: ["81", "71", "711", "82"], answer: 0, cat: "ADD2",
          explain: "6 + 5 = 11 — write 1, carry 1. 4 + 3 + 1 = 8." },
        { typed: true, q: "347 + 285 = ___", word: "632", cat: "ADD3" },
        { typed: true, q: "___ + 25 = 60", word: "35", cat: "MISS" }
      ]
    }
  }
};
```

Saved results are keyed by `module | topic.level` (e.g. `grammar | conjunctions.level1`).
Never rename an id that has results saved against it — to move a level, list
its old → new ids in `MOVED` in `js/data.js` and saved results follow it.

Re-upload the changed files to GitHub — Vercel redeploys automatically.

Every level also has `added: "YYYY-MM-DD"` — the day it was added, so it shows as 🆕 New in the subject's To do list for 14 days (`DATA.NEW_DAYS`). Give every new level today's date.

Every level shows its number **and its title** wherever it's named — the assessment, results, History and reports — e.g. *Subtraction · Level 2: 3–4 digits with borrowing*. The title is the level's `desc` in `data.js`, so give every new level one.

### Question formats

| Format | Example |
|---|---|
| Multiple choice (`answer` = index of the right option; options are shuffled each time) | `{ q, options: [...], answer: 0 }` |
| Tap a part of a picture — it lights up, then check (`ART.tapPicture`: Wing's picture without its labels, `img/anggota/muka-map.png` says which part each spot is, `muka-01.png`… are the highlights; asked for an outer part like the mouth, a tap on the teeth counts as it); with `write: true` also type its name | `{ tap: "face", part: "rambut", q: "Di manakah rambut?", word: "rambut" }` |
| Shade a fraction — tap the parts of a drawn bar, circle or grid, then check; any parts are right, only how many counts | `{ shade: "bar", parts: 8, q: "Shade 6/8", word: "6/8" }` (or `shade: "grid", rows: 2, cols: 4`) |
| Typed answer — on-screen keyboard; **number pad** automatically when the answer is a number, decimal or fraction | `{ typed: true, q: "347 + 285 = ___", word: "632", alt: [...] }` |
| Listen and spell (British English voice for English, Malay voice for Bahasa) | `{ spelling: true, word: "because", hint: "…" }` |
| Reading passage — same `pid` + `passage` on each question, and `passageMode: true` on the level | `{ pid: "fox1", passage: "…", q, options, answer }` |
| Typed number with a unit beside the box (story problems): the child types only the number; the unit shows next to the box, in the correction and in the reports | `{ typed: true, q, word: "87", unit: "books" }` or `unitBefore: "RM"` |
| Picture above any question (shapes, clocks, scales…) | `visual: "<svg …>…</svg>"` |
| Picture file above a question, from `img/`. Give every version of the same picture, and pictures with the same answer or that look nearly alike, one `same:` key so they can't come up twice in a test | `{ q, pic: "img/kata_kerja/01.png", options, answer, same: "gambar01" }` |
| Several answer boxes (e.g. *Number of groups* + *Items in each group*) — tap a box, type, “Next box”; correct only if every box is right | `{ q: "story…", fields: [{ label: "Number of groups", word: "4" }, { label: "Items in each group", word: "6" }] }` |

**No repeats in a test:** an assessment or game never shows the same question
twice — including look-alikes with the same numbers and answer, such as
`6 × 7` and `7 × 6`, or two stories that are both 2 groups of 6. (To group
questions some other way, give them the same `same: "key"`.)

Optional on any question: `cat` (powers *weak areas* in the progress report —
give codes friendly names with `catLabels` on the level) and `explain` (shown
after a wrong answer).

`years: [3]` puts the level under **Year 3** in Study Mode → By School Year
(use several, e.g. `years: [3, 4]`, if it fits more than one year; a level
with no `years` only shows under By Module).

Optional on a level: `sessionSize: 20` (questions per assessment, default 10),
`passageMode: true, passageCount: 2`.

English and Bahasa work the same way: add modules to their `modules: [...]` list
in `js/data.js`, then topics and levels, and the questions (`js/questions/english.js`,
`js/questions/bahasa.js`).

---

## Previewing on the PC

The `.claude/launch.json` one folder up starts a small local server on port
5530 (needs Node.js): open <http://localhost:5530>.

## Where things live

| File | What it does |
|---|---|
| `js/data.js` | Subjects → modules → topics → levels, and `MOVED` for levels that changed place |
| `js/questions/*.js` | Assessment questions, per subject → module → topic → level |
| `js/store.js` | Players, saved results, points ledger, admin settings, merge logic (device + cloud) |
| `js/firebase.js` | Email login + cloud sync |
| `js/content.js` | Levels, questions and pictures added on the admin page (cloud + this device) |
| `js/docx-import.js` | Reads a Word file in the question template. Loaded only when adding a level |
| `js/templates.js` | The Word templates' text and ChatGPT instructions, shown on the Questions tab |
| `templates/*.docx` | The Word templates, one per type of question (made by `templates/make-template.js` from `js/templates.js`) |
| `js/report.js` | Mastery, level progress reports, topic reports, module reports, Parent Report, the results sent for AI reports |
| `api/ai-report.js` | Server function that asks Claude for an AI report |
| `js/report-pdf.js`, `js/vendor/` | Makes the AI report's PDF, with jsPDF. Loaded only when a parent downloads one |
| `js/ui.js` (admin section) | PIN-protected admin page: points per 1% for each subject |
| `js/ui.js` | Every screen |
| `js/art.js` | Crest, student avatars, owl mascot, subject badges |
| `css/style.css` | The night-sky academy theme (palette at the top) |
