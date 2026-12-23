// The territory war on paper: who holds which place, and the attacks both sides send along the roads. Knows nothing about the screen or the world, so node can run it.
// front.js puts it into the world and warmap.js draws the map.
const P = (name, kind, x, z, own, cap = false) => ({ name, kind, x, z, own, cap, hold: 100, near: [], raid: null })
// own: 1 yours, -1 the enemy's. hold: its garrison, 0 to 100. cap: losing it loses the war. raid: the attack that has arrived there
const START = () => [
  P('HOME BASE', 'strip', 0, -500, 1, true), P('EAST CITY', 'city', 100, -2900, 1), P('EAST DOCKS', 'dock', 976, -2693, 1), P('LOWMOOR', 'town', -177, 735, 1), P('ASHFORD', 'town', 282, -4106, 1), P('LARKFIELD', 'town', 240, -5078, 1),
  P('NORTH STRIP', 'strip', 0, -6500, 1), P('EMBERLY', 'town', 1107, 3029, 1), P('MAPLETON', 'town', -711, 3069, 1), P('BAY DOCKS', 'dock', 2919, 3057, 1), P('SOUTH STRIP', 'strip', 0, 5500, 1),
  P('SOUTH CITY', 'city', -2600, 4600, -1), P('SOUTH DOCKS', 'dock', -4493, 5073, -1), P('REDCOMBE', 'town', -4120, 3205, -1), P('THISTLEBY', 'town', -5613, 2655, -1), P('WINDLEY', 'town', -4463, 2200, -1), P('RED STRIP', 'strip', -6000, 5500, -1),
  P('RED BASE', 'strip', -6000, -500, -1, true), P('WEST CITY', 'city', -7160, -1460, -1), P('BRACKEN', 'town', -5506, -2213, -1), P('HAZELTON', 'town', -5487, -3573, -1), P('FERNWICK', 'town', -6509, -3628, -1), P('WEST DOCKS', 'dock', -6945, -4865, -1),
  P('CINDERTON', 'town', -4505, -4496, -1), P('AMBERDALE', 'town', -4079, -5515, -1), P('OAKHOLLOW', 'town', -4077, -6555, -1), P('FAR STRIP', 'strip', -6000, -6500, -1),
]
export const gap = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
export const front = { on: false, lv: 1, won: 0, t: 0, nodes: START(), raids: [], over: null, news: () => {} } // over: 'won' or 'lost'. news(what, place): something the player should hear about
const link = N => { // everyone's three nearest neighbours, except that nothing leads straight to a capital, and two longer ways round the mountains
  const tie = (a, b) => { if (!a.near.includes(b)) { a.near.push(b); b.near.push(a) } }, named = n => N.find(o => o.name === n), far = new Set(['WINDLEY'])
  for (const a of N) for (const b of N.filter(b => b !== a).sort((b, c) => gap(a, b) - gap(a, c)).slice(0, 3)) if (!(a.cap && far.has(b.name))) tie(a, b)
  tie(named('LARKFIELD'), named('CINDERTON')); tie(named('THISTLEBY'), named('RED BASE'))
}
link(front.nodes)
let due = [0, 0], swing = 0 // seconds until each side's next attack: yours, theirs
export const count = side => front.nodes.filter(n => n.own === side).length
export const LAST = 8 // a capital holds until its side is down to this many places
export const open = (n, side) => n.own !== side && !(n.cap && count(n.own) > LAST) && n.near.some(m => m.own === side) // that side's troops are next door and can move in
export function newWar(lv = 1) { START().forEach((s, i) => Object.assign(front.nodes[i], { own: s.own, hold: 70, raid: null })); Object.assign(front, { lv, t: 0, raids: [], over: null }); due = [6, 14] }
export const packWar = () => ({ lv: front.lv, won: front.won, own: front.nodes.map(n => n.own), hold: front.nodes.map(n => Math.round(n.hold)) })
export function unpackWar(w) {
  newWar(w?.lv > 0 ? w.lv : 1); front.won = w?.won > 0 ? w.won : 0
  if (w?.own?.length === front.nodes.length && w.hold?.length === front.nodes.length) front.nodes.forEach((n, i) => { n.own = w.own[i] < 0 ? -1 : 1; n.hold = Math.max(5, Math.min(100, +w.hold[i] || 50)) }) // from an older map: start again
  if (front.nodes.some(n => n.cap && n.own !== START()[front.nodes.indexOf(n)].own)) newWar(front.lv)
}
export function take(n, side, left = 45) {
  n.own = side; n.hold = left; front.raids = front.raids.filter(r => r.to !== n); n.raid = null; front.news(side > 0 ? 'won' : 'lost', n)
  if (n.cap && !front.over) { front.over = side > 0 ? 'won' : 'lost'; if (side > 0) front.won++; front.raids = []; for (const m of front.nodes) m.raid = null; front.news(front.over === 'won' ? 'victory' : 'defeat', n) }
}
// The player hurts a garrison. It only falls to someone who can move in
export function weaken(n, by) { if (n.own > 0 || front.over) return; n.hold -= by; if (n.hold > 0) return; if (open(n, 1)) take(n, 1, 90); else n.hold = 8 }
export function repel(r, by) { r.force -= by; if (r.force <= 0) { drop(r); front.news('held', r.to) } }
const drop = r => { front.raids = front.raids.filter(o => o !== r); if (r.to.raid === r) r.to.raid = null }
export function launch(side, to, from, force) { const r = { side, to, from, u: 0, len: gap(from, to), force, full: force }; front.raids.push(r); return r }
function plan(side) { // against whoever is weakest, more or less
  const N = front.nodes.filter(n => open(n, side) && !front.raids.some(r => r.to === n && r.side === side)); if (!N.length) return
  const to = N.map(n => [n, n.hold + Math.random() * 70 + (n.cap ? 40 : 0)]).sort((a, b) => a[1] - b[1])[0][0], from = to.near.filter(m => m.own === side).sort((a, b) => gap(a, to) - gap(b, to))[0]
  const back = 1.12 - count(side) / front.nodes.length * .24 // short lines are easier to supply, so whoever is losing hits back harder
  launch(side, to, from, (side < 0 ? 70 + front.lv * 2.5 : 72) * back * (.75 + Math.random() * .6))
}
export function stepWar(dt) {
  if (front.over) return; front.t += dt
  for (const [i, side] of [1, -1].entries()) if ((due[i] -= dt) <= 0) { due[i] = 17 + Math.random() * 14; if (front.raids.filter(r => r.side === side).length < 3) plan(side) }
  for (const n of front.nodes) if (!n.raid) n.hold = Math.min(100, n.hold + dt * .9)
  for (const r of front.raids) {
    if (r.u < 1) { if ((r.u += dt * 85 / r.len) < 1) continue; if (r.to.own === r.side) { r.to.hold = Math.min(100, r.to.hold + 25); drop(r); continue } if (r.to.raid) { r.to.raid.force += r.force; drop(r); continue } r.to.raid = r; front.news('raid', r.to); continue }
    r.to.hold -= dt * (1.2 + r.force / 26) * (r.to.cap ? .4 : 1); r.force -= dt * (1 + r.to.hold / 42)
    if (r.to.hold <= 0) take(r.to, r.side, 30 + Math.max(0, r.force) * .4); else if (r.force <= 0) { drop(r); front.news('held', r.to) }
    if (front.over) return
  }
}
