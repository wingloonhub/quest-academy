/* store.js — single source of truth for player data.

   - One account can hold SEVERAL players (Netflix-style), each with their own
     assessment history across English, Bahasa and Maths
     (every session is tagged subject → topic → level).
   - Every change is written to localStorage first (works offline, nothing is
     lost if the tab closes), then synced to the cloud by firebase.js.
   - The cloud copy is MERGED, never blindly overwritten: sessions are combined
     by timestamp, deleted players / cleared histories are remembered with a
     timestamp, and the newest edit of a player's name wins. So a phone and a
     desktop signed in to the same account always end up with the same data.
   - POINTS: a level pays points only when the player beats their own best
     score on it — (new best − old best) × the subject's points-per-1% rate.
     Every new best is kept in a small ledger ("bests") with the rate at that
     moment, so changing the rate later never changes points already earned,
     and clearing history never lets points be earned twice.
   - SETTINGS (points rates, admin PIN) belong to the whole account; the
     newest saved version wins on every device.
   - QUEST ARENA: every finished game run is kept in "games" (newest first),
     and badges in "badges" as { badgeId: first-earned timestamp } — once
     earned on any device, a badge stays earned everywhere.
   - SHOP: spending points is a request ("redemptions") that a parent approves
     or rejects on the admin page. While pending, its points are ON HOLD
     (can't be used). Approved → the points are used up; rejected → they go
     back. Available = earned − on hold − used − deducted.
   - BONUS POINTS: a parent can give points on the admin page for something
     done outside the app (e.g. "Read a book"). Each one needs a reason and
     lives in "bonuses"; removing one marks it removed (so the removal syncs
     too). Bonus points count towards the total, not towards a subject.
   - DEDUCTIONS: a parent can take points off on the admin page. Each one needs
     a reason and lives in "deductions", removed the same way as a bonus. They
     come off what's available, never more than that; "earned" doesn't change.
   - REPLAY BONUS: once a level's best is 100%, every replay scoring 90%+
     earns +5 (DATA.REPLAY_BONUS). Kept in a small ledger ("replays"), one
     entry per session, so it syncs and can never be paid twice.
   - UNFINISHED: an assessment is saved after every answer ("unfinished"), so
     one left part-way (quit, back button, app closed) still shows in the
     reports: weak areas, mistakes, History, the AI report. It never counts as
     a score — not the best, average, latest, stars, mastery or points. Once
     the assessment is finished, its finished session (same start time,
     "startTs") replaces it on every device. */
