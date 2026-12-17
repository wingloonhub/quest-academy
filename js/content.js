/* content.js — modules, topics, sub-topics, levels and questions added on the admin page
   (Admin → 📚 Questions), and questions removed there. They sit on top of the ones in data.js and
   js/questions/*.js, so adding an assessment needs no code change and no "push code".

   Where it's kept (per account, so every device signed in to the account gets it):
     users/{uid}/content/tree      → { modules, groups, topics, levels, hiddenQ, names, hidden, placed, updatedAt }
                                     (a level moved to another topic lists its old places in `was`)
     users/{uid}/content/L_<level> → { questions: [...] }   one document per added level
     users/{uid}/pics/<id>         → { d: "data:image/jpeg;base64,…" }   one per picture
   This device keeps a copy (localStorage; pictures in IndexedDB), so the app opens straight away and
   works offline. Without a cloud account (local test mode) that copy is all there is.
   Firestore's rules must allow users/{uid}/... — see firestore.rules and README ("Questions tab").

   CONTENT.useAccount(uid)    switch to an account's copy (called on sign-in / sign-out)
   CONTENT.pull(force)        fetch the cloud copy (at sign-in, and when the app comes back to the front)
   CONTENT.change(fn)         change the tree: fn(tree) edits it; done against the newest cloud copy
   CONTENT.putQuestions(levelId, questions), CONTENT.putPic(id, dataUrl), CONTENT.pic(id) → Promise<url> */
