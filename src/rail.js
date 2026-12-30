// The railway through the big cities and its timetable. The line itself is in railmap.js, worked out ahead of time by plan-rail.mjs; no Three.js in here.
import { LINE, STOPS } from './railmap.js'

const KNOTS = LINE.length / 3, KEEP = 4
export const POSTS = KNOTS * KEEP, HALF = 8.5, TRACKS = 4, WAGONS = 6, TRAINS = 12, STATION = 4 // half the width of the viaduct, how far a track is from its middle, posts a station reaches to either side
const wrap = (i, n = POSTS) => (i % n + n) % n
export const post = Array.from({ length: POSTS }, (_, i) => { // a smooth curve through the points
  const k = i / KEEP | 0, t = i % KEEP / KEEP, q = [-1, 0, 1, 2].map(o => wrap(k + o, KNOTS) * 3)
  return [0, 1, 2].map(a => { const [p, b, c, d] = q.map(j => LINE[j + a]); return b + .5 * t * (c - p + t * (2 * p - 5 * b + 4 * c - d + t * (3 * (b - c) + d - p))) })
})
export const at = i => post[wrap(i)]
let long = 0; for (let i = 0; i < POSTS; i++) { const a = post[i], b = at(i + 1); long += Math.hypot(b[0] - a[0], b[2] - a[2]) }
const STEP = long / POSTS
export const slope = i => { const a = at(i - 1), b = at(i + 1), x = b[0] - a[0], z = b[2] - a[2], l = Math.hypot(x, z); return [x / l, z / l, (b[1] - a[1]) / l] } // direction, and how steep
const place = (s, side, out) => { const u = wrap(s / STEP), i = u | 0, t = u - i, a = post[i], b = at(i + 1), dx = (b[0] - a[0]) / STEP, dz = (b[2] - a[2]) / STEP; out[0] = a[0] + (b[0] - a[0]) * t - dz * side; out[1] = a[1] + (b[1] - a[1]) * t; out[2] = a[2] + (b[2] - a[2]) * t + dx * side }

// Every train calls at every city. Half of them go round the other way, which is the same timetable run backwards
const V = 62, A = 2.2, WAIT = 14
const legs = STOPS.map((s, k) => { const d = wrap(STOPS[(k + 1) % STOPS.length] - s) * STEP; return { s: s * STEP, d, T: d / V + V / A } }), LAP = legs.reduce((s, l) => s + l.T + WAIT, 0)
function run(t) {
  t = wrap(t, LAP); for (const l of legs) {
    if (t < WAIT) return l.s; t -= WAIT
    if (t < l.T) { const e = Math.min(t, l.T - t), up = V / A, go = e < up ? A * e * e / 2 : V * (e - up / 2); return l.s + (t < l.T / 2 ? go : l.d - go) } t -= l.T
  }
  return legs[0].s
}
export const loose = { n: -1, s: 0, long } // a runaway train (missions.js): its number, or -1, and how far along the line it is
export const timetable = (t, n) => run((n % 2 ? -1 : 1) * t + (n >> 1) * LAP / (TRAINS / 2))
export const armour = { on: false, n: 11 } // the train whose place an armoured one takes, see giants.js
const F = [0, 0, 0], B = [0, 0, 0]
export function wagon(t, n, k, out) { // wagon k of train n, the engine is 0
  const dir = n % 2 ? -1 : 1, s = (n === loose.n ? loose.s : timetable(t, n)) + dir * ((WAGONS - 1) / 2 - k) * 25
  place(s + dir * 9, TRACKS * dir, F); place(s - dir * 9, TRACKS * dir, B); const x = F[0] - B[0], y = F[1] - B[1], z = F[2] - B[2]
  out.x = (F[0] + B[0]) / 2; out.y = (F[1] + B[1]) / 2; out.z = (F[2] + B[2]) / 2; out.a = Math.atan2(x, -z); out.tip = Math.atan2(y, Math.hypot(x, z)); return out
}

const cells = new Map(), CELL = 48, key = (x, z) => Math.floor(x / CELL) * 65536 + Math.floor(z / CELL)
post.forEach(([x, , z], i) => { for (const a of [-CELL, 0, CELL]) for (const b of [-CELL, 0, CELL]) { const k = key(x + a, z + b); if (!cells.has(k)) cells.set(k, []); cells.get(k).push(i) } })
const spot = { d: 0, y: 0, i: 0, t: 0 } // t: how far on from post i, 0 to 1
export function railNear(x, z) { // the closest point of the viaduct, if it is within about 40 units
  const c = cells.get(key(x, z)); if (!c) return null
  let m = 1e9; for (const i of c) { const a = post[i], b = at(i + 1), dx = b[0] - a[0], dz = b[2] - a[2], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[2]) * dz) / (dx * dx + dz * dz))), p = x - a[0] - dx * t, q = z - a[2] - dz * t, d = p * p + q * q; if (d < m) { m = d; spot.y = a[1] + (b[1] - a[1]) * t; spot.i = i; spot.t = t } }
  spot.d = Math.sqrt(m); return spot
}
export const atStation = i => STOPS.some(s => i >= s - STATION && i < s + STATION)
export { STOPS }
