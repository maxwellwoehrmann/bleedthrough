/* Plays a take from ears.mjs again, offline: the same calls at the same moments, through today's engine. So a change can be judged
 * against the very same minute of play, and it does not matter how busy this computer is.
 *
 *   node tools/audio/replay.mjs /tmp/ears/class.json --out /tmp/ears/class-new            class-new.wav and .json, for hear.py
 *     --src DIR          another src/audio (the version before)      --from 10 --to 25    seconds of the take
 *     --music boss_art   that song from the start instead of the ones in the take          --intensity .9   fixed
 * A script instead of a take works too: {"secs": 8, "log": [[0, "playing", "class"], [2, "sfx", {"id": "hit_l"}], [3, "sting", "win"]]}
 */
import { createRequire } from 'node:module'; import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { remember } from './cache.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../src/audio');
const argv = process.argv.slice(2), opt = {}, pos = []; for (let i = 0; i < argv.length; i++) if (argv[i].startsWith('--')) opt[argv[i].slice(2)] = argv[++i]; else pos.push(argv[i]);
if (!pos.length) { console.log(fs.readFileSync(fileURLToPath(import.meta.url), 'utf8').split('*/')[0]); process.exit(1); }
const SRC = path.resolve(opt.src || ROOT), browser = await chromium.launch(), page = await browser.newPage(); page.on('console', (m) => { if (['warning', 'error'].includes(m.type())) console.log('  ' + m.text()); }); page.on('pageerror', (e) => console.log('  [pageerror] ' + e));
await page.setContent('<title>replay</title>'); for (const f of ['engine.js', 'instruments.js', 'music.js', 'sfx.js', 'voice.js', ...fs.readdirSync(path.join(SRC, 'songs')).filter((s) => s.endsWith('.js')).map((s) => 'songs/' + s)]) if (fs.existsSync(path.join(SRC, f))) await page.addScriptTag({ path: path.join(SRC, f) }); await remember(page, SRC);

