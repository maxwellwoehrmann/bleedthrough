/* TIC TAC GO — the sequencer. A long, friendly version of this page is COMPOSING.md.
 *
 * SONG FORMAT   src/audio/songs/<id>.js   BT.Songs.<id> = {
 *   name, bpm, beats: 4, key: 'D minor'            beats per bar; key also tunes whatever the thumb does
 *   swing: .5–.7, swingUnit: 8|16                  where the offbeat sits inside its pair (.5 straight, .667 triplet)
 *   space: 'tile'|'class'|'hall'|'plate'           the reverb tracks send into with rev
 *   delay: { time: beats, fb, lp, hp }             tempo synced ping-pong that tracks send into with dly
 *   gain: dB                                       trim so the render measures about -16 LUFS
 *   tone: [hz, hz]                                 lowpass over the whole song at intensity 0 and 1
 *   pump: { by: 'drums:k', depth: .3, rel: .16 }   sidechain: tracks with pump:true dip on these hits
 *   lift: 'drums:c'                                hit played on the bar line when intensity jumps up
 *   chords: { name: 'Dm9 | G13 . A7b9 .' }         bars split by |, a bar divides evenly, . holds
 *   pat: { name: pattern }                         see below
 *   tracks: { name: { inst, vol: dB, pan, rev, dly, ...} }
 *   sections: { name: { bars, chords, play: { track: what }, auto, vol, bpm } }
 *   form: 'intro A A2 B', loop: 'A'                loop: the section to return to after the last one
 *   starts: 'intro hide A2'                        where to begin the first, second, third.. time it is played in a day
 *   rounds: 'intro:A up:X'                         somebody who gets up again: round one begins at intro and repeats from A, round two begins at up and repeats
 *                                                  from X. Each round owns the sections of the form up to where the next one begins. A.stinger('phase') goes on to the next
 *   count: 'harpsi'                                the instrument that counts along when a GO is added up here. One the song already plays
 *   sting: { score: {...} }                        optional replacements for the default stingers
 *   voice: 'ask tell clar'                         the tracks that sing. They step back while a guest does (A.hum). Without it: every mono track that is no bass
 *   flavour: { track: 'hum', math: 'harpsi' }      that track changes its instrument when A.music is told {flavour: 'math'}. A string, or track fields
 *   theme: { inst, vol, oct, tune: 'D4@3 A4@3 F4 G4 | ..' } }   boss songs only: the bars everybody knows him by. Whoever waits at the top of the map hums them
 *                                                  through the wall. Written in the key of his song, four beats to the bar. `ghost` is the old name of it
 *
 * PATTERNS
 *   string   mini-notation, one item per equal slice of the bar
 *            D4 Bb3 F#5   notes            .  rest       -  hold the previous note
 *            [a b c]      subdivide        a@3  three slices wide      a*4  repeat inside the slice
 *            C4+E4        together         |  bar line   %  repeat the previous bar
 *            R 3 5 7 9 b9 chord degrees above the track's register (reg); s0..s24 semitones above the root
 *            n n5 nb n#   the NEXT chord's root, its fifth, and the half steps under and over it
 *            x x1 x2 ..   the whole voice-led chord, or its 1st, 2nd.. note (past the top: next octave)
 *            kit tracks use the kit's voice names: k s h
 *            suffixes:  ^ v octave up, down    ! accent   ? soft   :7 loudness 1-9   ' short   _ overlap
 *                       / glide in   < scoop in   > fall off   ~ shake   =5 plays 50% of the time
 *   object   drum grid, one character per step: { k: 'x...x...|x..x....', h: 'o.x.o.xX' }
 *            x hit  X accent  o soft  , ghost  r roll of 4  3 roll of 3  . rest
 *   array    several patterns at once
 * PLAY VALUES
 *   'a a b*2 c&d ~'   pattern names one after another (~ is a bar of silence, & plays two at once),
 *                 or an inline pattern
 *   { 0: 'a', .5: 'b' }   which one depends on intensity at each bar line
 * TRACK FIELDS
 *   inst, vol dB, pan -1..1, rev 0..1, dly 0..1, vel .75 base loudness, reg 'E1' or ['C3','C5'], voices 3, open
 *   in .3  the intensity where the track enters; out  where it leaves; enter 2  only joins on multiples of 2 bars
 *   ivol [dB,dB], ilp [hz,hz]  follow intensity smoothly;  lp, hp, eq [[type,hz,q,dB]], drive 0..1
 *   mono, legato, glide ms, strum ms, gate, att, rel, expr, hum {t ms, v}, push ms, swing, oct, harm 1..2
 *   trem {rate,depth}, chorus 0..1, pump, mix {k:-2} per drum voice, dyn dB between silent and loud
 * SECTION FIELDS   key 'E minor' (when the section lives somewhere else than the song)   vol {track: dB}   auto { track|all: { vol:[dB,dB], lp:[hz,hz], rev:[a,b], pan:[a,b] } }
 */