(function () {
  "use strict";
  const LS = "qa_content_";
  let acct = "guest", tree = blank(), questions = {}, lastPull = 0;
  const listeners = [];

  function blank() { return { v: 1, modules: [], groups: [], topics: [], levels: [], hiddenQ: {}, names: {}, hidden: {}, placed: {}, updatedAt: 0 }; }
  function tidyTree(t) {
    const b = blank();
    if (!t || typeof t !== "object") return b;
    ["modules", "groups", "topics", "levels"].forEach(k => { b[k] = Array.isArray(t[k]) ? t[k].filter(x => x && x.id) : []; });
    b.hiddenQ = t.hiddenQ && typeof t.hiddenQ === "object" ? t.hiddenQ : {};
    const map = (v) => v && typeof v === "object" && !Array.isArray(v) ? v : {};
    b.names = map(t.names);     // built-in names changed (✏️)
    b.hidden = map(t.hidden);   // built-in modules, groups, topics, levels removed (in the bin)
    b.placed = map(t.placed);   // built-in levels moved to another topic
    b.updatedAt = Number(t.updatedAt) || 0;
    return b;
  }
  const clone = (x) => JSON.parse(JSON.stringify(x));
  function readLocal() { try { return JSON.parse(localStorage.getItem(LS + acct) || "null"); } catch (e) { return null; } }
  function saveLocal() {
    try { localStorage.setItem(LS + acct, JSON.stringify({ tree, questions })); }
    catch (e) { console.warn("[content] couldn't keep a copy on this device:", e); }
  }
  function apply() {
    if (window.DATA && DATA.applyCustom) DATA.applyCustom(Object.assign({}, tree, { questions }));
    // a level moved to another topic takes its results with it
    if (window.STORE && STORE.relocate) STORE.relocate();
  }
  function emit() { listeners.forEach(fn => { try { fn(); } catch (e) { console.error(e); } }); }
  const cloud = () => (window.AUTH && AUTH.user && AUTH.cloud ? AUTH.cloud : null);

  function useAccount(uid) {
    acct = uid || "guest";
    const c = readLocal();
    tree = tidyTree(c && c.tree);
    questions = (c && c.questions) || {};
    lastPull = 0;
    apply();
  }

  // The cloud copy → this device. A failure (offline, or Firestore's rules not updated yet) keeps what's here.
  function pull(force) {
    const c = cloud();
    if (!c) return Promise.resolve(false);
    if (!force && Date.now() - lastPull < 60000) return Promise.resolve(false);
    lastPull = Date.now();
    const who = acct;
    return c.all("content").then(docs => {
      if (who !== acct) return false;
      CONTENT.lastError = null;
      const t = tidyTree(docs.tree), q = {};
      Object.keys(docs).forEach(id => { if (id.indexOf("L_") === 0) q[id.slice(2)] = Array.isArray(docs[id].questions) ? docs[id].questions : []; });
      const before = JSON.stringify([tree, questions]);
      tree = t; questions = q;
      if (JSON.stringify([tree, questions]) === before) return false;
      saveLocal(); apply(); emit();
      return true;
    }).catch(err => {
      console.warn("[content] couldn't fetch the admin-added questions:", err);
      CONTENT.lastError = err;
      return false;
    });
  }

  // Change the tree (add a level, remove a question…). In the cloud it's a transaction on the newest
  // copy, so two devices can't undo each other's changes.
  function change(fn) {
    const c = cloud();
    if (!c) {
      const t = clone(tree);
      fn(t);
      t.updatedAt = Date.now();
      tree = tidyTree(t); saveLocal(); apply(); emit();
      return Promise.resolve(tree);
    }
    return timed(c.tx("content", "tree", (cur) => {
      const t = tidyTree(cur ? clone(cur) : null);
      fn(t);
      t.updatedAt = Date.now();
      return clean(t);
    })).then(t => { tree = tidyTree(t); saveLocal(); apply(); emit(); return tree; });
  }
  // Firestore can't store `undefined`.
  function clean(x) { return JSON.parse(JSON.stringify(x)); }
  // Without internet a cloud save would wait forever: give up after 30 s, so the admin page can say so.
  function timed(p) {
    return Promise.race([p, new Promise((_, no) => setTimeout(() => no(new Error("network: no reply from the cloud")), 30000))]);
  }

  function putQuestions(levelId, list) {
    const c = cloud(), data = clean(list);
    const done = () => { questions[levelId] = data; saveLocal(); };
    if (!c) { done(); return Promise.resolve(); }
    return timed(c.set("content", "L_" + levelId, { questions: data, updatedAt: Date.now() })).then(done);
  }

  /* ---------- pictures ---------- */
  const picMem = {};
  let idbP = null;
  function idb() {
    return idbP = idbP || new Promise(res => {
      try {
        const r = indexedDB.open("qa_pics", 1);
        r.onupgradeneeded = () => { try { r.result.createObjectStore("p"); } catch (e) { } };
        r.onsuccess = () => res(r.result);
        r.onerror = () => res(null);
      } catch (e) { res(null); }
    });
  }
  function idbDo(mode, fn) {
    return idb().then(db => db ? new Promise(res => {
      try {
        const tx = db.transaction("p", mode), rq = fn(tx.objectStore("p"));
        rq.onsuccess = () => res(rq.result == null ? null : rq.result);
        rq.onerror = () => res(null);
      } catch (e) { res(null); }
    }) : null);
  }
  const idbGet = (id) => idbDo("readonly", s => s.get(id));
  const idbPut = (id, v) => idbDo("readwrite", s => s.put(v, id));
  function putPic(id, dataUrl) {
    picMem[id] = dataUrl;
    const c = cloud();
    return (c ? timed(c.set("pics", id, { d: dataUrl })) : Promise.resolve()).then(() => idbPut(id, dataUrl));
  }
  // A picture's data URL (memory → this device → the cloud); null if it can't be found.
  function pic(id) {
    if (picMem[id]) return Promise.resolve(picMem[id]);
    return idbGet(id).then(v => {
      if (v) return (picMem[id] = v);
      const c = cloud();
      if (!c) return null;
      return c.get("pics", id).then(d => {
        if (!d || !d.d) return null;
        picMem[id] = d.d; idbPut(id, d.d);
        return d.d;
      }).catch(() => null);
    });
  }
  const picNow = (id) => picMem[id] || null;

  window.CONTENT = {
    useAccount, pull, change, putQuestions, putPic, pic, picNow,
    tree: () => tree,
    questions: (levelId) => questions[levelId] || [],
    onChange(fn) { listeners.push(fn); },
    isCloud: () => !!cloud(),
    lastError: null
  };
  useAccount(null);
})();
