/* The way a day goes, as far as the music is concerned: a list of [place, what A.music is told]. Used by day.mjs and clockwork.mjs.
 * Four periods with a map, classes, now and then Detention, something that happens, Eddie or Study Hall, and a boss each; the long hallway; one of the two endings. */
export function route(bosses = ['gym', 'myth', 'art', 'computers'], end = 'victory') {
  const day = [['title', {}], ['kinder', {}]], kid = ['history', 'math', 'music', 'lunch', 'biology', 'drama', 'physics', 'literature', 'chemistry']; let k = 0; const fight = (period) => [['class', { period, flavour: kid[k++ % kid.length] }], ['reward', {}]];
  for (const [i, boss] of bosses.entries()) { const period = i + 1, map = (...next) => ['map', { period, boss, next }]; day.push(map('class', 'class'), ...fight(period), map('class', 'detention'), ...(i % 2 ? [['detention', { flavour: 'brick' }], ['reward', {}]] : fight(period)), map('event', 'eddie'), [i % 2 ? 'event' : 'eddie', {}], map('study', 'class'), [i % 2 ? 'eddie' : 'study', { period }], map('boss'), ['boss', { boss }], ['reward', {}]); }
  day.push(['map', { period: 5, boss: 'principal', next: ['study', 'eddie'] }], ['study', { period: 4 }], ['boss', { boss: 'principal' }], [end, {}], ['title', {}]); return day;
}
export const label = ([place, o]) => place + (o.period > 1 && /class|study/.test(place) ? o.period : o.boss && place === 'boss' ? '_' + o.boss : '');
/* title,class3,boss_gym from the command line */
export const read = (s) => s.split(',').map((x) => { const m = /^(class|study)(\d)$/.exec(x); return m ? [m[1], { period: +m[2] }] : [x, {}]; });
