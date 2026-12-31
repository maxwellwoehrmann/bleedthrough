/* TIC TAC GO — BT.Audio: the graph, the instrument bank and the public API. Built for a phone.
 *
 *   A.init()  A.unlock()  A.ready  A.setVolume({master,music,sfx})  A.mute(bool)
 *   A.music(place | songId, {period, boss, next, flavour, round, row, fade, intensity})      see PLACES
 *   A.intensity(0..1)  A.duck(amount,seconds)  A.stinger(id)  A.beat()  A.toBeat(least, most, every)  A.heard()  A.dread(bool)
 *   A.lit(lines, load, held)         what is lit has a heartbeat: a bass drum on every quarter of the song, louder the more of them a GO would take (load 0..1), with a low note from the second line on; with every turn you hold there is
 *                                    less of the band left, and it beats twice. Ask in every frame. GO itself (A.sfx('go_press')) stops everything and brings them all back
 *   A.sfx(id,{pan,vol,pitch,step})   one sound        A.hold(id,{vol,pan,pitch}) -> {set, stop}   one that lasts as long as somebody rubs, drags or draws
 *   A.hum(bossId | null)             a boss hums his tune in the next room       A.air(id | null)   the building itself, very quiet, under everything
 * extras: A.preload(place, opts) render a song's instruments early; A.songFor(place, opts) which song that would be; A.warm() start rendering before there is
 *         a context; A.stopMusic(fade); A.now() the song that is playing; A.renderOffline(opts) used by tools/audio; A.stats() for the curious.
 *
 * Signal flow
 *   tracks -> deck (one per song) -> duck -> breath -> aside -> hole -> glue compressor -> tape -\
 *   stingers -----------------------------> aside                                      +-> limiter -> soft clip -> volume -> out
 *   hands  -> gate -> sfx compressor ---------------------------------------------------+
 *   air (fridges, neon tubes, a far door) ----------------------------------------------+
 *   blows  -----------------------------------------------------------------------------/
 *   aside: one wide dip around 2.6 kHz that opens for as long as a pen is on the paper, so the pencil is heard through any band
 *   breath: while the coming turn would be the last one, the band plays behind a closed door, the drums stop and the bass makes room for a heart (Graph.dread)
 *   hole:  shuts the band up from the moment the thumb is on GO until the page has arrived. It comes back on a beat (see "the conductor" in music.js). What has to be heard while it is away goes in
 *          behind it (frontIn): the heartbeat of what is lit
 *   seats: singers and drums have a knob each: whoever has the tune steps back as soon as something is lit, and while you hold both of them listen (Graph.sit)
 *   gate:  shuts up pens and ticks in the breath before a blow. Blows go round it, and round the compressor that would make them all alike
 * Reverbs are convolutions with impulse responses computed at load.
 *
 * What a phone needs, and where it happens
 *   memory    Zones are kept packed (16 bit, the lowest sample rate that does them justice, only as long as a song
 *             holds them) and unpacked shortly before they sound. Bank.trim and Bank.cool keep both piles small.
 *   time      Everything is rendered in workers, in the order a song first needs it, and the music starts as soon as
 *             the rest can keep ahead of it. The title and the common effects start rendering while the page loads.
 *             The songs that usually come next follow quietly, one worker at a time.
 *   the thumb Nothing on the main thread takes more than a few ms at once: songs are compiled in slices and notes are
 *             written one by one, a good second ahead, so opening a classroom does not interrupt the music.
 *   the ear   Voices are capped; the quietest gives way. If the audio clock still falls behind, S.tier goes up and
 *             the caps and the reverbs come down.
 *   iOS       See "keeping the sound alive".
 *
 * Load order of the files in src/audio does not matter: they register themselves in BT.AudioParts
 * and are assembled by init().
 */