(function () {
  "use strict";
  const LS_PREFIX = "qa_save_";
  const HISTORY_MAX = 120;     // finished sessions kept per player (all subjects)
  const DETAIL_KEEP = 20;      // newest sessions per subject that keep every question ("View details", AI reports)
  const MISTAKES_MAX = 8;      // mistakes kept per session for the Parent Report
  const DEFAULT_RATE = 1;      // points for each 1% improvement on a level's best score
  const GAMES_MAX = 100;       // game runs kept per player
  const UNFINISHED_MAX = 30;   // assessments left part-way, kept per player (all subjects)

  // A random id for this device. Quest Arena round wins are counted per
  // device, so wins made on two devices (even offline) add up correctly.
  function deviceId() {
    try {
      let id = localStorage.getItem("qa_device");
      if (!id) { id = "d" + Math.random().toString(36).slice(2, 10); localStorage.setItem("qa_device", id); }
      return id;
    } catch (e) { return "d_unknown"; }
  }

  let uidKey = "guest";
  let syncer = null;           // set by firebase.js
  let saveTimer = null;
  const listeners = [];

  const clone = (o) => JSON.parse(JSON.stringify(o == null ? null : o));
  const isObj = (o) => !!o && typeof o === "object" && !Array.isArray(o);

  function newProfileId() {
    return "p_" + Math.random().toString(36).slice(2, 10) + Date.now().toString(36).slice(-4);
  }
  function cleanName(n) { return String(n == null ? "" : n).trim().slice(0, 24) || "Player"; }

  function blankProfile(name, gender) {
    const now = Date.now();
    return {
      id: newProfileId(),
      name: cleanName(name),
      gender: gender === "girl" ? "girl" : "boy",
      createdAt: now,
      updatedAt: now,          // last edit of name / character — newest edit wins on merge
      lastPlayed: now,
      history: [],             // finished sessions, newest first, all subjects
      cleared: {},             // { english: ts, all: ts } — sessions at/before ts are gone
      bests: [],               // points ledger: one entry per new best score on a level
      games: [],               // Quest Arena runs, newest first
      badges: {},              // { badgeId: ts first earned }
      arenaWins: {},           // { "gameId#round": { deviceId: wins } } — Quest Arena points
      redemptions: [],         // shop requests { id, ts, item, myr, points, rate, status, decidedTs }
      bonuses: [],             // points a parent gave { id, ts, points, reason, removedTs }
      deductions: [],          // points a parent took off { id, ts, points, reason, removedTs }
      aiReports: {},           // newest AI report per subject { ts, basedOn, lastTs, sections }
      replays: []             // replay bonus ledger { s, t, l, ts, pct, pts } (90%+ after a 100% best)
    };
  }

  function defaultSettings() {
    return {
      updatedAt: 0,                                              // newest saved settings win
      pointsPerPercent: { english: DEFAULT_RATE, bahasa: DEFAULT_RATE, maths: DEFAULT_RATE },
      pin: null,                                                 // { salt, hash } of the admin PIN
      myrPerPoint: 0,                                            // cash value of 1 point (0 = cash redemption off)
      consolePointsPerHour: 0                                    // points for 1 hour of video game console time (0 = off)
    };
  }
  // Points per hour of console time: a whole number, 0 = off.
  function cleanPph(v) {
    const n = Number(v);
    return isFinite(n) && n > 0 ? Math.min(10000, Math.round(n)) : 0;
  }
  // Console time is asked for in whole or half hours, up to 24 at a time.
  function cleanHours(v) {
    const n = Number(v);
    return isFinite(n) && n > 0 ? Math.min(24, Math.round(n * 2) / 2) : 0;
  }
  // Money: MYR with 2 decimals, never negative.
  function cleanMyr(v) {
    const n = Number(v);
    return isFinite(n) && n > 0 ? Math.min(1000, Math.round(n * 100) / 100) : 0;
  }
  function cleanRate(v) {
    const n = Number(v);
    return isFinite(n) && n >= 0 ? Math.min(100, Math.round(n * 100) / 100) : DEFAULT_RATE;
  }
  function normaliseSettings(raw) {
    const out = defaultSettings();
    if (!isObj(raw)) return out;
    out.updatedAt = raw.updatedAt || 0;
    if (isObj(raw.pointsPerPercent)) {
      Object.keys(raw.pointsPerPercent).forEach(function (k) { out.pointsPerPercent[k] = cleanRate(raw.pointsPerPercent[k]); });
    }
    out.pin = isObj(raw.pin) && raw.pin.hash && raw.pin.salt ? { salt: String(raw.pin.salt), hash: String(raw.pin.hash) } : null;
    out.myrPerPoint = cleanMyr(raw.myrPerPoint);
    out.consolePointsPerHour = cleanPph(raw.consolePointsPerHour);
    return out;
  }

  // Shop requests: one per id; a decision (approved / rejected) beats "pending",
  // and if two devices disagree the later decision wins.
  const STATUSES = { pending: 1, approved: 1, rejected: 1 };
  function tidyRedemptions(list) {
    const byId = {};
    (list || []).forEach(function (r) {
      if (!isObj(r) || !r.id || !(r.points > 0)) return;
      const c = Object.assign({}, r);
      c.status = STATUSES[c.status] ? c.status : "pending";
      const old = byId[c.id];
      if (!old) { byId[c.id] = c; return; }
      if (old.status === "pending" && c.status !== "pending") byId[c.id] = c;
      else if (old.status !== "pending" && c.status !== "pending" && (c.decidedTs || 0) > (old.decidedTs || 0)) byId[c.id] = c;
    });
    return Object.keys(byId).map(function (k) { return byId[k]; })
      .sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  }

  // Points ledger: one entry per new best { s, t, l, ts, pct, rate }.
  const bestKey = (e) => e.s + "|" + e.t + "|" + e.l;
  function tidyBests(list) {
    const seen = {};
    return (list || []).filter(function (e) {
      if (!isObj(e) || e.ts == null || !e.s || !e.t || !e.l) return false;
      const k = bestKey(e) + "|" + e.ts;
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    }).sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
  }
  // Points for every ledger entry, worked out in time order: only the part
  // above the best so far counts. Re-run after every merge, so two devices
  // that both beat the same old score offline can't pay out twice.
  // Replay bonuses: one per session (s|t|l|ts), oldest first.
  function tidyReplays(list) {
    const seen = {};
    return (list || []).filter(function (e) {
      if (!isObj(e) || e.ts == null || !e.s || !e.t || !e.l || !(e.pts >= 0)) return false;
      const k = bestKey(e) + "|" + e.ts;
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    }).sort(function (a, b) { return (a.ts || 0) - (b.ts || 0); });
  }
  const replayRule = () => (window.DATA && window.DATA.REPLAY_BONUS) || { minPct: 90, points: 5 };

  function scoreBests(list) {
    const best = {};
    return tidyBests(list).map(function (e) {
      const k = bestKey(e), prev = best[k] || 0;
      const gain = Math.max(0, (e.pct || 0) - prev);
      if ((e.pct || 0) > prev) best[k] = e.pct || 0;
      return Object.assign({}, e, { prev: prev, gain: gain, pts: Math.round(gain * cleanRate(e.rate)) });
    });
  }

  function tidyGames(list) {
    const seen = {};
    return (list || []).filter(function (e) {
      if (!isObj(e) || e.ts == null || !e.game) return false;
      const k = e.game + "|" + e.ts;
      if (seen[k]) return false;
      seen[k] = true;
      return true;
    }).sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).slice(0, GAMES_MAX);
  }
  // Earliest timestamp per key (badges keep the date they were FIRST earned).
  function minMap(a, b) {
    const out = Object.assign({}, isObj(a) ? a : {});
    Object.keys(isObj(b) ? b : {}).forEach(function (k) {
      if (!b[k]) return;
      out[k] = out[k] ? Math.min(out[k], b[k]) : b[k];
    });
    return out;
  }

  // Per-key, per-device counters: keep the highest count each device reported.
  function mergeCounters(a, b) {
    const out = {};
    [a, b].forEach(function (src) {
      Object.keys(isObj(src) ? src : {}).forEach(function (k) {
        const per = isObj(src[k]) ? src[k] : {};
        out[k] = out[k] || {};
        Object.keys(per).forEach(function (d) { out[k][d] = Math.max(out[k][d] || 0, Number(per[d]) || 0); });
      });
    });
    return out;
  }

  function blankState() {
    return {
      v: 1,
      account: { uid: null, email: null },
      settings: defaultSettings(),
      profiles: {},
      deleted: {},             // { profileId: ts } so a deleted player stays deleted everywhere
      activeProfileId: null    // per device — never taken from the cloud
    };
  }

  // Same key on every device for the same finished session.
  function sessionKey(h) { return (h.subjectId || "?") + "|" + (h.topicId || "?") + "|" + (h.levelId || "?") + "|" + (h.ts || 0); }
  // An unfinished assessment's ts is when it started; its finished session keeps that as startTs.
  function startKey(h) { return (h.subjectId || "?") + "|" + (h.topicId || "?") + "|" + (h.levelId || "?") + "|" + (h.startTs || 0); }

  function isCleared(h, cleared) {
    const c = cleared || {};
    return (h.ts || 0) <= Math.max(c.all || 0, c[h.subjectId] || 0);
  }

  // De-duplicate, drop cleared sessions, newest first, cap the size.
  function tidyHistory(list, cleared) {
    const seen = {};
    const out = [];
    (list || []).forEach(function (h) {
      if (!isObj(h) || h.ts == null || isCleared(h, cleared)) return;
      const k = sessionKey(h);
      if (seen[k]) {
        if (!seen[k].answers && h.answers) seen[k].answers = h.answers;
        return;
      }
      seen[k] = h;
      out.push(h);
    });
    out.sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
    const capped = out.slice(0, HISTORY_MAX);
    const perSubject = {};
    capped.forEach(function (h) {
      perSubject[h.subjectId] = (perSubject[h.subjectId] || 0) + 1;
      if (perSubject[h.subjectId] > DETAIL_KEEP && h.answers) delete h.answers;
    });
    return capped;
  }

  // Assessments left part-way: one per start time (the copy with the most answers wins),
  // dropped once that assessment was finished or its subject's history was cleared.
  function tidyUnfinished(list, cleared, history) {
    const done = {};
    (history || []).forEach(function (h) { if (h.startTs) done[startKey(h)] = true; });
    const byKey = {};
    (list || []).forEach(function (u) {
      if (!isObj(u) || u.ts == null || !(u.total > 0) || isCleared(u, cleared)) return;
      const k = sessionKey(u), had = byKey[k];
      if (done[k]) return;
      if (!had || u.total > had.total || (u.total === had.total && (u.lastTs || 0) > (had.lastTs || 0))) byKey[k] = u;
    });
    return Object.keys(byKey).map(function (k) { return byKey[k]; })
      .sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); }).slice(0, UNFINISHED_MAX);
  }

  function maxMap(a, b) {
    const out = Object.assign({}, isObj(a) ? a : {});
    Object.keys(isObj(b) ? b : {}).forEach(function (k) { out[k] = Math.max(out[k] || 0, b[k] || 0); });
    return out;
  }

  // Results saved before a topic moved (DATA.MOVED) follow it to its new place.
  function relocate(list, sk, tk, lk) {
    const moved = (window.DATA && window.DATA.MOVED) || {};
    list.forEach(function (e) {
      const to = isObj(e) && moved[e[sk] + "|" + e[tk] + "|" + e[lk]];
      if (to) { e[tk] = to[0]; e[lk] = to[1]; }
    });
    return list;
  }

  // AI reports: the newest one for each subject wins, whichever device made it.
  function newestReports(a, b) {
    const out = Object.assign({}, a);
    Object.keys(b).forEach(function (s) { if (!out[s] || (b[s].ts || 0) >= (out[s].ts || 0)) out[s] = b[s]; });
    return out;
  }

  // Bonus points and deductions: one per id; once removed on any device it stays removed.
  function cleanReason(v) { return String(v == null ? "" : v).replace(/\s+/g, " ").trim().slice(0, 120); }
  function tidyParentPoints(list) {
    const byId = {};
    (list || []).forEach(function (b) {
      if (!isObj(b) || !b.id || !(b.points > 0) || !cleanReason(b.reason)) return;
      const old = byId[b.id];
      const c = Object.assign({}, old || b);
      c.removedTs = Math.max((old && old.removedTs) || 0, b.removedTs || 0) || null;
      byId[b.id] = c;
    });
    return Object.keys(byId).map(function (k) { return byId[k]; })
      .sort(function (a, b) { return (b.ts || 0) - (a.ts || 0); });
  }

  function normaliseProfile(raw, pid) {
    const p = Object.assign({}, isObj(raw) ? raw : {});
    p.id = p.id || pid;
    p.name = cleanName(p.name);
    p.gender = p.gender === "girl" ? "girl" : "boy";
    p.createdAt = p.createdAt || Date.now();
    p.updatedAt = p.updatedAt || p.createdAt;
    p.lastPlayed = p.lastPlayed || p.updatedAt;
    p.cleared = isObj(p.cleared) ? p.cleared : {};
    p.history = tidyHistory(relocate(Array.isArray(p.history) ? p.history : [], "subjectId", "topicId", "levelId"), p.cleared);
    p.unfinished = tidyUnfinished(relocate(Array.isArray(p.unfinished) ? p.unfinished : [], "subjectId", "topicId", "levelId"), p.cleared, p.history);
    p.bests = tidyBests(relocate(Array.isArray(p.bests) ? p.bests : [], "s", "t", "l"));
    p.replays = tidyReplays(relocate(Array.isArray(p.replays) ? p.replays : [], "s", "t", "l"));
    p.games = tidyGames(Array.isArray(p.games) ? p.games : []);
    p.badges = isObj(p.badges) ? p.badges : {};
    p.arenaWins = isObj(p.arenaWins) ? p.arenaWins : {};
    p.redemptions = tidyRedemptions(Array.isArray(p.redemptions) ? p.redemptions : []);
    p.bonuses = tidyParentPoints(Array.isArray(p.bonuses) ? p.bonuses : []);
    p.deductions = tidyParentPoints(Array.isArray(p.deductions) ? p.deductions : []);
    p.aiReports = isObj(p.aiReports) ? p.aiReports : {};
    return p;
  }

  function normalise(data) {
    const out = blankState();
    if (!isObj(data)) return out;
    data = clone(data);
    out.account = Object.assign(out.account, isObj(data.account) ? data.account : {});
    out.settings = normaliseSettings(data.settings);
    out.deleted = isObj(data.deleted) ? data.deleted : {};
    const profs = isObj(data.profiles) ? data.profiles : {};
    Object.keys(profs).forEach(function (pid) {
      if (!out.deleted[pid]) out.profiles[pid] = normaliseProfile(profs[pid], pid);
    });
    out.activeProfileId = data.activeProfileId && out.profiles[data.activeProfileId] ? data.activeProfileId : null;
    return out;
  }

  // Combine the cloud copy with this device's copy. Nothing finished on either
  // side is lost; deletions and "clear history" are respected on both sides.
  function merge(cloudRaw, localRaw) {
    const a = normalise(cloudRaw), b = normalise(localRaw);
    const out = blankState();
    out.account = Object.assign({}, a.account);
    Object.keys(b.account).forEach(function (k) { if (b.account[k] != null) out.account[k] = b.account[k]; });
    out.deleted = maxMap(a.deleted, b.deleted);
    out.settings = (b.settings.updatedAt || 0) >= (a.settings.updatedAt || 0) ? b.settings : a.settings;

    const ids = {};
    Object.keys(a.profiles).concat(Object.keys(b.profiles)).forEach(function (id) { ids[id] = true; });
    Object.keys(ids).forEach(function (id) {
      if (out.deleted[id]) return;
      const pa = a.profiles[id], pb = b.profiles[id];
      if (!pa || !pb) { out.profiles[id] = pa || pb; return; }
      const p = Object.assign({}, (pb.updatedAt || 0) >= (pa.updatedAt || 0) ? pb : pa);
      p.lastPlayed = Math.max(pa.lastPlayed || 0, pb.lastPlayed || 0);
      p.cleared = maxMap(pa.cleared, pb.cleared);
      p.history = tidyHistory(pb.history.concat(pa.history), p.cleared);
      p.unfinished = tidyUnfinished(pb.unfinished.concat(pa.unfinished), p.cleared, p.history);
      p.bests = tidyBests(pb.bests.concat(pa.bests));
      p.replays = tidyReplays(pb.replays.concat(pa.replays));
      p.games = tidyGames(pb.games.concat(pa.games));
      p.badges = minMap(pa.badges, pb.badges);
      p.arenaWins = mergeCounters(pa.arenaWins, pb.arenaWins);
      p.redemptions = tidyRedemptions(pb.redemptions.concat(pa.redemptions));
      p.bonuses = tidyParentPoints(pb.bonuses.concat(pa.bonuses));
      p.deductions = tidyParentPoints(pb.deductions.concat(pa.deductions));
      p.aiReports = newestReports(pa.aiReports, pb.aiReports);
      out.profiles[id] = p;
    });

    const pick = b.activeProfileId || a.activeProfileId;   // this device's choice wins
    out.activeProfileId = pick && out.profiles[pick] ? pick : null;
    return out;
  }

  // What goes to the cloud: everything except this device's player choice.
  function forCloud(state) {
    const c = clone(state);
    delete c.activeProfileId;
    return c;
  }

  // JSON with sorted keys — used to tell whether two copies really differ.
  function stable(v) {
    if (Array.isArray(v)) return "[" + v.map(stable).join(",") + "]";
    if (isObj(v)) return "{" + Object.keys(v).sort().map(function (k) { return JSON.stringify(k) + ":" + stable(v[k]); }).join(",") + "}";
    return JSON.stringify(v === undefined ? null : v);
  }

  const STORE = {
    state: blankState(),

    // Load this account's local cache (guest when nobody is signed in).
    init() {
      try {
        const raw = localStorage.getItem(LS_PREFIX + uidKey);
        STORE.state = raw ? normalise(JSON.parse(raw)) : blankState();
      } catch (e) { STORE.state = blankState(); }
      return STORE.state;
    },

    // Called by firebase.js when someone signs in or out.
    setUser(account) {
      uidKey = account && account.uid ? account.uid : "guest";
      STORE.init();
      if (account) Object.keys(account).forEach(function (k) {
        if (account[k] != null) STORE.state.account[k] = account[k];
      });
      STORE.emit();
    },

    /* ---------------- players ---------------- */
    profilesList() {
      return Object.keys(STORE.state.profiles || {})
        .map(function (k) { return STORE.state.profiles[k]; })
        .sort(function (a, b) { return (b.lastPlayed || 0) - (a.lastPlayed || 0); });
    },
    active() {
      const id = STORE.state.activeProfileId;
      return id && STORE.state.profiles[id] ? STORE.state.profiles[id] : null;
    },
    createProfile(name, gender) {
      const p = blankProfile(name, gender);
      STORE.state.profiles[p.id] = p;
      STORE.state.activeProfileId = p.id;
      STORE.save({ immediate: true });
      return p;
    },
    updateProfile(id, patch) {
      const p = STORE.state.profiles[id]; if (!p) return false;
      if (patch.name != null) p.name = cleanName(patch.name);
      if (patch.gender === "boy" || patch.gender === "girl") p.gender = patch.gender;
      p.updatedAt = Date.now();
      STORE.save({ immediate: true });
      return true;
    },
    selectProfile(id) {
      if (!STORE.state.profiles[id]) return false;
      STORE.state.activeProfileId = id;
      STORE.state.profiles[id].lastPlayed = Date.now();
      STORE.save();
      return true;
    },
    deleteProfile(id) {
      if (!STORE.state.profiles[id]) return false;
      STORE.state.deleted[id] = Date.now();
      delete STORE.state.profiles[id];
      if (STORE.state.activeProfileId === id) STORE.state.activeProfileId = null;
      STORE.save({ immediate: true });
      return true;
    },

    /* ---------------- assessment history ---------------- */
    // Finished sessions for the active player, newest first.
    // Narrow it with subjectId, then topicId, then levelId (all optional).
    history(subjectId, profile, topicId, levelId) {
      const p = profile || STORE.active();
      return ((p && p.history) || []).filter(function (h) {
        return (!subjectId || h.subjectId === subjectId) &&
               (!topicId || h.topicId === topicId) &&
               (!levelId || h.levelId === levelId);
      });
    },

    // Assessments left part-way, newest first. For the reports only — never a score.
    unfinished(subjectId, profile, topicId, levelId) {
      const p = profile || STORE.active();
      return ((p && p.unfinished) || []).filter(function (u) {
        return (!subjectId || u.subjectId === subjectId) &&
               (!topicId || u.topicId === topicId) &&
               (!levelId || u.levelId === levelId);
      });
    },
    // Saves an assessment in progress after every answer (ts = when it started), so one left
    // part-way still shows in the reports. No points, no best score.
    saveProgress(entry) {
      const p = STORE.active(); if (!p || !entry || !(entry.total > 0) || !entry.ts) return;
      const clean = clone({
        unfinished: 1,
        subjectId: entry.subjectId,
        topicId:   entry.topicId,
        levelId:   entry.levelId,
        ts:        entry.ts,
        lastTs:    Date.now(),
        planned:   entry.planned,                 // questions in the assessment
        total:     entry.total,                   // questions answered so far
        correct:   entry.correct,
        byCat:     entry.byCat || {},
        mistakes:  (entry.mistakes || []).slice(0, MISTAKES_MAX),
        answers:   entry.answers || null
      });
      p.unfinished = tidyUnfinished([clean].concat(p.unfinished || []), p.cleared, p.history);
      STORE.save();
    },

    // Records a finished assessment and pays points if it beats the best score.
    // Returns the stored session plus { points, prevBest, newBest, rate }.
    recordSession(entry) {
      const p = STORE.active(); if (!p || !entry) return null;
      const clean = {
        subjectId: entry.subjectId,
        topicId:   entry.topicId,
        levelId:   entry.levelId,
        ts:        entry.ts || Date.now(),
        total:     entry.total,
        correct:   entry.correct,
        pct:       entry.total ? Math.round(entry.correct / entry.total * 100) : 0,
        byCat:     entry.byCat || {},
        mistakes:  (entry.mistakes || []).slice(0, MISTAKES_MAX),
        answers:   entry.answers || null         // every question, for "View details"
      };
      if (entry.startTs) clean.startTs = entry.startTs;   // replaces its unfinished copy
      const prevBest = STORE.bestScore(clean.subjectId, clean.topicId, clean.levelId, p);
      const rate = STORE.rate(clean.subjectId);
      let points = 0;
      if (clean.pct > prevBest) {
        p.bests.push({ s: clean.subjectId, t: clean.topicId, l: clean.levelId, ts: clean.ts, pct: clean.pct, rate: rate });
        p.bests = tidyBests(p.bests);
        points = Math.round((clean.pct - prevBest) * rate);
      }
      // Replay bonus: the level was already at 100% and this replay scored 90%+.
      const rule = replayRule();
      let replayBonus = 0;
      if (prevBest >= 100 && clean.pct >= rule.minPct) {
        replayBonus = rate > 0 ? rule.points : 0;
        p.replays = tidyReplays((p.replays || []).concat([{ s: clean.subjectId, t: clean.topicId, l: clean.levelId, ts: clean.ts, pct: clean.pct, pts: replayBonus }]));
      }
      points += replayBonus;
      clean.points = points;
      p.history.unshift(clean);
      p.history = tidyHistory(p.history, p.cleared);
      p.unfinished = tidyUnfinished(p.unfinished, p.cleared, p.history);
      p.lastPlayed = Date.now();
      STORE.save({ immediate: true });           // a finished session must never be lost
      return Object.assign({}, clean, { prevBest: prevBest, newBest: clean.pct > prevBest, rate: rate, replayBonus: replayBonus });
    },

    /* ---------------- points ---------------- */
    // Best score ever on a level (kept even if history is cleared).
    bestScore(subjectId, topicId, levelId, profile) {
      const p = profile || STORE.active();
      return ((p && p.bests) || []).reduce(function (m, e) {
        return e.s === subjectId && e.t === topicId && e.l === levelId ? Math.max(m, e.pct || 0) : m;
      }, 0);
    },
    // Every points-earning moment, oldest first, with .pts worked out.
    pointsLog(profile, subjectId) {
      const p = profile || STORE.active();
      return scoreBests((p && p.bests) || []).filter(function (e) { return !subjectId || e.s === subjectId; });
    },
    // All points: assessment points + Quest Arena points (+ a parent's bonus
    // points, which belong to no subject, when asking for the overall total).
    points(profile, subjectId) {
      return STORE.pointsLog(profile, subjectId).reduce(function (a, e) { return a + e.pts; }, 0) +
             STORE.arenaPoints(profile, subjectId) +
             STORE.replayPoints(profile, subjectId) +
             (subjectId ? 0 : STORE.bonusPoints(profile));
    },
    // Replay bonuses (oldest first), optionally for one subject.
    replayLog(profile, subjectId) {
      const p = profile || STORE.active();
      return ((p && p.replays) || []).filter(function (e) { return !subjectId || e.s === subjectId; });
    },
    replayPoints(profile, subjectId) {
      return STORE.replayLog(profile, subjectId).reduce(function (a, e) { return a + (e.pts || 0); }, 0);
    },

    /* ---------------- bonus points from a parent (admin page) ---------------- */
    // Newest first; removed ones are left out unless asked for.
    bonuses(profile, includeRemoved) {
      const p = profile || STORE.active();
      return ((p && p.bonuses) || []).filter(function (b) { return includeRemoved || !b.removedTs; });
    },
    bonusPoints(profile) {
      return STORE.bonuses(profile).reduce(function (a, b) { return a + b.points; }, 0);
    },
    // Give a player points with a reason. Returns the entry, or null if the
    // points (a whole number 1–10,000) or the reason is missing.
    addBonus(profileId, points, reason) {
      const p = STORE.state.profiles[profileId];
      const n = Number(points), why = cleanReason(reason);
      if (!p || !isFinite(n) || n < 1 || n > 10000 || Math.round(n) !== n || !why) return null;
      const b = { id: "b_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: Date.now(), points: n, reason: why, removedTs: null };
      p.bonuses = tidyParentPoints([b].concat(p.bonuses || []));
      STORE.save({ immediate: true });
      return b;
    },
    // Take back a bonus given by mistake.
    removeBonus(profileId, id) {
      const p = STORE.state.profiles[profileId];
      const b = p && (p.bonuses || []).filter(function (x) { return x.id === id; })[0];
      if (!b || b.removedTs) return false;
      b.removedTs = Date.now();
      STORE.save({ immediate: true });
      return true;
    },

    /* ---------------- points a parent takes off (admin page) ---------------- */
    // Newest first; removed ones are left out unless asked for.
    deductions(profile, includeRemoved) {
      const p = profile || STORE.active();
      return ((p && p.deductions) || []).filter(function (d) { return includeRemoved || !d.removedTs; });
    },
    deductedPoints(profile) {
      return STORE.deductions(profile).reduce(function (a, d) { return a + d.points; }, 0);
    },
    // Take points off a player. Returns the entry, or null if the reason is
    // missing or the points aren't a whole number the player has available —
    // EVERY deduction goes through here, so none can skip those checks.
    addDeduction(profileId, points, reason) {
      const p = STORE.state.profiles[profileId];
      const n = Number(points), why = cleanReason(reason);
      if (!p || !isFinite(n) || n < 1 || Math.round(n) !== n || !why || n > STORE.pointsSummary(p).available) return null;
      const d = { id: "d_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ts: Date.now(), points: n, reason: why, removedTs: null };
      p.deductions = tidyParentPoints([d].concat(p.deductions || []));
      STORE.save({ immediate: true });
      return d;
    },
    // Undo a deduction made by mistake; the points come back.
    removeDeduction(profileId, id) {
      const p = STORE.state.profiles[profileId];
      const d = p && (p.deductions || []).filter(function (x) { return x.id === id; })[0];
      if (!d || d.removedTs) return false;
      d.removedTs = Date.now();
      STORE.save({ immediate: true });
      return true;
    },

    /* ---------------- AI reports (Parent Report) ---------------- */
    aiReport(subjectId, profile) {
      const p = profile || STORE.active();
      return (p && p.aiReports && p.aiReports[subjectId]) || null;
    },
    saveAiReport(subjectId, report) {
      const p = STORE.active(); if (!p) return;
      p.aiReports = p.aiReports || {};
      p.aiReports[subjectId] = report;
      STORE.save({ immediate: true });
    },

    /* ---------------- Quest Arena points ---------------- */
    // How many times a game round has been won (all devices). A badge earned
    // before arena points existed counts as one win, so it still gets its bonus.
    arenaWins(gameId, roundIdx, profile) {
      const p = profile || STORE.active(); if (!p) return 0;
      const per = (p.arenaWins || {})[gameId + "#" + roundIdx] || {};
      let n = Object.keys(per).reduce(function (a, d) { return a + (Number(per[d]) || 0); }, 0);
      const D = window.DATA, def = D && D.anyGame ? D.anyGame(gameId) : null;
      const badge = def && def.rounds[roundIdx] && def.rounds[roundIdx].badge;
      if (badge && (p.badges || {})[badge]) n = Math.max(n, 1);
      return n;
    },
    // Points a round has paid after `wins` wins: first-win bonus + repeat points.
    arenaRoundPoints(round, wins) {
      const pts = (round && round.points) || {};
      return wins > 0 ? (pts.first || 0) + (wins - 1) * (pts.repeat || 0) : 0;
    },
    // Points the NEXT win of a round will pay.
    arenaNextPoints(gameId, roundIdx, profile) {
      const D = window.DATA, def = D && D.anyGame ? D.anyGame(gameId) : null;
      const round = def && def.rounds[roundIdx];
      const n = STORE.arenaWins(gameId, roundIdx, profile);
      return STORE.arenaRoundPoints(round, n + 1) - STORE.arenaRoundPoints(round, n);
    },
    // The one-off bonus for winning every level of a game. It's worked out from the wins,
    // so it's paid once however many devices he plays on, and it reaches players who won
    // them all before the bonus existed. Replaced games don't pay it.
    questBonus(gameId, profile) {
      const D = window.DATA, def = D && D.game ? D.game(gameId) : null;
      if (!def) return 0;
      return def.rounds.every(function (r, i) { return STORE.arenaWins(gameId, i, profile) > 0; }) ? D.QUEST_BONUS : 0;
    },
    arenaPoints(profile, subjectId, gameId) {
      const D = window.DATA;
      if (!D || !D.GAMES) return 0;
      return D.GAMES.concat(D.RETIRED_GAMES).filter(function (g) { return (!subjectId || g.subjectId === subjectId) && (!gameId || g.id === gameId); })
        .reduce(function (sum, g) {
          return sum + STORE.questBonus(g.id, profile) + g.rounds.reduce(function (s2, r, i) { return s2 + STORE.arenaRoundPoints(r, STORE.arenaWins(g.id, i, profile)); }, 0);
        }, 0);
    },
    // Record one round win on this device; returns the points it earned.
    recordArenaWin(gameId, roundIdx) {
      const p = STORE.active(); if (!p) return 0;
      const def = window.DATA && DATA.anyGame ? DATA.anyGame(gameId) : null;
      const round = def && def.rounds[roundIdx];
      const key = gameId + "#" + roundIdx, dev = deviceId();
      const before = STORE.arenaWins(gameId, roundIdx, p);
      const per = p.arenaWins[key] = p.arenaWins[key] || {};
      const counted = Object.keys(per).reduce(function (a, d) { return a + (Number(per[d]) || 0); }, 0);
      // A win credited from an older badge isn't in the counters yet — add it too.
      per[dev] = (per[dev] || 0) + 1 + (before > counted ? before - counted : 0);
      const after = STORE.arenaWins(gameId, roundIdx, p);
      STORE.save({ immediate: true });
      return STORE.arenaRoundPoints(round, after) - STORE.arenaRoundPoints(round, before);
    },

    /* ---------------- Quest Arena: games + badges ---------------- */
    // entry: { game, subjectId, ts, cleared, reached, correct, answered, tooSlow, livesLeft, r1Ms, r2Ms, reason, missed: [{ q, a, c or slow }] }
    recordGame(entry) {
      const p = STORE.active(); if (!p || !entry || !entry.game) return null;
      const clean = JSON.parse(JSON.stringify(Object.assign({ ts: Date.now() }, entry)));
      p.games.unshift(clean);
      p.games = tidyGames(p.games);
      p.lastPlayed = Date.now();
      STORE.save({ immediate: true });
      return clean;
    },
    gameLog(gameId, profile) {
      const p = profile || STORE.active();
      return ((p && p.games) || []).filter(function (e) { return !gameId || e.game === gameId; });
    },
    badges(profile) {
      const p = profile || STORE.active();
      return (p && p.badges) || {};
    },
    // Returns true if this is the first time the badge is earned.
    awardBadge(badgeId) {
      const p = STORE.active(); if (!p || !badgeId) return false;
      if (p.badges[badgeId]) return false;
      p.badges[badgeId] = Date.now();
      STORE.save({ immediate: true });
      return true;
    },

    /* ---------------- account settings (admin) ---------------- */
    settings() { return STORE.state.settings || defaultSettings(); },
    rate(subjectId) {
      const r = (STORE.settings().pointsPerPercent || {})[subjectId];
      return r == null ? DEFAULT_RATE : cleanRate(r);
    },
    setRates(rates) {
      const st = STORE.state.settings = normaliseSettings(STORE.state.settings);
      Object.keys(rates || {}).forEach(function (k) { st.pointsPerPercent[k] = cleanRate(rates[k]); });
      st.updatedAt = Date.now();
      STORE.save({ immediate: true });
    },
    // Cash value of 1 point in MYR (2 decimals). 0 switches cash redemption off.
    myrPerPoint() { return cleanMyr(STORE.settings().myrPerPoint); },
    setMyrPerPoint(v) {
      const st = STORE.state.settings = normaliseSettings(STORE.state.settings);
      st.myrPerPoint = cleanMyr(v);
      st.updatedAt = Date.now();
      STORE.save({ immediate: true });
    },
    // Points for 1 hour of video game console time. 0 switches it off.
    consolePointsPerHour() { return cleanPph(STORE.settings().consolePointsPerHour); },
    setConsolePointsPerHour(v) {
      const st = STORE.state.settings = normaliseSettings(STORE.state.settings);
      st.consolePointsPerHour = cleanPph(v);
      st.updatedAt = Date.now();
      STORE.save({ immediate: true });
    },

    /* ---------------- Shop: balance + redemption requests ---------------- */
    // earned (assessments + Quest Arena) − on hold (pending) − used (approved) − deducted = available
    pointsSummary(profile) {
      const p = profile || STORE.active();
      const earned = STORE.points(p), deducted = STORE.deductedPoints(p);
      let onHold = 0, used = 0;
      ((p && p.redemptions) || []).forEach(function (r) {
        if (r.status === "pending") onHold += r.points;
        else if (r.status === "approved") used += r.points;
      });
      return { earned: earned, onHold: onHold, used: used, deducted: deducted, available: Math.max(0, earned - onHold - used - deducted) };
    },
    redemptions(profile) {
      const p = profile || STORE.active();
      return (p && p.redemptions) || [];
    },
    // Put points on hold for a shop item. Returns the request, or null if the
    // player doesn't have enough available points — EVERY shop item goes
    // through here, so none can be asked for without enough points.
    //   cash:    { item: "cash", myr, rate (MYR per point), points }
    //   console: { item: "console", hours, pph (points per hour), points }
    requestRedemption(req) {
      const p = STORE.active(); if (!p || !req) return null;
      const points = Math.round(Number(req.points) || 0);
      if (points <= 0 || points > STORE.pointsSummary(p).available) return null;
      const r = {
        id: "r_" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
        ts: Date.now(), item: req.item || "cash", label: req.label || "",
        points: points, status: "pending", decidedTs: null
      };
      if (r.item === "console") { r.hours = cleanHours(req.hours); r.pph = cleanPph(req.pph); if (!r.hours) return null; }
      else { r.myr = cleanMyr(req.myr); r.rate = cleanMyr(req.rate); if (!r.myr) return null; }
      p.redemptions = tidyRedemptions([r].concat(p.redemptions || []));
      STORE.save({ immediate: true });
      return r;
    },
    // Admin: approve (points used) or reject (points go back) — any player.
    decideRedemption(profileId, id, decision) {
      const p = STORE.state.profiles[profileId];
      if (!p || (decision !== "approved" && decision !== "rejected")) return false;
      const r = (p.redemptions || []).filter(function (x) { return x.id === id; })[0];
      if (!r || r.status !== "pending") return false;
      r.status = decision;
      r.decidedTs = Date.now();
      STORE.save({ immediate: true });
      return true;
    },

    setPin(pin) {      // pin = { salt, hash } or null
      const st = STORE.state.settings = normaliseSettings(STORE.state.settings);
      st.pin = pin && pin.salt && pin.hash ? { salt: pin.salt, hash: pin.hash } : null;
      st.updatedAt = Date.now();
      STORE.save({ immediate: true });
    },

    // subjectId = "english" | "bahasa" | "maths" | "all"
    clearHistory(subjectId) {
      const p = STORE.active(); if (!p) return;
      p.cleared[subjectId || "all"] = Date.now();
      p.history = tidyHistory(p.history, p.cleared);
      p.unfinished = tidyUnfinished(p.unfinished, p.cleared, p.history);
      STORE.save({ immediate: true });
    },

    /* ---------------- persistence + sync ---------------- */
    persistLocal() {
      try { localStorage.setItem(LS_PREFIX + uidKey, JSON.stringify(STORE.state)); } catch (e) { }
    },

    // { immediate: true } for anything that must reach the cloud right away.
    save(opts) {
      STORE.persistLocal();
      STORE.emit();
      if (saveTimer) clearTimeout(saveTimer);
      saveTimer = null;
      if (!syncer) return;
      if (opts && opts.immediate) syncer();
      else saveTimer = setTimeout(function () { saveTimer = null; syncer(); }, 900);
    },

    // Take in a merged copy from the cloud. Merging again with the current
    // state keeps anything that happened on this device while the network
    // call was in flight. Returns true if what the player sees changed.
    adopt(merged) {
      const before = stable(forCloud(STORE.state));
      STORE.state = merge(merged, STORE.state);
      const changed = stable(forCloud(STORE.state)) !== before;
      STORE.persistLocal();
      if (changed) STORE.emit();
      return changed;
    },

    // Levels moved on the admin page (new entries in DATA.MOVED): results saved at the old place follow them.
    relocate() {
      const before = stable(forCloud(STORE.state));
      const after = normalise(STORE.state);
      if (stable(forCloud(after)) === before) return false;
      STORE.state = after;
      STORE.save({ immediate: true });
      return true;
    },
    snapshot() { return clone(STORE.state); },
    setSyncer(fn) { syncer = fn; },
    onChange(fn) { listeners.push(fn); },
    emit() { listeners.forEach(function (fn) { try { fn(STORE.state); } catch (e) { } }); },

    DEFAULT_RATE,
    // Exposed for firebase.js
    merge, normalise, forCloud, stable
  };

  window.STORE = STORE;
})();
