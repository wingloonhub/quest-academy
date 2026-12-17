/* templates.js — the Word templates for Admin → 📚 Questions → Add a level from Word, one for each type
   of question, each with an instruction to copy into ChatGPT (Wing, 2026-12-12: "segregate by template..
   so i can get chatgpt to fill for me").

   Used by the admin page (the list of templates, "📋 ChatGPT instruction") and by
   templates/make-template.js, which builds the .docx files from the same text — change it here, then
   run make-template.js again. js/docx-import.js reads every template (and any mix of them).

   Each template: { id, file, title, style, blurb, prompt, rules: [[what, [example lines], note]], examples }
   In `examples`, "" is a gap, "## …" a section line, "[[pic:<name>]]" a picture made by make-template.js. */
(function (root) {
  "use strict";
  const PLAIN = "- Plain text only: no bold, no tables, no headings, no notes before or after. Number the questions 1, 2, 3… with one empty line between them. No two questions the same.";
  const START = (what) => `Write [10] ${what} about [TOPIC] for a [9]-year-old, in [English].`;

  const TEMPLATES = [
    {
      id: "mcq", file: "multiple-choice.docx", title: "Multiple choice", style: "Objective",
      blurb: "Choices A to D (or True / False). Clocks and fraction pictures too.",
      prompt: [
        START("multiple-choice questions"),
        "",
        "Use exactly this format for every question:",
        "",
        "1. The question",
        "A. choice",
        "B. choice",
        "C. choice",
        "D. choice",
        "Answer: B",
        "Explain: one short sentence saying why",
        "",
        "Rules:",
        "- 4 choices, exactly one of them right. Mix up which letter is right.",
        "- \"Explain:\" is optional.",
        "- For telling the time, add a line \"Clock: 3:45\" under the question. The app draws the clock, so don't write the time in the question.",
        "- For a fraction picture, add a line \"Fraction picture: circle 3/8\" (or bar 3/8) under the question. The app draws it.",
        PLAIN
      ].join("\n"),
      rules: [
        ["A question", ["1. Which word is a noun?"], "Start every question with its number and a full stop."],
        ["Choices", ["A. quickly", "B. happy", "C. garden", "D. run"], "Letters A to H — one per line, or all on one line."],
        ["The answer", ["Answer: C"], "The letter of the right choice."],
        ["True or false", ["A. True", "B. False"], "Just two choices."],
        ["A clock", ["Clock: 3:45"], "Under the question — the app draws the clock."],
        ["A fraction picture", ["Fraction picture: circle 3/8"], "Or bar 3/8 — the app draws it."],
        ["Help after a wrong answer", ["Explain: A garden is a place."], "Optional."],
      ],
      examples: [
        "1. Which word is a noun?", "A. quickly", "B. happy", "C. garden", "D. run", "Answer: C", "Explain: A garden is a place, so it is a noun.", "",
        "2. Which number is the largest?", "A. 4,507     B. 4,750     C. 4,075     D. 4,705", "Answer: B", "",
        "3. What time is it?", "Clock: 3:45", "A. 3:45", "B. 9:15", "C. 4:45", "D. 3:09", "Answer: A", "",
        "4. What fraction of the circle is shaded?", "Fraction picture: circle 3/8", "A. 3/8", "B. 5/8", "C. 3/5", "D. 8/3", "Answer: A", "",
        "5. The sun is a star.", "A. True", "B. False", "Answer: A"
      ]
    },
    {
      id: "typed", file: "typed-answers.docx", title: "Typed answers", style: "Subjective",
      blurb: "The child types the answer. Units, other right answers, two boxes.",
      prompt: [
        START("questions") + " The child types the answer — there are no choices.",
        "",
        "Use exactly this format for every question:",
        "",
        "1. The question",
        "Answer: the answer",
        "Also accept: another right answer / another right answer",
        "Explain: one short sentence saying why",
        "",
        "Rules:",
        "- Answers are short: a number, a word or a few words.",
        "- \"Also accept:\" only when another answer is also right. \"Explain:\" is optional.",
        "- For a word problem, write the unit after the number: \"Answer: 87 books\" or \"Answer: RM125\".",
        "- For a question with two answers, add a line with a label and a blank for each, e.g. \"Number of groups: ___   Items in each group: ___\", then \"Answer: 4 / 6\" in the same order.",
        "- For telling the time, add a line \"Clock: 7:30\" under the question. The app draws the clock.",
        PLAIN
      ].join("\n"),
      rules: [
        ["A question", ["1. 58 + 29 = ___"], "No choices — the child types the answer."],
        ["The answer", ["Answer: 87"], "A number, a word or a few words."],
        ["Other right answers", ["Also accept: eighty-seven"], "Separate several with /"],
        ["A unit beside the box", ["Answer: 87 books", "Answer: RM125"], "Found by itself. \"Unit: none\" turns it off."],
        ["Two or more boxes", ["Number of bags: ___   Sweets in each bag: ___", "Answer: 4 / 6"], "Label each blank; answers in the same order."],
        ["A clock", ["Clock: 7:30"], "Under the question — the app draws the clock."],
      ],
      examples: [
        "1. 58 + 29 = ___", "Answer: 87", "",
        "2. Ali has 125 marbles. He gives away 38. How many marbles does he have left?", "Answer: 87 marbles", "Explain: 125 − 38 = 87", "",
        "3. She ___ her teeth every morning.", "Answer: brushes", "Also accept: cleans", "",
        "4. 24 sweets are shared equally into 4 bags.", "Number of bags: ___   Sweets in each bag: ___", "Answer: 4 / 6", "",
        "5. What time does the clock show?", "Clock: 7:30", "Answer: 7:30"
      ]
    },
    {
      id: "picture", file: "picture-questions.docx", title: "Picture questions", style: "Objective or subjective",
      blurb: "A picture you paste under each question, with choices or a typed answer.",
      prompt: [
        START("picture questions") + " Each question has a picture, which I will paste in myself.",
        "",
        "Use exactly this format for every question:",
        "",
        "1. The question",
        "PICTURE: what the picture shows, in one short line",
        "A. choice",
        "B. choice",
        "C. choice",
        "D. choice",
        "Answer: B",
        "",
        "Rules:",
        "- The PICTURE line says exactly which picture to use, e.g. \"PICTURE: a cat sleeping on a chair\". The question itself must not give the answer away.",
        "- For a question where the child types the answer instead, leave out A to D and write \"Answer: the word\".",
        PLAIN
      ].join("\n"),
      rules: [
        ["A question", ["1. How many squares are shaded?"], "Start every question with its number and a full stop."],
        ["Which picture", ["PICTURE: 10 squares, 4 shaded"], "Written by ChatGPT. Paste the picture on the line under it."],
        ["Choices or a typed answer", ["A. 3   B. 4   C. 5   D. 6", "Answer: B"], "Leave out A–D for a typed answer: Answer: 7"],
      ],
      note: "Paste each picture on the line under its PICTURE: line (PNG or JPG). A question still missing its picture is left out and listed for you.",
      examples: [
        "1. How many squares are shaded?", "PICTURE: 10 squares, 4 shaded", "[[pic:squares]]", "A. 3     B. 4     C. 5     D. 6", "Answer: B", "",
        "2. How many dots are there?", "PICTURE: 7 dots", "[[pic:dots]]", "Answer: 7"
      ]
    },
    {
      id: "listening", file: "listening.docx", title: "Listening", style: "Objective or subjective",
      blurb: "The app reads aloud: listen and spell, or listen and answer.",
      prompt: [
        START("listening questions") + " The app reads words aloud and the child listens.",
        "",
        "Use these two kinds of question:",
        "",
        "Spelling — the app reads the word aloud and the child spells it:",
        "1. Spell: beautiful",
        "",
        "Listen and answer — the app reads the \"Say:\" line aloud, then the child picks the answer:",
        "2. Which word did you hear?",
        "Say: elephant",
        "A. elephant",
        "B. element",
        "C. elegant",
        "D. eleven",
        "Answer: A",
        "",
        "Rules:",
        "- \"Spell:\" is one word, letters only.",
        "- The words on the \"Say:\" line must not be written in the question.",
        "- For listen and answer, the child can type instead: leave out A to D and write \"Answer: the word\".",
        PLAIN
      ].join("\n"),
      rules: [
        ["Listen and spell", ["1. Spell: beautiful"], "The app reads the word; the child spells it with letter tiles."],
        ["Listen and answer", ["2. Which word did you hear?", "Say: elephant", "A. elephant   B. element   C. elegant", "Answer: A"], "A 🔊 button reads the Say: line aloud."],
        ["…with a typed answer", ["Say: Ali has three red balls.", "Answer: 3"], "Leave out the choices."],
      ],
      examples: [
        "1. Spell: beautiful", "",
        "2. Spell: because", "",
        "3. Which word did you hear?", "Say: elephant", "A. elephant", "B. element", "C. elegant", "D. eleven", "Answer: A", "",
        "4. How many balls does Ali have?", "Say: Ali has three red balls and two blue kites.", "Answer: 3", "Also accept: three"
      ]
    },
    {
      // Wing, 2026-12-17: "hear the voice in english, but have to type the bahasa word … nyanyi or menyanyi
      // or bernyanyi .. also consider correct"
      id: "translate", file: "hear-english-write-bahasa.docx", title: "Hear English, write Bahasa", style: "Subjective",
      blurb: "Only for Bahasa → Dengar & Terjemah. The app says an English word; the child types it in Bahasa Melayu. More than one right answer (nyanyi, menyanyi, bernyanyi).",
      note: "In the app: Add a level from Word → Bahasa → Dengar & Terjemah, then a topic (e.g. Kata kerja, Haiwan, Makanan — or a new one). This template is only for Dengar & Terjemah, and Dengar & Terjemah only takes this template.",
      only: { subjectId: "bahasa", moduleId: "dengar_terjemah" },
      prompt: [
        "Write [20] questions for a [9]-year-old learning Bahasa Melayu, on [TOPIC — e.g. action words, things at home, animals, food]. The app says an English word aloud, and the child types it in Bahasa Melayu.",
        "",
        "Use exactly this format for every question:",
        "",
        "1. Say in English: sing",
        "Answer: nyanyi",
        "Also accept: menyanyi / bernyanyi",
        "",
        "Rules:",
        "- \"Say in English:\" is one English word, or a short phrase like \"brush your teeth\".",
        "- \"Answer:\" is the Bahasa Melayu word. For an action word, use the root word (kata dasar).",
        "- \"Also accept:\" lists every other Bahasa Melayu word that is also right, with \" / \" between: the same word with imbuhan (me-, ber-…), or another word that means the same. Leave the line out if there is none.",
        "- Malaysian Bahasa Melayu spelling, not Indonesian. Words a [9]-year-old knows.",
        "- Don't write the Bahasa Melayu word anywhere else.",
        PLAIN
      ].join("\n"),
      rules: [
        ["A question", ["1. Say in English: sing"], "The app says the English word aloud (🔊) and shows “Listen, then write it in Bahasa Melayu.”"],
        ["The Bahasa answer", ["Answer: nyanyi"], "For an action word, the root word (kata dasar)."],
        ["Other right answers", ["Also accept: menyanyi / bernyanyi"], "Every other word that counts as right, with \" / \" between. Capital letters don't matter."],
        ["Choices instead of typing", ["A. nyanyi   B. tari   C. lari   D. baca", "Answer: A"], "Optional — the child picks the Bahasa word."],
        ["The other way round", ["1. Say in Bahasa: nyanyi", "Answer: sing"], "Optional — hear Bahasa, write English."],
      ],
      examples: [
        "1. Say in English: sing", "Answer: nyanyi", "Also accept: menyanyi / bernyanyi", "",
        "2. Say in English: dance", "Answer: tari", "Also accept: menari", "",
        "3. Say in English: run", "Answer: lari", "Also accept: berlari", "",
        "4. Say in English: swim", "Answer: renang", "Also accept: berenang", "",
        "5. Say in English: write", "Answer: tulis", "Also accept: menulis", "",
        "6. Say in English: read", "Answer: baca", "Also accept: membaca", "",
        "7. Say in English: cook", "Answer: masak", "Also accept: memasak", "",
        "8. Say in English: jump", "Answer: lompat", "Also accept: melompat", "",
        "9. Say in English: play", "Answer: main", "Also accept: bermain", "",
        "10. Say in English: sleep", "Answer: tidur"
      ]
    },
    {
      id: "order", file: "put-in-order.docx", title: "Put in order", style: "Objective",
      blurb: "Tap numbers, words or steps into the right order.",
      prompt: [
        START("\"put in order\" questions") + " The child taps the items into the right order.",
        "",
        "Use exactly this format for every question:",
        "",
        "1. Arrange the numbers from smallest to largest.",
        "Correct order: 4,075 / 4,507 / 4,705 / 4,750",
        "",
        "Rules:",
        "- Write the items in the CORRECT order, with \" / \" between them. The app mixes them up for the child.",
        "- 3 to 6 items in each question.",
        "- It can be numbers (smallest to largest, or largest to smallest), words that make a sentence, days, months, or the steps of a story or a life cycle.",
        "- Only one order can be right. For days or months, say where to start (\"starting with Monday\"); otherwise the question must not give the order away.",
        PLAIN
      ].join("\n"),
      rules: [
        ["A question", ["1. Arrange the numbers from smallest to largest."], "What to put in order. Only one order can be right — for days or months, say where to start."],
        ["The right order", ["Correct order: 4,075 / 4,507 / 4,705 / 4,750"], "The right order, with \" / \" between. The app mixes them up."],
        ["Words, days, steps", ["Correct order: She / goes / to / school"], "2 to 8 items (3 to 6 is best)."],
      ],
      examples: [
        "1. Arrange the numbers from smallest to largest.", "Correct order: 4,075 / 4,507 / 4,705 / 4,750", "",
        "2. Arrange the numbers from largest to smallest.", "Correct order: 88 / 72 / 65 / 47 / 29", "",
        "3. Put the words in order to make a sentence.", "Correct order: She / goes / to / school / by / bus", "",
        "4. Put the days in order, starting with Monday.", "Correct order: Monday / Tuesday / Wednesday / Thursday / Friday"
      ]
    },
    {
      id: "colour", file: "colour-in.docx", title: "Colour in", style: "Objective",
      blurb: "Tap parts of a bar, circle or grid to colour a fraction.",
      prompt: [
        START("colouring questions on fractions").replace(" about [TOPIC]", ""),
        "The child taps parts of a shape to colour them in.",
        "",
        "Use exactly this format for every question:",
        "",
        "1. Colour 3/8 of the bar.",
        "Colour: bar, 8 parts",
        "Answer: 3",
        "",
        "Rules:",
        "- The \"Colour:\" line is the shape: \"bar, 8 parts\" or \"circle, 6 parts\" (2 to 12 parts), or \"grid, 3 x 4\" (up to 6 x 6).",
        "- The answer is how many parts to colour.",
        "- Use fractions the shape can show, e.g. 1/2 of a bar of 8 parts is 4 parts.",
        PLAIN
      ].join("\n"),
      rules: [
        ["A question", ["1. Colour 3/8 of the bar."], "Start every question with its number and a full stop."],
        ["The shape", ["Colour: bar, 8 parts", "Colour: circle, 6 parts", "Colour: grid, 3 x 4"], "Bar or circle: 2 to 12 parts. Grid: up to 6 x 6."],
        ["The answer", ["Answer: 3"], "How many parts to colour (or a fraction, e.g. 1/2)."],
      ],
      examples: [
        "1. Colour 3/8 of the bar.", "Colour: bar, 8 parts", "Answer: 3", "",
        "2. Colour 1/3 of the circle.", "Colour: circle, 6 parts", "Answer: 2", "",
        "3. Colour 1/4 of the grid.", "Colour: grid, 3 x 4", "Answer: 3", "",
        "4. Colour half of the bar.", "Colour: bar, 10 parts", "Answer: 1/2"
      ]
    }
  ];

  // Every type in one file (worksheets that mix them).
  const ALL = {
    id: "all", file: "all-types.docx", title: "All types in one file", style: "Mixed",
    blurb: "Every kind together — for worksheets that mix them.",
    prompt: null,
    rules: [].concat(
      [["Sections (weak areas)", ["Section A · Borrowing once"], "Optional. Questions under it are grouped in the reports."]],
      [["All answers at the end", ["Answer Key", "1. C   2. 87   3. B"], "Instead of \"Answer:\" under each question."]]
    ),
    examples: [
      "## Section A · Multiple choice",
      "1. Which word is a noun?", "A. quickly", "B. happy", "C. garden", "D. run", "Answer: C", "Explain: A garden is a place, so it is a noun.", "",
      "2. What time is it?", "Clock: 3:45", "A. 3:45     B. 9:15     C. 4:45     D. 3:09", "Answer: A", "",
      "## Section B · Typed answers",
      "3. Ali has 125 marbles. He gives away 38. How many marbles does he have left?", "Answer: 87 marbles", "Explain: 125 − 38 = 87", "",
      "4. 24 sweets are shared equally into 4 bags.", "Number of bags: ___   Sweets in each bag: ___", "Answer: 4 / 6", "",
      "## Section C · Pictures, sounds, order and colour",
      "5. How many squares are shaded?", "[[pic:squares]]", "A. 3     B. 4     C. 5     D. 6", "Answer: B", "",
      "6. Spell: beautiful", "",
      "7. Which word did you hear?", "Say: elephant", "A. elephant     B. element     C. elegant     D. eleven", "Answer: A", "",
      "8. Arrange the numbers from smallest to largest.", "Correct order: 4,075 / 4,507 / 4,705 / 4,750", "",
      "9. Colour 3/8 of the bar.", "Colour: bar, 8 parts", "Answer: 3"
    ]
  };

  root.QA_TEMPLATES = { list: TEMPLATES, all: ALL, folder: "templates/" };
})(typeof window !== "undefined" ? window : globalThis);