for (const file of pos) {
  const take = JSON.parse(fs.readFileSync(file.replace(/(\.json|\.wav)?$/, '.json'))), t0 = +(opt.from || 0), t1 = +(opt.to || take.secs), out = pos.length > 1 || !opt.out ? path.join(opt.out || path.dirname(file), path.basename(file).replace(/\.\w+$/, '') + (opt.out ? '' : '-new')) : opt.out; fs.mkdirSync(path.dirname(out), { recursive: true });
  let log = take.log.filter((e) => ['sfx', 'sting', 'playing', 'music', 'intensity', 'duck', 'hum', 'dread', 'lit', 'rule', 'scene'].includes(e[1]) && e[0] < t1); const before = log.filter((e) => e[0] < t0), last = (k) => before.filter((e) => e[1] === k).pop(); log = log.filter((e) => e[0] >= t0); for (const k of ['playing', 'intensity']) { const e = last(k); if (e) log.unshift([t0, k, e[2]]); }
  if (opt.music) { log = log.filter((e) => e[1] !== 'playing' && e[1] !== 'music'); log.unshift([t0, 'playing', opt.music]); } if (opt.intensity) { log = log.filter((e) => e[1] !== 'intensity'); log.unshift([t0, 'intensity', +opt.intensity]); }
  log = log.map(([t, k, a]) => [+(t - t0 + 0.02).toFixed(4), k, a]);
  const info = await page.evaluate(async ({ log, secs }) => {
    let seed = 7; Math.random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const { Bank, Graph, Parts } = BT.Audio._, sr = 44100, bank = (window.bank = window.bank || new Bank({ limit: 900e6, warm: 2e9, rush: true })); bank.clock++;
    const ctx = new OfflineAudioContext(4, Math.ceil(secs * sr), sr), graph = new Graph(ctx, bank, 0); graph.offline = true;
    const mono = (n) => { const g = ctx.createGain(); g.channelCount = 1; g.channelCountMode = 'explicit'; n.connect(g); return g; }, M = ctx.createChannelMerger(4); mono(graph.musicVol).connect(M, 0, 2); mono(graph.sfxVol).connect(M, 0, 3); M.connect(ctx.destination);
    const songs = {}, st = { ctx, graph, bank, deck: null, old: [], intensity: 0.35, offline: true, vol: { master: 0.9, music: 0.8, sfx: 0.9 } }, ids = [...new Set(log.filter((e) => e[1] === 'sfx').map((e) => e[2].id))].filter((id) => bank.D.fxDefs[id] || Parts.sfxAlias);
    for (const id of new Set(log.filter((e) => e[1] === 'playing' && e[2]).map((e) => e[2]))) if (BT.Songs[id]) { songs[id] = await Parts.loadSong(bank, BT.Songs[id], id, 1, null); graph.space(songs[id].space); await Promise.all(Parts.sfxNeed(Object.assign({}, st, { deck: { C: songs[id], chordAt: () => null } }), ids)); }
    await Promise.all(Parts.sfxNeed(st, ids)); await Promise.all(Object.values(graph.spaces).concat(Object.values(graph.rooms)).map((v) => v.ready)); await new Promise((r) => setTimeout(r));
    const fades = {}, step = 0.1, todo = log.slice(); let hadRoom = 0;
    const act = ([t, k, a]) => {
      if (k === 'music') { if (a[0]) fades[a[0]] = a[1]; else fades.stop = a[1]; }
      else if (k === 'playing') { const fade = a ? (fades[a] == null ? 1.2 : fades[a]) : fades.stop || 1.2, on = st.deck && !st.deck.dead; if (on) { st.deck.fadeOut(t, fade); st.old.push(st.deck); st.last = st.deck.C; } st.deck = null; st.place = a && a.replace(/\d$/, '').replace(/^boss_.*/, 'boss'); if (a && songs[a]) { st.deck = new Parts.Deck(graph, songs[a], { intensity: st.intensity, at: t + (on ? Math.min(0.5, fade * 0.35) : 0.09), fadeIn: on ? fade * 0.6 : 0.02, seed: 77 }); graph.setRoom(songs[a].space === 'plate' ? 'class' : songs[a].space); } }
      else if (k === 'intensity') { st.intensity = a; if (st.deck) st.deck.setIntensity(a); } else if (k === 'duck') graph.duck(a[0], a[1], t); else if (k === 'hum') Parts.hum(st, a ? { id: a } : null, t); else if (k === 'dread') { graph.dread(t, a ? 3 : 0); if (!a && Parts.calm) Parts.calm(st, t); } else if (k === 'lit') Parts.lit(st, a[0], a[1], a[2] || 0, t); else if (k === 'sfx') { const o = Object.assign({}, a); delete o.id; delete o.takes; Parts.playSfx(st, a.id, o, t); }
      else if (k === 'sting') { let d = st.deck; if (!d && st.last) { d = st.echo = !st.echo || st.echo.dead ? new Parts.Deck(graph, st.last, { intensity: 0, at: t + 0.03, fadeIn: 0, bare: true }) : st.echo; d.stopAt = t + 14; d.tick(t, 1); if (!st.old.includes(d)) st.old.push(d); } if (d) { if (Parts.sting) Parts.sting(st, d, a, t); else d.sting(a, t); } }
    };
    graph.deckNow = () => st.deck; const near = log.filter((e) => e[1] === 'hum' && e[2]).map((e) => e[2]); if (near.length) await Parts.humNeed(st, near);
    const run = (t) => { if (graph.held && t + step > graph.heldTill) graph.dread(Math.max(t, graph.heldTill), 0); while (todo.length && todo[0][0] < t + step) act(todo.shift()); for (const d of st.old.concat(st.deck || [])) if (!d.dead) { if (t > d.stopAt) { d.dead = true; continue; } d.tick(t, 1.0); d.write(t + 0.3); } void hadRoom; };
    run(0); for (let t = step; t < secs - 0.01; t += step) ctx.suspend(t).then(() => { run(t); return ctx.resume(); });
    const b = await ctx.startRendering(), n = b.length, d = new Int16Array(n * 4); for (let c = 0; c < 4; c++) { const x = b.getChannelData(c); for (let i = 0; i < n; i++) d[i * 4 + c] = Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))); } window.__pcm = new Uint8Array(d.buffer); return { n, sr, stolen: graph.stolen, robbed: graph.robbed, refused: graph.refused };
  }, { log, secs: t1 - t0 });
  const size = info.n * 8, fd = fs.openSync(out + '.wav', 'w'), h = Buffer.alloc(44); h.write('RIFF', 0); h.writeUInt32LE(36 + size, 4); h.write('WAVEfmt ', 8); h.writeUInt32LE(16, 16); h.writeUInt16LE(1, 20); h.writeUInt16LE(4, 22); h.writeUInt32LE(info.sr, 24); h.writeUInt32LE(info.sr * 8, 28); h.writeUInt16LE(8, 32); h.writeUInt16LE(16, 34); h.write('data', 36); h.writeUInt32LE(size, 40); fs.writeSync(fd, h);
  for (let p = 0; p < size; p += 6e6) { const s = await page.evaluate(([a, b]) => { const u = window.__pcm.subarray(a, b); let r = ''; for (let i = 0; i < u.length; i += 32768) r += String.fromCharCode.apply(null, u.subarray(i, i + 32768)); return btoa(r); }, [p, Math.min(size, p + 6e6)]); fs.writeSync(fd, Buffer.from(s, 'base64')); } fs.closeSync(fd);
  fs.writeFileSync(out + '.json', JSON.stringify({ sr: info.sr, secs: info.n / info.sr, log: log.map(([t, k, a]) => [t, k, k === 'sfx' ? Object.assign({}, a, { takes: 9 }) : a]).concat(info.stolen ? [[t1 - t0 - 0.01, 'stolen', info.stolen]] : []) })); console.log(`${out}.wav  ${(info.n / info.sr).toFixed(1)} s   tails cut short ${info.stolen}${info.robbed ? ` (music ${info.robbed.music}, effects ${info.robbed.sfx}), notes not played ${info.refused}` : ''}`);
}
await browser.close();
