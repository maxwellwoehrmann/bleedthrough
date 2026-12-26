import re
R='/tmp/claude-0/s/781754106773/scratchpad/wave12/'; P=R+'_w/sound/parts/'; src=open(R+'_w/sound/before/audio/sfx.js').read()
L=src.split('\n')
def at(start, frm=0):
    for i in range(frm,len(L)):
        if L[i].strip().startswith(start): return i
    raise SystemExit('not found: '+start)
def cut(a,b,new=None):  # lines a..b-1
    L[a:b]=(new.rstrip('\n').split('\n') if new else [])
# ---- the player first (from the end)
a=at('/* ------------------------------------------------------------------ GO'); b=at('/* ---- what is lit, and waits.'); cut(a,b,open(P+'player.js').read()+'\n')
a=at('const STAGE = {'); b=at("/* somebody else is hit by something"); cut(a,b,open(P+'stage.js').read())
# ---- the sounds
a=at('/* ================= tic, tac, GO ================='); b=at('/* ================= the other side of the desk ================='); cut(a,b,open(P+'turn.js').read()+open(P+'go.js').read()+'\n')
a=at('/* a whole page comes out of the spiral'); b=at('/* somebody is thrown away. Three hands'); cut(a,b)
a=at('/* in Kindergarten it is wax'); b=at("fx('erase',"); cut(a,b)
a=at("fx('draw_o', { rr: 8"); cut(a,a+2)
s='\n'.join(L)
open(R+'go/src/audio/sfx.js','w').write(s)
# ---- nobody asks for these any more
L=open(R+'go/src/audio/sfx.js').read().split('\n')
a=at('/* the corner of a page, for whoever needs a scrap'); cut(a,a+2)
a=at('/* ================= the stroke ================='); b=at('/* ================= always in there ================='); print('\n'.join(l[:160] for l in L[a:b])); cut(a,b)
open(R+'go/src/audio/sfx.js','w').write('\n'.join(L))
# ---- what is got ready when, and small things in the player
s=open(R+'go/src/audio/sfx.js').read()
def sub(a,b,n=1):
    global s
    if s.count(a)!=n: raise SystemExit(f'{s.count(a)} times: {a[:100]}')
    s=s.replace(a,b)
sub("""  /* the same thing in another place */
  const STAND = { kinder: { draw_x1: 'crayon_x1', draw_x2: 'crayon_x2', draw_o: 'crayon_o', pencil_in: 'crayon_in' } };
""","")
sub("""if (STAND[S.place] && STAND[S.place][id]) id = STAND[S.place][id]; let d""","""let d""")
i=s.index("  const PAGE = ["); j=s.index("\n",i)
s=s[:i]+"""  const PAGE = ['hold', 'knack', 'blocked', 'draw_back', 'red', 'soak', 'heartbeat', 'heart_bite', 'heart_heal', 'go_knack', 'go_reel', 'go_o', 'go_fly', 'go_glass', 'go_tic', 'go_tac', 'go_go', 'bar_break', 'block', 'crowd', 'red_drop', 'page_full', 'erase', 'pop', 'slide', 'candy_gain', 'candy_lose', 'lethal', 'special_warn', 'special_fire', 'shatter', 'bomb', 'bubble', 'pocket_any'];"""+s[j:]
i=s.index("    class: ['page_turn',"); j=s.index("\n",s.index("    boss: ['transform_rumble'"))
s=s[:i]+"""    class: ['paper_slide', 'pencil_squeak'].concat(PAGE),
    boss: ['transform_rumble', 'transform_burst', 'phase_roar', 'page_big', 'go_fall', 'arm_slam', 'go_up', 'win_boss'].concat(PAGE),"""+s[j:]
sub("""kinder: ['crayon_x1', 'crayon_x2', 'crayon_o', 'crayon_in', 'atk_timmy', 'page_turn', 'crumple'].concat(PAGE), death: ['death', 'crumple', 'stamp', 'page_tear', 'paper_land'],""","""kinder: ['atk_timmy', 'paper_slide'].concat(PAGE), death: ['death', 'door_open', 'hit_l', 'hit_xl', 'crumple', 'stamp', 'paper_land'],""")
sub("PLACE.class.concat('phase_roar', 'go_burn', 'go_up')","PLACE.class.concat('phase_roar', 'go_fall', 'arm_slam', 'go_up')")
sub("'door_boss', 'cross_out',","'door_boss',"); sub("reward: ['paper_rip', ","reward: [")
i=s.index("    cross_out(S, o) {"); k=s.rindex("\n",0,i); j=s.index("\n",i); s=s[:k]+s[j:]
sub("title: ['go_fly', 'card_pick', 'stamp', 'page_turn',","title: ['block', 'go_fly', 'card_pick', 'stamp', 'page_turn',")
sub("id === 'card_hover' || id.startsWith('draw_') ? 5.75","id === 'card_hover' || /^(draw|clock)_/.test(id) ? 5.75")
sub("return send(S, z, st, { rate, gain: vol, bus, skip: (len - (x.ends - st)) * rate }); }","return send(S, z, st, { rate, gain: vol, bus, choke, skip: (len - (x.ends - st)) * rate }); }")
sub("for (const c of o) D.gain(c, g * min(1, 1.1 / p) * D.db(d.db)); return { ch: o };","for (const c of o) D.gain(c, g * min(1, 1.1 / p) * D.db(d.db)); if (d.bus === 'blow') o.forEach(lid); return { ch: o };")
sub("    D.renderSfx = (id, rr) => {","""    /* What goes round the compressor has a lid of its own: the limiter at the end needs two thousandths of a second to wake up, and the edge of a cut is over by then */
    const lid = (c) => { const k = 0.36, top = 0.2; for (let i = 0; i < c.length; i++) { const x = abs(c[i]); if (x > k) c[i] = (c[i] < 0 ? -1 : 1) * (k + top * Math.tanh((x - k) / top)); } return c; };
    D.renderSfx = (id, rr) => {""")
sub("  const STAGE = {\n    clock_tic: hands,","  const lean = (S) => (S.place === 'boss' ? 1.3 : 1);\n  const STAGE = {\n    clock_tic: hands,")
sub("fx('deny', { rr: 3, db: -9,","fx('deny', { rr: 3, db: -6.5,")
sub("[623 * f, 0.4, 0.045, 0, t], [1190 * f, 0.18, 0.03, 0, t]","[623 * f, 0.75, 0.045, 0, t], [1190 * f, 0.4, 0.03, 0, t]")
sub("fx('hush', { rr: 4, db: -13, pri: 3, jit: 0, gap: 0, poly: 1, rev: 0, bus: 'blow' }","fx('hush', { rr: 2, db: -13, pri: 3, jit: 0, gap: 0, poly: 1, rev: 0, bus: 'blow', choke: 'breath' }")
open(R+'go/src/audio/sfx.js','w').write(s)
