/* docx-import.js — reads a Word file (.docx) written in the Quest Academy question template
   (Admin → 📚 Questions → Add from Word) and turns it into questions. Loaded only when needed.

   THE TEMPLATES (templates/*.docx, made from js/templates.js, have the same rules and examples):
     1. Number every question:            1.  395 − 188 = ?
     2. Multiple choice — letters A to H, on one line or one per line:
                                          A. 7     B. 217     C. 207     D. 205
     3. The answer, under the question:   Answer: C
        …or in an "Answer Key" section at the end:   1. C   2. D   3. 207 …
     4. No letters → the child types the answer:     Answer: 167   (Also accept: 1 6 7 / one hundred …)
        A unit after a number ("87 books", "RM125") shows beside the box; "Unit: none" turns that off.
     5. A picture pasted under the question line → a picture question.
     6. Voice:  "Spell: Jumaat" → the device reads the word aloud and the child spells it.
                "Say: Jumaat"   → a 🔊 button reads it aloud; then choices or a typed answer as usual.
                "Say in English: sing" → read in English (on a Bahasa question: hear English, write the Bahasa:
                Answer: nyanyi / Also accept: menyanyi / bernyanyi). "Say in Bahasa:" is the other way round.
     7. Optional: "Explain: …" (shown after a wrong answer), "Section A · Borrowing once" or
        "Group: Borrowing once" (weak areas in the reports).
     8. Drawn by the app:  "Clock: 3:45"  ·  "Fraction picture: circle 3/8" (or bar).
     9. Put in order:  "Correct order: She / goes / to / school" — the right order; the test mixes it up.
    10. Colour in:     "Colour: bar, 8 parts" (circle, 6 parts · grid, 3 x 4) with "Answer: 3" (or 3/8).
    11. "PICTURE: a cat on a mat" says which picture to paste under it (left out until there is one).
        ChatGPT's way of writing is read too: "Correct answer: C", **bold**, "- A) choice".
   Anything before a line saying "QUESTIONS START HERE" is ignored (the template's own notes).
   Word's automatic numbering (1. 2. 3. / A. B. C. lists) is read too.

   window.DOCX_IMPORT = { read(arrayBuffer) → Promise<{ lines, media }>, parse(lines) → result }
   Works in the browser and in Node (for tests): it needs DecompressionStream, Blob and Response. */
