// Builds templates/questions-template.docx — the Word template for Admin → Questions → Add a level from Word.
// Not part of the app. To change the template: in any folder, `npm install docx@9`, then from that folder
//   node "<path to>/templates/make-template.js" "<path to>/templates/questions-template.docx"
// and check the result reads correctly (Admin → Questions → Add a level from Word → ▶ Try it).
const fs = require("fs"), zlib = require("zlib");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType,
  BorderStyle, AlignmentType, HeadingLevel
} = require(require.resolve("docx", { paths: [process.cwd()] }));

/* ---------- a small PNG for the picture example: 10 squares, 4 shaded ---------- */
function png(w, h, pixel) {
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) {
    raw[y * (w * 3 + 1)] = 0;
    for (let x = 0; x < w; x++) { const c = pixel(x, y), o = y * (w * 3 + 1) + 1 + x * 3; raw[o] = c[0]; raw[o + 1] = c[1]; raw[o + 2] = c[2]; }
  }
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type), data]);
    const crc = Buffer.alloc(4); crc.writeUInt32BE(zlib.crc32(td) >>> 0);
    return Buffer.concat([len, td, crc]);
  };
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]);
}
const S = 56, G = 8, PAD = 10, COLS = 5, ROWS = 2;
const W = PAD * 2 + COLS * S + (COLS - 1) * G, H = PAD * 2 + ROWS * S + (ROWS - 1) * G;
const shaded = new Set([0, 1, 5, 6]);
const squares = png(W, H, (x, y) => {
  const cx = x - PAD, cy = y - PAD;
  if (cx < 0 || cy < 0) return [255, 255, 255];
  const col = Math.floor(cx / (S + G)), row = Math.floor(cy / (S + G)), ix = cx % (S + G), iy = cy % (S + G);
  if (col >= COLS || row >= ROWS || ix >= S || iy >= S) return [255, 255, 255];
  if (ix < 3 || iy < 3 || ix >= S - 3 || iy >= S - 3) return [40, 52, 110];
  return shaded.has(row * COLS + col) ? [242, 170, 40] : [255, 255, 255];
});

/* ---------- the document ---------- */
const FONT = "Arial", MONO = "Consolas";
const p = (text, o = {}) => new Paragraph({ spacing: { after: o.after == null ? 80 : o.after, before: o.before || 0 }, alignment: o.align,
  children: [].concat(text).map(t => typeof t === "string" ? new TextRun({ text: t, font: FONT, size: o.size || 22, bold: o.bold, color: o.color, italics: o.italics }) : t) });
const run = (text, o = {}) => new TextRun({ text, font: o.mono ? MONO : FONT, size: o.size || 22, bold: o.bold, color: o.color, italics: o.italics });
// a question line, exactly as the app reads it
const q = (text) => new Paragraph({ spacing: { after: 40 }, children: [new TextRun({ text, font: FONT, size: 24 })] });
const gap = () => new Paragraph({ spacing: { after: 120 }, children: [] });
const section = (text) => new Paragraph({ spacing: { before: 240, after: 120 }, children: [new TextRun({ text, font: FONT, size: 26, bold: true, color: "1F3A8A" })] });

const TW = 9638;                         // A4 width less 2 cm margins each side, in DXA
const C1 = 3100, C2 = TW - C1;
const border = { style: BorderStyle.SINGLE, size: 4, color: "C9D1EA" };
const borders = { top: border, bottom: border, left: border, right: border };
const cell = (children, w, fill) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders,
  shading: fill ? { type: ShadingType.CLEAR, color: "auto", fill } : undefined,
  margins: { top: 80, bottom: 80, left: 120, right: 120 }, children });