(function (BT) {
  'use strict';
  const Parts = (BT.AudioParts = BT.AudioParts || {});
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x), dB = (d) => Math.pow(10, d / 20);
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const pcOf = (s) => (PC[s[0]] + (s[1] === '#' ? 1 : s[1] === 'b' ? 11 : 0)) % 12;
  const midiOf = (s) => { if (typeof s === 'number') return s; const m = /^([A-G])([#b]?)(-?\d)$/.exec(s); if (!m) throw new Error('not a note: ' + s); return PC[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + 12 * (+m[3] + 1); };
  const NAMES = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  const nameOf = (m) => NAMES[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);

  /* ------------------------------------------------------------------ harmony */
  function parseKey(k) { const m = /^([A-G][#b]?)\s*(major|maj|minor|min|m)?/.exec(k || 'C minor'); const minor = !m[2] || /^m(in|$)/.test(m[2]); return { pc: pcOf(m[1]), minor, scale: minor ? [0, 2, 3, 5, 7, 8, 10] : [0, 2, 4, 5, 7, 9, 11], penta: minor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9] }; }
  const chordCache = {};
  /* degree -> semitones above the root. Understands Dm9 Bbmaj7 A7b9 G7#11 Em7b5 C13sus Fm(maj7) D5 E/G# Bdim7 F#m6 Caug Gsus4 Aadd9 */
  function parseChord(sym) {
    if (chordCache[sym]) return chordCache[sym];
    const m = /^([A-G][#b]?)([^/]*)(?:\/([A-G][#b]?))?$/.exec(sym.replace('6/9', '69')); if (!m) throw new Error('chord? ' + sym);
    let q = m[2].replace(/[()\s]/g, ''); const c = { sym, root: pcOf(m[1]), bass: m[3] ? pcOf(m[3]) : pcOf(m[1]), d: { 1: 0, 3: 4, 5: 7 }, ext: [] }; const d = c.d; let maj7 = false;
    const eat = (r) => { const x = r.exec(q); if (x && x.index === 0) { q = q.slice(x[0].length); return x; } return null; };
    if (eat(/^5(?!\d)/)) { delete d[3]; }
    else {
      if (eat(/^(maj|M|Δ)/)) maj7 = true; else if (eat(/^dim7/)) { d[3] = 3; d[5] = 6; d[7] = 9; } else if (eat(/^(dim|°)/)) { d[3] = 3; d[5] = 6; } else if (eat(/^(aug|\+)/)) d[5] = 8;
      else if (eat(/^m(?!aj)/)) { d[3] = 3; if (eat(/^maj/)) maj7 = true; }
      const n = eat(/^(13|11|9|7|6)/); if (n) { const k = +n[1]; if (k === 6) { d[6] = 9; if (eat(/^\/?9/)) d[9] = 14; } else { d[7] = maj7 ? 11 : 10; if (k >= 9) d[9] = 14; if (k === 11) d[11] = 17; if (k === 13) d[13] = 21; } } else if (maj7 && d[3] === 3) d[7] = 11;
      let x; while (q.length) {
        if ((x = eat(/^sus(2|4)?/))) { delete d[3]; if (x[1] === '2') d[2] = 2; else d[4] = 5; } else if ((x = eat(/^add([#b]?)(9|11|13|2|4)/))) d[x[2] === '2' ? 9 : x[2] === '4' ? 11 : +x[2]] = { 9: 14, 2: 14, 11: 17, 4: 17, 13: 21 }[x[2]] + (x[1] === '#' ? 1 : x[1] === 'b' ? -1 : 0);
        else if ((x = eat(/^([#b])(5|9|11|13)/))) d[+x[2]] = { 5: 7, 9: 14, 11: 17, 13: 21 }[x[2]] + (x[1] === '#' ? 1 : -1); else if (eat(/^alt/)) { d[9] = 15; d[13] = 20; delete d[5]; } else if (eat(/^maj7/)) d[7] = 11; else throw new Error('chord? ' + sym + ' at "' + q + '"');
      }
    }
    c.minor = d[3] === 3; return (chordCache[sym] = c);
  }
  /* semitones of a written degree, letting chord and key decide the quality */
  function degree(n, acc, ch, key) {
    const o = n > 7 && n !== 9 && n !== 11 && n !== 13 ? 12 * Math.floor((n - 1) / 7) : 0, b = o ? ((n - 1) % 7) + 1 : n;
    const maj = { 1: 0, 2: 2, 3: 4, 4: 5, 5: 7, 6: 9, 7: 11, 9: 14, 11: 17, 13: 21 }[b]; if (acc) return maj + (acc === '#' ? 1 : -1) + o;
    if (ch.d[b] != null) return ch.d[b] + o; const alt = { 2: 9, 9: 2, 4: 11, 11: 4, 6: 13, 13: 6 }[b]; if (alt && ch.d[alt] != null) return ch.d[alt] % 12 + (b > 7 ? 12 : 0) + o;
    const inKey = (s) => key.scale.includes((((ch.root + s - key.pc) % 12) + 12) % 12), opt = { 2: [2, 1], 3: [4, 3], 4: [5, 6], 5: [7, 6], 6: [9, 8], 7: [10, 11], 9: [14, 13], 11: [17, 18], 13: [21, 20] }[b] || [maj];
    return (inKey(opt[0]) || !opt[1] || !inKey(opt[1]) ? opt[0] : opt[1]) + o;
  }
  /* close or open voicing with the least total movement from the one before */
  function voiceChord(ch, tr, prev) {
    const n = tr.voices || 3, [lo, hi] = tr.range, d = ch.d, ext = [13, 11, 9, 6, 4, 2].filter((k) => d[k] != null), want = [];
    const push = (k) => { if (d[k] != null) { const p = (ch.root + d[k]) % 12; if (!want.includes(p)) want.push(p); } };
    if (d[7] != null || d[6] != null) { push(3); push(4); push(7); for (const k of ext) push(k); if (d[5] !== 7) push(5); push(1); push(5); } else { push(3); push(4); push(1); push(5); for (const k of ext) push(k); }
    let P = want.slice(0, Math.min(n, want.length)); if (tr.root && !P.includes(ch.root)) P[P.length - 1] = ch.root;
    let best = null, bc = 1e9; const mid = (lo + hi) / 2;
    for (let m = lo; m <= hi; m++) {
      if (!P.includes(m % 12)) continue; let v = [m], x = m; while (v.length < n) { do x++; while (!P.includes(x % 12)); v.push(x); }
      if (tr.open && n > 2) { v = v.map((q, i) => (i === n - 2 ? q - 12 : q)).sort((a, b) => a - b); } if (v[0] < lo || v[n - 1] > hi) continue;
      let c = Math.abs(v.reduce((a, b) => a + b, 0) / n - mid) * (prev ? 0.45 : 1.5); if (prev) for (let i = 0; i < n; i++) c += Math.abs(v[i] - prev[i]);
      for (let i = 1; i < n; i++) { const g = v[i] - v[i - 1]; if (v[i - 1] < 52 && g < 5) c += (5 - g) * 1.5; if (g === 1 && i === n - 1) c += 5; } if (prev && v[n - 1] === prev[n - 1]) c -= 0.8;
      if (c < bc) { bc = c; best = v; }
    }
    if (!best) { let x = lo; while (!P.includes(x % 12)) x++; best = [x]; while (best.length < n) { do x++; while (!P.includes(x % 12)); best.push(x); } } return best;
  }

  /* ------------------------------------------------------------------ patterns */
  const seqCache = new Map();
  const splitTop = (s) => { const o = []; let depth = 0, cur = ''; for (const c of s) { if (c === '[') { depth++; cur += c; } else if (c === ']') { depth--; cur += c; } else if (/\s/.test(c) && !depth) { if (cur) o.push(cur); cur = ''; } else cur += c; } if (cur) o.push(cur); if (depth) throw new Error('unbalanced [ ] in "' + s + '"'); return o; };
  /* -> { bars, ev:[{t,d,tok,...suffixes}] } with t and d in bars */
  function parseSeq(str) {
    if (seqCache.has(str)) return seqCache.get(str);
    const bars = str.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim()), ev = []; let last = [];
    bars.forEach((b, i) => { if (b === '%') bars[i] = bars[i - 1]; });
    const walk = (s, t0, len) => {
      const items = splitTop(s).map((x) => { let w = 1, rep = 1, m; if ((m = /@([\d.]+)$/.exec(x))) { w = +m[1]; x = x.slice(0, m.index); } if ((m = /\*(\d+)$/.exec(x))) { rep = +m[1]; x = x.slice(0, m.index); } return { x, w, rep }; }), W = items.reduce((a, b) => a + b.w, 0) || 1; let t = t0;
      for (const it of items) { const L = len * it.w / W; for (let r = 0; r < it.rep; r++) one(it.x, t + L * r / it.rep, L / it.rep); t += L; }
    };
    const one = (x, t, d) => {
      if (x[0] === '[' && x.endsWith(']')) return walk(x.slice(1, -1), t, d); if (x === '.') { last = []; return; } if (x === '-') { for (const e of last) e.d += d; return; }
      if (x[0] === '[') throw new Error('bad group "' + x + '"');
      last = x.split('+').map((y) => { const e = { t, d }; let m = /^([A-G][#b]?-?\d|[#b]?\d+|n[b#]?5?(?![a-z\d])|x\d*|s\d+(?=$|[\^v!?:'_/<>~=])|[A-Za-z][A-Za-z\d]*?)(?=$|[\^v!?:'_/<>~=])/.exec(y); if (!m) throw new Error('token? "' + y + '" in "' + str + '"'); e.tok = m[1]; const s = y.slice(m[0].length); e.oct = (s.match(/\^/g) || []).length - (s.match(/v/g) || []).length; e.acc = (s.match(/!/g) || []).length * 0.2 - (s.match(/\?/g) || []).length * 0.25; if ((m = /:(\d)/.exec(s))) e.abs = +m[1] / 9; if ((m = /=(\d)/.exec(s))) e.prob = +m[1] / 10; e.art = s.replace(/[\^v!?]|:\d|=\d/g, ''); ev.push(e); return e; });
    };
    bars.forEach((b, i) => walk(b || '.', i, 1)); const r = { bars: bars.length, ev }; seqCache.set(str, r); return r;
  }
  function parseGrid(o) {
    const lanes = Object.entries(o).map(([v, s]) => [v, s.replace(/\s/g, '').replace(/^\||\|$/g, '').split('|')]), N = Math.max(...lanes.map((l) => l[1].length)), ev = [];
    for (const [v, bars] of lanes) for (let b = 0; b < N; b++) { const s = bars[b % bars.length], L = s.length; for (let i = 0; i < L; i++) { const c = s[i]; if (c === '.' || c === '-') continue; const e = { t: b + i / L, d: 1 / L, tok: v, oct: 0, acc: c === 'X' ? 0.2 : c === 'o' ? -0.22 : c === ',' ? -0.42 : 0, art: '' }; if (c === 'r' || c === '3') { const k = c === 'r' ? 4 : 3; for (let j = 0; j < k; j++) ev.push(Object.assign({}, e, { t: e.t + j / L / k, d: 1 / L / k, acc: -0.3 + 0.28 * j / k })); } else if ('xXo,'.includes(c)) ev.push(e); else throw new Error('grid char "' + c + '" in ' + v); } }
    return { bars: N, ev };
  }
  const merge = (l) => { const N = Math.max(...l.map((x) => x.bars)); return { bars: N, ev: l.flatMap((x) => { const o = []; for (let k = 0; k < N; k += x.bars) for (const e of x.ev) if (e.t + k < N) o.push(Object.assign({}, e, { t: e.t + k })); return o; }) }; };
  const parsePat = (p) => (typeof p === 'string' ? parseSeq(p) : Array.isArray(p) ? merge(p.map(parsePat)) : parseGrid(p));
  /* 'a b*2 ~' or an inline pattern */
  function resolvePlay(song, v) {
    if (Array.isArray(v)) return merge(v.map((x) => resolvePlay(song, x))); if (typeof v !== 'string') return parsePat(v);
    const known = (n) => n === '~' || (song.pat && song.pat[n] != null), names = v.trim().split(/\s+/).map((x) => /^([\w$&]+|~)(?:\*(\d+))?$/.exec(x));
    if (!names.every((m) => m && m[1].split('&').every(known))) { if (names.some((m) => m && m[1].length > 2 && m[1].split('&').some(known)) || (!/[|.\-]/.test(v) && !/^([A-GRnxs#b\d]|\s)/.test(v))) throw new Error('unknown pattern in "' + v + '"'); return parseSeq(v); }
    let bars = 0; const ev = []; for (const m of names) { if (m[1] === '~') { bars += +(m[2] || 1); continue; } const l = m[1].split('&').map((n) => parsePat(song.pat[n])), p = l.length > 1 ? merge(l) : l[0]; for (let k = 0; k < +(m[2] || 1); k++) { for (const e of p.ev) ev.push(Object.assign({}, e, { t: e.t + bars })); bars += p.bars; } } return { bars, ev };
  }

  /* ------------------------------------------------------------------ compile
     Turns a song into bars with every note already decided for every intensity variant. On a phone that takes longer
     than a frame, so it can pause wherever it says yield; compile() does it in one go. */
  function compile(song, id, defs) { const g = compiling(song, id, defs); for (;;) { const r = g.next(); if (r.done) return r.value; } }
  function* compiling(song, id, defs) {
    const home = parseKey(song.key), beats0 = song.beats || 4, C = { id, song, key: home, bars: [], tracks: {}, space: song.space || 'class', problems: [] };
    const bad = (m) => C.problems.push(m);
    for (const [name, t] of Object.entries(song.tracks)) { const d = defs[t.inst]; if (!d) { bad(`${name}: no instrument "${t.inst}"`); continue; } const r = Array.isArray(t.reg) ? t.reg.map(midiOf) : t.reg != null ? [midiOf(t.reg), midiOf(t.reg) + 24] : [Math.max(d.lo || 36, 48), Math.max(d.lo || 36, 48) + 24]; C.tracks[name] = Object.assign({ vel: 0.75, name, def: d }, t, { range: r, kit: !!d.kit }); }
    const form = song.form.trim().split(/[\s|]+/), prevV = {}; const start = {};
    const chordBar = (str) => { const p = str.trim().replace(/^\||\|$/g, '').split('|').map((x) => x.trim()); p.forEach((x, i) => { if (x === '%') p[i] = p[i - 1]; }); let last = null; return p.map((b) => { const it = splitTop(b).map((x) => { const m = /@([\d.]+)$/.exec(x); return m ? [x.slice(0, m.index), +m[1]] : [x, 1]; }), W = it.reduce((a, c) => a + c[1], 0), out = []; let t = 0; for (const [x, w] of it) { if (x !== '.' && x !== '-') { try { last = parseChord(x); } catch (e) { bad(e.message); last = last || parseChord('C'); } out.push({ at: t / W, ch: last }); } t += w; } if (!out.length || out[0].at > 0) out.unshift({ at: 0, ch: last || parseChord('C') }); return out; }); };
    for (const sn of form) {
      yield; const sec = song.sections[sn]; if (!sec) { bad('no section ' + sn); continue; } if (start[sn] == null) start[sn] = C.bars.length;
      const ch = chordBar((song.chords && song.chords[sec.chords]) || sec.chords || 'C'), play = {};
      if (sec.bars % ch.length) bad(`${sn}: ${ch.length} bars of chords in a ${sec.bars} bar section`);
      for (const [tn, v] of Object.entries(sec.play || {})) {
        if (!C.tracks[tn]) { bad(`${sn}: no track ${tn}`); continue; } const varied = v && typeof v === 'object' && !Array.isArray(v) && Object.keys(v).every((k) => k !== '' && isFinite(+k));
        try { play[tn] = (varied ? Object.keys(v).sort((a, b) => a - b).map((k) => [+k, v[k]]) : [[0, v]]).map(([th, x]) => { const p = x === null || x === '' ? { bars: 1, ev: [] } : resolvePlay(song, x); if (sec.bars % p.bars && p.bars > 1) bad(`${sn}.${tn}: ${p.bars} bar pattern in a ${sec.bars} bar section`); return { th, p }; }); } catch (e) { bad(`${sn}.${tn}: ${e.message}`); }
      }
      for (let i = 0; i < sec.bars; i++) C.bars.push({ sn, sec, i, n: sec.bars, bpm: sec.bpm || song.bpm, beats: sec.beats || beats0, key: sec.key ? parseKey(sec.key) : home, chords: ch[i % ch.length], play, parts: {} });
    }
    C.loopTo = song.loop ? (start[song.loop] || 0) : 0; const N = C.bars.length; C.starts = (song.starts || '').trim().split(/\s+/).filter(Boolean).map((n) => { if (start[n] == null) bad('starts: no section ' + n); return start[n] || 0; });
    C.rounds = (song.rounds || '').trim().split(/\s+/).filter(Boolean).map((r) => { const [a, b = a] = r.split(':'); for (const n of [a, b]) if (start[n] == null) bad('rounds: no section ' + n); return { from: start[a] || 0, loop: start[b] || 0 }; }); if (!C.rounds.length) C.rounds = [{ from: 0, loop: C.loopTo }];
    C.rounds.forEach((r, i) => { r.end = i + 1 < C.rounds.length ? C.rounds[i + 1].from : N; if (r.loop < r.from || r.loop >= r.end) bad(`rounds: round ${i + 1} repeats from somewhere outside itself`); });
    const chordAt = (b, t) => { const l = C.bars[b].chords; let c = 0; while (c + 1 < l.length && l[c + 1].at <= t + 1e-6) c++; return c; };
    const nextOf = (b, c) => (c + 1 < C.bars[b].chords.length ? C.bars[b].chords[c + 1].ch : C.bars[after(C, b)].chords[0].ch);
    for (const [tn, tr] of Object.entries(C.tracks)) {
      let prev = null; const voic = C.bars.map((b) => b.chords.map((c) => (tr.kit ? null : (prev = voiceChord(c.ch, tr, prev)))));
      for (const [b, B] of C.bars.entries()) {
        const pl = B.play[tn]; if (!pl) continue; if (!(b & 3)) yield;
        B.parts[tn] = pl.map(({ th, p }) => ({ th, ev: p.ev.filter((e) => { const k = Math.floor(e.t + 1e-9); return k === B.i % p.bars; }).map((e) => {
          const t = e.t - Math.floor(e.t + 1e-9), o = { t: Math.max(0, t), d: e.d, art: e.art, vel: clamp(e.abs != null ? e.abs : tr.vel + e.acc, 0.06, 1), prob: e.prob, tok: e.tok };
          if (tr.kit) { if (!tr.def.kit[e.tok]) { bad(`${B.sn}.${tn}: kit ${tr.inst} has no "${e.tok}"`); return null; } o.voice = e.tok; return o; }
          const ci = chordAt(b, t), ch = B.chords[ci].ch, v = voic[b][ci], base = tr.range[0]; let m; const tk = e.tok;
          const rootAt = (pc) => base + ((((pc - base) % 12) + 12) % 12);
          if ((m = /^([A-G][#b]?-?\d)$/.exec(tk))) o.n = [midiOf(tk) + 12 * (tr.oct || 0)]; else if (tk === 'x') o.n = v.slice(); else if ((m = /^x(\d+)$/.exec(tk))) { const k = +m[1] - 1; o.n = [v[k % v.length] + 12 * Math.floor(k / v.length)]; }
          else if (tk === 'R') o.n = [rootAt(ch.bass)]; else if ((m = /^s(\d+)$/.exec(tk))) o.n = [rootAt(ch.root) + +m[1]]; else if ((m = /^n(b|#)?(5)?$/.exec(tk))) { const nx = nextOf(b, ci); let r = rootAt(nx.bass); if (m[2]) r += 7; o.n = [r + (m[1] === 'b' ? -1 : m[1] === '#' ? 1 : 0)]; }
          else if ((m = /^([#b]?)(\d+)$/.exec(tk))) o.n = [rootAt(ch.root) + degree(+m[2], m[1], ch, B.key)]; else { bad(`${B.sn}.${tn}: token "${tk}"`); return null; }
          if (e.oct) o.n = o.n.map((x) => x + 12 * e.oct); o.ch = ch;
          if (tr.harm && o.n.length === 1) { const pcs = Object.values(ch.d).map((s) => (ch.root + s) % 12); let x = o.n[0]; for (let k = 0; k < tr.harm; k++) { x -= 3; while (!pcs.includes(((x % 12) + 12) % 12)) x--; o.n.push(x); } }
          for (const x of o.n) if (x < tr.def.lo - 5 || x > tr.def.hi + 5) bad(`${B.sn}.${tn}: ${nameOf(x)} is out of range for ${tr.inst} (${nameOf(tr.def.lo)}-${nameOf(tr.def.hi)})`);
          return o;
        }).filter(Boolean).sort((a, c) => a.t - c.t) }));
      }
    }
    C.problems = [...new Set(C.problems)]; return C;
  }
  Object.assign(Parts, { compile, parseChord, parseKey, voiceChord, midiOf, nameOf, parsePat });
  /* the bar that follows bar b: a round goes round in itself until somebody rings for the next. all: straight through every round, for the tools */
  const roundOf = (C, b) => { let k = 0; while (k + 1 < C.rounds.length && b >= C.rounds[k + 1].from) k++; return k; };
  const after = (C, b, all) => { if (all) return b + 1 < C.bars.length ? b + 1 : C.rounds[C.rounds.length - 1].loop; const r = C.rounds[roundOf(C, b)]; return b + 1 < r.end ? b + 1 : r.loop; };
  Parts.songSeconds = (C, from, n, all = true) => { let s = 0; for (let i = 0, b = from; i < n; i++, b = after(C, b, all)) s += C.bars[b].beats * 60 / C.bars[b].bpm; return s; };

  /* ------------------------------------------------------------------ stingers
     Patterns read against the chord that is sounding when they land. roman: chords in the song's key. */
  const STING = {
    score: { q: 4, len: 1, play: [['glock', 'x4:6 x5:7 x6:8 .', -10], ['pizz', 'x1:6 x2:6 x3:7 .', -7]] },
    combo: { q: 2, len: 2, play: [['glock', 'x3 x4 x5 x6 x7 . . .', -8], ['stab', 'x:7 . . x:9 - . . .', -7, { reg: ['G3', 'E5'] }], ['pizz', 'x1 x2 x3 x4 x5 . . .', -8], ['mute', '5:8 b5:7 4:7 3:7 R:9@3 .', -8, { reg: 'F4', mono: 1 }]] }, // the trumpet has the end of the title's tune: your strike went up a fifth, this is the way down
    win: { q: 1, len: 4, roman: 'V7 I . .', play: [['brass', '[x:7 . x:7 x:7] x:9@2.4 .', -7, { reg: ['A3', 'E5'] }], ['glock', '. [x4 x5 x6 x7] [x8 . .] .', -9], ['timp', '[R . R R] R@2 .', -5, { reg: 'F2' }], ['orch', '[s? s s s!] c+D . .', -9]] },
    /* the page is theirs, and the band thinks it is funny: one short remark, a different one every time (go_glass). wah, wah, waaah; a trombone that shrugs; a kazoo that knows the tune every child knows.
       The long face is kept for the end of the day */
    ouch: { q: 2, len: 2, play: [['mute', '[5 b5]@2 4@3 .@3', -5, { reg: 'F3', mono: 1 }]] },
    ouch2: { q: 2, len: 2, play: [['mute', '[. 3]@2 [b9 b9]@2 R>@3 .', -5, { reg: 'F3', mono: 1 }]] },
    ouch3: { q: 2, len: 2, play: [['kazoo', "[5 - 5' 3'] [6 - 5' 3>']", -6, { reg: 'C4', mono: 1 }]] },
    ouch4: { q: 2, len: 2, play: [['trombone', "[b3' b3'] [2/ -] b2>@2", -5, { reg: 'F3', mono: 1 }]] },
    /* on top of the song's own answer when a page was enormous: the whole building agrees */
    crown: { q: 1, len: 2, play: [['orch', 'D!+c - . .', -5], ['timp', 'R:9 . . .', -6, { reg: 'D2' }], ['stab', 's0:9+s7:9+s12:9+s19:9 - - .', -5, { reg: 'C3' }]] },
    loss: { q: 1, len: 4, roman: 'I . V7 .', play: [['mute', '[. 5] b5 4 b3~@2 .', -3, { reg: 'F3', mono: 1 }], ['pizz', '. . . . R:5 .', -5, { reg: 'E2' }]] },
    phase: { q: 1, len: 4, roman: 'I bII V7 .', play: [['brass', 'x:9 - x:9 x:9@2 .', -4, { reg: ['G2', 'E4'] }], ['orch', 'G+D! . D [d d d d] D+c!', -3], ['strings', 'x:9 - x:9 - .', -8, { reg: ['G3', 'G5'] }]] },
    transform: { q: 1, len: 8, roman: 'I . . . bII . . .', play: [['trem', 's0+s1+s6:6 - - - - - - .', -8, { reg: 'F4', att: 1.5 }], ['orch', '[d? d? d d] [d d d d!] [d! d d! d] [d! d! d! d!] B+D! . . .', -3], ['orch', 'v@4 . . . .', -6], ['choir', '. . . . x:9@3 .', -5, { reg: ['A3', 'F5'], voices: 4 }]] },
  };
  const roman = (key, r) => { const m = /^(b?)(VII|VI|IV|V|III|II|I)(7?)$/.exec(r), deg = { I: 0, II: 1, III: 2, IV: 3, V: 4, VI: 5, VII: 6 }[m[2]]; const s = m[1] ? [0, 1, 3, 5, 6, 8, 10][deg] : key.scale[deg], q = m[3] ? '7' : m[1] || deg === 4 ? '' : key.minor && (deg === 0 || deg === 3) ? 'm' : ''; return parseChord(NAMES[(key.pc + s) % 12] + q); };
  const stingDef = (song, id) => (song && song.sting && song.sting[id] ? Object.assign({ q: 2, len: 4 }, song.sting[id]) : STING[id]);
  function stingEvents(def, key, chordNow, defs) {
    const ch = def.roman ? (() => { let l = null; return def.roman.split(/\s+/).map((r) => (l = r === '.' ? l : roman(key, r))); })() : null;
    return def.play.map(([inst, pat, vol, opt], k) => {
      const d = defs[inst]; if (!d) return null; const tr = Object.assign({ vel: 0.8, inst, vol, rev: 0.25, name: 'sting' + k }, opt || {}), r = Array.isArray(tr.reg) ? tr.reg.map(midiOf) : [midiOf(tr.reg || (d.lo >= 60 ? 'C5' : 'C4')), midiOf(tr.reg || (d.lo >= 60 ? 'C5' : 'C4')) + 24]; tr.range = r; tr.def = d; tr.kit = !!d.kit;
      const ev = parseSeq(pat).ev.map((e) => { const o = { t: e.t, d: e.d, art: e.art, vel: clamp(e.abs != null ? e.abs : tr.vel + e.acc, 0.06, 1) }; if (tr.kit) { o.voice = e.tok; return o; } const c = ch ? ch[Math.min(ch.length - 1, Math.floor(e.t * ch.length + 1e-6))] : chordNow, v = voiceChord(c, tr, null), root = r[0] + ((((c.root - r[0]) % 12) + 12) % 12); let m; o.ch = c;
        if (e.tok === 'x') o.n = v; else if ((m = /^x(\d+)$/.exec(e.tok))) o.n = [v[(m[1] - 1) % v.length] + 12 * Math.floor((m[1] - 1) / v.length)]; else if (e.tok === 'R') o.n = [root]; else if ((m = /^s(\d+)$/.exec(e.tok))) o.n = [root + +m[1]]; else if ((m = /^([#b]?)(\d+)$/.exec(e.tok))) o.n = [root + degree(+m[2], m[1], c, key)]; else o.n = [midiOf(e.tok)]; if (e.oct) o.n = o.n.map((x) => x + 12 * e.oct); return o; });
      return { tr, ev };
    }).filter(Boolean);
  }

  /* ------------------------------------------------------------------ loading
     A song knows which zones it needs, how long the longest note on each lasts, when it first needs them and at which
     intensity. Live (prio 5 and up, with an intensity) they are rendered in that order, and the promise resolves as soon as
     the workers can stay ahead of the music. Preloading and offline rendering wait for every zone. */
  const secsOf = (tr, d, beats, bpm, sw, art) => { // how long a note rings, in seconds of the stored zone
    let s = beats * 60 / bpm * (sw > 0.5 ? 1.34 : 1); if (art) { if (art.includes("'")) s *= 0.42; if (art.includes('_')) s = s * 1.02 + 0.04; if (art.includes('/')) s += 0.1; }
    return (s * (tr.gate || 1) + (tr.legato ? 0.1 : 0) + (tr.rel != null ? tr.rel : d.rel) * 2.2 + 0.12) * Math.pow(2, ((d.step || 3) / 2 + 0.2) / 12);
  };
  async function prepare(bank, song, id) {
    const { nap, SLICE } = BT.Audio._, g = compiling(song, id, bank.D.defs); let t = performance.now(), C; const rest = async () => { if (!bank.rush && performance.now() - t > SLICE) { await nap(); t = performance.now(); } };
    for (;;) { const r = g.next(); if (r.done) { C = r.value; break; } await rest(); }
    for (const p of C.problems) console.warn(`[audio] song ${id}: ${p}`);
    const uses = (C.uses = new Map()), later = (C.later = new Map()), defs = bank.D.defs;
    let sect = 0, sings = false; /* w: [from this intensity on, at, in which section], the first time in every section, so that a song can begin with any of them */
    const need = (inst, note, vel, secs, lo, at) => { for (const j of bank.zoneJobs(inst, note, vel, secs)) { const u = uses.get(j.key); if (!u) uses.set(j.key, { job: j, w: [[lo, at, sect]], sings }); else { u.sings = u.sings || sings; if (u.job.need && !(j.need <= u.job.need)) u.job.need = j.need; const q = u.w[u.w.length - 1]; if (q[2] !== sect || q[0] > lo) u.w.push([lo, at, sect]); } } };
    if (song.lift) { const [tn, v] = song.lift.split(':'); if (C.tracks[tn]) need(C.tracks[tn].inst, v, 0.9, 0, 0, 30); }
    const voices = (song.voice || '').split(' '); C.times = []; let at = 0, slow = song.bpm; for (const B of C.bars) { await rest(); C.times.push(at); if (!B.i) sect++; slow = Math.min(slow, B.bpm); const L = B.beats * 60 / B.bpm; for (const [tn, vs] of Object.entries(B.parts)) { const tr = C.tracks[tn], sw = tr.swing != null ? tr.swing : song.swing || 0.5; sings = voices.includes(tn) || tn === 'bass'; for (const v of vs) { const lo = Math.max(tr.in || 0, v.th); for (const e of v.ev) if (e.voice) need(tr.inst, e.voice, e.vel, 0, lo, at + e.t * L); else { const secs = secsOf(tr, tr.def, e.d * B.beats, B.bpm, sw, e.art); for (const n of e.n) need(tr.inst, n, e.vel, secs, lo, at + e.t * L); } } } at += L; }
    /* stingers: a few chords' worth, after the song itself */
    const seen = {}; for (const B of C.bars) for (const c of B.chords) seen[c.ch.sym] = c.ch;
    for (const s of Object.keys(STING)) { const def = stingDef(song, s), soon = s === 'score' || s === 'combo' ? 0 : 1; for (const ch of Object.values(seen).slice(0, STING[s].roman ? 1 : 12)) { await rest(); for (const { tr, ev } of stingEvents(def, C.key, ch, defs)) for (const e of ev) for (const n of e.voice ? [e.voice] : e.n) for (const j of bank.zoneJobs(tr.inst, n, e.vel, e.voice ? 0 : secsOf(tr, tr.def, e.d * def.len, slow, 0.6, e.art))) { const u = uses.get(j.key) || later.get(j.key); if (!u) later.set(j.key, { job: j, soon, by: new Set([s]) }); else { if (u.by) u.by.add(s); if (u.job.need && !(j.need <= u.job.need)) u.job.need = j.need; } } } }
    return C;
  }
  /* how: {begin(C) -> the bar it will start with, or null; patience: seconds after which it begins with whoever is there, singers and bass are asked first} */
  Parts.loadSong = async (bank, song, id, prio, x, how = {}) => {
    if (typeof id !== 'string') id = 'song'; bank.compiled = bank.compiled || new Map(); let C = bank.compiled.get(song); if (!C) C = prepare(bank, song, id); bank.compiled.delete(song); bank.compiled.set(song, C); for (const k of bank.compiled.keys()) { if (bank.compiled.size <= 6) break; bank.compiled.delete(k); } C = await C; // a compiled song is a couple of megabytes too
    const t0 = C.times[(how.begin && how.begin(C)) || 0] || 0, all = C.times[C.times.length - 1]; C.hasty = false;
    const when = (u) => { let t = 1e9; for (const [lo, at] of u.w) t = Math.min(t, (at < t0 - 0.01 ? at - t0 + all : at - t0) + (x != null && lo > x + 0.15 ? 40 : 0)); return t + (u.job.rr ? 6 : 0); }; // parts that wait for more intensity can come later, and so can second takes
    const ask = (u, p) => bank.want(Object.assign({}, u.job), p, prio < 1), fight = /^(class\d?|detention|kinder|boss_\w+)$/.test(id), stings = x == null || fight; // nobody scores in the hallway
    const order = [...C.uses.values()].map((u) => ({ u, at: when(u) })).sort((a, b) => a.at - b.at), live = prio >= 5, rank = (o) => o.at + (o.u.sings ? 0 : 0.5);
    for (const o of order) o.z = ask(o.u, prio + 0.9 * (1 - Math.min(120, rank(o)) / 121)); const never = x == null ? '' : /^class/.test(id) ? 'phase' : 'transform', extra = stings ? [...C.later.values()].filter((u) => u.by.size > 1 || !u.by.has(never)).map((u) => ask(u, (live ? 1.6 : prio * 0.9) - u.soon * 0.3)) : []; if (/^class/.test(id) && bank.home !== id) { for (const z of bank.homely || []) z.keep = false; bank.home = id; bank.homely = extra.filter((z) => !z.keep); for (const z of extra) z.keep = true; } /* a period comes back to these again and again */ C.first = order.filter((o) => o.at < 2).map((o) => o.z);
    C.whole = () => order.every((o) => o.z.pack || o.z.failed);
    if (!live) { await Promise.all(order.map((o) => o.z).concat(extra).map((z) => z.promise)); return C; }
    const crew = bank.alone ? 1 : bank.crew, behind = () => { let work = 0, worst = 0; for (const { z, at } of order) { if (z.pack || z.failed) continue; work += bank.cost(z.job) * 1.25 / crew; worst = Math.max(worst, work + 0.2 - at); if (worst > 0.05) return true; } return false; };
    if (behind()) await new Promise((ok) => { let late = 0; const f = () => { if (!behind()) end(); }, end = () => { bank.listeners.delete(f); clearTimeout(late); ok(); }; bank.listeners.add(f);
      if (how.patience) late = setTimeout(() => { C.hasty = true; end(); }, how.patience * 1000); }); // nobody listens to silence for long: the others come in at the next bar line
    return C;
  };

  /* ------------------------------------------------------------------ a playing track */
  class Track {
    constructor(deck, tr, out, dry, rev, dly) {
      const { ctx } = deck, g = deck.graph.gain; this.deck = deck; this.tr = tr; this.turn = 0; this.choke = {}; this.last = null; this.on = false;
      this.in = g(1); let n = this.in; const link = (x) => { n.connect(x); n = x; return x; }, bq = (type, f, q = 0.7, gain = 0) => { const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.gain.value = gain; return b; };
      if (tr.hp) link(bq('highpass', tr.hp)); for (const e of tr.eq || []) link(bq({ pk: 'peaking', ls: 'lowshelf', hs: 'highshelf', lp: 'lowpass', hp: 'highpass' }[e[0]], e[1], e[2], e[3]));
      if (tr.drive) { const k = 1 + tr.drive * 6, c = new Float32Array(1025); for (let i = 0; i < 1025; i++) { const x = (i / 512 - 1) * 2; c[i] = Math.tanh(x * k) / Math.tanh(k) * 0.75; } const w = ctx.createWaveShaper(); w.curve = c; w.oversample = '2x'; const p = g(0.5); link(p); link(w); }
      this.lpBase = tr.lp || 20000; if (tr.lp || deck.usesAuto(tr.name, 'lp')) this.lp = link(bq('lowpass', this.lpBase, tr.q || 0.7)); if (tr.ilp) this.ilp = link(bq('lowpass', tr.ilp[1], 0.7));
      if (tr.trem) { const a = link(g(1 - tr.trem.depth / 2)), o = ctx.createOscillator(), d = g(tr.trem.depth / 2); o.frequency.value = tr.trem.rate; o.connect(d); d.connect(a.gain); o.start(); deck.osc.push(o); }
      if (tr.chorus) { const dryN = n, sum = g(1); dryN.connect(sum); for (const s of [-1, 1]) { const dl = ctx.createDelay(0.05), o = ctx.createOscillator(), m = g(0.0022 * tr.chorus), pn = ctx.createStereoPanner(), w = g(0.55); dl.delayTime.value = 0.013 + 0.003 * s; o.frequency.value = 0.55 + 0.17 * s; o.connect(m); m.connect(dl.delayTime); o.start(); deck.osc.push(o); pn.pan.value = 0.8 * s; dryN.connect(dl); dl.connect(w); w.connect(pn); pn.connect(sum); } n = sum; }
      if (tr.pan || deck.usesAuto(tr.name, 'pan')) { this.pan = ctx.createStereoPanner(); this.pan.pan.value = tr.pan || 0; link(this.pan); }
      this.base = dB(tr.vol || 0); this.vol = link(g(this.base)); this.iv = link(g(1)); this.sings = !!deck.voices && deck.voices.includes(tr.name); if (tr.kit || this.sings) this.hold = link(g(tr.kit && deck.graph.held ? 0 : 1)); n.connect(out || dry); // hold: drums stop when the music holds its breath, singers step back for a guest
      this.rev = g(tr.rev || 0); n.connect(this.rev); this.rev.connect(rev); if (tr.dly && dly) { this.dly = g(tr.dly); n.connect(this.dly); this.dly.connect(dly); }
    }
    setIntensity(x, t, tc) { const tr = this.tr; if (tr.ivol) this.iv.gain.setTargetAtTime(dB(tr.ivol[0] + (tr.ivol[1] - tr.ivol[0]) * x), t, tc); if (this.ilp) this.ilp.frequency.setTargetAtTime(tr.ilp[0] * Math.pow(tr.ilp[1] / tr.ilp[0], x), t, tc); }
    /* one note or drum hit. wait: rather say no than play a stand-in, there is still time */
    note(m, vel, t, dur, art, voice, turn, wait) {
      const { deck, tr } = this, { ctx, graph } = deck, { bank } = graph, f = bank.find(tr.inst, voice || m, vel, turn), now = ctx.currentTime; if (wait && (!f || (!voice && f.root !== bank.root(tr.inst, m)))) return false; if (!f) { deck.missed++; return true; }
      const { z, root, d } = f, R = deck.R, late = now + 0.002 - t; if (late > 0) { if (late > 0.12 && (voice || dur < 0.5)) return true; t += late; } // after a hiccup: long notes come in late, short ones stay away
      let peak = dB((vel - 1) * (tr.dyn || 24)); if (voice && tr.mix && tr.mix[voice] != null) peak *= dB(tr.mix[voice]);
      const tune = (voice ? R.w() * 14 : m - root === 0 ? 0 : (m - root) * 100) + (tr.tune || 0) + (d.rr > 1 && !voice ? R.w() * 3 : 0), rate = Math.pow(2, tune / 1200), sus = !!z.loop || z.sus; let end, off = 0, skip = 0, start = t, legato = false, att = 0, rel = 0; const written = dur;
      if (art) { if (art.includes("'")) dur *= 0.42; if (art.includes('_')) dur = dur * 1.02 + 0.04; }
      if (voice) { end = t + z.dur / rate; if (voice === 'y' || voice === 'v' || voice === 'v2') { /* reverse cymbals and risers arrive exactly at the end of their slot */ const L = z.dur / rate; skip = Math.max(0, L - dur) * rate; start = t + Math.max(0, dur - L); end = t + dur + 0.02; } } else {
        legato = tr.legato && this.last && sus && t - this.last.end < 0.06 && this.last.m !== m; att = legato ? 0.028 : tr.att != null ? tr.att : d.att; rel = tr.rel != null ? tr.rel : d.rel; dur = Math.max(0.02, dur * (tr.gate || 1));
        off = t + dur; end = off + rel * 2.2; if (!z.loop) end = Math.min(end, t + z.dur / rate + 0.01); skip = legato ? 0.07 : 0;
      }
      const level = peak * this.base; if (!graph.admit('music', level, t)) return true;
      const s = ctx.createBufferSource(), g = ctx.createGain(), P = s.playbackRate, G = g.gain; s.buffer = bank.open(z, end + 0.05); P.setValueAtTime(rate, t);
      if (art) {
        if (art.includes('/') && this.last && this.last.m != null && !voice) { P.setValueAtTime(rate * Math.pow(2, (this.last.m - m) / 12), t); P.exponentialRampToValueAtTime(rate, t + (tr.glide || 80) / 1000); }
        if (art.includes('<')) { P.setValueAtTime(rate * 0.88, t); P.exponentialRampToValueAtTime(rate, t + 0.085); }
        if (art.includes('~') && written > 0.15) { /* a curve may not overlap anything else that is written on the same knob */ const a = art.includes('/') ? (tr.glide || 80) / 1000 + 0.002 : art.includes('<') ? 0.087 : 0.001, b = art.includes('>') ? Math.min(written, dur * 0.6) : written, L = b - a; if (L > 0.1) { const n = Math.max(8, Math.ceil(L * 40)), c = new Float32Array(n); for (let i = 0; i < n; i++) { const x = a + i / n * L; c[i] = rate * Math.pow(2, Math.sin(x * 6.2 * 6.283) * 0.5 * Math.min(1, x / written * 3) / 12); } P.setValueCurveAtTime(c, t + a, L); } }
      }
      if (voice) {
        const kv = d.kit[voice]; G.setValueAtTime(peak, t); if (kv.choke) { const c = this.choke[kv.choke]; if (c && c.end > t) { c.g.gain.setTargetAtTime(0, t, 0.012); try { c.s.stop(t + 0.09); } catch (e) { /* over already */ } } this.choke[kv.choke] = { g, s, end }; }
      } else {
        if (z.loop) { s.loop = true; s.loopStart = z.loop[0]; s.loopEnd = z.loop[1]; }
        G.setValueAtTime(0, t);
        if (sus && dur > 0.4 && tr.expr !== 0) { const x = tr.expr == null ? 0.22 : tr.expr; G.linearRampToValueAtTime(peak * (1 - x), t + Math.max(0.002, Math.min(att, dur * 0.5))); G.linearRampToValueAtTime(peak, t + dur * 0.55); G.linearRampToValueAtTime(peak * (1 - x * 0.7), t + dur); } else { G.linearRampToValueAtTime(peak, t + Math.max(0.001, Math.min(att, dur * 0.6))); G.setValueAtTime(peak, t + dur); }
        if (art && art.includes('>')) { const a = t + dur * 0.62; P.setValueAtTime(rate, a); P.exponentialRampToValueAtTime(rate * 0.74, t + dur + rel); }
        G.setTargetAtTime(0, off, rel / 3.2);
        if (tr.mono && this.last && this.last.end > t) { const l = this.last; l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, legato ? 0.018 : 0.01); try { l.s.stop(t + 0.12); } catch (e) { /* over already */ } l.v.end = Math.min(l.v.end, t + 0.05); }
      }
      s.start(start, skip); s.stop(end + 0.03); s.connect(g); g.connect(this.in); const v = { kind: 'music', t, end, off: off || end, level, sus: sus || start > t, g, s }; graph.voices.push(v); if (!voice) this.last = { m, end: t + dur, g, s, v };
      deck.live.add(s); s.onended = () => { deck.live.delete(s); g.disconnect(); }; return true;
    }
  }

  /* ------------------------------------------------------------------ deck: one song, playing */
  class Deck {
    constructor(graph, C, o) {
      const ctx = graph.ctx, g = graph.gain, song = C.song; Object.assign(this, { graph, ctx, C, song, osc: [], live: new Set(), missed: 0, late: 0, count: 0, plan: [], unpack: [], pos: o.from || 0, all: !!o.all, next: o.at, line: [], intensity: o.intensity, dead: false, stopAt: Infinity, solo: o.solo, muted: o.mute });
      let a = (o.seed || (Date.now() & 0xffffff)) >>> 0; const R = () => { a = (a + 0x6d2b79f5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; R.w = () => R() * 2 - 1; this.R = R;
      this.sum = g(dB(song.gain || 0)); this.sumLp = ctx.createBiquadFilter(); this.sumLp.type = 'lowpass'; this.sumLp.frequency.value = 20000; this.sumLp.Q.value = 0.5; this.tone = ctx.createBiquadFilter(); this.tone.type = 'lowpass'; this.tone.Q.value = 0.5; this.autoVol = g(1); this.fade = g(o.fadeIn ? 0 : 1);
      this.sum.connect(this.sumLp); this.sumLp.connect(this.tone); this.tone.connect(this.autoVol); this.autoVol.connect(this.fade); this.fade.connect(graph.musicIn); if (o.fadeIn) { this.fade.gain.setValueAtTime(0, ctx.currentTime); this.fade.gain.setValueAtTime(0, Math.max(ctx.currentTime, o.at - 0.02)); this.fade.gain.linearRampToValueAtTime(1, o.at + o.fadeIn); }
      this.revFade = g(dB(song.gain || 0)); this.rev = g(1); this.rev.connect(this.revFade); this.revFade.connect(graph.space(C.space)); this.pumpBus = g(1); this.pumpBus.connect(this.sum);
      const dl = song.delay || { time: 0.75, fb: 0.3 }, bt = 60 / song.bpm; this.dly = g(1); { const hp = ctx.createBiquadFilter(), lp = ctx.createBiquadFilter(), l = ctx.createDelay(3), r = ctx.createDelay(3), fb = g(dl.fb == null ? 0.33 : dl.fb), pl = ctx.createStereoPanner(), pr = ctx.createStereoPanner(); hp.type = 'highpass'; hp.frequency.value = dl.hp || 260; lp.type = 'lowpass'; lp.frequency.value = dl.lp || 3200; l.delayTime.value = r.delayTime.value = Math.min(2.9, dl.time * bt); pl.pan.value = -0.7; pr.pan.value = 0.7; this.dly.connect(hp); hp.connect(lp); lp.connect(l); l.connect(pl); l.connect(r); r.connect(pr); r.connect(fb); fb.connect(lp); pl.connect(this.sum); pr.connect(this.sum); const w = g(0.2); pl.connect(w); pr.connect(w); w.connect(this.rev); }
      this.voices = song.voice ? song.voice.split(' ') : Object.keys(C.tracks).filter((n) => C.tracks[n].mono && C.tracks[n].range[0] > 47 && !/bass|growl|sub|acid|tuba|upright/.test(C.tracks[n].inst)); // nobody said who sings: whoever plays one note at a time up there
      this.tracks = {}; for (const [n, tr] of Object.entries(o.bare ? {} : C.tracks)) this.tracks[n] = new Track(this, tr, song.pump && tr.pump ? this.pumpBus : null, this.sum, this.rev, this.dly); this.setIntensity(o.intensity, true);
    }
    usesAuto(n, k) { return Object.values(this.song.sections).some((s) => s.auto && s.auto[n] && s.auto[n][k]); }
    setIntensity(x, now) { this.intensity = x; const t = this.ctx.currentTime, tc = now ? 0.001 : 0.45, tn = this.song.tone; if (tn) this.tone.frequency.setTargetAtTime(tn[0] * Math.pow(tn[1] / tn[0], x), t, tc); else if (now) this.tone.frequency.value = 20000; for (const k in this.tracks) this.tracks[k].setIntensity(x, t, tc); }
    /* the drums stop, or come in again on t */
    breathe(on, t) { for (const k in this.tracks) { const T = this.tracks[k]; if (T.tr.kit) { const p = T.hold.gain; if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(on ? t : this.ctx.currentTime); else p.cancelScheduledValues(this.ctx.currentTime); p.setTargetAtTime(on ? 0 : 1, Math.max(this.ctx.currentTime, t - (on ? 0 : 0.012)), on ? 0.05 : 0.004); } } }
    fadeOut(t, secs) { this.dismiss(t); for (const p of [this.fade.gain, this.revFade.gain]) { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); p.setTargetAtTime(0, t, Math.max(0.02, secs / 4)); } this.stopAt = t + secs * 1.3; }
    /* the context died under us */
    forget() { this.dead = true; this.live.clear(); this.plan = []; this.unpack = []; }
    playing() { const b = this.at(this.ctx.currentTime); return b ? b.pos : this.pos; }
    kill() { if (this.dead) return; this.dead = true; this.plan = []; this.unpack = []; for (const s of this.live) { try { s.stop(); } catch (e) { /* already done */ } } for (const o of this.osc) o.stop(); setTimeout(() => { this.fade.disconnect(); this.revFade.disconnect(); this.dly.disconnect(); }, 60); }
    /* lookahead: a bar is decided when its bar line comes within `look` seconds, and its notes are written one by one after
       that, so no single moment has to make them all */
    tick(now, look, maxBars) {
      if (this.dead) return; if (now > this.stopAt) return this.kill(); this.conduct(now); if (this.next < now - 0.12) { this.late++; this.next = now + 0.06; } // the tab slept through a bar line: pick up on the next one
      while (this.next < now + look && this.next < this.stopAt && !(maxBars && this.count >= maxBars)) this.bar(this.next);
      this.write(now + look * 0.9); const { bank } = this.graph, t = performance.now(); while (this.unpack.length && performance.now() - t < 3) { const f = bank.find(...this.unpack.shift()); if (f) bank.open(f.z); }
    }
    say(T, t, m, vel, dur, art, voice) { const turn = T.turn++; this.plan.push({ T, t, m, vel, dur, art, voice, turn }); this.sorted = false; if (!this.graph.offline) this.unpack.push([T.tr.inst, voice || m, vel, turn]); }
    /* everything up to this moment becomes nodes. A zone that is still being made gets until the last moment */
    write(until) {
      const L = this.plan, now = this.ctx.currentTime; if (!L.length) return; if (!this.sorted) { L.sort((a, b) => a.t - b.t); this.sorted = true; } const keep = []; let i = 0;
      for (; i < L.length && L[i].t < until; i++) { const e = L[i]; if (e.t > this.stopAt || this.graph.hush) continue; try { if (e.T.note(e.m, e.vel, e.t, e.dur, e.art, e.voice, e.turn, !this.graph.offline && e.t > now + 0.15) === false) keep.push(e); } catch (x) { this.broken = this.broken || console.warn('[audio] ' + this.C.id + '.' + e.T.tr.name + ': a note that cannot be played (' + (e.art || e.voice || e.m) + '): ' + x) || true; } }
      this.plan = keep.concat(L.slice(i));
    }
    swing(x, s, unit) { const L = unit === 16 ? 0.5 : 1, i = Math.floor(x / L + 1e-7), f = x / L - i, k = f * 3; if (f < 1e-6 || (Math.abs(k - Math.round(k)) < 1e-3 && Math.round(k) !== 0)) return x; return (i + (f < 0.5 ? f * 2 * s : s + (f - 0.5) * 2 * (1 - s))) * L; }
    bar(t0) {
      const { C, song, R } = this, B = C.bars[this.pos], bt = 60 / B.bpm, len = B.beats * bt, x = this.intensity, sec = B.sec, secLen = B.n * len;
      if (B.i === 0) this.automate(sec, t0, secLen);
      const jump = this.lastX != null && x - this.lastX > 0.22; this.lastX = x;
      if (jump && song.lift) { const [tn, v] = song.lift.split(':'); if (this.tracks[tn] && this.hear(tn)) this.say(this.tracks[tn], t0, null, 0.9, 1, '', v); }
      const pump = song.pump && song.pump.by.split(':');
      for (const tn in this.tracks) {
        const T = this.tracks[tn], tr = T.tr, vs = B.parts[tn]; const lo = tr.in || 0, want = x >= lo - (T.on ? 0.04 : 0) && x <= (tr.out == null ? 1 : tr.out) + 1e-6;
        if (want !== T.on && (this.count === 0 || !want || !tr.enter || B.i % tr.enter === 0) && (!want || !vs || this.ready(T, vs, x))) T.on = want; if (!T.on || !vs || !this.hear(tn)) continue;
        let v = null; for (const q of vs) if (x >= q.th - 1e-6 && (!v || this.graph.offline || this.there(T, q))) v = q; if (!v) continue;
        const sw = tr.swing != null ? tr.swing : song.swing || 0.5, un = song.swingUnit || 8, hm = tr.hum || {}, ht = (hm.t == null ? (tr.kit ? 3 : 6) : hm.t) / 1000, hv = hm.v == null ? 0.05 : hm.v, push = (tr.push || 0) / 1000;
        for (const e of v.ev) {
          if (e.prob != null && R() > e.prob) continue; const b0 = e.t * B.beats, b1 = b0 + e.d * B.beats, s0 = this.swing(b0, sw, un), s1 = this.swing(b1, sw, un), t = t0 + s0 * bt + push + R.w() * ht, d = (s1 - s0) * bt;
          const vel = clamp(e.vel + R.w() * hv + (Math.abs(b0 % 1) < 1e-3 ? 0.02 : -0.015), 0.05, 1);
          if (e.voice) { this.say(T, t, null, vel, d, e.art, e.voice); if (pump && tn === pump[0] && pump[1].split(',').includes(e.voice)) { const p = this.pumpBus.gain, dp = 1 - song.pump.depth * (0.5 + vel / 2); p.setTargetAtTime(dp, Math.max(0, t - 0.004), 0.005); p.setTargetAtTime(1, t + 0.035, song.pump.rel || 0.14); } }
          else { const st = (tr.strum || 0) / 1000; e.n.forEach((m, i) => this.say(T, t + i * st + (i ? R() * 0.003 : 0), m, clamp(vel - (tr.harm && i ? 0.1 : 0)), d - i * st, e.art)); }
        }
      }
      this.line.push({ t: t0, len, beats: B.beats, bpm: B.bpm, bar: this.count, pos: this.pos, chords: B.chords, key: B.key, sn: B.sn }); if (this.line.length > 12) this.line.shift(); if (this.guest) this.hum(this.line[this.line.length - 1]);
      this.next = t0 + len; this.count++; this.pos = after(C, this.pos, this.all);
    }
    /* a part joins when its sounds are there, a bar later if need be, rather than with holes in it */
    ready(T, vs, x) { if (this.graph.offline || (this.count === 0 && !this.C.hasty) || (T.waits = (T.waits || 0) + 1) > 6) return true; let v = null; for (const q of vs) if (x >= q.th - 1e-6) v = q; if (v && !this.there(T, v)) return false; T.waits = 0; return true; }
    there(T, v) { if (v.ok) return true; const { bank } = this.graph; for (const e of v.ev) if (!bank.find(T.tr.inst, e.voice || e.n[0], e.vel, 0)) return false; return (v.ok = true); }
    hear(n) { return !(this.solo && !this.solo.includes(n)) && !(this.muted && this.muted.includes(n)); }
    automate(sec, t0, L) {
      const auto = sec.auto || {}, vol = sec.vol || {}, ramp = (p, a, base, map, expo) => { if (a) { const u = map(a[0]), w = map(a[a.length - 1]); if (p.cancelScheduledValues) p.cancelScheduledValues(t0); p.setValueAtTime(u, t0); if (expo) p.exponentialRampToValueAtTime(Math.max(1e-4, w), t0 + L * 0.995); else p.linearRampToValueAtTime(w, t0 + L * 0.995); p._auto = true; } else if (p._auto || p._last !== base) { if (p.cancelScheduledValues) p.cancelScheduledValues(t0); p.setTargetAtTime(base, t0, 0.012); p._auto = false; } p._last = base; };
      for (const n in this.tracks) { const T = this.tracks[n], a = auto[n] || {}, off = dB(vol[n] || 0); ramp(T.vol.gain, a.vol, T.base * off, (v) => T.base * off * dB(v), true); if (T.lp) ramp(T.lp.frequency, a.lp, T.lpBase, (v) => v, true); if (T.pan) ramp(T.pan.pan, a.pan, T.tr.pan || 0, (v) => v); ramp(T.rev.gain, a.rev, T.tr.rev || 0, (v) => v); }
      const a = auto.all || {}; ramp(this.sumLp.frequency, a.lp, 20000, (v) => v, true); ramp(this.autoVol.gain, a.vol, 1, dB, true);
    }
    at(t) { let b = this.line[0]; for (const x of this.line) if (x.t <= t + 1e-4) b = x; return b; }
    chordAt(t) { const b = this.at(t); if (!b) return parseChord(NAMES[this.C.key.pc] + (this.C.key.minor ? 'm' : '')); let c = b.chords[0].ch; for (const k of b.chords) if (b.t + k.at * b.len <= t + 1e-3) c = k.ch; return c; }
    keyAt(t) { const b = this.at(t); return (b && b.key) || this.C.key; }
    clock(t) { const b = this.at(t); if (!b) return { bpm: this.song.bpm, phase: 0, bar: 0, beat: 0 }; const p = Math.max(0, (t - b.t) / (b.len / b.beats)); return { bpm: b.bpm, phase: p % 1, bar: b.bar, beat: Math.floor(p) % b.beats }; }
    /* musical one-shots on the grid of whatever is playing */
    /* lands on the next slot of the groove (def.q slots a beat, swung like the song), reads the chord sounding there */
    sting(id, now, cue) {
      const def = stingDef(this.song, id); if (!def) return; if (cue && cue.at) now = cue.at - 0.025; const b = this.at(now), bt = b ? b.len / b.beats : 60 / this.song.bpm, o = b ? b.t : now, sw = this.song.swing || 0.5, un = this.song.swingUnit || 8, at = (x) => o + this.swing(x, sw, un) * bt;
      let k = Math.max(0, Math.floor(((now - o) / bt - 0.5) * def.q)); while (at(k / def.q) < now + 0.02) k++; const p = k / def.q, t = at(p); if (id === 'score' && this.lastScore && t - this.lastScore < bt / def.q * 0.7) return; if (id === 'score') this.lastScore = t;
      this.stings = this.stings || {}; const L = def.len * bt;
      for (const { tr, ev } of stingEvents(def, this.keyAt(t + 0.01), this.chordAt(t + 0.01), this.graph.bank.D.defs)) { const k = tr.inst + JSON.stringify([tr.vol, tr.reg]); const T = this.stings[k] || (this.stings[k] = Object.assign(new Track(this, tr, this.graph.stingIn, null, this.rev, null), { sting: true })); T.answer = id === 'score' || id === 'combo' || id === 'crown'; for (const e of ev) if (e.voice) this.say(T, at(p + e.t * def.len), null, e.vel, e.d * L, e.art, e.voice); else for (const n of e.n) this.say(T, at(p + e.t * def.len), n, e.vel, e.d * L * 0.96, e.art); }
      if (!this.graph.offline) { const { bank } = this.graph; for (const e of this.plan) if (e.T.sting) for (const j of bank.zoneJobs(e.T.tr.inst, e.voice || e.m, e.vel)) bank.want(j, 19); this.write(this.ctx.currentTime + 0.3); } // a song that did not expect it can still try
    }
  }
  Parts.Deck = Deck; Parts.Track = Track; Parts.STING = STING;

  /* ------------------------------------------------------------------ the conductor
     Nobody plays over anybody. A GO shuts the band up (Graph.hole) until graph.blow.back, which is a beat of the song. What the
     band has to say about it is said on that beat, together, and once: ten GOs in a row get one answer, after the tenth.
     graph.cue: the one answer that is waiting. A more important one takes its place, the next GO takes it away.
     graph.over: the page that ended somebody is still coming down. The fanfare waits for the last word (go_last) */
  const RANK = { score: 1, combo: 1, loss: 3, phase: 5, win: 6 };
  Parts.sting = (S, deck, id, t) => {
    const g = S.graph, b = g.blow && t - g.blow.t < 1.6 && t >= g.blow.t - 0.05 ? g.blow : null; if (!RANK[id] || deck.dead) return deck.sting(id, t); if (deck.fell) return; // the song has already stopped for this
    if (id === 'win' && /^boss_/.test(deck.C.id)) return Parts.unplug(S, deck, t);
    if (id === 'win' && g.over && t < g.over.until) { g.cue = { id, at: t + 1.8, deck, asked: t, size: 3 }; return; } // if nobody has a last word, it comes by itself
    if (g.cue && (RANK[g.cue.id] || 0) > RANK[id] && g.cue.deck === deck) return; let at;
    if (RANK[id] === 1) { if (!b) return deck.sting(id, t); at = Math.max(b.back, deck.grid(t + 0.04, 0.5)); }
    else if (id === 'win') { at = deck.grid(b ? Math.max(t + 0.1, b.t + (b.size > 2 ? 0.7 : 0.35)) : t + 0.1, 1); g.hole(b ? (b.size > 4 ? 0 : 0.06) : 0.3, t, at); }
    else if (id === 'phase') { at = deck.grid(t + 0.55, 1); g.hole(0.05, t, at); if (Parts.turn(S, deck, t, at)) return; }
    else at = deck.grid(t + 0.12, 0.5);
    g.cue = { id, at, deck, asked: t, size: b ? b.size : 1 };
  };
  /* he gets up again: the band stops with the old round and begins the next one on `at`. The first bars of that round are written for this moment, so nobody else has to
     comment on it. A new deck of the same song: every sound is there already. false: this song has no next round, let the stinger do it */
  Parts.turn = (S, deck, t, at) => {
    const { C, graph } = deck, r = C.rounds[roundOf(C, deck.playing()) + 1]; if (!r || S.deck !== deck) return false;
    graph.cue = null; deck.shut(t, 0.02); deck.fell = true; if (S.old) S.old.push(deck); S.deck = new Deck(graph, C, { intensity: deck.intensity, at, from: r.from, solo: deck.solo, mute: deck.muted, seed: S.offline ? 77 : 0 }); return true;
  };
  /* a boss takes his song with him: it stops as if somebody had pulled the plug, and not even the hall may answer. Trumpets come later, from whoever is playing by then (endings.js) */
  Parts.unplug = (S, deck, t) => { const g = S.graph; deck.fell = true; g.cue = null; g.plug = t; deck.shut(t + 0.02, 0.05); g.hole(0.012, t + 0.02, t + 2, 0.15); };
  /* and GO again: whoever wanted to comment on the last one had better wait */
  Parts.hold = (S, t) => { const q = S.graph.cue, D = S.deck; if (q && RANK[q.id] === 1) S.graph.cue = null; if (D) D.plan = D.plan.filter((e) => !(e.T.answer && e.t > t)); };
  Deck.prototype.conduct = function (now) {
    const g = this.graph, q = g.cue; if (!q || q.deck !== this || q.at - now > 0.17) return; g.cue = null; const { id } = q;
    if (id === 'loss') this.slump(q.at); this.sting(id, now, q); if (q.size > 3 && RANK[id] === 1) this.sting('crown', now, q);
    if ((q.size > 2 || RANK[id] > 4) && this.song.lift) { const [tn, v] = this.song.lift.split(':'); if (this.tracks[tn]) { this.say(this.tracks[tn], q.at, null, 0.85, 1, '', v); this.write(this.ctx.currentTime + 0.3); } }
  };
  /* you lost: somebody leans on the turntable. The band runs down like a tape and only the trumpet is left */
  Deck.prototype.slump = function (t) { this.plan = this.plan.filter((e) => e.t < t); this.next = Infinity; for (const s of this.live) if (s.detune) s.detune.setTargetAtTime(-2200, t, 0.32); this.fadeOut(t + 0.35, 1); this.stopAt = t + 5; };
  /* silence, now: nothing more is played, and what sounds is let go */
  Deck.prototype.shut = function (t, tc) { this.dismiss(t); this.plan = []; this.unpack = []; for (const k in this.stings || {}) this.stings[k].vol.gain.setTargetAtTime(0, t, tc); this.stings = {}; this.fadeOut(t, tc * 4); this.stopAt = t + 3; };
  /* ------------------------------------------------------------------ through the wall
     Somebody hums next door: whoever waits at the top of the map, a few bars of his own tune, and it has to fit into a song that knows nothing about it. So a phrase
     is stored as steps of his scale, taken over into the key of the song that is playing (minor stays minor, or turns major with it), moved by octaves until it lies
     where a phone can say it, and then laid over the chords that are coming: a note that would rub, a half step beside a chord tone for longer than a moment, goes to
     its neighbour, the one that keeps the shape of the tune. Where a phrase fits badly it waits a bar. tools/audio/guests.mjs lays all of them over everything. */
  const WALL = { name: 'guest', vol: -4, vel: 0.72, lp: 1350, q: 0.9, hp: 230, rev: 0.3, chorus: 0.6, tune: -16, mono: true, legato: true, rel: 0.28, expr: 0.3, hum: { t: 9, v: 0.03 } }, LAG = 0.02; // a little flat, a little late, no edges
  const themeOf = (id) => {
    const s = BT.Songs['boss_' + String(id).replace(/^boss_/, '')], g = s && (s.theme || s.ghost); if (!g) return null; if (g._) return g._;
    const p = parseSeq(g.tune), key = parseKey(g.key || s.key); return (g._ = { inst: g.inst, vol: g.vol || 0, oct: g.oct, key, bars: p.bars, notes: p.ev.map((e) => ({ b: e.t * 4, d: e.d * 4, m: midiOf(e.tok) + 12 * e.oct, vel: clamp(e.abs != null ? e.abs : WALL.vel + e.acc, 0.1, 1), art: e.art })) });
  };
  /* his steps on our scale */
  const translate = (G, key, d) => {
    const S = G.key, up = ((((key.pc - S.pc) % 12) + 18) % 12) - 6, l = G.notes.map((n) => { const r = (((n.m - S.pc) % 12) + 12) % 12; let i = S.scale.indexOf(r), a = 0; if (i < 0) { i = S.scale.indexOf(r - 1); a = 1; } return Object.assign({}, n, { m: n.m + up + key.scale[i] + (a && S.minor && !key.minor && i > 4 ? 0 : a) - r }); });
    const mid = l.reduce((a, n) => a + n.m * n.d, 0) / l.reduce((a, n) => a + n.d, 0), ms = l.map((n) => n.m); let oct = 12 * (Math.round((71 - mid) / 12) + (G.oct || 0)); if (d && Math.min(...ms) + oct < d.lo - 2) oct += 12; else if (d && Math.max(...ms) + oct > d.hi + 3) oct -= 12; for (const n of l) n.m += oct; return l;
  };
  /* ... and over our chords. at(beat): the chord there. Returns the notes, how many had to give way, and how badly it still fits */
  const fit = (notes, at, key) => {
    const cell = (m) => ((m % 12) + 12) % 12, own = (m, ch) => cell(m) === ch.bass || Object.values(ch.d).some((x) => (ch.root + x) % 12 === cell(m)); // a note of the chord
    /* over the root is worst (unless it is the flat nine of a dominant), then over a third, a fifth. Under is only bad under a root or a major third: a nine beside a minor third is just a nine */
    const rub = (m, ch) => { if (own(m, ch)) return 0; const dom = ch.d[3] === 4 && ch.d[7] === 10; let x = 0; for (const k in ch.d) { const q = cell(m - ch.root - ch.d[k]); if (q === 1) x = Math.max(x, { 1: dom ? 0.3 : 1.2, 3: 0.9, 5: 0.7, 7: 0.5 }[k] || 0.3); if (q === 11) x = Math.max(x, { 1: 0.9, 3: ch.d[3] === 4 ? 0.8 : 0, 5: 0.6 }[k] || 0); } return x; };
    let moved = 0, cost = 0; const out = []; notes.forEach((n, i) => {
      const next = notes[i + 1], w = ((n.d >= 1 ? 1.7 : n.d >= 0.5 ? 0.9 : 0.35) + (n.b % 1 < 0.01 ? 0.25 : 0)) * (next && n.d < 1 && next.m !== n.m && Math.abs(next.m - n.m) < 3 && next.b - n.b - n.d < 0.3 ? 0.45 : 1), // a short note on its way to its neighbour may rub: that is what it is for
        a = at(n.b + 0.01), z = n.d > 1 ? at(n.b + n.d - 0.3) : a, prev = notes[i - 1], was = out[i - 1]; let best = null, bc = 9;
      for (const k of [0, -1, 1, -2, 2]) { let c = w * Math.max(rub(n.m + k, a), z === a ? 0 : 0.8 * rub(n.m + k, z)) + 0.45 * Math.abs(k); if (k && (rub(n.m + k, a) || !(own(n.m + k, a) || key.scale.includes(cell(n.m + k - key.pc))))) c += 1; if (prev && Math.sign(n.m + k - was.m) !== Math.sign(n.m - prev.m)) c += 0.5; if (c < bc - 1e-6) { bc = c; best = k; } }
      if (best) moved++; cost += bc; out.push(Object.assign({}, n, { m: n.m + best }));
    }); return { notes: out, moved, cost: cost / Math.max(1, notes.length) };
  };
  Object.assign(Parts, { themeOf, themeFit: (G, key, at, d) => fit(translate(G, key, d), at, key) });
  /* the chords of the bar with this number, played or still to come */
  Deck.prototype.barAt = function (n) { const l = this.line.find((b) => b.bar === n); if (l) return l; let p = this.pos; for (let i = this.count; i < n; i++) p = after(this.C, p, this.all); return this.C.bars[p]; };
  Deck.prototype.invite = function (id, t, H = {}) {
    if (this.guest && this.guest.id === id) return; const G = themeOf(id), { bank } = this.graph; if (!G || this.dead) return; const d = bank.D.defs[G.inst]; if (!d) return;
    const tr = Object.assign({}, WALL, { inst: G.inst, vol: WALL.vol + G.vol, range: [d.lo, d.hi], def: d }), notes = translate(G, this.C.key, d); for (const n of notes) for (const k of [0, -1, 1]) for (const j of bank.zoneJobs(tr.inst, n.m + k, n.vel, secsOf(tr, d, n.d, this.song.bpm, 0.5, n.art))) bank.want(j, k ? 4.6 : 4.8);
    if (H.ready) return; this.dismiss(t); this.guest = { id, G, T: new Track(this, tr, this.graph.stingIn, null, this.rev, null), notes, times: 0, most: H.times == null ? 0 : H.times }; this.book(t + (H.after == null ? 0.35 : H.after), H.within || 2);
  };
  /* where to begin: one of the next `n` bar lines from t on, the one where he fits best */
  Deck.prototype.book = function (t, n) {
    const w = this.guest, first = this.line.find((b) => b.t >= t), B0 = this.C.bars[this.pos], beats = this.at(t) ? this.at(t).beats : B0.beats, bars = Math.ceil(w.G.bars * 4 / beats); let best = 9;
    const from = first ? first.bar : this.count + Math.max(0, Math.ceil((t - this.next) / (B0.beats * 60 / B0.bpm) - 0.01)); // a bar line further away than anything that has been written yet
    for (let i = 0; i < n; i++) { const f = fit(w.notes, (b) => { const B = this.barAt(from + i + Math.floor(b / beats)), x = (b % beats) / beats; let c = B.chords[0].ch; for (const k of B.chords) if (k.at <= x) c = k.ch; return c; }, this.C.key); if (f.cost + 0.06 * i < best) { best = f.cost + 0.06 * i; w.now = f.notes; w.at = from + i; } }
    w.end = w.at + bars; for (const b of this.line) this.hum(b);
  };
  /* his part of one bar */
  Deck.prototype.hum = function (b) {
    const w = this.guest, k = b.bar - w.at; if (k < 0) return; if (b.bar >= w.end) { if (b.bar === w.end + 5 && w.times < w.most) { w.times++; w.T.vol.gain.setTargetAtTime(w.T.base * dB(-2.5 * w.times), b.t, 0.1); this.book(b.t + 0.1, 4); } return; }
    if (!k && !this.graph.offline && (w.late || 0) < 3 && w.now.some((n) => n.b < 8 && !this.graph.bank.find(w.T.tr.inst, n.m, n.vel, 0))) { w.late = (w.late || 0) + 1; w.at++; w.end++; return; } // his instrument is not ready: a bar later then
    const bt = b.len / b.beats, o = k * b.beats, sw = this.song.swing || 0.5, un = this.song.swingUnit || 8; if (!k) this.aside(b.t, b.t + (w.end - w.at) * b.len);
    for (const n of w.now) if (n.b >= o - 1e-6 && n.b < o + b.beats - 1e-6) { const x = this.swing(n.b - o, sw, un); this.say(w.T, b.t + x * bt + LAG + this.R.w() * 0.008, n.m, clamp(n.vel + this.R.w() * 0.03), (this.swing(n.b - o + n.d, sw, un) - x) * bt * 0.97, n.art); }
  };
  /* our own singers step back from t to z */
  Deck.prototype.aside = function (t, z) { for (const k in this.tracks) { const T = this.tracks[k]; if (T.sings) { T.hold.gain.setTargetAtTime(dB(-9), t, 0.07); T.hold.gain.setTargetAtTime(1, z, 0.2); } } };
  Deck.prototype.dismiss = function (t) { const w = this.guest; if (!w) return; this.guest = null; this.plan = this.plan.filter((e) => e.T !== w.T); w.T.vol.gain.setTargetAtTime(0, t, 0.12); for (const k in this.tracks) { const T = this.tracks[k]; if (T.sings) { T.hold.gain.cancelScheduledValues(t); T.hold.gain.setTargetAtTime(1, t, 0.2); } } };
  Parts.hum = (S, H, t) => { const D = S.deck; if (!H || !H.id) { if (D) D.dismiss(t); return; } if (D && !D.dead) D.invite(H.id, t, H); };
  Parts.humNeed = (S, ids) => { const l = []; for (const id of ids) { const G = id && themeOf(id), d = G && S.bank.D.defs[G.inst]; if (d) for (let m = 50; m <= 88; m++) for (const v of [0.5, 0.72, 0.9]) for (const j of S.bank.zoneJobs(G.inst, clamp(m, d.lo, d.hi), v, 5)) l.push(S.bank.want(j, 8)); } return Promise.all(l.map((z) => z.promise)); };

  /* the first multiple of `beats` in the bar at or after t */
  Deck.prototype.grid = function (t, beats) { const b = this.at(t); if (!b) return t; const step = b.len / b.beats * beats, n = Math.ceil((t - b.t) / step - 1e-3); return b.t + n * step; };

  /* what the effects tune themselves to: the key, and the chord that sounds at t. When the music has stopped, its key still hangs in the room */
  const HOME = parseKey('D minor');
  Parts.tonal = (S, t) => {
    const D = S.deck, now = t == null ? (S.ctx ? S.ctx.currentTime : 0) : t, k = D ? (D.keyAt ? D.keyAt(now) : D.C.key) : S.last ? S.last.key : HOME, ch = D && D.chordAt ? D.chordAt(now) : null, pcs = ch ? [...new Set([ch.bass, ...Object.values(ch.d).map((x) => (ch.root + x) % 12)])] : [k.pc, (k.pc + (k.minor ? 3 : 4)) % 12, (k.pc + 7) % 12];
    /* the ladder that counting climbs: the pentatonic of the key, with every note that would rub against the chord moved into it */
    const ladder = k.penta.map((x) => { const pc = (k.pc + x) % 12; if (pcs.includes(pc)) return pc; const up = pcs.includes((pc + 1) % 12), down = pcs.includes((pc + 11) % 12); return down ? (pc + 11) % 12 : up ? (pc + 1) % 12 : pc; });
    return { pc: k.pc, minor: k.minor, scale: k.scale, penta: k.penta, chord: ch, pcs, root: ch ? ch.root : k.pc, ladder: [...new Set(ladder)], count: D ? D.C.song.count : null };
  };
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
