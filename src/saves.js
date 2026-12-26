// Every game somebody has started. One career and one free flight at a time are the ones in use, and lie open in the save as they always have: `career`, and FREE for free flight.
// games: all of them by id, { kind, at, ride?, data? }, where only those put away have data. cur: the id of the one in use of each kind. at: when it was last loaded.
// Only works on the object it is given, so account.js can use it on a save from elsewhere. Afterwards the game has to bind() again, see career.js
export const MOST = 12, FREE = ['towns', 'names', 'yards', 'corvus', 'parts', 'marks'] // MOST: the menu offers no new one beyond that
const some = { corvus: c => c.own?.length || c.to || c.back, parts: n => n > 0 }, full = (s, k) => s[k] !== undefined && s[k] !== null && (some[k] ?? (o => Object.keys(o).length))(s[k])
const take = (s, kind) => kind === 'career' ? s.career ?? undefined : Object.fromEntries(FREE.filter(k => full(s, k)).map(k => [k, s[k]]))
const lay = (s, kind, data) => { for (const k of kind === 'career' ? ['career'] : FREE) { const v = kind === 'career' ? data : data?.[k]; if (v === undefined) delete s[k]; else s[k] = v } }
const fresh = s => { let id; do id = 'g' + Math.random().toString(36).slice(2, 10); while (s.games[id]); return id }
export function tidy(s) { // a save from before there were several, or something built without starting a game first
  const first = !s.games; s.games ??= {}; s.cur ??= {}
  for (const kind of ['career', 'free']) {
    if (s.games[s.cur[kind]]?.kind !== kind) delete s.cur[kind]; if (s.cur[kind]) continue
    if (kind === 'career' ? !s.career : !FREE.some(k => full(s, k)) && !(first && !s.career && s.tally && Object.keys(s.tally).length)) continue
    const old = kind[0] + '0', id = s.games[old] ? fresh(s) : old; s.games[id] = { kind, at: kind === 'career' ? 2 : 1 }; s.cur[kind] = id // the same on every device, so that an account sees one game and not two
  }
  return s
}
export function putAway(s, kind) { const id = tidy(s).cur[kind]; if (!id) return; const data = take(s, kind); if (data) s.games[id].data = data; else delete s.games[id]; delete s.cur[kind]; lay(s, kind) }
export function start(s, kind) { putAway(s, kind); const id = s.cur[kind] = fresh(s); s.games[id] = { kind, at: Date.now() } }
export function load(s, id) { const g = tidy(s).games[id]; if (s.cur[g.kind] !== id) { putAway(s, g.kind); lay(s, g.kind, g.data); delete g.data; s.cur[g.kind] = id } g.at = Date.now(); return g }
export function drop(s, id) { const g = s.games[id]; if (s.cur[g.kind] === id) { lay(s, g.kind); delete s.cur[g.kind] } delete s.games[id] }
export const list = s => { const all = spread(s); return Object.keys(all).map(id => ({ id, ...all[id] })).sort((a, b) => b.at - a.at) } // the last one first
export const spread = s => Object.fromEntries(Object.entries(tidy(s).games).map(([id, g]) => [id, { ...g, data: s.cur[g.kind] === id ? take(s, g.kind) : g.data }])) // every game with what is in it
export function gather(s, games) { // the other way round: into a save, with the last one of each kind in use
  const o = { ...s, games: {}, cur: {} }; for (const kind of ['career', 'free']) lay(o, kind)
  for (const [id, g] of Object.entries(games).sort((a, b) => b[1].at - a[1].at)) { const { data, ...rest } = g; if (o.cur[g.kind]) o.games[id] = { ...rest, data }; else { o.cur[g.kind] = id; o.games[id] = rest; lay(o, g.kind, data) } }
  return o
}
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b)
// Two devices, and what both had last. A game changed on one side only is taken from there. A career changed on both is for the player to choose, unless prefer says which: 'mine' or 'theirs'
export function merge(mine, theirs, base, prefer) {
  const games = {}; let clash = null
  for (const id of new Set([...Object.keys(theirs), ...Object.keys(mine)])) {
    const m = mine[id], t = theirs[id], b = base[id]
    if (!m || !t) { const g = m ?? t; if (!b || !same(g.data, b.data)) games[id] = g; continue } // new on one side, or deleted on the other and not touched since
    let g = t; if (!same(m.data, t.data)) { if (b && same(t.data, b.data)) g = m; else if (!(b && same(m.data, b.data))) { if (prefer) g = prefer === 'mine' ? m : t; else if (g.kind === 'career') clash = { mine: m.data, theirs: t.data }; else g = { ...t, data: { ...m.data, ...t.data } } } }
    games[id] = { ...g, at: Math.max(m.at, t.at) }
  }
  return { games, clash }
}
