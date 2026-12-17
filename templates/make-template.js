// Builds the Word templates in this folder (one per type of question, and one with every type) from
// js/templates.js — the same text the admin page shows. Not part of the app.
// To change a template: edit js/templates.js, then in any folder run `npm install docx@9`, and from that folder
//   node "<path to>/templates/make-template.js"
// Then check each file reads correctly (Admin → Questions → Add a level from Word → ▶ Try it).
const fs = require("fs"), path = require("path"), zlib = require("zlib");
const {
  Document, Packer, Paragraph, TextRun, ImageRun, Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle, AlignmentType
} = require(require.resolve("docx", { paths: [process.cwd()] }));
require(path.join(__dirname, "..", "js", "templates.js"));
const T = globalThis.QA_TEMPLATES;

/* ---------- pictures for the picture examples ---------- */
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
  ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  return { data: Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk("IHDR", ihdr), chunk("IDAT", zlib.deflateSync(raw)), chunk("IEND", Buffer.alloc(0))]), w, h };
}
const WHITE = [255, 255, 255], INK = [40, 52, 110], GOLD = [242, 170, 40];
function squares() {             // 10 squares, 4 shaded
  const S = 56, G = 8, PAD = 10, COLS = 5, ROWS = 2, lit = new Set([0, 1, 5, 6]);
  return png(PAD * 2 + COLS * S + (COLS - 1) * G, PAD * 2 + ROWS * S + (ROWS - 1) * G, (x, y) => {
    const cx = x - PAD, cy = y - PAD;
    if (cx < 0 || cy < 0) return WHITE;
    const col = Math.floor(cx / (S + G)), row = Math.floor(cy / (S + G)), ix = cx % (S + G), iy = cy % (S + G);
    if (col >= COLS || row >= ROWS || ix >= S || iy >= S) return WHITE;
    if (ix < 3 || iy < 3 || ix >= S - 3 || iy >= S - 3) return INK;
    return lit.has(row * COLS + col) ? GOLD : WHITE;
  });
}
function dots() {                // 7 dots
  const R = 20, G = 18, PAD = 14, N = 7;
  return png(PAD * 2 + N * 2 * R + (N - 1) * G, PAD * 2 + 2 * R, (x, y) => {
    for (let i = 0; i < N; i++) {
      const cx = PAD + R + i * (2 * R + G), cy = PAD + R, d = Math.hypot(x - cx, y - cy);
      if (d <= R) return d > R - 3 ? INK : GOLD;
    }
    return WHITE;
  });
}
const PICS = { squares: squares(), dots: dots() };

/* ---------- building blocks ---------- */
const FONT = "Arial", MONO = "Consolas", NAVY = "1F3A8A";
const run = (text, o = {}) => new TextRun({ text, font: o.mono ? MONO : FONT, size: o.size || 22, bold: o.bold, color: o.color, italics: o.italics });
const para = (runs, o = {}) => new Paragraph({ spacing: { after: o.after == null ? 80 : o.after, before: o.before || 0 }, alignment: o.align,
  children: [].concat(runs).map(r => typeof r === "string" ? run(r, o) : r) });
const heading = (text) => para(text, { bold: true, size: 26, color: NAVY, before: 200, after: 100 });

const TW = 9638;                                     // A4 less 2 cm margins, in DXA
const border = { style: BorderStyle.SINGLE, size: 4, color: "C9D1EA" };
const borders = { top: border, bottom: border, left: border, right: border };
const cell = (children, w, fill) => new TableCell({ width: { size: w, type: WidthType.DXA }, borders,
  shading: fill ? { type: ShadingType.CLEAR, color: "auto", fill } : undefined, margins: { top: 80, bottom: 80, left: 120, right: 120 }, children });
const monoLines = (arr, size) => arr.map(t => new Paragraph({ spacing: { after: 20 }, children: [run(t || " ", { mono: true, size: size || 20 })] }));

