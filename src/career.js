// Career mode's books: money, planes, days and jobs. Only sums in here, no drawing and no page, so career.mjs can run it in Node.
// saved.career holds it all. Nothing in the rest of the game may lean on it unless career.on, and that is never true in a room.
import { hash } from './height.js'

// The planes for sale, cheapest work first. says and mood: what Otis thinks of them
export const PLANES = [
  { ride: 7, name: 'Ag Cat', job: 'Crop dusting', cost: 0, says: 'SHE IS OLD. SHE IS SLOW. SHE HAS NEVER LET ANYONE DOWN.', mood: 'calm' },
  { ride: 16, name: 'Beaver', job: 'Islands, ships', cost: 2500, says: 'SHE LANDS ON WATER. NOT IN IT. KNOW THE DIFFERENCE.', mood: 'smug' },
  { ride: 8, name: 'P-51D', job: 'Racing, fast mail', cost: 4000, says: 'NOW THAT IS AN ENGINE. BRING HER BACK IN ONE PIECE.', mood: 'happy' },
  { ride: 12, name: 'Jayhawk', job: 'Rescues', cost: 12000, says: 'HOVERING IS JUST FALLING VERY CAREFULLY.', mood: 'smug' },
  { ride: 13, name: 'C-130', job: 'Cargo', cost: 30000, says: 'I WILL NEED A BIGGER SHED.', mood: 'worried' },
  { ride: 10, name: 'A-10', job: 'Hired protection', cost: 60000, says: 'IT IS A GUN. SOMEBODY PUT WINGS ON IT.', mood: 'smug' },
  { ride: 1, name: 'Gripen', job: 'Escort', cost: 120000, says: 'DO NOT EVEN LOOK AT THE PAINT.', mood: 'worried' },
  { ride: 0, name: 'Su-27', job: 'Escort', cost: 120000, says: 'TWO ENGINES. TWICE THE BILLS. I LOVE HER.', mood: 'happy' },
]
export const CHAPTERS = ['Harrow Field']
export const planeOf = ride => PLANES.find(p => p.ride === ride)
const WINGS = [7, 16, 8, 13, 10, 1, 0]
// rides: what can fly it, and what: how the ticket puts that. place: it needs somewhere to go, found by whoever asks for the board. knows: they only pin it up once you have met
export const JOBS = {
  dust: { who: 'june', mood: 'calm', pay: 500, rides: [7], what: 'Ag Cat', title: p => `Dust the ${p.name}`, more: 'Straight, level rows pay more.', place: true },
  parcel: { who: 'toby', mood: 'worried', pay: 450, rides: [...WINGS, 12], what: 'Any plane', title: p => `Seed for ${p.name}`, more: 'Hook it, drop it, gently.', place: true, knows: true },
  isle: { who: 'toby', mood: 'calm', pay: 650, rides: [16], what: 'Beaver', title: p => `Post for ${p.name}`, more: 'Land on the water beside it.', place: true, knows: true },
  race: { who: 'kestrel', mood: 'smug', pay: 800, rides: WINGS, what: 'Any plane', title: () => 'Race me', more: 'Second place pays nothing.', from: 2 },
  duel: { who: 'kestrel', mood: 'smug', pay: 700, rides: [8, 10, 1, 0], what: 'P-51D', title: () => 'Settle this', more: 'Bring something with guns.', from: 4 },
}
export const fresh = () => ({ v: 1, cash: 0, ch: 1, day: 1, flights: 0, at: 7, own: [7], log: {}, met: {}, seen: [] })
let store = {}, keep = () => {}
// on: flying in career. job: the ticket being flown, over: it is settled and only the last words are left. data: the save, or null before the first career. paid: what the last job brought in
export const career = { on: false, job: null, over: false, data: null, paid: 0, bill: 0 }
export function bind(saved, save) { store = saved; keep = save; career.data = saved.career === undefined ? null : clean(saved.career); return career.data }
export const write = () => { if (career.data) { store.career = career.data; keep() } }
export function begin() { career.data = fresh(); write() }

export function pay(n) { career.data.cash += Math.round(n); write() }
export function spend(n) { if (n > career.data.cash) return false; career.data.cash -= n; write(); return true }
export function buy(ride) { const p = planeOf(ride), c = career.data; if (!p || c.own.includes(ride) || !spend(p.cost)) return false; c.own.push(ride); c.at = ride; write(); return true }
export const next = c => PLANES.filter(p => !c.own.includes(p.ride) && p.ride !== 16).sort((a, b) => a.cost - b.cost)[0] // the Beaver is a side road
export const know = (who, by = 0) => { const m = career.data.met; m[who] = Math.max(-9, Math.min(9, (m[who] ?? 0) + by)) }

// What each plane has been through. Only ever looks: it never changes how one flies
const book = ride => career.data.log[ride] ??= { h: 0, land: 0, kill: 0, patch: [] }
export function did(kind, n = 1) { if (career.on && (kind === 'land' || kind === 'kill')) book(career.data.at)[kind] += n }
export const flown = dt => { book(career.data.at).h += dt }
export const patched = (x, z) => { const { patch } = book(career.data.at); patch.push([+x.toFixed(2), +z.toFixed(2)]); if (patch.length > 8) patch.shift() }