(function (BT) {
  'use strict';
  const A = (BT.Audio = BT.Audio || {});
  const Parts = (BT.AudioParts = BT.AudioParts || {});
  BT.Songs = BT.Songs || {};
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const dB = (d) => Math.pow(10, d / 20);
  const once = {};
  const warnOnce = (k, msg) => { if (!once[k]) { once[k] = 1; if (typeof console !== 'undefined') console.info('[audio] ' + msg); } };
  const nap = (ms = 0) => new Promise((r) => setTimeout(r, ms));
  const clock = () => performance.now();
  const hidden = () => typeof document !== 'undefined' && document.hidden;
  /* whoever has turned everything down: then nothing is computed that nobody hears, no instruments are made, and the speakers are switched off. What should be playing is remembered (S.later) */
  const silent = () => S.muted || !S.vol.master || (!S.vol.music && !S.vol.sfx), quiet = () => hidden() || silent();

  /* ------------------------------------------------------------------ bank
     Renders instrument zones, impulse responses and effects in workers. A zone z is
       pack    { ch:[Int16Array], k, sr, n, loop, sus } or null until it is rendered
       buffer  the AudioBuffer unpacked from it, only while it is in use
       dur, loop in seconds; sus: it is a sustaining sound, even if its loop was left out because no note needs it */
  const SLICE = 5; // ms of work on the main thread at a time
  class Bank {
    constructor(o = {}) {
      this.limit = o.limit || 37e6; this.warm = o.warm || 18e6; // bytes: packed zones, unpacked buffers
      this.zones = new Map(); this.queue = []; this.bytes = 0; this.hotBytes = 0; this.irBytes = 0; this.hot = new Set(); this.clock = 1; this.turn = 0; this.ms = 0; this.avg = {}; this.mean = 60; this.made = 0; this.rush = !!o.rush;
      this.D = { sr: 44100 }; Parts.toolkit(this.D); Parts.instruments(this.D); if (Parts.effects) Parts.effects(this.D); if (Parts.voice) Parts.voice(this.D);
      this.index = {}; // inst -> note -> list of rendered layers
      this.workers = []; this.crew = clamp(((typeof navigator !== 'undefined' && navigator.hardwareConcurrency) || 4) - 1, 2, 3); // some phones say 2 and mean 6
      this.listeners = new Set();
    }
    get total() { return this.bytes + this.hotBytes + this.irBytes; }

    /* ---- workers. They are hired when there is work, and all but one are let go when there has been none for a while: an
       idle one still holds megabytes. A page that may not start any renders here instead, one zone at a time with rests in between */
    hire() {
      try {
        if (!this.script) { const src = `'use strict';const run=(${Parts.renderer})((${Parts.toolkit}),(${Parts.instruments}),${Parts.effects ? `(${Parts.effects})` : 'null'},${Parts.voice ? `(${Parts.voice})` : 'null'});onmessage=(e)=>{const j=e.data,t=performance.now();let z,err=null;try{z=run(j);}catch(x){err=String(x&&x.stack||x);}if(err||!z)postMessage({key:j.key,err:err||'empty'});else{z.key=j.key;z.ms=performance.now()-t;postMessage(z,z.ch.map((c)=>c.buffer));}};`; this.src = src; this.script = URL.createObjectURL(new Blob([src], { type: 'text/javascript' })); }
        const w = new Worker(this.script); w.job = null; w.data = !!this.asData;
        w.onmessage = (e) => { const j = w.job; w.job = null; w.fine = this.worked = true; this.done(j, e.data); this.pump(); };
        w.onerror = (e) => { if (e.preventDefault) e.preventDefault(); this.fire(w); const j = w.job; if (w.fine && j) { w.job = null; this.done(j, { err: e.message || 'worker stopped' }); } else this.spare(w); if (!w.fine) this.misfire(w); this.pump(); };
        this.workers.push(w); return w;
      } catch (e) { this.misfire(); return null; }
    }
    fire(w) { this.workers = this.workers.filter((x) => x !== w); try { w.terminate(); } catch (e) { /* gone already */ } }
    /* what somebody was working on when he was sent away is done by somebody else */
    spare(w) { const j = w.job; w.job = null; if (j) { j.z.busy = false; j.z.queued = true; this.queue.unshift(j); this.dirty = true; } }
    /* a blocked blob: worker may still be allowed as a data: address; after that, no workers. Several are hired at a time, and each of them says no: only the first no of a kind counts */
    misfire(w) { if (this.worked || (w && !w.data && this.asData)) return; if (this.src && !this.asData) { this.asData = true; this.script = 'data:text/javascript;base64,' + btoa(unescape(encodeURIComponent(this.src))); } else { this.alone = true; for (const x of this.workers) { this.spare(x); this.fire(x); } warnOnce('workers', 'no workers here, rendering between frames'); } }

    /* job: {key, kind:'zone'|'ir'|'sfx', id, note, vi, rr, need: seconds the longest note takes}. soft: only in case, for a place somebody may go to next. It is the first
       thing to be thrown out again, and it is not even made when there is no room */
    want(job, prio = 0, soft = false) {
      let z = this.zones.get(job.key);
      if (!z) { z = { key: job.key, job, pack: null, buffer: null, loop: null, dur: 0, size: 0, hotSize: 0, until: 0, touch: 0, need: job.need || Infinity, failed: false, prio, used: this.clock - 1.5 }; this.zones.set(job.key, z); this.enqueue(z); }
      else {
        if (z.need < (job.need || Infinity) - 0.02 && !z.failed) { z.need = job.need || Infinity; job.need = z.need; if (z.queued) z.job.need = z.need; else { z.job = job; z.prio = prio; if (!z.busy) this.enqueue(z); } } // somebody holds this note for longer
        if (z.queued && prio > z.prio) { z.prio = prio; this.dirty = true; }
      }
      if (soft) z.used = Math.max(z.used, this.clock - 1.5); else { z.used = this.clock; z.soft = false; } if (soft && !z.pack && z.soft == null) z.soft = true; return z;
    }
    enqueue(z) { if (!z.promise || z.settled) { z.settled = false; z.promise = new Promise((r) => { z.settle = () => { z.settled = true; r(z); }; }); } z.queued = true; z.job.z = z; this.queue.push(z.job); this.dirty = true; if (!this.soon) { this.soon = true; setTimeout(() => { this.soon = false; this.pump(); }, 0); } }
    pump() {
      if (this.dirty) { this.queue.sort((a, b) => b.z.prio - a.z.prio); this.dirty = false; }
      if (this.alone) return this.slice();
      while (this.queue.length) {
        const top = this.queue[0]; if (top.z.prio < 1 && !this.rush && this.workers.some((w) => w.job)) break; // unhurried work gets one worker, so the game keeps its cores
        const w = this.workers.find((x) => !x.job) || (this.workers.length < this.crew ? this.hire() : null); if (!w) { if (this.alone) return this.slice(); if (this.workers.length < this.crew) continue; break; }
        const j = this.queue.shift(), { z, ...msg } = j; z.queued = false; if (this.crowded(z)) continue; z.busy = true; w.job = j; w.postMessage(msg);
      }
      if (!this.queue.length && !this.workers.some((w) => w.job)) { clearTimeout(this.leave); this.leave = setTimeout(() => { if (!this.queue.length) for (const w of this.workers.slice(1)) if (!w.job) this.fire(w); }, 9000); } // one stays: it knows the instruments by now and is twice as fast as a new one
    }
    /* no room for things that are only in case: forget that anybody asked */
    crowded(z) { if (!z.soft || this.bytes < this.limit * 0.92) return false; this.zones.delete(z.key); z.settle(); return true; }
    slice() {
      if (this.timer || !this.queue.length) return; if (!this.run) this.run = Parts.renderer(Parts.toolkit, Parts.instruments, Parts.effects, Parts.voice);
      this.timer = setTimeout(() => { this.timer = 0; const j = this.queue.shift(); if (!j) return; const t = clock(); j.z.queued = false; if (this.crowded(j.z)) return this.pump(); let r; try { const { z, ...msg } = j; msg.lite = true; r = this.run(msg); r.ms = clock() - t; } catch (e) { r = { err: String(e) }; } this.rest = Math.min(120, (clock() - t) * (j.z.prio >= 5 ? 0.5 : 3)); this.done(j, r); this.pump(); }, this.rest || 4);
    }
    done(job, r) {
      const z = job.z; z.busy = false; if (this.zones.get(z.key) !== z) return z.settle(); // dropped while it was being made
      if (r.err) { z.failed = true; warnOnce('render' + job.key, 'could not render ' + job.key + ': ' + r.err); }
      else if (r.raw) { z.ears = r.ch.map((c) => { const b = new AudioBuffer({ length: c.length, numberOfChannels: 1, sampleRate: r.sr }); b.copyToChannel(c, 0); return b; }); this.irBytes += r.ch[0].length * 4 * r.ch.length; }
      else {
        const fresh = !z.pack; this.chill(z); this.bytes -= z.size; z.pack = r; z.size = r.n * 2 * r.ch.length; this.bytes += z.size; z.dur = r.n / r.sr; z.loop = r.loop ? [r.loop[0] / r.sr, r.loop[1] / r.sr] : null; z.sus = r.sus;
        this.ms += r.ms || 0; const a = this.avg[job.id]; this.avg[job.id] = a ? a * 0.7 + r.ms * 0.3 : r.ms; this.mean += (r.ms - this.mean) / Math.min(20, ++this.made);
        if (fresh && job.kind === 'zone') { const byNote = (this.index[job.id] = this.index[job.id] || {}); (byNote[job.note] = byNote[job.note] || []).push(z); z.vel = this.layers(job.id, job.note)[job.vi]; }
        if (r.cut && z.need > (job.need || Infinity) + 0.02) { z.job.need = z.need; this.enqueue(z); for (const f of this.listeners) f(z); return; } // it was asked to last longer while it was being made
      }
      z.settle(); for (const f of this.listeners) f(z); if (this.bytes > this.limit) this.trim();
    }
    layers(id, note) { const d = this.D.defs[id]; return d.kit ? (d.kit[note] && d.kit[note].vel) || [1] : d.vel; }
    /* which stored zone a pitch belongs to */
    root(id, midi) { const d = this.D.defs[id]; const k = Math.round((clamp(midi, d.lo, d.hi) - d.lo) / d.step); return Math.min(d.lo + k * d.step, d.hi); }
    /* every round robin of the layer a velocity needs, long enough for `secs` (release included) */
    zoneJobs(id, note, vel, secs) {
      const d = this.D.defs[id]; if (!d) return [];
      const root = d.kit ? note : this.root(id, note); if (d.kit && !d.kit[root]) return [];
      const V = this.layers(id, root); let vi = 0; for (let i = 1; i < V.length; i++) if (vel > (V[i - 1] + V[i]) / 2) vi = i;
      const Q = this.alone ? 1 : d.kit ? d.kit[root].rr || 1 : d.rr, lim = d.kit || !secs ? Infinity : this.D.limit(id, Math.ceil(secs * 4) / 4), out = [];
      for (let rr = 0; rr < Q; rr++) { const j = { key: `${id}|${root}|${vi}|${rr}`, kind: 'zone', id, note: root, vi, rr }; if (lim < Infinity) j.need = lim; out.push(j); }
      return out;
    }
    /* nearest rendered zone for a note: never blocks, never throws. null when nothing close enough is there yet */
    find(id, note, vel, turn) {
      const d = this.D.defs[id], byNote = this.index[id]; if (!d || !byNote) return null;
      let root = d.kit ? note : this.root(id, note), l = byNote[root];
      if (!l) { if (d.kit) return null; let best = 7.5; for (const k in byNote) { const e = Math.abs(k - note); if (e < best) { best = e; root = +k; l = byNote[k]; } } if (!l) return null; }
      let e = 9, v = 0; for (const z of l) { const x = Math.abs(z.vel - vel); if (x < e - 1e-6) { e = x; v = z.vel; } }
      const c = l.filter((z) => z.vel === v); const z = c[turn % c.length]; z.used = this.clock; return { z, root, d };
    }

    /* ---- unpacking. until: context time at which the last voice using it is over */
    open(z, until = 0) {
      if (!z.buffer && z.pack) {
        const p = z.pack, up = p.sr < (Bank.floor || 0) ? 2 : 1; let b;
        try { b = new AudioBuffer({ length: p.n * up, numberOfChannels: p.ch.length, sampleRate: p.sr * up }); } catch (e) { if (up === 2) throw e; Bank.floor = 22050; return this.open(z, until); } // an old browser that wants at least 22050
        for (let c = 0; c < p.ch.length; c++) { const q = p.ch[c], f = b.getChannelData(c), k = p.k; if (up === 1) for (let i = 0; i < p.n; i++) f[i] = q[i] * k; else for (let i = 0; i < p.n; i++) { f[2 * i] = q[i] * k; f[2 * i + 1] = (q[i] + (i + 1 < p.n ? q[i + 1] : 0)) * k * 0.5; } }
        z.buffer = b; z.hotSize = b.length * 4 * p.ch.length; this.hotBytes += z.hotSize; this.hot.add(z);
      }
      if (until > z.until) z.until = until; z.touch = ++this.turn; return z.buffer;
    }
    chill(z) { if (this.hot.delete(z)) { this.hotBytes -= z.hotSize; z.buffer = null; z.hotSize = 0; } }
    /* let go of unpacked buffers nobody is playing, longest unused first */
    cool(now) { if (this.hotBytes <= this.warm) return; const l = [...this.hot].filter((z) => z.until < now - 0.1).sort((a, b) => a.touch - b.touch); for (const z of l) { if (this.hotBytes <= this.warm * 0.85) break; this.chill(z); } }
    /* forget the instruments of songs nobody has played for a while. `used` is the number of the last song that needed it */
    trim(limit = this.limit) {
      if (this.bytes <= limit) return; const l = [...this.zones.values()].filter((z) => z.pack && !z.keep && z.used < this.clock - 1).sort((a, b) => a.used - b.used); // this song and the one fading out are safe
      for (const z of l) { if (this.bytes <= limit * 0.85) break; this.drop(z); }
    }
    drop(z) { this.chill(z); this.zones.delete(z.key); this.bytes -= z.size; z.size = 0; if (z.job.kind === 'zone' && z.pack) { const by = this.index[z.job.id], a = by[z.job.note], i = a.indexOf(z); if (i >= 0) a.splice(i, 1); if (!a.length) delete by[z.job.note]; } }
    /* what a song change leaves behind in the queue can wait */
    relax() { for (const j of this.queue) if (j.z.prio > 0.5 && j.z.used < this.clock && j.kind === 'zone') { j.z.prio = 0.5; this.dirty = true; } }
    /* seconds of rendering a zone takes on this device, as far as we know */
    cost(job) { return (this.avg[job.id] || this.mean) / 1000; }
    /* unpack a list in small slices */
    async openAll(zs, until = 0) { let t = clock(); for (const z of zs) { if (z.buffer || !z.pack) { z.touch = ++this.turn; continue; } this.open(z, until); if (clock() - t > SLICE) { await nap(); t = clock(); } } }
  }

  /* DynamicsCompressor adds make-up gain by itself. This is the formula from the Web Audio
     specification, so that it can be taken back out. */
  function makeup(thr, knee, ratio) {
    const lin = dB, tl = lin(thr), kn = (x, k) => (x < tl ? x : tl + (1 - Math.exp(-k * (x - tl))) / k);
    const slope = (x, k) => { if (x < tl) return 1; const x2 = x * 1.001; return (20 * Math.log10(kn(x2, k) / kn(x, k))) / (20 * Math.log10(x2 / x)); };
    let lo = 0.1, hi = 10000, k = 5; const ke = lin(thr + knee); for (let i = 0; i < 15; i++) { if (slope(ke, k) < 1 / ratio) hi = k; else lo = k; k = Math.sqrt(lo * hi); }
    const y = 1 < ke ? kn(1, k) : dB(20 * Math.log10(kn(ke, k)) + (0 - (thr + knee)) / ratio); return Math.pow(1 / y, 0.6);
  }
  function shaper(ctx, fn, range, over) { const n = 4097, c = new Float32Array(n); for (let i = 0; i < n; i++) c[i] = fn(((i / (n - 1)) * 2 - 1) * range); const w = ctx.createWaveShaper(); w.curve = c; w.oversample = over; const pre = ctx.createGain(); pre.gain.value = 1 / range; pre.connect(w); return { in: pre, out: w }; }

  /* does this one have the tune? A song names its singers; with them goes whoever plays written notes up there. Chords and basses are written as steps */
  const tuneful = (C, n) => {
    const l = (C.tuneful = C.tuneful || {}); if (l[n] != null) return l[n]; let a = 0, b = 0; // thirty notes are enough to know somebody
    look: for (const B of C.bars) for (const v of B.parts[n] || []) for (const e of v.ev) { if (e.n) { if (e.n[0] > 59 && /^[A-G]/.test(e.tok)) a++; else b++; } if (a + b > 30) break look; } return (l[n] = a > b * 2);
  };

  /* ------------------------------------------------------------------ graph */
  const TIERS = [{ music: 48, sfx: 44, ir: 9 }, { music: 30, sfx: 24, ir: 1.2 }, { music: 18, sfx: 16, ir: 0.5 }]; // voices, seconds of reverb
  class Graph {
    constructor(ctx, bank, tier = 0) {
      this.ctx = ctx; this.bank = bank; this.spaces = {}; this.rooms = {}; this.tier = tier; this.voices = []; this.stolen = 0; this.robbed = { music: 0, sfx: 0 }; this.refused = 0; /* stolen: tails cut short, the quietest first. refused: notes that never sounded */
      const g = (v = 1) => { const n = ctx.createGain(); n.gain.value = v; return n; };
      const comp = (thr, knee, ratio, att, rel) => { const c = ctx.createDynamicsCompressor(); c.threshold.value = thr; c.knee.value = knee; c.ratio.value = ratio; c.attack.value = att; c.release.value = rel; const o = g(1 / makeup(thr, knee, ratio)); c.connect(o); return { in: c, out: o, node: c }; };
      this.gain = g;
      /* out */
      this.out = g(1); this.out.connect(ctx.destination);
      const knee = 0.58, top = 0.1; // linear to -4.7 dB, never above -3.3
      this.clip = shaper(ctx, (x) => { const a = Math.abs(x); return a <= knee ? x : Math.sign(x) * (knee + top * Math.tanh((a - knee) / top)); }, 4, '2x');
      this.clip.out.connect(this.out);
      this.limit = comp(-5, 4, 20, 0.002, 0.11); this.limit.out.connect(this.clip.in);
      this.master = g(1); this.master.connect(this.limit.in);
      /* music */
      this.musicVol = g(1); this.musicVol.connect(this.master);
      const tape = shaper(ctx, (x) => Math.tanh(x * 0.9 + 0.03) / 0.9 - Math.tanh(0.03) / 0.9, 3, 'none'); // so gentle that oversampling it changes nothing above -80 dB
      const warm = ctx.createBiquadFilter(); warm.type = 'lowshelf'; warm.frequency.value = 95; warm.gain.value = 1;
      const air = ctx.createBiquadFilter(); air.type = 'highshelf'; air.frequency.value = 9000; air.gain.value = 1.5;
      const rumble = ctx.createBiquadFilter(); rumble.type = 'highpass'; rumble.frequency.value = 26; rumble.Q.value = 0.6;
      this.glue = comp(-17, 12, 2.2, 0.022, 0.2); this.floor = rumble; this.glue.out.connect(rumble); rumble.connect(warm); warm.connect(tape.in); tape.out.connect(air); air.connect(this.musicVol);
      this.duckGain = g(1); this.musicIn = this.duckGain; this.stingIn = g(1); this.aside = ctx.createBiquadFilter(); this.aside.type = 'peaking'; this.aside.frequency.value = 2600; this.aside.Q.value = 0.5; this.aside.gain.value = 0;
      this.holeGain = g(1); this.breath = ctx.createBiquadFilter(); this.breath.type = 'lowpass'; this.breath.frequency.value = ctx.sampleRate / 2; this.breath.Q.value = 0.4; this.breathGain = g(1); this.duckGain.connect(this.breath); this.breath.connect(this.breathGain); this.breathGain.connect(this.aside); this.stingIn.connect(this.aside); this.aside.connect(this.holeGain); this.holeGain.connect(this.glue.in); this.frontIn = g(1); this.frontIn.connect(this.glue.in);
      this.tap = ctx.createAnalyser(); this.tap.fftSize = 1024; this.tap.smoothingTimeConstant = 0.5; air.connect(this.tap);
      /* sfx */
      this.sfxVol = g(1); this.sfxVol.connect(this.master);
      this.sfxComp = comp(-15, 10, 3.2, 0.004, 0.14); this.sfxComp.out.connect(this.sfxVol);
      this.sfxIn = g(1); this.gate = g(1); this.sfxIn.connect(this.gate); this.gate.connect(this.sfxComp.in); this.blowIn = g(1); this.blowIn.connect(this.sfxVol); this.airIn = g(1); this.airIn.connect(this.sfxVol); this.sfxSend = g(1); this.setRoom('class');
    }
    /* A convolver per ear. One stereo convolver would do, but handing it a long impulse response stops the main thread
       for longer than a frame, and two halves can be handed over one after the other. */
    verb(kind, out, most) {
      const { ctx } = this, inp = this.gain(1), sp = ctx.createChannelSplitter(2), me = ctx.createChannelMerger(2), cs = [0, 1].map((c) => { const v = ctx.createConvolver(); v.normalize = false; sp.connect(v, c); v.connect(me, 0, c); return v; });
      inp.channelCount = 2; inp.channelCountMode = 'explicit'; inp.connect(sp); me.connect(out); const v = { in: inp, end: me, cs, kind, most }; v.ready = this.fill(v); return v;
    }
    fill(v) {
      const most = Math.min(v.most, TIERS[this.tier].ir, this.bank.alone ? 0.6 : 9), sr = this.ctx.sampleRate, z = this.bank.want({ key: `ir|${v.kind}|${sr}|${most}`, kind: 'ir', id: v.kind, sr, max: most }, 5.85); z.keep = true; // after the first few seconds of the song: better dry than late
     
      const put = async () => { if (z.ears) for (let c = 0; c < 2; c++) { v.cs[c].buffer = z.ears[c]; if (!this.offline) await nap(); } };
      return z.ears ? put() : z.promise.then(put);
    }
    /* input of the named reverb; its impulse response arrives when it is ready */
    space(kind) {
      if (!this.spaces[kind]) { const out = this.gain(1); out.connect(this.duckGain); this.spaces[kind] = Object.assign(this.verb(kind, out, 9), { out }); }
      return this.spaces[kind].in;
    }
    /* the room that sound effects ring in follows the scene */
    setRoom(kind) {
      if (this.roomKind === kind) return; const old = this.rooms[this.roomKind]; this.roomKind = kind;
      const r = this.rooms[kind] || (this.rooms[kind] = this.verb(kind, this.sfxIn, 1.8)); if (old) this.sfxSend.disconnect(old.in); this.sfxSend.connect(r.in);
    }
    /* reverbs no song is using any more */
    sweep(using) { for (const k in this.spaces) if (!using.includes(k)) { const s = this.spaces[k]; s.out.disconnect(); s.in.disconnect(); delete this.spaces[k]; } }
    setTier(t) { this.tier = t; for (const k in this.spaces) this.fill(this.spaces[k]); for (const k in this.rooms) this.fill(this.rooms[k]); }

    /* ---- voices. Asks for a place at time t for something `level` loud; when the house is full the quietest voice leaves,
       and if that would be the newcomer it is told so. v: {t, end, off, level, sus, g, s, kind} */
    admit(kind, level, t) {
      const now = this.ctx.currentTime, L = this.voices; if (L.length > 24 && L[0].end < now) this.voices = L.filter((v) => v.end >= now);
      let n = 0, low = null, ll = level; for (const v of this.voices) if (v.kind === kind && v.t <= t + 0.002 && v.end > t) { n++; const l = v.level * (v.sus && t < v.off ? 1 : v.sus ? Math.exp(-(t - v.off) * 9) : Math.exp(-(t - v.t) * 3.5 / Math.max(0.12, v.end - v.t))); if (l < ll) { ll = l; low = v; } }
      if (n < TIERS[this.tier][kind]) return true; this.stolen++; this.robbed[kind]++; if (!low) { this.refused++; return false; }
      const p = low.g.gain; if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); p.setTargetAtTime(0, t, 0.006); try { low.s.stop(t + 0.04); } catch (e) { /* over already */ } low.end = t; return true;
    }
    /* go to v at time t, and home again from `back` on */
    dip(p, v, t, down, back, up, home = 1) { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); p.setTargetAtTime(v, t, down); p.setTargetAtTime(home, Math.max(t + down * 2, back), up); }
    duck(amount, secs, at) { const t = at == null ? this.ctx.currentTime : at; this.dip(this.duckGain.gain, 1 - clamp(amount, 0, 0.95), t, 0.018, t + Math.max(0.06, secs * 0.45), Math.max(0.05, secs * 0.28)); }
    /* the band makes room where a pencil lives. dB, seconds */
    step(dB, secs, t) { this.dip(this.aside.gain, dB, t, 0.004, t + secs, 0.06, 0); }
    /* the band falls to v and is back at `back`: at once (up 0.01) or gently */
    hole(v, t, back, up = 0.012, push = 1, down = 0.01) { const p = this.holeGain.gain; this.dip(p, v, t, down, back, up, push); if (push !== 1) p.setTargetAtTime(1, Math.max(t + 0.02, back) + 0.3, 0.2); } // push: a little too loud for the first beat
    /* the music holds its breath for `secs`. Whoever wants more of it asks again in time; 0 lets go at once. It goes away quickly and comes back on a beat */
    dread(t, secs) {
      const was = this.held, deck = this.deckNow && this.deckNow(); if (secs > 0) this.heldTill = Math.max(this.heldTill || 0, t + secs); else this.heldTill = 0; const on = this.heldTill > t; if (on === !!was) return; this.held = on;
      const back = on || !deck ? t : deck.grid(t + 0.02, 0.5); this.door(t, back, on ? 0.09 : 0.02); if (deck) deck.breathe(on, back);
    }
    /* the door between us and the band. The breath shuts it, and every turn you hold pushes it to: with the second the light goes, with the third the floor */
    door(t, back, tc) {
      const n = this.turns || 0, on = this.held, f = this.breath.frequency, v = this.breathGain.gain, l = this.floor.frequency; for (const p of [f, v, l]) if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t);
      f.setTargetAtTime(on ? 620 : n > 2 ? 950 : n > 1 ? 1500 : this.ctx.sampleRate / 2, back, tc); v.setTargetAtTime(on ? 0.55 : [1, 0.9, 0.8, 0.65][Math.min(3, n)], back, tc); l.setTargetAtTime(on ? 185 : n > 2 ? 240 : 26, back, tc);
    }
    /* ---- who is in the band just now. off: from when on the drums and the tune may play again; lines: how many are lit, turns: how long you have held. Whoever has nothing to say sits there and listens, on a
       knob of his own: `hold` in the tracks belongs to the breath and to guests. The clock has the drummer's chair (clock_tic, clock_tac) */
    seats(D) {
      if (D.seats) return D.seats; const l = { tune: [], drums: [] };
      for (const k in D.tracks) { const T = D.tracks[k], who = T.tr.kit ? l.drums : T.sings || tuneful(D.C, k) ? l.tune : null; if (!who) continue; const q = this.gain(1), n = T.hold || T.iv; n.disconnect(); n.connect(q); q.connect(D.song.pump && T.tr.pump ? D.pumpBus : D.sum); q.connect(T.rev); if (T.dly) q.connect(T.dly); who.push(q.gain); }
      return (D.seats = l);
    }
    sit(t) {
      const D = this.deckNow && this.deckNow(); if (!D) return; const l = this.seats(D), off = this.off || {}, bar = D.at(t) ? D.at(t).beats : 4;
      for (const who of ['tune', 'drums']) {
        const to = this.turns ? 0 : this.lines && who === 'tune' ? 0.4 : 1, away = off[who] > t, back = away ? off[who] : to < 1 ? t : D.grid(t + 0.03, bar);
        for (const p of l[who]) { if (p.cancelAndHoldAtTime) p.cancelAndHoldAtTime(t); else p.cancelScheduledValues(t); if (away) p.setTargetAtTime(0, t, 0.05); p.setTargetAtTime(to, away || to === 1 ? back - 0.02 : back, to === 1 ? 0.006 : 0.09); }
      }
    }
    /* nothing at all for a moment */
    still(t, secs) { this.dip(this.gate.gain, 0.04, t, 0.007, t + secs, 0.004); this.hole(0.015, t, t + secs + 0.5, 0.1); }
  }

  /* ------------------------------------------------------------------ state and API */
  const S = { ctx: null, graph: null, bank: null, deck: null, old: [], vol: { master: 0.9, music: 0.8, sfx: 0.9 }, muted: false, intensity: 0.5, want: null, songId: null, token: 0, asked: 0, tier: 0, resets: 0, plays: {}, day: {} };
  let readyDone; A.ready = new Promise((r) => { readyDone = r; });
  A._ = { S, Bank, Graph, Parts, clamp, dB, warnOnce, nap, SLICE };

  const applyVolume = () => {
    session(); if (!S.graph) return; S.graph.hush = S.muted || !S.vol.master || !S.vol.music; const t = S.ctx.currentTime, g = S.graph, sq = (x) => x * x; // squared: feels linear on a slider
    g.out.gain.setTargetAtTime(S.muted ? 0 : sq(S.vol.master) / 0.81, t, 0.03); g.musicVol.gain.setTargetAtTime(sq(S.vol.music) / 0.64, t, 0.05); g.sfxVol.gain.setTargetAtTime(sq(S.vol.sfx) / 0.81, t, 0.03);
    if (S.unlocked) { if (quiet()) park(); else unpark(); }
  };
  A.setVolume = (v) => { for (const k of ['master', 'music', 'sfx']) if (v && v[k] != null && isFinite(v[k])) S.vol[k] = clamp(+v[k]); applyVolume(); };
  A.silent = silent;
  A.mute = (b) => { S.muted = !!b; applyVolume(); };
  A.volume = () => Object.assign({ muted: S.muted }, S.vol);

  /* Everything that needs no speakers: the bank, the common effects and the title song. Runs by itself once the page has loaded */
  A.warm = () => {
    if (S.bank || S.dead) return; try { S.bank = new Bank(); S.first = nap().then(() => Parts.sfxInit && Parts.sfxInit(S)); nap(20).then(() => { if (BT.Songs.title && !S.want) Parts.loadSong(S.bank, BT.Songs.title, 'title', 5, 0.35); }); } catch (e) { S.dead = true; warnOnce('bank', 'audio could not start: ' + e); }
  };
  const open = (hint) => { // a context and the graph in it
    const AC = window.AudioContext || window.webkitAudioContext; S.ctx = new AC({ latencyHint: hint || 'interactive' }); S.graph = new Graph(S.ctx, S.bank, S.tier); S.graph.out.gain.value = 0; S.graph.deckNow = () => (S.deck && !S.deck.dead ? S.deck : null); applyVolume(); S.ctx.onstatechange = wake;
  };
  A.init = () => {
    if (S.ctx || S.dead) return A.ready;
    if (typeof window === 'undefined' || !(window.AudioContext || window.webkitAudioContext)) { S.dead = true; warnOnce('noctx', 'no Web Audio here, staying quiet'); readyDone(); return A.ready; }
    try { session(); A.warm(); open(); setInterval(tick, 60); live(); Promise.all([S.first, S.graph.rooms.class.ready]).then(readyDone, readyDone); } catch (e) { S.dead = true; S.ctx = S.graph = null; warnOnce('ctx', 'audio could not start: ' + e); readyDone(); }
    return A.ready;
  };

  /* ------------------------------------------------------------------ keeping the sound alive
     iOS: a context only starts from inside touchend, click, pointerup or keydown, and stays 'suspended' otherwise. A phone call,
     Siri, an alarm or another app turns it 'interrupted'; it may or may not come back by itself. Now and then it claims to be running
     while its clock stands still. The switch on the side mutes Web Audio unless the page says it is a player.
     So: ask again on every sign of life, look at the clock and not at the word, and as a last resort build a new context
     and go on in the same bar. That is cheap, because the instruments do not belong to the context. */
  function session() { // 'playback' is heard with the switch on silent. With our music off, leave the player's own music alone
    try { const n = navigator.audioSession; if (!n) return; const t = S.muted || S.vol.master === 0 || S.vol.music === 0 ? 'ambient' : 'playback'; if (n.type !== t) n.type = t; } catch (e) { /* not on this phone */ }
  }
  const going = () => S.ctx && S.ctx.state === 'running' && !S.stuck;
  /* touch: we are inside a gesture, the only moment some browsers listen */
  function wake(touch) {
    if (!S.ctx || !S.unlocked || S.parked) return; touch = touch === true; if (going()) { S.tries = 0; return; } if (!touch && clock() - (S.nudged || 0) < 400) return; S.nudged = clock();
    if (touch) { S.tries = (S.tries || 0) + 1; if (S.ctx.state === 'closed' || S.stuck > 1 || (S.tries > 2 && clock() - S.firstTry > 800 * (1 + S.resets))) return rebuild(); if (S.tries === 1) S.firstTry = clock(); }
    try { if (S.stuck && S.ctx.state === 'running') { S.ctx.suspend(); } const p = S.ctx.resume(); if (p && p.catch) p.catch(() => {}); if (touch) { const s = S.ctx.createBufferSource(); s.buffer = S.ctx.createBuffer(1, 64, 44100); s.connect(S.ctx.destination); s.start(0); } } catch (e) { /* the next touch tries again */ }
  }
  function rebuild() {
    const old = S.ctx, d = S.deck, at = d && !d.dead ? { from: d.playing(), C: d.C } : null; S.resets++; S.tries = 0; S.stuck = 0; S.seen = null;
    try { old.onstatechange = null; for (const x of S.old.concat(d || [])) x.forget(); S.old = []; S.deck = S.echo = null; const c = old.close && old.state !== 'closed' && old.close(); if (c && c.catch) c.catch(() => {}); } catch (e) { /* it was broken anyway */ }
    for (const z of S.bank.zones.values()) z.until = 0;
    try { open(S.tier ? 'balanced' : 'interactive'); S.ctx.resume().catch(() => {}); } catch (e) { S.dead = true; S.ctx = null; return; }
    if (at) play(at.C, 0.02, 0.06, at.from);
  }
  function park() { // a hidden page plays nothing: a phone in a pocket should be quiet, and the clock stops with the music
    if (!S.ctx || S.parked || !S.unlocked) return; S.parked = true; const c = S.ctx; try { S.graph.out.gain.cancelScheduledValues(c.currentTime); S.graph.out.gain.setTargetAtTime(0, c.currentTime, 0.02); } catch (e) { /* no matter */ }
    setTimeout(() => { if (S.parked && c === S.ctx && c.state === 'running') { const p = c.suspend(); if (p && p.catch) p.catch(() => {}); } }, 90);
    setTimeout(() => { if (S.parked) for (const z of [...S.bank.hot]) S.bank.chill(z); }, 4000); // the smaller a page in the background, the longer it lives
  }
  function unpark() { if (!S.parked) return; S.parked = false; S.seen = null; S.stuck = 0; S.tries = 0; applyVolume(); wake(); later(); }
  /* the song that would have been playing all this time */
  function later() { const l = S.later; if (!l || silent()) return; S.later = null; A.music(...l); }
  function live() {
    if (typeof document === 'undefined') return; const seen = () => (quiet() ? park() : unpark());
    document.addEventListener('visibilitychange', seen); window.addEventListener('pagehide', park); window.addEventListener('pageshow', seen); window.addEventListener('focus', () => wake());
    for (const e of ['touchend', 'pointerup', 'click', 'keydown']) window.addEventListener(e, () => { if (S.unlocked) { if (S.parked && !quiet()) unpark(); wake(true); } }, { passive: true, capture: true });
  }
  A.unlock = () => {
    if (!S.ctx && silent()) return Promise.resolve(false); A.init(); if (!S.ctx) return Promise.resolve(false); const first = !S.unlocked; S.unlocked = true; if (first) S.opened = clock(); if (silent()) park(); wake(true); later();
    return new Promise((ok) => { const t = clock(), look = () => (S.ctx && S.ctx.state === 'running' ? ok(true) : clock() - t > 1500 ? ok(false) : setTimeout(look, 25)); look(); });
  };
  /* sound asked for in the same breath as the first touch is played as soon as the speakers open */
  A._.audible = () => going() || (S.ctx && S.unlocked && !S.parked && clock() - S.opened < 900);
  /* would an effect be heard just now? For whoever has something to say only once (Cine.title) */
  A.heard = (ids) => !!(S.unlocked && A._.audible() && !silent() && S.vol.sfx && S.bank && (!ids || Parts.sfxHere(S, ids)));

  /* Every 60 ms: write the next notes, unpack what they need, tidy up, and compare the audio clock with the wall */
  function tick() {
    const c = S.ctx; if (!c || !S.unlocked || S.parked) return; const now = c.currentTime; if (S.graph.held && now > S.graph.heldTill) S.graph.dread(now, 0);
    if (S.deck) S.deck.tick(now, 1.3); for (const d of S.old) if (!d.dead) d.tick(now, 0.3); if (S.old.length) { S.old = S.old.filter((d) => !d.dead); if (!S.old.length) S.graph.sweep(S.deck ? [S.deck.C.space] : []); }
    if ((S.beats = (S.beats || 0) + 1) % 8) return; if (S.airs && going()) Parts.airTick(S, now); S.bank.cool(now); if (going()) S.ran = true; else if (S.ran && c.state !== 'running') wake(); // an interruption may end without telling anybody
    const w = clock() / 1000, q = S.seen; if (!q || c.state !== 'running') { S.seen = c.state === 'running' ? { w, now } : null; return; }
    if (w - q.w > 1.4 && now === q.now) { S.stuck = (S.stuck || 0) + 1; S.seen = { w, now }; wake(); return; } // running, it says
    if (now > q.now && S.stuck) S.stuck = 0;
    if (w - q.w < 2.4) return; const pace = (now - q.now) / (w - q.w); S.pace = pace; S.seen = { w, now }; S.slow = pace < 0.955 && w - q.w < 6 ? (S.slow || 0) + 1 : 0;
    if (S.slow >= 3 && S.tier < 2) { S.slow = 0; S.tier++; S.graph.setTier(S.tier); warnOnce('tier' + S.tier, 'this device is short of breath, fewer voices from here on'); }
  }

  /* ---- which song belongs where. A.music takes the name of a place or of a song, and what the caller knows: {period: 1.., boss: 'gym', next: ['study', 'class'],
     flavour: 'math', round: 2, row: 3 (how far up the map: which of its `starts`)}. Period, boss and next (where the ways of the map lead) are remembered until somebody says something else.
     The first song of a list that somebody has written plays; if it is playing already it simply goes on. Summer School (period 6 and up) goes round the four periods again */
  const PLACES = {
    title: 'title', bring: 'bring title', kinder: 'kinder reward title', map: 'map hall title', hall: 'hall map title', // hall: the long hallway, on the last day of the four
    class: 'class class2', class2: 'class2 class4 class', class3: 'class3 class class2', class4: 'class4 class2 class', detention: 'detention class4 class',
    study: 'study reward', event: 'event hall map title', stall: 'stall title', reward: 'reward study', death: 'death', victory: 'victory title',
  }, ALSO = { eddie: 'stall', shop: 'stall', desk: 'reward', page: 'class', kindergarten: 'kinder', long: 'hall' };
  const placeOf = (id, o) => { // class and study have a song for every period: class, class2, class3, class4
    o = Object.assign({}, S.day, o); id = ALSO[id] || id; if (id === 'boss') return 'boss_' + (o.boss || 'myth'); const p = o.period | 0; if (id === 'map' && p === 5) return 'hall';
    if ((id === 'class' || id === 'study') && p > 1) { const k = p > 4 ? 1 + (p - 5) % 4 : p; if (k > 1 && (id === 'class' || BT.Songs[id + k])) return id + k; } return id;
  };
  const resolveSong = (place) => { const l = (PLACES[place] || (place.startsWith('boss_') ? place + ' boss_myth' : place)).split(' '), id = l.find((x) => BT.Songs[x]) || null; if (id !== l[0]) warnOnce('song' + place, `no song "${l[0]}"` + (id ? `, using "${id}"` : '')); return id; };
  A.songFor = (id, o) => resolveSong(placeOf(id, o));
  /* where a day usually goes from here, most likely first */
  const NEXT = { title: ['map', 'class', 'kinder'], bring: ['map', 'class'], kinder: ['map', 'class'], class: ['reward', 'map'], detention: ['reward', 'map'], boss: ['reward', 'map'], boss_principal: ['victory', 'death'], reward: ['map', 'class'], map: ['class', 'detention', 'event', 'stall', 'study'], hall: ['stall', 'study', 'boss_principal'], study: ['map', 'class'], event: ['map', 'class'], stall: ['map', 'class'], death: ['title'], victory: ['title'] };
  const kindOf = (place) => (place.startsWith('boss_') && place !== 'boss_principal' ? 'boss' : place.replace(/^(class|study)\d$/, '$1'));
  /* the boss of this map is known from its first step, so his song can be got ready quietly, last of all */
  const ahead = (place, tk) => setTimeout(async () => {
    const day = S.day, kind = kindOf(place), next = [...new Set((kind === 'map' && day.next ? day.next : NEXT[kind] || []).map((n) => placeOf(n)).concat(day.boss && ['class', 'map', 'reward'].includes(kind) ? ['boss_' + day.boss] : []))];
    if (tk === S.token && Parts.sfxFor) for (const n of next.concat(kind === 'class' && !day.boss ? ['boss_'] : [])) Parts.sfxFor(S.bank, n, 0.45);
    for (const n of next) { if (tk !== S.token || S.tier > 1) return; const r = resolveSong(n); S.bank.trim(S.bank.limit * 0.8); if (r && r !== S.songId && S.bank.bytes < S.bank.limit * 0.85) await Parts.loadSong(S.bank, BT.Songs[r], r, 0.2, n.startsWith('boss_') ? 0.45 : 0.2); }
    if (tk === S.token && Parts.sfxRest) Parts.sfxRest(S.bank);
  }, 1800);
  A.preload = (id, o) => { if (silent()) return Promise.resolve(); A.init(); if (!S.ctx) return Promise.resolve(); id = placeOf(id, o); if (Parts.sfxFor) Parts.sfxFor(S.bank, id); id = resolveSong(id); return id ? Parts.loadSong(S.bank, BT.Songs[id], id, 1.5, 0.45) : Promise.resolve(); };
  /* the same song in somebody else's hands: one instrument changed, or whatever a function makes of it. Whose classroom is it? {flavour: 'history'} */
  const flavoured = (id, f) => { const s = BT.Songs[id], k = s && s.flavour, x = k && f && k[f]; if (!x || f === 'track') return s; const c = (k._ = k._ || {}); if (typeof x === 'function') return c[f] || (c[f] = x(s)); return c[f] || (c[f] = Object.assign({}, s, { tracks: Object.assign({}, s.tracks, { [k.track]: Object.assign({}, s.tracks[k.track], typeof x === 'string' ? { inst: x } : x) }) })); };
  function play(song, fade, wait, from) {
    const t = S.ctx.currentTime; if (S.deck) { S.deck.fadeOut(t, fade); S.old.push(S.deck); }
    S.graph.off = S.graph.over = null; if (S.graph.go) { S.graph.go = null; S.graph.dip(S.graph.holeGain.gain, 1, t, 0.05, t + 0.2, 0.05); } // another song: whatever was going on is over
    S.deck = new Parts.Deck(S.graph, song, { intensity: S.intensity, at: t + wait, fadeIn: S.old.length ? fade * 0.6 : 0.02, from }); S.graph.sit(t); if (S.guest && Parts.hum) Parts.hum(S, S.guest, t + wait); S.graph.setRoom(song.space === 'plate' ? 'class' : song.space);
  }
  A.music = (id, o = {}) => {
    if (id != null && silent()) { S.later = [id, o]; return Promise.resolve(); } S.later = null; A.init(); if (!S.ctx) return Promise.resolve(); if (id == null) return A.stopMusic(o.fade);
    for (const k of ['period', 'boss', 'next']) if (o[k] !== undefined) S.day[k] = o[k]; const place = placeOf(id, o), real = resolveSong(place), guest = upstairs(place); S.place = kindOf(place); if (o.intensity != null) A.intensity(o.intensity); if (Parts.air) Parts.air(S, kindOf(place));
    if (real && real === S.want && !o.restart) { if (guest) A.hum(guest.id, guest); return S.loading || Promise.resolve(); } const fade = o.fade == null ? 1.2 : o.fade, tk = ++S.token; S.want = real; S.guest = guest; if (!real) return A.stopMusic(fade);
    S.asked = S.intensity; S.bank.clock++; if (Parts.sfxFor) Parts.sfxFor(S.bank, place, 1.7, S.place === 'detention' ? o.flavour : null);
    /* a round, or a row of the map, says itself where it begins */
    const begin = (C) => { const R = o.round > 1 && C.rounds[Math.min(o.round, C.rounds.length) - 1], n = C.starts.length; return R ? R.loop : o.row != null && n ? C.starts[Math.max(0, Math.min(n - 1, o.row | 0))] : null; };
    const p = Parts.loadSong(S.bank, flavoured(real, o.flavour), real, 5, S.intensity, { begin, patience: S.deck && !S.deck.dead ? 3.5 : 1.3 }); S.bank.relax();
    return (S.loading = p.then(async (song) => {
      if (tk !== S.token) return; S.graph.space(song.space); await S.bank.openAll(song.first || []); await nap(); if (tk !== S.token || !S.ctx) return;
      S.songId = real; const wait = S.deck && !S.deck.dead ? Math.min(0.5, fade * 0.35) : 0.09; const k = (S.plays[real] = (S.plays[real] || 0) + 1) - 1, said = begin(song), from = said != null ? said : k && song.starts.length && song.whole() ? song.starts[k % song.starts.length] : 0; /* not the same first bar every time, once everything it needs is there */ play(song, fade, wait, from); await nap(); if (tk === S.token) { tick(); const home = place === 'title'; S.bank.warm = home ? 14e6 : 18e6; S.bank.trim(home ? 24e6 : undefined); if (Parts.sfxTune) Parts.sfxTune(S, place); ahead(place, tk); }
    }));
  };
  /* the first time the map of a period lies on the desk, whoever waits at the top of it hums his tune next door. Once, after the map has had a few bars for itself */
  const upstairs = (place) => { const { boss, period } = S.day, key = boss + '/' + period; if (!boss || (place !== 'map' && place !== 'hall') || S.met === key) return null; S.met = key; return { id: boss, after: 4, within: 4 }; };
  A.stopMusic = (fade = 1.2, keep = null) => { S.want = keep; S.songId = null; S.guest = null; S.token++; if (S.deck) { S.deck.fadeOut(S.ctx.currentTime, fade); S.old.push(S.deck); S.last = S.deck.C; S.deck = null; } return Promise.resolve(); };
  A.now = () => S.songId;
  A.intensity = (x) => { if (x == null) return S.intensity; S.intensity = clamp(+x || 0); if (S.deck) S.deck.setIntensity(S.intensity);
    if (S.songId && S.bank.queue.length && S.intensity > S.asked + 0.15) { S.asked = S.intensity; Parts.loadSong(S.bank, S.deck.song, S.deck.C.id, 4.9, S.asked); } // parts that were going to come later are coming now
    return S.intensity; };
  /* the breath without the heart. A.sfx('lethal') once a second does both and lets go by itself; false lets go now. True lasts three seconds, so that nobody can forget it */
  A.dread = (on) => { const g = S.graph; if (!g || !S.ctx) return; g.dread(S.ctx.currentTime, on ? 3 : 0); if (!on && g.heart) { g.heart.t = -99; if (Parts.calm) Parts.calm(S, S.ctx.currentTime); } };
  /* somebody hums through the wall: a few bars of that boss's own tune in the key, the chords and the tempo of the song that is playing ("through the wall" in
     music.js). {after: seconds, times: how often he comes back, softer; ready: true, only have his instrument made}. null sends him away, and so does another song.
     A.music('map', {boss, period}) does this by itself, once a period */
  A.hum = (id, o = {}) => { const H = id ? Object.assign({ id }, o) : null; if (!o.ready) S.guest = H; if (S.ctx && Parts.hum) Parts.hum(S, H, S.ctx.currentTime); };
  /* so many lines are lit, so much of them a GO would take (0..1), so many turns you have held. Ask as often as you like. The band thins out (Graph.sit, Graph.door), and what is heard instead is Parts.waiting */
  Parts.lit = (S, lines, load, held, t) => {
    const g = S.graph, fresh = lines && S.deck && !S.deck.seats, same = lines === (g.lines || 0) && held === (g.turns || 0); if (same && !fresh && (!lines || t < g.looked)) return; g.looked = t + 0.2;
    if (!same || fresh) { const turns = g.turns || 0; g.lines = lines; g.turns = held; g.sit(t); if (held || turns) g.door(t, held || !S.deck ? t : S.deck.grid(t + 0.02, 0.5), held ? 0.25 : 0.02); } if (Parts.waiting) Parts.waiting(S, lines, load, held, t);
  };
  A.lit = (lines = 0, load = 0, held = 0) => { if (S.graph && S.ctx && going()) Parts.lit(S, lines, load, lines ? held : 0, S.ctx.currentTime); };
  A.duck = (amount = 0.5, secs = 0.6) => { if (S.graph) S.graph.duck(amount, secs); };
  A.stinger = (id) => {
    if (!going()) return; const t = S.ctx.currentTime; let d = S.deck;
    if (!d && S.last) { d = S.echo; if (!d || d.dead) { d = S.echo = new Parts.Deck(S.graph, S.last, { intensity: 0, at: t + 0.03, fadeIn: 0, bare: true }); d.stopAt = t + 14; d.tick(t, 1); S.old.push(d); } } // the music has just stopped, but its key and its beat still hang in the room
    if (d) { if (d === S.deck) Parts.sting(S, d, id, t); else d.sting(id, t); } else if (Parts.looseSting) Parts.looseSting(S, id);
  };

  /* pulse for visuals. energy is the music's loudness 0..1, fast up, slow down */
  let env = 0, envT = 0; const scope = new Float32Array(512);
  A.beat = () => {
    if (!S.deck || !S.ctx || S.parked) { env *= 0.95; return { bpm: 0, phase: 0, bar: 0, beat: 0, energy: env }; }
    const t = S.ctx.currentTime - (S.ctx.outputLatency || S.ctx.baseLatency || 0);
    if (S.ctx.currentTime !== envT) { S.graph.tap.getFloatTimeDomainData(scope); let e = 0; for (let i = 0; i < 512; i++) e += scope[i] * scope[i]; e = clamp(Math.sqrt(e / 512) * 3.4); const dt = Math.min(0.1, Math.abs(S.ctx.currentTime - envT)); envT = S.ctx.currentTime; env = e > env ? env + (e - env) * 0.6 : env + (e - env) * Math.min(1, dt * 7); }
    return Object.assign(S.deck.clock(t), { energy: env });
  };
  /* seconds until a beat, for something that has to be on it: not before `least`, not after `most`, a whole beat if there is one, else a half, else a quarter. It is a moment short, because whoever waits for a frame is always late: the
     sound itself finds the beat (epic_cap). null: there is no beat. every: only every so many-th beat of the bar will do */
  A.toBeat = (least = 0.1, most = 0.3, every = 0) => { const D = S.deck; if (!D || D.dead || !D.line.length || !S.ctx || !going()) return null; const t = S.ctx.currentTime; for (const b of every ? [every] : [1, 0.5, 0.25]) { const w = D.grid(t + least, b) - t; if (w <= most) return Math.max(0, w - 0.02); } return null; };
  /* mb: everything the bank holds. keptMB: packed zones, openMB: AudioBuffers of zones, roomMB: impulse responses */
  A.stats = () => { const b = S.bank; if (!b) return {}; const m = (x) => +(x / 1e6).toFixed(1); return { zones: b.zones.size, pending: b.queue.length, mb: m(b.total), keptMB: m(b.bytes), openMB: m(b.hotBytes), roomMB: m(b.irBytes), renderMs: Math.round(b.ms), workers: b.workers.length, alone: !!b.alone, state: S.ctx ? S.ctx.state : 'none', sr: S.ctx ? S.ctx.sampleRate : 0, late: S.deck ? S.deck.late : 0, missed: S.deck ? S.deck.missed : 0, voices: S.graph && S.ctx ? S.graph.voices.filter((v) => v.end > S.ctx.currentTime && v.t <= S.ctx.currentTime).length : 0, stolen: S.graph ? S.graph.stolen : 0, robbed: S.graph ? Object.assign({ refused: S.graph.refused }, S.graph.robbed) : {}, tier: S.tier, pace: +(S.pace || 1).toFixed(3), resets: S.resets }; };

  /* Render a song or effects to an AudioBuffer, through exactly the graph the game uses.
     {song, flavour, intensity:0..1 | [[bar,value],...], bars, from (bar), solo:[tracks], mute:[tracks], sfx:[[t,id,opts]], stings:[[t,id]], guests:[[t,bossId|null]], holds:[[t,id,seconds,opts,[[t,{vol,pitch}],..]]], dread:[[t,seconds]], lit:[[t,lines,load,held]], seconds, tier} */
  A.renderOffline = async (o) => {
    const sr = o.sr || 44100; if (!S.offBank) S.offBank = new Bank({ limit: 400e6, warm: 900e6, rush: true }); const bank = S.offBank; bank.clock++;
    let song = null, secs = o.seconds || 4;
    if (o.song) { song = await Parts.loadSong(bank, typeof o.song === 'string' ? flavoured(o.song, o.flavour) : o.song, o.song.id || o.song, 1, null); secs = o.seconds || Parts.songSeconds(song, o.from || 0, o.bars || song.bars.length - (o.from || 0)) + 2.5; }
    const ctx = new OfflineAudioContext(2, Math.ceil(secs * sr), sr), graph = new Graph(ctx, bank, o.tier || 0); graph.offline = true; if (song) { graph.space(song.space); if (song.space !== 'plate') graph.setRoom(song.space); }
    const st = { ctx, graph, bank, deck: null, intensity: 0.5, offline: true }; graph.deckNow = () => st.deck; if (o.guests) await Parts.humNeed(st, o.guests.map((x) => x[1]));
    if (o.sfx || o.holds || o.lit) await Promise.all(Parts.sfxNeed(st, (o.sfx || []).concat(o.holds || [], o.lit ? [[0, 'lit']] : []).map((x) => x[1]))); await Promise.all(Object.values(graph.spaces).concat(Object.values(graph.rooms)).map((v) => v.ready)); await nap();
    const lvl = (bar) => { if (!Array.isArray(o.intensity)) return o.intensity == null ? 0.5 : o.intensity; let v = o.intensity[0][1]; for (const [b, x] of o.intensity) if (bar >= b) v = x; return v; };
    if (song) { st.deck = new Parts.Deck(graph, song, { intensity: lvl(0), at: 0.05, fadeIn: 0, from: o.from, all: o.bars == null && !o.phases, solo: o.solo, mute: o.mute, seed: 77 }); }
    const step = 0.5, todo = (o.sfx || []).map((x) => x.slice()), stg = (o.stings || []).slice(), gst = (o.guests || []).slice(), dre = (o.dread || []).slice(), lit = (o.lit || []).slice(); let last = null, glow = null;
    const run = (t) => { if (st.deck) { const v = lvl(st.deck.count); if (v !== last) { st.deck.setIntensity(v); last = v; } st.deck.tick(t, 1.0, o.bars); } while (todo.length && todo[0][0] < t + step) { const x = todo.shift(); Parts.playSfx(st, x[1], x[2] || {}, x[0]); } while (gst.length && gst[0][0] < t + step) { const x = gst.shift(); Parts.hum(st, x[1] ? { id: x[1] } : null, x[0]); } while (lit.length && lit[0][0] < t + step) { const x = lit.shift(); glow = x; Parts.lit(st, x[1], x[2] || 0, x[3] || 0, x[0]); } if (glow && glow[1] && glow[0] < t) Parts.waiting(st, glow[1], glow[2] || 0, glow[3] || 0, t); while (dre.length && dre[0][0] < t + step) { const x = dre.shift(); graph.dread(x[0], x[1]); } if (graph.held && t + step > graph.heldTill) graph.dread(Math.max(t, graph.heldTill), 0); while (stg.length && stg[0][0] < t + step) { const x = stg.shift(), at = st.deck && x[1] === 'phase' && st.deck.grid(x[0] + 0.55, 1); if (at && (graph.hole(0.05, x[0], at), Parts.turn(st, st.deck, x[0], at))) continue; if (st.deck) st.deck.sting(x[1], x[0]); } if (st.deck) st.deck.write(t + 1.0); };
    for (const [t, id, len, opts, steps] of o.holds || []) { const h = Parts.holdSfx(st, id, opts || {}, t); for (const [q, x] of steps || []) h.set(x, t + q); h.stop(0.12, t + len); }
    run(0); for (let t = step; t < secs - 0.01; t += step) ctx.suspend(t).then(() => { run(t); return ctx.resume(); });
    const out = await ctx.startRendering(); out.stolen = graph.stolen; out.refused = graph.refused; return out;
  };

  /* start rendering while the player is still looking at the loading screen. Pages that add these scripts late do without */
  if (typeof document !== 'undefined' && document.readyState !== 'complete') document.addEventListener('DOMContentLoaded', () => setTimeout(() => { if (!silent()) A.warm(); }, 30));
})(typeof window !== 'undefined' ? (window.BT = window.BT || {}) : (globalThis.BT = globalThis.BT || {}));