function rulesTable(rows) {
  const C1 = 3000, C2 = TW - C1;
  return new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: [C1, C2], rows: [
    new TableRow({ tableHeader: true, children: [cell([para("To make…", { bold: true, after: 0, color: "FFFFFF" })], C1, NAVY), cell([para("Write it like this", { bold: true, after: 0, color: "FFFFFF" })], C2, NAVY)] })
  ].concat(rows.map(([what, eg, note]) => new TableRow({ children: [
    cell([para(what, { bold: true, after: note ? 40 : 0 })].concat(note ? [para(note, { size: 18, color: "555555", after: 0 })] : []), C1),
    cell(monoLines(eg), C2)
  ] }))) });
}
function promptBox(text) {
  return new Table({ width: { size: TW, type: WidthType.DXA }, columnWidths: [TW], rows: [
    new TableRow({ children: [cell(monoLines(text.split("\n"), 19), TW, "F3F5FC")] })
  ] });
}
function exampleLines(lines) {
  return lines.map(l => {
    if (l === "") return new Paragraph({ spacing: { after: 120 }, children: [] });
    if (l.indexOf("## ") === 0) return para(l.slice(3), { bold: true, size: 26, color: NAVY, before: 200, after: 100 });
    const pm = /^\[\[pic:(\w+)\]\]$/.exec(l);
    if (pm) {
      const p = PICS[pm[1]];
      return new Paragraph({ spacing: { after: 60 }, children: [new ImageRun({ type: "png", data: p.data, transformation: { width: p.w, height: p.h }, altText: { title: pm[1], description: pm[1], name: pm[1] } })] });
    }
    return new Paragraph({ spacing: { after: 40 }, children: [run(l, { size: 24 })] });
  });
}
const marker = () => new Paragraph({ alignment: AlignmentType.CENTER, spacing: { before: 240, after: 240 },
  border: { top: { style: BorderStyle.SINGLE, size: 12, color: "F2A828", space: 8 }, bottom: { style: BorderStyle.SINGLE, size: 12, color: "F2A828", space: 8 } },
  children: [new TextRun({ text: "QUESTIONS START HERE", font: FONT, size: 28, bold: true, color: "B26B00" })] });

/* ---------- one template ---------- */
function build(t) {
  const isAll = t.id === "all";
  const rows = isAll
    ? [T.list[0].rules[0]].concat(...T.list.filter(x => !x.only).map(x => x.rules.filter(r => r[0] !== "A question"))).concat(t.rules)
        .filter((r, i, a) => a.findIndex(y => y[0] === r[0] && y[1].join() === r[1].join()) === i)
    : t.rules;
  const kids = [
    para([run("Quest Academy — " + t.title, { bold: true, size: 36, color: NAVY }), run("   " + t.style, { size: 22, color: "777777" })], { after: 80 }),
    para(t.blurb, { color: "444444", after: 160 }),
    heading("How to use it"),
  ];
  const steps = isAll
    ? ["Write your questions under the line QUESTIONS START HERE — any mix of the types in the table below. (Each type also has its own template, with an instruction for ChatGPT.)",
       "Save, then in the app: Admin → Questions → Add a level from Word. You'll see every question and answer to check before anything is added."]
    : ["Copy the instruction for ChatGPT (below) into ChatGPT. First change the words in [brackets]: how many questions, the topic, the child's age, the language.",
       "Delete the examples under QUESTIONS START HERE and paste ChatGPT's reply there.",
       t.note || null,
       "Save, then in the app: Admin → Questions → Add a level from Word. You'll see every question and answer to check before anything is added — ChatGPT does make mistakes."].filter(Boolean);
  steps.forEach((s, i) => kids.push(para([run((i + 1) + ".  ", { bold: true }), run(s)], { after: 60 })));
  kids.push(para("Everything above QUESTIONS START HERE is help only — the app ignores it. The examples under it can be uploaded as they are, to try it out.", { size: 20, color: "555555", before: 80, after: 120 }));
  if (t.prompt) { kids.push(heading("Instruction for ChatGPT"), promptBox(t.prompt)); }
  kids.push(heading("How to write each part"), rulesTable(rows));
  kids.push(para("The app never asks the same question twice in one test, and picks questions at random each time. A question with a problem (no answer, an answer letter with no choice…) is left out and listed for you.", { size: 20, color: "555555", before: 160, after: 120 }));
  kids.push(marker());
  kids.push(...exampleLines(t.examples));
  return new Document({
    creator: "Quest Academy", title: "Quest Academy - " + t.title,
    styles: { default: { document: { run: { font: FONT, size: 22 } } } },
    sections: [{ properties: { page: { size: { width: 11906, height: 16838 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134 } } }, children: kids }]
  });
}

(async () => {
  for (const t of T.list.concat([T.all])) {
    const out = path.join(__dirname, t.file);
    fs.writeFileSync(out, await Packer.toBuffer(build(t)));
    console.log("wrote", t.file);
  }
})();
