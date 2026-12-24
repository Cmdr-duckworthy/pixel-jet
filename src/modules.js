// What a station of the player's own is made of, and the rules for putting it together. No pictures here, so the save code can check a station by building it again.
// A station is a list of numbers, one for each module in the order they were bought: see read(). Modules fill cells of 60 units; the first is a core in the middle
export const KINDS = [ // goods: metal, water, core parts, fuel. power, crew: what it gives, or takes if below 0. pay: what it brings in per finished flight
  { name: 'Core', what: 'Six ports, and a little power to begin with', goods: [4, 0, 2, 0], power: 3, crew: 2, pay: 500 },
  { name: 'Living quarters', what: 'Crew for the other modules', goods: [3, 3, 0, 0], power: -1, crew: 4, pay: 1500 },
  { name: 'Solar wings', what: 'Power', goods: [2, 0, 1, 0], power: 5, crew: 0, pay: 0 },
  { name: 'Landing strip', what: 'Land here, refuel here, start from here. It goes on top', goods: [8, 0, 0, 0], power: -1, crew: 0, pay: 1000, one: true },
  { name: 'Cargo dock', what: 'Trade routes stop here, and pay for it', goods: [4, 0, 1, 0], power: -1, crew: -1, pay: 5000 },
  { name: 'Fuel tanks', what: 'One tank reaches further from this star', goods: [3, 0, 0, 6], power: 0, crew: 0, pay: 500 },
  { name: 'Workshop', what: 'Change planes and paint up here', goods: [4, 0, 2, 0], power: -1, crew: -1, pay: 1000 },
  { name: 'Greenhouse', what: 'The people below grow in number twice as fast', goods: [2, 5, 0, 0], power: -1, crew: -1, pay: 1000 },
  { name: 'Observatory', what: 'Looks at far worlds and fills in their cards', goods: [2, 0, 3, 0], power: -2, crew: -1, pay: 1000 },
  { name: 'Turret', what: 'Shoots at whatever attacks', goods: [3, 0, 2, 0], power: -1, crew: -1, pay: 0 },
  { name: 'Railgun', what: 'Fires you at any world. It goes on the end of a strip', goods: [10, 0, 6, 4], power: -4, crew: -2, pay: 1000, one: true },
  { name: 'Gate ring', what: 'Fly through it and come out of the ring at your next station', goods: [12, 0, 8, 0], power: -3, crew: -1, pay: 0, one: true, alien: 1 }, // alien: parts that only visitors have
]
export const MOST = 24, PLACES = [0, 5, 1, 2, 3, 4], GOOD = ['metal', 'water', 'core parts', 'fuel'], PRICE = [5000, 4000, 20000, 8000] // PLACES: above home, the moon and the four worlds. The ones at other stars are numbered in stars.js, placeOf()
export const DIRS = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]] // also what the ports are called, by number
const add = (a, d, n = 1) => a.map((v, i) => v + DIRS[d][i] * n), back = d => d ^ 1, SIDES = [0, 1, 2, 3, 4, 5]
export const across = (d, turn) => [[4, 2], [0, 4], [0, 2]][d >> 1][turn % 2] // the way its wings or side ports lie: flat first
const LONG = 7, RAIL = 5 // half of a strip and a railgun, in cells
// Where a module lies: cells, at: the cell its own ports are on, ports: which ways they face
function lie(kind, c, d, turn) {
  const s = across(d, turn), far = add(c, d), rest = SIDES.filter(p => p !== back(d))
  if (kind === 0) return { cells: [c], at: c, ports: rest }
  if (kind === 1) return { cells: [c, far], at: far, ports: [d, s, back(s)] }
  if (kind === 2) return { cells: [c, ...[-2, -1, 1, 2].map(n => add(c, s, n))], at: c, ports: [d] }
  if (kind === 3) { const l = []; for (let z = -LONG; z <= LONG; z++) for (let x = -1; x < 2; x++) l.push([c[0] + x, c[1], c[2] + z]); return { cells: l, at: add(c, 5, LONG), ports: [5] } }
  if (kind === 10) return { cells: Array.from({ length: RAIL }, (_, i) => add(c, d, i)), at: c, ports: [] }
  if (kind === 11) { const l = [c]; for (let i = 1; i < 4; i++) for (const n of [-1, 0, 1]) l.push(add(add(c, d, i), s, n)); return { cells: l, at: c, ports: [] } } // a ring three cells wide on a stalk
  return { cells: [c], at: c, ports: kind === 4 || kind === 6 ? [d, s, back(s)] : kind === 5 ? [d] : [] }
}
export const write = m => m.kind + 12 * (m.port + 6 * (m.from + 24 * (m.turn + 2 * m.state))) // state: 0 waiting on the ground, 1 up there, 2 damaged
export const read = n => { const kind = n % 12, port = Math.floor(n / 12) % 6, from = Math.floor(n / 72) % 24, turn = Math.floor(n / 1728) % 2, state = Math.floor(n / 3456); return { kind, port, from, turn, state } }
export const TOP = 3456 * 3
// Can this go there? The module as it would lie, or null
export function fits(all, kind, from, port, turn) {
  const p = all[from], K = KINDS[kind]; if (!K || all.length >= MOST) return null
  if (!p) return null
  if (!p.ports.includes(port) || K.one && all.some(m => m.kind === kind) || (p.kind === 3) !== (kind === 10) || kind === 3 && port !== 2) return null
  const m = { kind, from, port, turn, state: 0, ...lie(kind, add(p.at, port), port, turn) }, full = new Set(all.flatMap(o => o.cells.map(String))); if (m.cells.some(c => full.has(String(c)))) return null
  const strip = kind === 3 ? m : all.find(o => o.kind === 3), y = strip?.cells[0][1], x = strip?.cells[1][0] // the air over a strip and off both its ends stays free
  const blocks = o => o !== strip && o.kind !== 10 && o.cells.some(c => Math.abs(c[0] - x) < 2 && c[1] >= y); if (strip && [...all, m].some(blocks)) return null
  return m
}
export function build(list) { // the numbers as modules. Whatever does not fit makes it null: nobody could have built that
  const all = []; if (!Array.isArray(list) || list.length > MOST) return null
  for (const n of list) {
    if (!Number.isInteger(n) || n < 0 || n >= TOP) return null; const m = read(n)
    if (!all.length) { if (m.kind || m.from || m.port || m.turn) return null; all.push({ ...m, ...lie(0, [0, 0, 0], 0, 0), ports: SIDES }); continue }
    const o = fits(all, m.kind, m.from, m.port, m.turn); if (!o || m.state && !all[m.from].state) return null; o.state = m.state; all.push(o)
  }
  return all
}
export const save = all => all.map(write)
// Every place a kind of module could go, [from, port] each
export const free = (all, kind, turn = 0) => all.flatMap((m, i) => m.ports.filter(p => fits(all, kind, i, p, turn)).map(p => [i, p]))
export const leaf = (all, i) => !all.some((m, k) => k && m.from === i) // nothing hangs from it
export const without = (all, i) => build(save(all.filter((_, k) => k !== i).map(m => m.from > i ? { ...m, from: m.from - 1 } : m)))
// Power and crew. Living quarters are lit first, then the rest in the order they were built. on: which ones work
export function balance(all, every = false) { // every: as if all of it were up already
  const up = m => every || m.state === 1, on = all.map(m => up(m) && KINDS[m.kind].power >= 0 && KINDS[m.kind].crew >= 0); let power = 0, crew = 0, used = 0, busy = 0
  all.forEach((m, i) => { if (on[i]) { power += KINDS[m.kind].power; crew += KINDS[m.kind].crew } })
  for (const first of [true, false]) all.forEach((m, i) => { const { power: p, crew: c } = KINDS[m.kind]; if (on[i] || !up(m) || (c > 0) !== first) return
    if (used - p > power || c < 0 && busy - c > crew) return; on[i] = true; used -= p; if (c > 0) crew += c; else busy -= c })
  return { on, power, used, crew, busy }
}
export const cost = (kind, made = []) => KINDS[kind].goods.reduce((n, k, i) => n + k * PRICE[i] * (made.includes(GOOD[i]) ? .5 : 1), 0) // made: what the player's own colonies send home
export const bill = kind => KINDS[kind].goods.map((n, i) => n && `${n} ${GOOD[i]}`).filter(Boolean).join(', ')
