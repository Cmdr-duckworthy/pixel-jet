// Fire engines and ambulances. Every explosion near a street or a highway calls them out: they race there, put the fire out and drive home.
// Only for show, so each game runs its own; they can be blown up like any other car.
import * as THREE from 'three'
import { Build } from './jet.js'
import { box, many, put, life } from './life.js'
import { surface } from './world.js'
import { CITY, cityAt, clamp } from './height.js'
import { STEP, HALF, TUNNEL } from './roads.js'
import { puff, fire, spray } from './fx.js'
import * as sfx from './audio.js'

const JOBS = 4, TEAM = 3, FAST = 52, BRAKE = 20, GAP = 13, INK = 0x303048, WHITE = 0xf4f1e4, RED = 0xd9482f
const engine = new Build() // front is -z
box(engine, 0, .5, 0, 3, 2.7, 10, RED, 0xc4402f); box(engine, 0, 1.3, .1, 3.1, .5, 10, WHITE); box(engine, 0, 2.1, -4, 3.12, 1, 1.4, INK); box(engine, 0, 2.1, -4.95, 2.6, 1, .2, INK)
for (const s of [-1, 1]) box(engine, s * .8, 3.5, 1, .25, .4, 9, WHITE); for (let i = 0; i < 6; i++) box(engine, 0, 3.55, i * 1.6 - 3, 1.6, .25, .3, WHITE)
const van = new Build(); box(van, 0, .5, .8, 2.8, 3, 5.4, WHITE, 0xdbd2d0); box(van, 0, .5, -2.8, 2.7, 1.9, 2, WHITE, 0xdbd2d0); box(van, 0, 1.4, .6, 2.9, .6, 5.6, RED); box(van, 0, 2.2, -2.3, 2.5, .9, 1.2, INK); box(van, 0, 3.5, 1, 2.8, .1, 1.2, 0x4d7792)
const N = JOBS * TEAM, lamp = c => many(box(new Build(), 0, 0, 0, 1.3, .8, .8, c), N, new THREE.MeshBasicMaterial({ vertexColors: true }))
const trucks = many(engine, N), vans = many(van, N), reds = lamp(0xff5a40), blues = lamp(0x7cc7ff)
for (const o of [trucks, vans, reds, blues]) o.count = 0