// The board: up to four tickets, the same all day. where(kind, seed, day) says where a job is, or nothing if there is no place for it
export function board(where) {
  const c = career.data, d = c.day, out = [], pin = (kind, seed = 0) => { const j = JOBS[kind], at = j.place ? where(kind, seed, d) : {}; if (at && !(j.knows && c.met[j.who] === undefined) && c.flights >= (j.from ?? 0)) out.push({ kind, at, who: j.who, mood: j.mood, pay: j.pay, title: j.title(at), what: j.what, more: j.more, ride: j.rides.includes(c.at) ? c.at : j.rides.find(r => c.own.includes(r)) }) }
  pin('dust'); if (c.flights < 2) pin('dust', 1); pin('parcel')
  pin(c.own.some(r => JOBS.duel.rides.includes(r)) && hash(d, 5, 600) < .4 ? 'duel' : 'race'); pin('isle'); return out.slice(0, 4)
}
// A job is over. share: how much of it was done, extra: on top for doing it well. A day goes by either way
export function settle(won, share = 1, extra = 0) {
  const c = career.data, j = career.job; if (!j || career.over) return 0
  career.over = true; c.day++; career.paid = won ? Math.round(j.pay * share * (1 + extra) / 10) * 10 : 0; if (won) c.flights++; pay(career.paid); return career.paid
}
export const done = () => { career.job = null; career.over = false }
export function wreck() { // no pay, and a tenth of what the job would have brought for repairs, as long as there is money for it
  const c = career.data, n = Math.min(c.cash, Math.round((career.job?.pay ?? 500) / 10)); if (career.job && !career.over) c.day++; done(); c.cash -= n; career.bill = n; write(); return n
}

// Crop dusting: 16 by 12 squares of 8, each counts once. Returns how many are new
export const ACROSS = 16, DOWN = 12
export function mist(done, dx, dz, r = 11) { // dx, dz: where the plane is, from the field's corner
  let n = 0
  for (let k = Math.max(0, Math.floor((dz - r) / 8)); k <= Math.min(DOWN - 1, (dz + r) / 8); k++) for (let i = Math.max(0, Math.floor((dx - r) / 8)); i <= Math.min(ACROSS - 1, (dx + r) / 8); i++) if (!done[k * ACROSS + i] && Math.hypot(i * 8 + 4 - dx, k * 8 + 4 - dz) < r) { done[k * ACROSS + i] = 1; n++ }
  return n
}

// Nothing gets in unless it is the right kind of thing and of a sensible size: a save can come out of a text field. Returns a copy with only what belongs there, or null
const num = (v, a, b, whole = true) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b && (!whole || Number.isInteger(v))
const plain = o => o !== null && typeof o === 'object' && !Array.isArray(o)
export function clean(c) {
  try {
    if (!plain(c) || c.v !== 1 || !num(c.cash, 0, 1e9) || !num(c.ch, 1, 8) || !num(c.day, 1, 1e6) || !num(c.flights, 0, 1e6) || !Array.isArray(c.own) || !plain(c.log) || !plain(c.met) || !Array.isArray(c.seen)) return null
    if (!c.own.includes(7) || new Set(c.own).size !== c.own.length || !c.own.every(planeOf) || !c.own.includes(c.at)) return null
    if (c.seen.length > 500 || !c.seen.every(s => typeof s === 'string' && /^[a-z0-9-]{1,24}$/.test(s))) return null
    const log = {}, met = {}
    for (const [k, l] of Object.entries(c.log)) { if (!planeOf(+k) || !plain(l) || !num(l.h, 0, 1e9, false) || !num(l.land, 0, 1e7) || !num(l.kill, 0, 1e7) || !Array.isArray(l.patch) || l.patch.length > 8 || !l.patch.every(p => Array.isArray(p) && p.length === 2 && p.every(v => num(v, -20, 20, false)))) return null; log[+k] = { h: l.h, land: l.land, kill: l.kill, patch: l.patch.map(p => [...p]) } }
    for (const [k, v] of Object.entries(c.met)) { if (!/^[a-z]{1,12}$/.test(k) || !num(v, -9, 9)) return null; met[k] = v }
    return { v: 1, cash: c.cash, ch: c.ch, day: c.day, flights: c.flights, at: c.at, own: [...c.own], log, met, seen: [...c.seen] }
  } catch { return null }
}
// The save as a line of text to keep somewhere else, with a number at the end that gives a typing mistake away
const sum = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return (h >>> 0).toString(36) }
export const pack = c => { const s = btoa(JSON.stringify(c)); return `PJ1.${s}.${sum(s)}` }
export function unpack(text) {
  const [, s, n] = /^PJ1\.([A-Za-z0-9+/=]+)\.([a-z0-9]+)$/.exec(String(text).replace(/\s+/g, '')) ?? []
  if (!s || sum(s) !== n) return null; try { return clean(JSON.parse(atob(s))) } catch { return null }
}
export function restore(c) { career.data = c; write() }
