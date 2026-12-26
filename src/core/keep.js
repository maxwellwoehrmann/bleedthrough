/* TIC TAC GO — BT.keep: the drawer a second time, in the account of whoever plays. As an artifact on claude.ai the game may write into a place of its own (the capability `db`), which only this one person can read.
   So the day goes on when the app has forgotten everything, and on the other phone. Everywhere else there is no such place, and all of this keeps quiet: state 'none'.

     BT.keep.state     'none' there is no such place · 'asking' nobody has answered yet · 'kept' what is here is there as well, or on its way · 'apart' somebody has gone on somewhere else · 'deaf' it does not take anything
     BT.keep.safe      true once it has answered and takes what it gets. BT.util.store.keeps asks for it
     BT.keep.wait()    -> when it has answered, or after a while without an answer. Nobody may begin a day before that: he would begin it on top of the old one
     BT.keep.meet(ask) at the poster, and only there: whichever game is further takes the place of the other. -> true if another one lies in the drawer now. ask(here, there) -> 'here' | 'there' is only called when both have gone on
     BT.keep.onApart   to be called when it turns out that somebody has gone on somewhere else, and the game is open here already

   There it is one document, data/users/<id>/save: { n, by, at, word }. word: the drawer, pressed (store.code). n: how many times it has been written, by whom (`by`, a number this browser has thrown once). The drawer has a slip for it, `kept`:
   { n, by, sum } is what the two last agreed upon. Nothing is written there that has not been compared with what lies there, and what loses is kept as well, in data/users/<id>/before */
(function (BT) {
  'use strict';
  const S = BT.util.store, hash = BT.util.hash, T = { quiet: 1200, gap: 4000, short: 5000, long: 12000, again: 4000 }, shelf = typeof window !== 'undefined' && window.claude && typeof window.claude.use === 'function' ? window.claude : null;
  const K = (BT.keep = { state: 'none', T, wait: async () => {}, meet: async () => false, flush() {}, get safe() { return K.state === 'kept'; }, onApart: null }); if (!shelf) return;

  let doc = null, old = null, there, known = false, busy = false, met = false, over = false, asking = false, sent = null, due = 0, last = -1e9, tries = 0; K.state = 'asking';      // there: what lies there, null for nothing. known: it has said so itself, not somebody's memory of it. met: the two have been compared once. over: nobody waits for it any more
  const me = (() => { let w = S.get('who', null); if (!w) S.set('who', (w = Math.random().toString(36).slice(2, 10))); return w; })(), base = () => S.get('kept', null) || { n: 0, by: '', sum: '' };
  const sumOf = (all) => { const { settings, ...rest } = all; for (const k in rest) if (!Object.keys(rest[k]).length) delete rest[k]; return hash(JSON.stringify(rest)).toString(36); };        // how loud it is, is nobody's progress
  const agree = (q, sum) => S.set('kept', { n: q.n, by: q.by, sum }), strange = () => { const b = base(); return !!there && (there.by === me ? !met && blank(S.all()) : !(there.n === b.n && there.by === b.by)); };
  /* somebody who has never got anywhere has nothing to lose */
  const blank = (all) => { const m = all.meta || {}; return !all.run && !all.kinder && !m.coached && !m.runs && !(m.feats || []).length && !(m.beatenFoes || []).length; };

  const apart = () => { K.state = 'apart'; if (over && !asking && K.onApart) K.onApart(); };

  // ---------------------------------------------------------------- it answers
  let answer; const answered = new Promise((ok) => { answer = ok; }), deaf = (why) => { K.state = 'deaf'; K.why = why; answer(); };
  function heard(snap) {
    const md = snap.metadata || {}; if (md.fromCache || md.hasPendingWrites) return; const q = snap.exists ? snap.data() : null; if (known && q && q.by === me) { if (!there || q.n >= there.n) there = q; return; }
    there = q && typeof q.word === 'string' ? q : null; known = true; if (strange()) apart(); else { K.state = 'kept'; soon(); } answer();
  }
  (async () => {
    const [db, user] = await Promise.all([shelf.use('db'), shelf.use('user')]), id = db && user ? await user.id() : null; if (!id) { K.state = 'none'; return answer(); }
    doc = db.doc(`data/users/${id}/save`); old = db.doc(`data/users/${id}/before`); doc.onSnapshot(heard, (e) => deaf((e && e.code) || 'gone'));
  })().catch((e) => deaf(String((e && e.code) || e)));
  let waited = null; K.wait = () => waited || (waited = Promise.race([answered, new Promise((ok) => setTimeout(ok, typeof navigator !== 'undefined' && navigator.onLine === false ? 0 : blank(S.all()) ? T.long : T.short))]).then(() => { over = true; }));

  // ---------------------------------------------------------------- it is told
  /* One at a time, and only what is new. Not with every stroke: a while after the first one that has not been told yet */
  function soon(ms = T.quiet) { if (due || !known || K.state !== 'kept') return; due = setTimeout(() => { due = 0; tell(); }, Math.max(ms, last + T.gap - Date.now())); }
  async function tell() {
    if (busy || !known || K.state !== 'kept') return; const all = S.all(); if (blank(all) && !there) return; busy = true; let wait = 0;
    try {
      const word = await S.code(all); if (word === sent || (there && word === there.word)) { sent = word; if (there) agree(there, sumOf(all)); return; } if (strange()) return apart();
      const q = { n: Math.max(base().n, there ? there.n : 0) + 1, by: me, at: Date.now(), word }; const it = there; last = Date.now(); await doc.set(q); if (there !== it && there && there.by !== me) old.set({ at: q.at, word: there.word }).catch(() => {});      // two phones in the same breath: the other one hears of it, and what it had said is kept
      there = q; sent = word; tries = 0; agree(q, sumOf(all)); wait = -1;
    } catch (e) { const c = e && e.code; if (/^(quota_exceeded|invalid_argument|revoked|not_granted|capability_|transform_error)/.test(c || '') || ++tries > 8) deaf(c || String(e)); else wait = (c === 'resource_exhausted' ? 8 : 1) * T.again * (1 + Math.random()); }
    finally { busy = false; if (wait > 0) soon(wait); else if (wait < 0) S.code().then((w) => { if (w !== sent) soon(); }); }
  }
  S.onset = (key) => { if (S.DRAWER.includes(key)) soon(); };
  /* now: the page is being put away */
  K.flush = () => { if (due) { clearTimeout(due); due = 0; } return tell(); }; if (typeof document !== 'undefined') { document.addEventListener('visibilitychange', () => { if (document.hidden) K.flush(); }); window.addEventListener('pagehide', () => K.flush()); }

  // ---------------------------------------------------------------- two games, one drawer
  K.meet = async (ask) => {
    if (!known || !strange()) { met = met || known; if (K.state === 'apart') K.state = 'kept'; soon(); return false; } const all = S.all(), mine = sumOf(all), q = await S.read(there.word), it = there; if (!q) { deaf('unreadable'); return false; }
    const same = sumOf(q) === mine, free = blank(all) || mine === base().sum, how = same || free ? 'there' : blank(q) ? 'here' : ask ? ((asking = true), await ask(all, q)) : 'here'; asking = false; if (there !== it) return K.meet(ask);      // it has changed again while somebody was thinking
    if (!free && !same) old.set({ at: Date.now(), word: how === 'there' ? await S.code(all) : it.word }).catch(() => {});
    if (how === 'there') { S.put(q); sent = null; agree(it, sumOf(S.all())); } else agree(it, ''); K.state = 'kept'; met = true; soon(); return how === 'there' && !same;
  };
})(window.BT = window.BT || {});