const jobs = [], line = v => Math.round((v - 6.5) / 60) * 60 + 6.5
export const rescue = { jobs, trucks, vans, all: [trucks, vans, reds, blues] }
// A way there: corners as [x, y, z], y null on the ground. In a city down a side street and round the corner, always from the middle of town
function street(p) {
  const c = cityAt(p.x, p.z); if (Math.hypot(p.x - c.x, p.z - c.z) > CITY.r + 10) return null
  const X = line(p.x), Z = line(p.z), dx = p.x > c.x ? -1 : 1, dz = p.z > c.z ? -1 : 1
  return Math.abs(p.x - X) < Math.abs(p.z - Z) ? [[X + dx * 200, null, line(p.z + dz * 200)], [X, null, line(p.z + dz * 200)], [X, null, p.z]] : [[line(p.x + dx * 200), null, Z + dz * 200], [line(p.x + dx * 200), null, Z], [p.x, null, Z]]
}
function highway(p) { // along the hard shoulder from whichever side the road is still whole
  let r = null, n = 0, m = 130; for (const o of life.roads.shown.values()) { const q = o.l.path; for (let i = 0; i < q.n; i++) { const d = Math.hypot(q.x[i] - p.x, q.z[i] - p.z); if (d < m && q.kind[i] !== TUNNEL && Math.abs(q.y[i] - p.y) < 40) { m = d; r = o; n = i } } }
  if (!r) return null
  const q = r.l.path, whole = i => i >= 0 && i < q.n && life.roads.free(r, { x: q.x[i], z: q.z[i], s: 1 }) > .3; let best = []
  for (const s of [-1, 1]) {
    let i = n; for (let k = 0; k < 6 && !whole(i); k++) i += s
    const out = []; for (; whole(i) && out.length < 42; i += s) { const o = -s * HALF * q.w[i] * .89; out.unshift([q.x[i] - q.dz[i] * o, q.y[i], q.z[i] + q.dx[i] * o]) }
    if (out.length > best.length) best = out
  }
  return best.length > 9 ? best : null
}
function call(p, r) {
  if (r < 8 || p.y - surface(p.x, p.z) > 60 || life.pit(p.x, p.z)) return
  const old = jobs.find(j => Math.hypot(j.p.x - p.x, j.p.z - p.z) < 140); if (old) { old.burn = Math.max(old.burn, 24); old.home = false; return }
  const way = street(p) ?? highway(p); if (!way) return
  if (jobs.length >= JOBS) { const far = jobs.reduce((a, b) => a.d > b.d ? a : b); if (far.d < 900) return; jobs.splice(jobs.indexOf(far), 1) } // nobody left to send
  const run = [0]; for (let i = 1; i < way.length; i++) run.push(run[i - 1] + Math.hypot(way[i][0] - way[i - 1][0], way[i][2] - way[i - 1][2]))
  const stop = run.at(-1) - Math.max(10, r * .5) // short of the hole
  jobs.push({ p: { x: p.x, y: surface(p.x, p.z), z: p.z }, way, run, burn: 40, age: 0, home: false, d: 0, next: 0, units: Array.from({ length: TEAM }, (_, k) => ({ van: k === 2, s: -40 - k * 16, v: FAST, stop: stop - k * GAP, turn: 0, x: 0, y: 0, z: 0, on: false })) })
}
const A = [0, 0, 0], B = [0, 0, 0]
function along(j, s, out) {
  const { way, run } = j; s = clamp(s, 0, run.at(-1)); let i = 1; while (i < run.length - 1 && run[i] < s) i++
  const a = way[i - 1], b = way[i], t = (s - run[i - 1]) / (run[i] - run[i - 1]); out[0] = a[0] + (b[0] - a[0]) * t; out[2] = a[2] + (b[2] - a[2]) * t; out[1] = a[1] === null ? surface(out[0], out[2]) : a[1] + (b[1] - a[1]) * t
}
life.rescue = {
  call,
  near(p, r) { for (const j of jobs) for (const u of j.units) if (u.on && Math.hypot(u.x - p.x, u.z - p.z) < r + 2 && Math.abs(u.y - p.y) < r + 4) return u; return null },
  strike(p, r, out) { for (const j of jobs) for (const u of j.units) if (u.on && Math.hypot(u.x - p.x, u.y - p.y, u.z - p.z) < r * .8 + 2) { u.on = false; u.lost = true; out.push({ x: u.x, y: u.y + 1, z: u.z, r: 9, first: 'car', body: u.van ? vans : trucks, a: u.a }) } },
  reset() { jobs.length = 0 },
}
export function stepRescue(t, dt, p) {
  let n = 0, m = 0, r = 0, b = 0
  for (let q = jobs.length; q--;) {
    const j = jobs[q], f = j.p; j.age += dt; j.d = Math.hypot(f.x - p.x, f.z - p.z); let busy = false, loud = null
    if (j.d > 2600) { jobs.splice(q, 1); continue }
    for (const u of j.units) {
      if (u.lost) continue
      const there = u.stop - u.s < .6 && !j.home
      if (!j.home) { u.turn = Math.max(0, u.turn - dt); u.v = Math.min(FAST, u.v + 30 * dt, Math.sqrt(2 * BRAKE * Math.max(0, u.stop - u.s)) + .1); if (!there) u.s += u.v * dt } // slows down in time to stop
      else if (u.turn < 1) { u.turn += dt * .6; u.v = 0 } else { u.v = Math.min(FAST * .6, u.v + 9 * dt); u.s -= u.v * dt } // turns round and drives back
      const size = clamp(u.s / 24, 0, 1); u.on = size > .3; if (u.s < 0 && !j.home) { busy = true; continue } if (size <= 0) continue
      busy = true; along(j, u.s + 4, A); along(j, u.s - 4, B); const x = A[0] - B[0], y = A[1] - B[1], z = A[2] - B[2], turn = clamp(u.turn, 0, 1), a = Math.atan2(x, -z) + turn * turn * (3 - 2 * turn) * Math.PI
      u.x = (A[0] + B[0]) / 2; u.y = (A[1] + B[1]) / 2; u.z = (A[2] + B[2]) / 2; u.a = a
      put(u.van ? vans : trucks, u.van ? m++ : n++, u.x, u.y, u.z, a, size, Math.atan2(y, Math.hypot(x, z) || 1) * (1 - 2 * turn))
      if (!j.home) { // lamps take turns, twice a second, and look bigger from far away
        const on = Math.floor(t * 4 + u.stop) % 2, big = size * clamp(Math.hypot(u.x - p.x, u.z - p.z) / 220, 1, 3), k = u.van ? 1.4 : 3.3
        put(on ? reds : blues, on ? r++ : b++, u.x + Math.sin(a) * k + Math.cos(a) * (on ? -.8 : .8), u.y + (u.van ? 3.4 : 3.6), u.z - Math.cos(a) * k + Math.sin(a) * (on ? -.8 : .8), a, big)
      }
      if (!there && !j.home) loud = u
      if (there && !u.van && j.burn > 0) { // water, thrown so that it comes down on the fire
        j.burn -= dt * 1.6; if (j.d < 900 && Math.random() < .7) { const T = 1.1, k = () => (Math.random() - .5) * 5, X = u.x + Math.sin(a) * 4, Y = u.y + 4, Z = u.z - Math.cos(a) * 4; spray(X, Y, Z, (f.x - X + k()) / T, (f.y - Y) / T + 15 * T, (f.z - Z + k()) / T, { size: .5, end: 1.3, life: T, color: 0xcbe0ee, g: 30, spin: 0 }) }
      }
    }
    if (loud && j.d < 480 && (j.next -= dt) <= 0) { j.next = .55; j.high = !j.high; sfx.beep(j.high ? 720 : 540, .42, .035 * (1 - j.d / 480), loud) }
    if (j.burn > 0) { j.burn -= dt * .4; if (j.age > 12 && j.d < 1300) { if (Math.random() < .2) fire(f.x + (Math.random() - .5) * 10, f.y + 2, f.z + (Math.random() - .5) * 10, 3, 4, .7); if (Math.random() < .15) puff(f.x, f.y + 5, f.z, 7, 3.5, j.burn < 14 ? 0xf3f0f6 : 0x5a5070, 14) } }
    else if (!j.home && (j.burn -= dt) < -5) j.home = true
    if (!busy) jobs.splice(q, 1)
  }
  for (const [o, k] of [[trucks, n], [vans, m], [reds, r], [blues, b]]) { o.count = k; o.visible = k > 0; o.instanceMatrix.needsUpdate = k > 0 }
}