const lines = (arr) => arr.map(t => new Paragraph({ spacing: { after: 20 }, children: [run(t, { mono: true, size: 20 })] }));
const row = (what, example, note) => new TableRow({ children: [
  cell([p(what, { bold: true, after: note ? 40 : 0 })].concat(note ? [p(note, { size: 18, color: "555555", after: 0 })] : []), C1),
  cell(lines(example), C2)
] });
const guide = new Table({
  width: { size: TW, type: WidthType.DXA }, columnWidths: [C1, C2],
  rows: [
    new TableRow({ tableHeader: true, children: [cell([p("To make…", { bold: true, after: 0, color: "FFFFFF" })], C1, "1F3A8A"), cell([p("Write it like this", { bold: true, after: 0, color: "FFFFFF" })], C2, "1F3A8A")] }),
    row("A question", ["1. 395 − 188 = ?"], "Start every question with its number and a full stop."),
    row("Multiple choice", ["A. 7     B. 217     C. 207     D. 205", "Answer: C"], "Letters A to H — on one line, or one per line."),
    row("A typed answer", ["Answer: 207", "Also accept: two hundred and seven"], "No letters = the child types the answer. Separate other right answers with /"),
    row("A unit beside the box", ["Answer: 87 books", "Answer: RM125"], "Found by itself. Write “Unit: none” to turn it off."),
    row("Two or more boxes", ["Number of bags: ___   Sweets in each bag: ___", "Answer: 4 / 6"], "Label each blank on one line; answers in the same order, split by /"),
    row("A picture question", ["(paste the picture on the line under the question)"], "PNG or JPG. Only the first picture of a question is used."),
    row("Listen and spell", ["8. Spell: beautiful"], "The device reads the word aloud; the child spells it with letter tiles."),
    row("Hear a word, then answer", ["Say: elephant"], "Under the question: a 🔊 button reads it aloud. Add choices or an answer as usual."),
    row("Help after a wrong answer", ["Explain: 125 − 38 = 87"], "Optional."),
    row("Sections (weak areas)", ["Section A · Borrowing once"], "Optional. Questions under it are grouped in the reports."),
    row("All answers at the end", ["Answer Key", "1. C   2. 87   3. B"], "Instead of “Answer:” under each question."),
  ]
});

const children = [
  p("Quest Academy — question template", { bold: true, size: 36, after: 120, color: "1F3A8A" }),
  p([run("How to use it: write your questions under the line "), run("QUESTIONS START HERE", { bold: true }), run(", save, then upload the file in the app: "), run("Admin → Questions → Add a level from Word", { bold: true }), run(". The app shows every question with its answer to check before anything is added.")], { after: 120 }),
  p([run("Everything above that line is help only — the app ignores it. The 9 examples below the line can be uploaded as they are to try it out; then delete them and write your own.")], { after: 120 }),
  p([run("Objective or subjective? ", { bold: true }), run("You choose it in the app when you upload. All multiple choice = objective, all typed answers = subjective, some of each = mixed.")], { after: 200 }),
  guide,
  p([run("Tips: ", { bold: true }), run("one question per number · the app picks questions at random for each test and never shows the same one twice · questions with a problem (no answer, an answer letter with no choice) are left out and listed for you.")], { before: 160, after: 240, size: 20, color: "444444" }),
  new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 120, after: 240 },
    border: { top: { style: BorderStyle.SINGLE, size: 12, color: "F2A828", space: 8 }, bottom: { style: BorderStyle.SINGLE, size: 12, color: "F2A828", space: 8 } },
    children: [new TextRun({ text: "QUESTIONS START HERE", font: FONT, size: 28, bold: true, color: "B26B00" })] }),

  section("Section A · Multiple choice"),
  q("1. Which number is the largest?"),
  q("A. 4,507     B. 4,750     C. 4,075     D. 4,705"),
  q("Answer: B"),
  q("Explain: All have 4 thousands. 4,750 has the most hundreds (7)."),
  gap(),
  q("2. Which word is a noun?"),
  q("A. quickly"), q("B. happy"), q("C. garden"), q("D. run"),
  q("Answer: C"),
  gap(),

  section("Section B · Typed answers"),
  q("3. 58 + 29 = ___"),
  q("Answer: 87"),
  gap(),
  q("4. Ali has 125 marbles. He gives away 38. How many marbles does he have left?"),
  q("Answer: 87 marbles"),
  q("Explain: 125 − 38 = 87"),
  gap(),
  q("5. She ___ her teeth every morning."),
  q("Answer: brushes"),
  q("Also accept: cleans"),
  gap(),
  q("6. 24 sweets are shared equally into 4 bags."),
  q("Number of bags: ___   Sweets in each bag: ___"),
  q("Answer: 4 / 6"),
  gap(),

  section("Section C · Pictures and sounds"),
  q("7. How many squares are shaded?"),
  new Paragraph({ spacing: { after: 60 }, children: [new ImageRun({ type: "png", data: squares, transformation: { width: W, height: H }, altText: { title: "Squares", description: "10 squares, 4 shaded", name: "squares" } })] }),
  q("A. 3     B. 4     C. 5     D. 6"),
  q("Answer: B"),
  gap(),
  q("8. Spell: beautiful"),
  gap(),
  q("9. Which word did you hear?"),
  q("Say: elephant"),
  q("A. elephant     B. element     C. elegant     D. eleven"),
  q("Answer: A"),
];

const doc = new Document({
  creator: "Quest Academy", title: "Quest Academy question template",
  styles: { default: { document: { run: { font: FONT, size: 22 } } } },
  sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children }]
});
Packer.toBuffer(doc).then(buf => { fs.writeFileSync(process.argv[2], buf); console.log("wrote", process.argv[2], buf.length, "bytes"); });