(function (root) {
  "use strict";

  /* ---------- the zip inside a .docx ---------- */
  const utf8 = (u8) => new TextDecoder("utf-8").decode(u8);
  async function inflate(u8) {
    if (typeof DecompressionStream === "undefined") throw new Error("This browser can't open Word files. Please update it, or use Chrome.");
    const stream = new Blob([u8]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  function zipEntries(buf) {
    const u8 = new Uint8Array(buf), dv = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
    let e = u8.length - 22;
    while (e >= 0 && dv.getUint32(e, true) !== 0x06054b50) e--;
    if (e < 0) throw new Error("This isn't a Word (.docx) file.");
    const count = dv.getUint16(e + 10, true);
    let p = dv.getUint32(e + 16, true);
    const files = {};
    for (let i = 0; i < count && p + 46 <= u8.length; i++) {
      if (dv.getUint32(p, true) !== 0x02014b50) break;
      const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true);
      const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
      const lho = dv.getUint32(p + 42, true);
      files[utf8(u8.subarray(p + 46, p + 46 + nlen))] = { method, csize, lho };
      p += 46 + nlen + xlen + clen;
    }
    return {
      has: (name) => !!files[name],
      names: () => Object.keys(files),
      async get(name) {
        const f = files[name];
        if (!f) return null;
        const n = dv.getUint16(f.lho + 26, true), x = dv.getUint16(f.lho + 28, true);
        const data = u8.subarray(f.lho + 30 + n + x, f.lho + 30 + n + x + f.csize);
        if (f.method === 0) return data;
        if (f.method === 8) return inflate(data);
        throw new Error("This Word file uses a packing method the app can't read. Save it again from Word.");
      }
    };
  }

  /* ---------- Word's XML → lines of text (with their pictures) ---------- */
  const ENT = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'" };
  const unent = (s) => s.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, c) =>
    c[0] === "#" ? String.fromCodePoint(c[1] === "x" || c[1] === "X" ? parseInt(c.slice(2), 16) : parseInt(c.slice(1), 10)) : (ENT[c] != null ? ENT[c] : m));
  const attr = (s, name) => { const m = new RegExp("\\b" + name.replace(":", "\\:") + '="([^"]*)"').exec(s); return m ? unent(m[1]) : null; };

  function relsMap(xml) {
    const out = {};
    String(xml || "").replace(/<Relationship\b[^>]*>/g, (t) => { const id = attr(t, "Id"), target = attr(t, "Target"); if (id && target) out[id] = target; return t; });
    return out;
  }

  // numbering.xml + styles.xml → what Word's automatic numbering shows ("1.", "A.")
  function numberingInfo(numXml, stylesXml) {
    const abs = {}, nums = {}, styleNum = {};
    String(numXml || "").replace(/<w:abstractNum\b[^>]*>[\s\S]*?<\/w:abstractNum>/g, (block) => {
      const id = attr(block, "w:abstractNumId"), lvls = {};
      block.replace(/<w:lvl\b[^>]*>[\s\S]*?<\/w:lvl>/g, (lv) => {
        const il = attr(lv, "w:ilvl");
        const f = /<w:numFmt\b[^>]*>/.exec(lv), t = /<w:lvlText\b[^>]*>/.exec(lv), s = /<w:start\b[^>]*>/.exec(lv);
        lvls[il] = { fmt: f ? attr(f[0], "w:val") : "decimal", text: t ? attr(t[0], "w:val") : "%1.", start: s ? Number(attr(s[0], "w:val")) : 1 };
        return lv;
      });
      abs[id] = lvls;
      return block;
    });
    String(numXml || "").replace(/<w:num\b[^>]*>[\s\S]*?<\/w:num>/g, (block) => {
      const a = /<w:abstractNumId\b[^>]*>/.exec(block);
      if (a) nums[attr(block, "w:numId")] = attr(a[0], "w:val");
      return block;
    });
    String(stylesXml || "").replace(/<w:style\b[^>]*>[\s\S]*?<\/w:style>/g, (block) => {
      const n = /<w:numId\b[^>]*>/.exec(block), l = /<w:ilvl\b[^>]*>/.exec(block);
      if (n) styleNum[attr(block, "w:styleId")] = { id: attr(n[0], "w:val"), lvl: l ? attr(l[0], "w:val") : "0" };
      return block;
    });
    return { abs, nums, styleNum };
  }
  function roman(n) {
    const r = [[1000, "m"], [900, "cm"], [500, "d"], [400, "cd"], [100, "c"], [90, "xc"], [50, "l"], [40, "xl"], [10, "x"], [9, "ix"], [5, "v"], [4, "iv"], [1, "i"]];
    let out = "";
    r.forEach(([v, s]) => { while (n >= v) { out += s; n -= v; } });
    return out;
  }
  function fmtNum(n, fmt) {
    if (fmt === "upperLetter" || fmt === "lowerLetter") {
      let s = "", k = n;
      while (k > 0) { s = String.fromCharCode(65 + ((k - 1) % 26)) + s; k = Math.floor((k - 1) / 26); }
      return fmt === "lowerLetter" ? s.toLowerCase() : s;
    }
    if (fmt === "upperRoman") return roman(n).toUpperCase();
    if (fmt === "lowerRoman") return roman(n);
    if (fmt === "decimalZero") return (n < 10 ? "0" : "") + n;
    if (fmt === "bullet" || fmt === "none") return "";
    return String(n);
  }

  // Paragraphs in document order. Each: { text, pics: [rId…], num: { id, lvl } | null, cell: "table.row.cell" | null }
  function paragraphs(xml) {
    const out = [], stack = [], tables = [];
    let cur = null, inT = false, skip = 0, inTabs = 0, inPPr = 0, tableNo = 0;
    const re = /<(\/?)([\w:.]+)([^>]*?)(\/?)>|([^<]+)/g;
    let m;
    while ((m = re.exec(xml))) {
      if (m[5] != null) { if (cur && inT && !skip) cur.text += unent(m[5]); continue; }
      const close = m[1] === "/", name = m[2], self = m[4] === "/", rest = m[3];
      if (name === "mc:Fallback") { if (close) skip--; else if (!self) skip++; continue; }   // the same drawing again, for old Word
      if (skip) continue;
      // where we are in a table: which table, row and cell (the answer key is often a table)
      if (name === "w:tbl" && !self) { if (close) tables.pop(); else tables.push({ id: ++tableNo, row: -1, cell: -1 }); continue; }
      if (name === "w:tr" && !close && !self && tables.length) { const t = tables[tables.length - 1]; t.row++; t.cell = -1; continue; }
      if (name === "w:tc" && !close && !self && tables.length) { tables[tables.length - 1].cell++; continue; }
      if (name === "w:p") {
        if (close) { if (cur) out.push(cur); cur = stack.pop() || null; }
        else {
          const t = tables[tables.length - 1];
          stack.push(cur);
          cur = { text: "", pics: [], num: null, style: null, table: t ? t.id : null, row: t ? t.id + "." + t.row : null, cell: t ? t.cell : null };
          if (self) { out.push(cur); cur = stack.pop() || null; }
        }
        continue;
      }
      if (!cur) continue;
      if (name === "w:pPr") { if (close) inPPr--; else if (!self) inPPr++; continue; }
      if (name === "w:tabs") { if (close) inTabs--; else if (!self) inTabs++; continue; }
      if (name === "w:t") { inT = !close && !self; continue; }
      if (inPPr) {
        if (name === "w:numId" && !close) cur.num = Object.assign(cur.num || { lvl: "0" }, { id: attr(rest, "w:val") });
        else if (name === "w:ilvl" && !close) cur.num = Object.assign(cur.num || {}, { lvl: attr(rest, "w:val") });
        else if (name === "w:pStyle" && !close) cur.style = attr(rest, "w:val");
        continue;
      }
      if (close) continue;
      if (name === "w:tab" && !inTabs) cur.text += "\t";
      else if (name === "w:br" || name === "w:cr") cur.text += "\n";
      else if (name === "w:noBreakHyphen") cur.text += "-";
      else if (name === "a:blip") { const id = attr(rest, "r:embed"); if (id && cur.pics.indexOf(id) < 0) cur.pics.push(id); }
      else if (name === "v:imagedata") { const id = attr(rest, "r:id"); if (id && cur.pics.indexOf(id) < 0) cur.pics.push(id); }
    }
    return out;
  }

  // Read the .docx → { lines: [{ text, pics: [mediaName…] }], media: { name: { bytes, type } } }
  async function read(buf) {
    const zip = zipEntries(buf);
    const docXml = await zip.get("word/document.xml");
    if (!docXml) throw new Error("This doesn't look like a Word (.docx) file.");
    const relsU8 = await zip.get("word/_rels/document.xml.rels");
    const numU8 = await zip.get("word/numbering.xml");
    const styU8 = await zip.get("word/styles.xml");
    const rels = relsMap(relsU8 ? utf8(relsU8) : "");
    const numInfo = numberingInfo(numU8 ? utf8(numU8) : "", styU8 ? utf8(styU8) : "");
    const paras = paragraphs(utf8(docXml));
    const counters = {};    // abstract list → [count per level]
    const media = {}, lines = [];
    for (const p of paras) {
      let num = p.num && p.num.id && p.num.id !== "0" ? p.num : (p.style && numInfo.styleNum[p.style]) || null;
      let prefix = "";
      if (num) {
        const absId = numInfo.nums[num.id], lv = (numInfo.abs[absId] || {});
        const il = Number(num.lvl || 0), def = lv[il];
        if (def && def.fmt !== "bullet" && def.fmt !== "none") {
          const c = counters[absId] = counters[absId] || [];
          c[il] = c[il] == null ? def.start : c[il] + 1;
          c.length = il + 1;                                  // a new item resets the deeper levels
          prefix = def.text.replace(/%(\d)/g, (_, k) => { const L = Number(k) - 1, d = lv[L] || { fmt: "decimal", start: 1 }; return fmtNum(c[L] == null ? d.start : c[L], d.fmt); }) + " ";
        }
      }
      const pics = [];
      for (const rid of p.pics) {
        const target = rels[rid];
        if (!target) continue;
        const name = "word/" + target.replace(/^\.?\//, "").replace(/^word\//, "");
        if (!media[name]) {
          const bytes = await zip.get(name);
          if (!bytes) continue;
          const ext = (name.split(".").pop() || "").toLowerCase();
          media[name] = { bytes, type: { png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", gif: "image/gif", bmp: "image/bmp", webp: "image/webp" }[ext] || "" };
        }
        pics.push(name);
      }
      // a line break inside a paragraph (Shift+Enter) starts a new line; pictures stay with the first
      const parts = (prefix + p.text).split("\n");
      parts.forEach((t, i) => lines.push({ text: t, pics: i === 0 ? pics : [], para: i > 0, table: p.table, row: p.row, cell: p.cell }));
    }
    return { lines, media };
  }

  /* ---------- lines → questions ---------- */
  const tidy = (s) => String(s == null ? "" : s).replace(/[   ]/g, " ").replace(/\t/g, "    ").replace(/\s+$/, "").replace(/^\s+/, "");
  // Text pasted from ChatGPT and the like: **bold** marks, "### " headings and "- " bullets are dropped.
  const plain = (s) => tidy(s.replace(/\*\*/g, "").replace(/^#{1,6}\s+/, "").replace(/^[-•*–]\s+(?=\S)/, ""));
  const blanks = (s) => s.replace(/_{3,}/g, "___").replace(/…{1,}|\.{4,}/g, (m) => m);   // any long line of ____ is one blank
  const norm = (s) => String(s == null ? "" : s).toLowerCase().replace(/[’‘`]/g, "'").replace(/\s+/g, " ").trim();
  const LETTERS = "ABCDEFGH";

  // "A. 7     B. 217    C. 207" → ["7", "217", "207"]; null if the line isn't options (A first, in order).
  function splitOptions(text, startAt) {
    const re = /(^|\s)\(?([A-Ha-h])[.)]\s+/g;
    const marks = [];
    let m;
    while ((m = re.exec(text))) marks.push({ letter: m[2], at: m.index + m[1].length, body: m.index + m[0].length });
    if (!marks.length || marks[0].at !== 0) return null;
    const upper = marks[0].letter === marks[0].letter.toUpperCase();
    const keep = [];
    for (const k of marks) {
      const want = LETTERS[startAt + keep.length];
      if ((upper ? k.letter : k.letter.toUpperCase()) === want && (k.letter === k.letter.toUpperCase()) === upper) keep.push(k);
    }
    if (!keep.length || keep[0].at !== 0) return null;
    return keep.map((k, i) => tidy(text.slice(k.body, i + 1 < keep.length ? keep[i + 1].at : text.length)));
  }

  const KEY_RE = /^\s*(answer\s*key|answers?\s*key|answers|jawapan|skema jawapan|kunci jawapan)\b[\s:.\-–—]*/i;
  const Q_RE = /^(?:q(?:uestion)?\s*|soalan\s*)?(\d{1,3})\s*[.):]\s*(.*)$/i;
  const FIELD_RE = /^(correct answer|correct order|order|colour|color|shade|clock|fraction picture|answer|ans|jawapan|also accept|accept|alt|explain|explanation|penerangan|unit before|unit|spell|eja|say in english|say in bahasa|say in malay|english|say|listen|dengar|picture|gambar|group|kumpulan|working|name|student|nama|date|tarikh|kelas|class)\s*[:：]\s*(.*)$/i;
  const WORKSHEET_WORDS = /^(working|answer|ans|jawapan|kerja|name|nama|student|date|tarikh|class|kelas)$/i;
  const SECTION_RE = /^(?:section|bahagian)\s+[A-Z0-9]{1,3}\b\s*[·:|.\-–—]*\s*(.*)$/i;

  function parse(lines) {
    let questions = [], skipped = [], group = "", cur = null, mode = "q", keyText = [], started = false, lastWasNumberLine = false;
    const qOrder = {}, keyVals = {};       // question number → how many seen (numbers can repeat per section)
    const push = () => { if (cur) questions.push(cur); cur = null; };
    for (let i = 0; i < lines.length; i++) {
      const raw = lines[i], text = plain(tidy(raw.text));
      if (/questions\s+start\s+here/i.test(text)) {
        questions = []; skipped = []; group = ""; cur = null; mode = "q"; keyText = []; started = false;
        Object.keys(qOrder).forEach(k => delete qOrder[k]); Object.keys(keyVals).forEach(k => delete keyVals[k]);
        continue;
      }
      if (mode === "key") {
        if (text || raw.row) keyText.push({ t: text, table: raw.table, row: raw.row, cell: raw.cell });
        continue;
      }
      if (!text) { if (cur && raw.pics.length) cur.pics.push(...raw.pics); lastWasNumberLine = false; continue; }
      if (KEY_RE.test(text) && !/[?]/.test(text) && text.replace(KEY_RE, "").length < 60 && !FIELD_RE.test(text.replace(/^answer\s+key/i, "x"))) {
        // "Answer Key" (a heading) — everything after it is the key. "Answer: C" is handled below.
        if (!/^answers?\s*[:：]/i.test(text)) {
          push(); mode = "key";
          const after = text.replace(KEY_RE, "");
          if (/\d/.test(after)) keyText.push(after);
          continue;
        }
      }
      const sec = SECTION_RE.exec(text);
      if (sec) { group = tidy(sec[1]).replace(/\s*\(?\s*questions?\s+\d+\s*[–-]\s*\d+\s*\)?\s*$/i, "") || text; if (cur) push(); lastWasNumberLine = false; continue; }
      const qm = Q_RE.exec(text);
      if (qm && !splitOptions(text, 0)) {
        push();
        started = true;
        const n = Number(qm[1]);
        qOrder[n] = (qOrder[n] || 0) + 1;
        cur = { num: n, seen: qOrder[n], line: i, text: "", options: [], pics: raw.pics.slice(), group, fields: {}, notes: [] };
        let rest = qm[2];
        // choices on the question line itself: "22 ___ 42      A. >   B. <   C. ="
        const im = /\s{2,}\(?A[.)]\s+/.exec(rest);
        if (im) {
          const at = im.index + im[0].search(/\S/), inline = splitOptions(rest.slice(at), 0);
          if (inline && inline.length >= 2) { cur.options = inline; rest = tidy(rest.slice(0, at)); }
        }
        const fm = FIELD_RE.exec(rest);
        if (fm) addField(cur, fm[1], fm[2]); else cur.text = rest;
        lastWasNumberLine = true;
        continue;
      }
      if (!cur) { if (started) skipped.push(text); if (raw.pics.length && started) skipped.push("(a picture)"); continue; }
      if (raw.pics.length) cur.pics.push(...raw.pics);
      // Boxes to write in: "Time: ________" is just space; "Number of groups: ____   Items in each group: ____"
      // names two answer boxes.
      if (/^[^:_]{1,40}:\s*_{2,}(\s+[^:_]{1,40}:\s*_{2,})*\s*$/.test(text)) {
        const labels = [];
        text.replace(/([^:_]{1,40}?):\s*_{2,}/g, (m0, l) => { labels.push(tidy(l)); return m0; });
        // "Working: ____   Answer: ____" is the worksheet asking for working — one answer, not two boxes
        const boxes = labels.filter(l => !WORKSHEET_WORDS.test(l));
        if (boxes.length >= 2 && !cur.options.length) cur.fieldLabels = boxes;
        continue;
      }
      const fm = FIELD_RE.exec(text);
      if (fm) {
        const k = fm[1].toLowerCase();
        if (k === "group" || k === "kumpulan") { group = tidy(fm[2]); cur.group = group; }
        else addField(cur, fm[1], fm[2]);
        lastWasNumberLine = false;
        continue;
      }
      const opts = splitOptions(text, cur.options.length);
      if (opts) {
        // A lone "B. …" / "A. Section …" heading isn't a choice: choices start at A, and a heading says "Questions 1–10".
        if (/questions?\s+\d+\s*[–-]\s*\d+/i.test(text)) { skipped.push(text); continue; }
        cur.options.push(...opts);
        lastWasNumberLine = false;
        continue;
      }
      if (/^_+$/.test(text) || /^(questions?\s+\d+\s*[–-]\s*\d+|level\s+\d+\b.*questions?\s+\d+)/i.test(text)) continue;
      if (!cur.text && !cur.options.length) { cur.text = text; lastWasNumberLine = true; continue; }
      // More question text: only straight after the number line (Shift+Enter or a second line before the choices).
      if (lastWasNumberLine && !cur.options.length && (raw.para || !cur.fields.answer)) { cur.text += "\n" + text; continue; }
      skipped.push(text);
    }
    push();

    // The answer key: "1. C", "01. C  (207)", "1. B | 8:12 | twelve minutes past eight", several on a
    // line — or a table: the number in one cell, the answer in the next (maybe the answer's words after).
    const keySeen = {};
    let pending = null, last = null;
    const put = (n, v) => {
      keySeen[n] = (keySeen[n] || 0) + 1;
      last = (keyVals[n] = keyVals[n] || [])[keySeen[n] - 1] = { v, extras: [] };
    };
    const HEADING = /\b(questions?|answers?|assessment|section|level|bahagian|soalan)\b.*\d|^(no\.?|letter|correct answer|answers?|a\s*[–-]\s*d|time in words|jawapan|huruf)$/i;
    const isNum = (s) => /^(?:q\s*)?(\d{1,3})\.?$/i.exec(s || "");
    function keyLine(t) {
      const alone = isNum(t);
      if (alone) {
        if (pending == null) { pending = Number(alone[1]); return; }
        put(pending, t); pending = null; return;
      }
      const re = /(^|\s)(?:q\s*)?(\d{1,3})\s*[.):]\s+/gi;
      const marks = [];
      let m;
      while ((m = re.exec(t))) marks.push({ n: Number(m[2]), at: m.index + m[1].length, body: m.index + m[0].length });
      if (marks.length && marks[0].at === 0) {
        pending = null;
        marks.forEach((k, i) => {
          const v = tidy(t.slice(k.body, i + 1 < marks.length ? marks[i + 1].at : t.length));
          if (v) put(k.n, v);
        });
        return;
      }
      if (pending != null) { put(pending, t); pending = null; return; }
      if (last && !HEADING.test(t) && !SECTION_RE.test(t)) last.extras.push(t);
    }
    // Table rows → their cells; other lines stay as they are.
    const items = [];
    keyText.forEach(k => {
      if (k.row) {
        const prev = items[items.length - 1];
        if (prev && prev.row === k.row) prev.cells[k.cell] = prev.cells[k.cell] ? prev.cells[k.cell] + " " + k.t : k.t;
        else { const cells = []; cells[k.cell] = k.t; items.push({ row: k.row, table: k.table, cells }); }
      } else if (k.t) items.push({ text: k.t });
    });
    items.forEach(it => { if (it.cells) it.cells = Array.from(it.cells, c => tidy(c || "")); });
    // How each table is laid out: a heading row says which columns hold question numbers ("No.");
    // without one, a row is one answer ("1 | 2 | 6 | 2 × 6 = 12") or several side by side ("1 | 5:15 | 41 | 8:28").
    const NUMCOL = /^(no\.?|q\.?|#|bil\.?|num(ber)?|question|soalan)$/i;
    const plan = {};
    items.forEach(it => { if (it.cells) (plan[it.table] = plan[it.table] || { rows: [] }).rows.push(it); });
    Object.keys(plan).forEach(tb => {
      const p = plan[tb], head = p.rows.find(r => r.cells.some(c => NUMCOL.test(c)));
      if (head) { p.head = head; p.cols = head.cells.map((c, i) => (NUMCOL.test(c) ? i : -1)).filter(i => i > -1); return; }
      const a = [], b = [];
      p.rows.forEach(r => {
        const x = isNum(r.cells[0]);
        if (x) a.push(+x[1]);
        if (r.cells.length >= 4 && r.cells.length % 2 === 0 && r.cells.every((c, i) => i % 2 || isNum(c))) r.cells.forEach((c, i) => { if (i % 2 === 0) b.push(+isNum(c)[1]); });
      });
      p.side = b.length > a.length && new Set(b).size === b.length;
    });
    items.forEach(it => {
      if (!it.cells) return keyLine(it.text);
      const p = plan[it.table];
      if (p.head === it || it.cells.every(c => !c || HEADING.test(c))) return;     // a heading row
      const cols = p.cols || (p.side ? it.cells.map((c, i) => (i % 2 ? -1 : i)).filter(i => i > -1) : [0]);
      let used = false;
      cols.forEach((ci, j) => {
        const n = isNum(it.cells[ci]);
        if (!n) return;
        const vals = it.cells.slice(ci + 1, j + 1 < cols.length ? cols[j + 1] : it.cells.length).filter(Boolean);
        if (vals.length) { put(+n[1], vals[0]); last.extras = vals.slice(1); used = true; }
      });
      if (used) { pending = null; return; }
      it.cells.forEach(c => { if (c) keyLine(c); });       // e.g. "01.  10" written inside each cell
    });

    return finishQuestions(questions, keyVals, skipped);
  }

  // "Also accept:" — " / " between. Words (no numbers: "1,000" has a comma) may also come as
  // "menyanyi/bernyanyi" or "menyanyi, bernyanyi" — split on commas only when every piece is one word,
  // so "No, it isn't" stays whole.
  function altSplit(v) {
    if (/\d/.test(v)) return v.split(/\s+\/\s+|\s*;\s*|\s+or\s+/i).map(tidy).filter(Boolean);
    const out = [];
    v.split(/\s*\/\s*|\s*;\s*|\s+or\s+/i).map(tidy).filter(Boolean).forEach(p => {
      const bits = p.split(/\s*,\s*/).map(tidy).filter(Boolean);
      if (bits.length > 1 && bits.every(b => !/\s/.test(b))) out.push(...bits); else out.push(p);
    });
    return out;
  }
  function addField(cur, key, value) {
    const k = key.toLowerCase(), v = tidy(value);
    if (/^[_\s.…]*$/.test(v)) return;           // a space to write in, not an answer
    if (k === "answer" || k === "correct answer" || k === "ans" || k === "jawapan") cur.fields.answer = v;
    // "PICTURE: a cat on a mat" — which picture goes here (written by ChatGPT); the picture itself is pasted in Word
    else if (k === "picture" || k === "gambar") cur.fields.picture = v;
    else if (k === "correct order" || k === "order") cur.fields.order = v;             // "4,075 / 4,507 / 4,705" — the right order
    else if (k === "colour" || k === "color" || k === "shade") cur.fields.colour = v;   // "bar, 8 parts" / "grid, 3 x 4"
    else if (k === "clock") cur.fields.clock = v;                                        // "3:45" — the app draws the clock
    else if (k === "fraction picture") cur.fields.fracPic = v;                           // "circle 3/8" — the app draws it
    else if (k === "also accept" || k === "accept" || k === "alt") cur.fields.alt = (cur.fields.alt || []).concat(altSplit(v));
    else if (k === "explain" || k === "explanation" || k === "penerangan") cur.fields.explain = v;
    else if (k === "unit") cur.fields.unit = v;
    else if (k === "unit before") cur.fields.unitBefore = v;
    else if (k === "spell" || k === "eja") cur.fields.spell = v;
    else if (k === "say" || k === "listen" || k === "dengar") cur.fields.say = v;
    // "Say in English: sing" on a Bahasa question — hear English, write (or pick) the Bahasa word; and the other way round
    else if (k === "say in english" || k === "english") { cur.fields.say = v; cur.fields.sayLang = "en-GB"; }
    else if (k === "say in bahasa" || k === "say in malay") { cur.fields.say = v; cur.fields.sayLang = "ms-MY"; }
    // working / name / date lines on the worksheet: nothing to keep
  }

  // Sums like "395 − 188 = ?" or "6 × 7 = ___": what the answer should be (null if it isn't a plain sum).
  function sumValue(text) {
    let s = String(text || "").replace(/\s+/g, " ").trim();
    s = s.replace(/\s*=\s*(\?|___|_+|\.{3,}|…)?\s*$/, "");
    if (!/[+\-−–×x*÷\/]/.test(s) || !/^[\d\s.,+\-−–×x*÷\/()]+$/.test(s)) return null;
    if (/\d,\d{3}/.test(s)) s = s.replace(/(\d),(?=\d{3}\b)/g, "$1");
    if (/,/.test(s)) return null;
    const js = s.replace(/[−–]/g, "-").replace(/[×x]/g, "*").replace(/÷/g, "/");
    if (!/^[\d\s.+\-*\/()]+$/.test(js) || !/\d\s*[-+*\/]\s*\(?\s*\d/.test(js)) return null;
    try {
      const v = Function('"use strict";return (' + js + ")")();
      return typeof v === "number" && isFinite(v) ? Math.round(v * 1e6) / 1e6 : null;
    } catch (e) { return null; }
  }
  const numOf = (s) => { const t = String(s).replace(/,(?=\d{3}\b)/g, "").trim(); return /^-?\d+(\.\d+)?$/.test(t) ? Number(t) : null; };

  function finishQuestions(found, keyVals, skipped) {
    const out = [], groups = [], notes = [];
    const nums = found.map(q => q.num);
    found.forEach((c) => {
      const problems = [], checks = [];
      const q = { num: c.num };
      // "Is 7 odd or even?   Answer: ______" — the blank at the end is where the child writes; drop it
      let text = blanks(c.text || "").replace(/\s*\n\s*/g, "\n").replace(/\s*\b(answer|ans|jawapan)\s*:\s*___\s*$/i, "").trim();
      const f = c.fields;
      // "Say in English: sing" with no question words → "Listen, then write it in Bahasa Melayu."
      const heardIn = f.sayLang === "en-GB" ? "Bahasa Melayu" : f.sayLang === "ms-MY" ? "English" : "";
      const keyE = (keyVals[c.num] || [])[c.seen - 1], keyV = keyE ? keyE.v : null;
      const cellExtra = keyE && !f.answer ? keyE.extras[0] : null;     // the cell after the answer (e.g. its words)
      let answer = f.answer != null && f.answer !== "" ? f.answer : keyV;
      const bare = (s) => norm(String(s).split("|")[0].replace(/\s*\(.*\)\s*$/, ""));
      if (f.answer && keyV && bare(f.answer) !== bare(keyV)) {
        problems.push(`The answer under the question (${f.answer}) and the Answer Key (${keyV}) don't match.`);
      }
      // "because (also acceptable: since, as)" → also accept since and as
      if (answer) {
        const am = /\s*\((?:also\s+(?:acceptable|accept(?:ed)?)|accept(?:ed)?|or|also)\s*:?\s*([^)]*)\)\s*$/i.exec(answer);
        if (am) { f.alt = (f.alt || []).concat(am[1].split(/\s*[,;\/]\s*|\s+or\s+/i).map(tidy).filter(Boolean)); answer = answer.slice(0, am.index).trim(); }
      }
      if (c.group) { if (groups.indexOf(c.group) < 0) groups.push(c.group); q.cat = "G" + (groups.indexOf(c.group) + 1); q.groupLabel = c.group; }
      if (c.pics.length) { q.picRef = c.pics[0]; if (c.pics.length > 1) checks.push("It has " + c.pics.length + " pictures — only the first is used."); }
      if (f.explain) q.explain = f.explain;
      if (f.picture && !c.pics.length) problems.push(`No picture yet — paste the picture (${f.picture}) under the question in Word.`);

      // Pictures the app draws itself, with any kind of question.
      if (f.clock) {
        const m = /^(\d{1,2})\s*[:.]\s*(\d{2})$/.exec(f.clock);
        if (m && +m[1] >= 1 && +m[1] <= 12 && +m[2] < 60) q.clock = Number(m[1]) + ":" + m[2];
        else problems.push(`"Clock: ${f.clock}" — write the time like 3:45 (hours 1 to 12).`);
      }
      if (f.fracPic) {
        const m = /^(bar|strip|circle|pie)\b[\s,:]*(\d{1,2})\s*\/\s*(\d{1,2})$/i.exec(f.fracPic);
        if (m && +m[3] >= 2 && +m[3] <= 12 && +m[2] <= +m[3]) q[/circle|pie/i.test(m[1]) ? "circle" : "bar"] = Number(m[2]) + "/" + Number(m[3]);
        else problems.push(`"Fraction picture: ${f.fracPic}" — write it like circle 3/8 or bar 3/8 (2 to 12 parts).`);
      }

      if (f.order && !f.spell) {
        // Put in order: the items in the right order; the app mixes them up.
        q.kind = "order"; q.order = "seq"; q.q = text || "Put these in order.";
        let items = f.order.split(/\s*\|\s*|\s+\/\s+/).map(tidy).filter(Boolean);
        if (items.length < 2) items = f.order.split(/\s*[\/;]\s*/).map(tidy).filter(Boolean);
        q.items = items;
        if (f.say) { q.say = f.say; if (f.sayLang) q.sayLang = f.sayLang; }
        if (c.options.length) problems.push("A put-in-order question can't also have choices A, B, C… — remove them.");
        if (items.length < 2) problems.push("\"Correct order:\" needs at least 2 items, with \" / \" between them.");
        else if (items.length > 8) problems.push("Up to 8 items can be put in order — this has " + items.length + ".");
        else if (new Set(items.map(norm)).size === 1) problems.push("All the items are the same.");
        if (f.answer) checks.push("\"Answer:\" isn't needed — the \"Correct order:\" line is the answer.");
      } else if (f.colour && !f.spell) {
        // Colour in: a bar or circle of N parts, or a grid R x C; the answer is how many parts.
        q.kind = "shade"; q.q = text;
        const m = /^(bar|strip|circle|pie|grid)\b[\s,:]*(?:(\d{1,2})\s*[x×*]\s*(\d{1,2})|(\d{1,2}))?\s*(?:parts?|bahagian)?\.?$/i.exec(f.colour);
        const shape = m ? (/circle|pie/i.test(m[1]) ? "circle" : /grid/i.test(m[1]) ? "grid" : "bar") : null;
        let total = 0;
        if (!m) problems.push(`"Colour: ${f.colour}" — write the shape like bar, 8 parts or circle, 6 parts or grid, 3 x 4.`);
        else if (shape === "grid") {
          const r = Number(m[2] || 0), co = Number(m[3] || 0);
          if (!(r >= 1 && r <= 6 && co >= 1 && co <= 6 && r * co >= 2)) problems.push(`"Colour: ${f.colour}" — a grid is rows x columns, e.g. grid, 3 x 4 (up to 6 x 6).`);
          else { q.shade = "grid"; q.rows = r; q.cols = co; total = r * co; }
        } else {
          const p = Number(m[4] || m[2] || 0);
          if (!(p >= 2 && p <= 12)) problems.push(`"Colour: ${f.colour}" — say how many parts, 2 to 12, e.g. ${shape}, 8 parts.`);
          else { q.shade = shape; q.parts = p; total = p; }
        }
        if (c.options.length) problems.push("A colour-in question can't also have choices A, B, C… — remove them.");
        if (answer == null || answer === "") problems.push("No answer — add \"Answer: 3\" (how many parts to colour).");
        else if (total) {
          // "3", "3 parts", "3/8" or "1/2" (of 8 parts = 4)
          const a = /^(\d{1,3})\s*(?:\/\s*(\d{1,3}))?\s*(?:parts?|bahagian)?$/i.exec(String(answer).trim());
          let want = null;
          if (a && !a[2]) want = Number(a[1]);
          else if (a) { const v = Number(a[1]) * total / Number(a[2]); if (Number(a[2]) > 0 && Number.isInteger(v)) want = v; }
          if (want == null) problems.push(`The answer (${answer}) should be how many of the ${total} parts to colour, e.g. Answer: 3.`);
          else if (want < 1 || want > total) problems.push(`The answer (${answer}) is more parts than the shape has (${total}).`);
          else q.word = want + "/" + total;
        }
      } else if (f.spell) {
        q.kind = "spell"; q.spelling = true; q.word = f.spell;
        if (c.options.length) problems.push("A spelling question can't have choices A, B, C… — remove them, or use \"Say:\" instead of \"Spell:\".");
        if (!/^[A-Za-z][A-Za-z' -]*$/.test(f.spell)) problems.push("Spell: words can only have letters, spaces, ' and -.");
        if (text) q.note = text;
      } else if (c.options.length) {
        q.kind = "mcq"; q.q = text || (q.picRef ? "What is this?" : heardIn ? "Listen, then choose it in " + heardIn + "." : ""); q.options = c.options;
        if (f.say) { q.say = f.say; if (f.sayLang) q.sayLang = f.sayLang; }
        if (c.options.length < 2) problems.push("Only one choice (A) was found — a multiple-choice question needs at least two.");
        if (new Set(c.options.map(norm)).size !== c.options.length) problems.push("Two of the choices are the same.");
        if (c.options.some(o => !o)) problems.push("One of the choices is empty.");
        if (answer == null || answer === "") problems.push("No answer — add \"Answer: B\" under it, or put it in the Answer Key.");
        else {
          let idx = -1, extras = [];
          const pieces = answer.split("|").map(tidy).filter(Boolean), head = pieces[0] || answer;
          const lm = /^\(?([A-Ha-h])\)?(?=$|[\s.)\-–—:(])\s*[.)\-–—:]?\s*(.*)$/.exec(head);
          const textIdx = c.options.findIndex(o => norm(o) === norm(head));
          if (lm && LETTERS.indexOf(lm[1].toUpperCase()) < c.options.length && !(textIdx > -1 && lm[1] !== lm[1].toUpperCase() && !lm[2])) {
            idx = LETTERS.indexOf(lm[1].toUpperCase());
            const ex = tidy(lm[2]).replace(/^\((.*)\)$/, "$1").trim();
            if (ex) extras.push(ex);
          } else idx = textIdx;
          extras = extras.concat(pieces.slice(1));
          if (idx < 0) problems.push(`The answer "${answer}" isn't one of the choices.`);
          else {
            q.answer = idx;
            const same = (x) => norm(x) === norm(c.options[idx]) || (numOf(x) != null && numOf(x) === numOf(c.options[idx]));
            if (extras.length && !extras.some(same)) {
              problems.push(`The answer says ${LETTERS[idx]} (${extras.join(" | ")}), but choice ${LETTERS[idx]} is "${c.options[idx]}".`);
            } else if (!extras.length && cellExtra && !same(cellExtra) && /[a-z0-9]/i.test(cellExtra)) {
              checks.push(`The Answer Key says ${LETTERS[idx]}, next to "${cellExtra}" — but choice ${LETTERS[idx]} is "${c.options[idx]}".`);
            }
          }
        }
        if (f.alt) checks.push("\"Also accept\" is for typed answers — it's ignored for multiple choice.");
      } else if (c.fieldLabels || (text.match(/___/g) || []).length >= 2) {
        // Two (or more) answer boxes: "either ___ … or ___" → Answer: either / or;
        // "Number of groups: ___   Items in each group: ___" → Answer: 2 / 6.
        const k = c.fieldLabels ? c.fieldLabels.length : (text.match(/___/g) || []).length;
        q.kind = "multi"; q.q = text || (q.picRef ? "What is this?" : "");
        if (f.say) { q.say = f.say; if (f.sayLang) q.sayLang = f.sayLang; }
        let parts = answer ? answer.split(/\s+\/\s+|\s*;\s*/).map(tidy).filter(Boolean) : [];
        if (parts.length !== k && keyE && !f.answer && [keyE.v].concat(keyE.extras).length >= k) {
          parts = [keyE.v].concat(keyE.extras).slice(0, k);
          if (!f.explain && keyE.extras[k - 1]) q.explain = keyE.extras[k - 1];    // e.g. "2 × 6 = 12"
        }
        if (!answer) problems.push("No answer — add \"Answer: …\" under it, or put it in the Answer Key.");
        else if (parts.length !== k) problems.push(`It has ${k} blanks, but the answer has ${parts.length === 1 ? "1 part" : parts.length + " parts"}. Write them in order with " / " between, e.g. Answer: either / or`);
        else {
          q.fields = parts.map((p, i) => ({ label: c.fieldLabels ? c.fieldLabels[i] : "Blank " + (i + 1), word: p }));
          q.instr = parts.every(p => /^[\d.,:\/\s-]+$/.test(p)) ? "Tap a box, then type the number." : "Tap a box, then type the word.";
        }
      } else {
        q.kind = "typed"; q.typed = true; q.q = text || (q.picRef ? "What is this?" : heardIn ? "Listen, then write it in " + heardIn + "." : "");
        if (f.say) { q.say = f.say; if (f.sayLang) q.sayLang = f.sayLang; }
        if (answer == null || answer === "") problems.push("No answer — add \"Answer: …\" under it, or put it in the Answer Key.");
        else {
          // Other right words written into the answer itself (word answers only — "3 / 4" stays one answer):
          // "nyanyi / menyanyi / bernyanyi", "nyanyi (or menyanyi)"
          let extraAlt = [];
          const orM = /\s*\((?:or|also)\s+([^)]*)\)\s*$/i.exec(answer);
          let word = (orM ? answer.slice(0, orM.index) : answer).trim();
          if (orM && !/\d/.test(answer)) extraAlt = orM[1].split(/\s*[\/,;]\s*|\s+or\s+/i).map(tidy).filter(Boolean);
          if (!/\d/.test(word) && /\s\/\s/.test(word)) { const ps = word.split(/\s+\/\s+/).map(tidy).filter(Boolean); word = ps[0]; extraAlt = ps.slice(1).concat(extraAlt); }
          // Working in the answer: "58 + 29 = 87 books" → the answer is "87 books", the working explains it.
          const eq = /^([^=]*\d[^=]*?[+\-−–×x*÷\/][^=]*?\d[^=]*?)=\s*([^=]+)$/.exec(word);
          if (eq) { if (!q.explain) q.explain = word; word = tidy(eq[2]); }
          const unitOff = f.unit && /^(none|no|tiada)$/i.test(f.unit);
          if (f.unitBefore) { q.unitBefore = f.unitBefore; word = word.replace(new RegExp("^" + f.unitBefore.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\s*", "i"), ""); }
          if (f.unit && !unitOff) { q.unit = f.unit; word = word.replace(new RegExp("\\s*" + f.unit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$", "i"), ""); }
          if (!f.unit && !f.unitBefore) {
            let m = /^(RM|\$|£)\s?(\d[\d,]*(?:\.\d+)?)$/i.exec(word);
            if (m) { q.unitBefore = m[1].toUpperCase() === "RM" ? "RM" : m[1]; word = m[2]; }
            else if (!unitOff && (m = /^(\d[\d,]*(?:\.\d+)?)\s+([A-Za-z][A-Za-z ]*[a-z])$/.exec(word))) { word = m[1]; q.unit = m[2]; }
          }
          q.word = word;
          q.alt = extraAlt.concat(f.alt || []).filter((a, i, all) => norm(a) !== norm(word) && all.findIndex(b => norm(b) === norm(a)) === i);
          if (!q.alt.length) delete q.alt;
        }
      }
      if (!q.kind || (q.kind !== "spell" && !q.q && !q.picRef && !q.say)) problems.push("The question has no text.");

      // A plain sum: check the answer is right, and explain it if the sheet didn't.
      if (q.kind === "mcq" || q.kind === "typed") {
        const v = sumValue(q.q);
        const given = q.kind === "mcq" ? (q.answer != null ? numOf(q.options[q.answer]) : null) : numOf(q.word);
        if (v != null && given != null) {
          const shown = String(q.q).replace(/\s*=\s*(\?|___)?\s*$/, "").trim();
          if (Math.abs(v - given) > 1e-6) checks.push(`${shown} = ${v}, but the answer says ${given}.`);
          else if (!q.explain) q.explain = shown + " = " + given + ".";
        }
      }
      q.problems = problems;
      q.checks = checks;
      out.push(q);
    });

    // Same question twice (same words, same answer): it can only come up once a test anyway.
    const seen = {};
    out.forEach(q => {
      const k = norm(q.q || "") + "|" + norm(q.word || (q.fields || []).map(x => x.word).join(" / ")) + "|" + (q.options ? norm(q.options[q.answer]) : "") + "|" + (q.picRef || "") + "|" + norm(q.say || "")
        + "|" + norm((q.items || []).join("/")) + "|" + (q.shade || "") + (q.parts || "") + (q.rows || "") + (q.cols || "") + "|" + (q.clock || "") + (q.bar || "") + (q.circle || "");
      if (seen[k] != null) q.checks.push("Same as question " + seen[k] + " — it won't come up twice in one test.");
      else seen[k] = q.num;
    });

    // Numbers missing from 1…last, and answer-key entries with no question.
    if (out.length) {
      const max = Math.max.apply(null, nums), have = {};
      nums.forEach(n => { have[n] = 1; });
      const missing = [];
      for (let n = 1; n <= max; n++) if (!have[n]) missing.push(n);
      if (missing.length && missing.length <= 30) notes.push("No question numbered " + missing.join(", ") + " was found. Check the number at the start of " + (missing.length === 1 ? "that question" : "those questions") + ".");
      else if (missing.length) notes.push(missing.length + " question numbers between 1 and " + max + " weren't found.");
      const extraKey = Object.keys(keyVals).map(Number).filter(n => !have[n]);
      if (extraKey.length) notes.push("The Answer Key has answers for " + extraKey.slice(0, 15).join(", ") + (extraKey.length > 15 ? "…" : "") + ", but no question has " + (extraKey.length === 1 ? "that number" : "those numbers") + ".");
    }
    return { questions: out, groups, notes, skipped: skipped.slice(0, 200) };
  }

  root.DOCX_IMPORT = { read, parse, sumValue, splitOptions };
})(typeof window !== "undefined" ? window : globalThis);
