// Air races: fly through every ring of a course in order, against the clock and a ghost of the best run so far. The courses and tunnels are in racemap.js.
// The first ring stands out in the world as well, and flying through it starts the clock. main.js calls stepRace() once per step; drawRace() draws the stopwatch.
import * as THREE from 'three'
import { scene, W, H } from './render.js'
import { Build, jetModel } from './jet.js'
import { paint } from './life.js'
import { JETS, DT } from './flight.js'
import { COURSES, BORES, BORE } from './racemap.js'
import { height, cityDist, CITY } from './height.js'
import { ground } from './world.js'
import { say, buzz, jolt } from './fx.js'
import { hudParts, text, big, px, safe, scale } from './hud.js'
import * as sfx from './audio.js'

// party: a race against friends, run by party.js: the clock is already going, a crash doesn't end it and best runs are left alone
// rival: someone to beat instead of the best run so far, which then stays as it is: { t, splits, at, o: their plane }
// home: the course picked in the menu, where a restart goes back to. visit: it was picked on the planet map, so free flight goes on after it. on: the course being flown. i: the next ring, t: seconds. last: what the watch shows at a ring or after the finish
export const race = { home: -1, visit: false, rival: null, on: -1, i: 0, t: 0, splits: [], last: null, gap: null, party: false, mark: { p: new THREE.Vector3(), tag: '', quiet: true }, get active() { return race.on >= 0 }, get next() { return track(race.on)?.at[race.i] } }
const V = (x, y, z) => new THREE.Vector3(x, y, z), EVERY = 6 // steps between two points of a ghost
// The player's own course: through their markers on the planet map, in the order they were put there. OWN: its number. key: which markers, since a best run only counts for the same ones
export const OWN = COURSES.length, own = { name: 'Your race', r: 45, at: [], p: [], n: [], size: [], key: '' }, track = i => i === OWN ? own : COURSES[i]
export function layOwn(marks) {
  const key = JSON.stringify(marks); if (key === own.key) return; own.key = key; own.at = marks.map(([x, z]) => [x, z, Math.max(0, height(x, z)) + (cityDist(x, z) < CITY.r ? 170 : 75)]) // above the roofs
  own.p = own.at.map(([x, z, y]) => V(x, y, z)); own.size = own.p.map(() => own.r); const d = own.p.slice(1).map((p, i) => p.clone().sub(own.p[i]).normalize())
  own.n = own.p.map((_, i) => { const a = d[i - 1] ?? d[0], b = d[i] ?? a; return a.dot(b) < -.9 ? a.clone() : a.clone().add(b).normalize() }) // half way round each corner. Straight back again: facing the way in
}
for (const c of COURSES) { // where the rings are and which way they face
  c.p = c.at.map(([x, z, y]) => V(x, y, z)); c.n = c.p.map((_, i) => c.p[Math.min(c.p.length - 1, i + 1)].clone().sub(c.p[Math.max(0, i - 1)]).normalize()); c.size = c.at.map(a => a[3] ?? c.r)
}

// Best runs, one for each course: { t, splits, ride, at: ten points a second }. Kept apart from the other settings, which are written far more often
const KEY = 'pixel-jet-race-', bests = [...COURSES, own].map((_, i) => { try { return JSON.parse(localStorage.getItem(KEY + i)) } catch { return null } })
export const best = i => i === OWN && bests[i]?.key !== own.key ? null : bests[i]
export function putBest(i, b) { if (bests[i] && bests[i].t <= b.t) return; bests[i] = { ...b, at: [] }; try { localStorage.setItem(KEY + i, JSON.stringify(bests[i])) } catch {} } // a time from another device. The flight itself stays there, so it has no ghost
export const time = t => `${Math.floor(t / 60)}:${(t % 60).toFixed(2).padStart(5, '0')}`
const ROW = 7, last = new THREE.Vector3(), way = new THREE.Vector3(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion()
let rec = [], ticks = 0, pop = 0, popped = null, crown = 0
export const row = (f, to = rec) => to.push(...f.pos.toArray().map(v => Math.round(v * 10)), ...f.q.toArray().map(v => Math.round(v * 500)))

// Rings: the next one bright, two more behind it dim, and the one just flown through swelling away
const lit = tint => { const m = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, color: tint, fog: false }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', 'gl_FragColor.a=.5; // ink outline') }; return m }
const hoop = (() => {
  const b = new Build(), N = 24, at = (i, r, z) => [Math.cos(i / N * Math.PI * 2) * r, Math.sin(i / N * Math.PI * 2) * r, z]
  for (let i = 0; i < N; i++) { const c = i % 6 < 3 ? 0xffc04a : 0xfff3d8; for (const [r, z, s, y] of [[1, -.05, 1, .05], [1.09, -.05, 1.09, .05], [1, -.05, 1.09, -.05], [1, .05, 1.09, .05]]) b.poly([at(i, r, z), at(i + 1, r, z), at(i + 1, s, y), at(i, s, y)], c) }
  return b.mesh().geometry
})()
const rings = [0xffffff, 0x8c7fa8, 0x6a6088, 0x9dffc4].map(c => { const o = new THREE.Mesh(hoop, lit(c)); o.visible = false; scene.add(o); return o })
const place = (o, c, i) => { if (!(o.visible = !!c.p[i])) return; o.position.copy(c.p[i]); o.scale.setScalar(c.size[i]); o.lookAt(way.copy(c.p[i]).add(c.n[i])) }

// Tunnels: seen from inside, with a lamp every other rib, and a collar of concrete round both mouths
for (const t of BORES) {
  const N = 14, L = Math.round(t.len / 34), inner = new Build(), outer = new Build(), at = (i, r, s) => [Math.cos(i / N * Math.PI * 2) * r, Math.sin(i / N * Math.PI * 2) * r, s]
  for (let k = 0; k < L; k++) for (let i = 0; i < N; i++) {
    const a = k * t.len / L, b = (k + 1) * t.len / L, deep = Math.min(k, L - 1 - k), c = deep < 1 ? 0x8b7f8c : deep < 2 ? 0x6a6078 : k % 2 ? 0x55485c : 0x443e58, lamp = k % 2 === 0 && (i === 1 || i === 5)
    inner.poly([at(i, BORE, a), at(i + 1, BORE, a), at(i + 1, BORE, b), at(i, BORE, b)], c)
    if (lamp) inner.poly([at(i + .3, BORE - 1.6, a + 10), at(i + .7, BORE - 1.6, a + 10), at(i + .7, BORE - 1.6, a + 24), at(i + .3, BORE - 1.6, a + 24)], 0xffc860)
    if (deep < 3) outer.poly([at(i, BORE + 1.5, a), at(i + 1, BORE + 1.5, a), at(i + 1, BORE + 1.5, b), at(i, BORE + 1.5, b)], 0xa89a94)
  }
  for (const [s, e] of [[-2, 5], [t.len - 5, t.len + 2]]) for (let i = 0; i < N; i++) { const c = i % 2 ? 0xdbd2d0 : 0xd9542f, q = (r, z) => [at(i, r, z), at(i + 1, r, z)], [a, b, d, f] = [q(BORE - .8, s), q(BORE + 5, s), q(BORE + 5, e), q(BORE - .8, e)]; for (const [u, v] of [[a, b], [b, d], [d, f], [f, a]]) outer.poly([u[0], u[1], v[1], v[0]], c) }
  for (const [b, m] of [[inner, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })], [outer, paint]]) { const o = b.mesh(m); o.castShadow = m === paint; o.position.set(t.a[0], t.a[2], t.a[1]); o.rotation.y = Math.atan2(t.dx, t.dz); o.updateMatrixWorld(); scene.add(o) }
}

// The ghost: the same jet as a loose weave of cream pixels, flying the best run
const veil = new THREE.MeshBasicMaterial({ color: 0xf3e4cf, fog: false }), ghosts = []
veil.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', 'if(mod(floor(gl_FragCoord.x)+floor(gl_FragCoord.y),2.)<.5)discard;') }
export function ghostOf(ride, model = () => jetModel(ride, true)) { return ghosts[ride] ??= (() => { const m = model(); m.o.traverse(o => { if (o.isMesh) { o.material = veil; o.castShadow = false } }); return m.o })() }
export function showGhost(b, t, gap = DT * EVERY) {
  const k = t / gap, i = Math.floor(k) * ROW, u = k % 1, o = b.o ?? ghostOf(b.ride), a = b.at; o.visible = i + ROW * 2 <= a.length; if (!o.visible) return
  for (const [n, x] of ['x', 'y', 'z'].entries()) o.position[x] = (a[i + n] + (a[i + ROW + n] - a[i + n]) * u) / 10
  o.quaternion.copy(qa.fromArray(a, i + 3).normalize()).slerp(qb.fromArray(a, i + ROW + 3).normalize(), u)
}
export const hide = () => { if (race.rival) race.rival.o.visible = false; for (const o of ghosts) if (o) o.visible = false }

// Where to put the jet for a start: well before the first ring, facing it
export function grid(i, slot = 0, back = 900) { const c = track(i), n = c.n[0], p = c.p[0].clone().addScaledVector(n, -back); p.x -= n.z * slot * 28; p.z += n.x * slot * 28; p.y = Math.max(c.p[0].y, ground(p.x, p.z) + 60); return { p, heading: Math.atan2(n.x, -n.z) } }
export function stopRace() { race.on = -1; race.i = 0; hide() }
export function leaveRace() { stopRace(); race.home = -1; race.visit = false; race.last = null }
function go(i, f, t) { race.on = i; race.i = 1; race.t = t; race.splits = []; race.last = race.gap = null; rec = []; ticks = 0; row(f); sfx.clunk(); buzz(30); crown = 1 }
function finish(f) {
  if (race.party) { race.last = { t: race.t, won: false, age: 0 }; stopRace(); sfx.fanfare(); return }
  if (race.rival) { const { t } = race, beat = t < race.rival.t; race.last = { t, was: race.rival.t, won: beat, beat, age: 0 }; stopRace(); beat ? sfx.fanfare() : sfx.drain(); return }
  const c = race.on, was = best(c), t = race.t, won = !was || t < was.t
  race.last = { t, was: was?.t, won, age: 0 }; stopRace()
  if (!won) { sfx.clunk(); return }
  row(f); bests[c] = { t, splits: race.splits, ride: f.ride, at: rec, ...c === OWN && { key: own.key } }; sfx.fanfare(); try { localStorage.setItem(KEY + c, JSON.stringify(bests[c])) } catch {} // no room left: it lasts until the page is closed
}
// Seconds into the step at which the jet went through ring i of course c, or -1
function through(c, i, pos) {
  const n = c.n[i], a = way.copy(last).sub(c.p[i]).dot(n), b = way.copy(pos).sub(c.p[i]).dot(n); if (a >= 0 || b < 0) return -1
  const u = a / (a - b); return way.copy(last).lerp(pos, u).distanceTo(c.p[i]) < c.size[i] + 3 ? u * DT : -1 // a wingtip may brush it
}
export function stepRace(dt, f, alive, on) { // on: a jet in free flight
  if (race.last) race.last.age += dt; if (race.gap) race.gap.age += dt; crown = Math.max(0, crown - dt * 5)
  if (race.visit && !race.active && race.last?.age > 9) leaveRace()
  const jumped = last.distanceToSquared(f.pos) > 90 * 90, on2 = on && alive && !f.tank
  if (race.active && !race.party && !(on2 && !jumped)) { stopRace(); if (on2) race.last = null }
  let near = race.on
  if (!race.active) { near = race.home; if (race.party) {} else if (near < 0 && on) near = COURSES.findIndex(c => c.p[0].distanceToSquared(f.pos) < 2600 ** 2); if (on2 && !jumped && near >= 0) { const u = through(track(near), 0, f.pos); if (u >= 0) { flash(track(near), 0); go(near, f, dt - u) } } }
  else {
    race.t += dt; const c = track(race.on), u = on2 && !jumped ? through(c, race.i, f.pos) : -1; if (++ticks % EVERY === 0) row(f)
    if (u >= 0) {
      const at = race.t - dt + u, b = race.rival ?? best(race.on); flash(c, race.i); if (!race.party) race.splits.push(+at.toFixed(3)); if (b && !race.party) race.gap = { d: at - b.splits[race.i - 1], age: 0 }
      sfx.beep(520 + race.i * 22, .07, .09); buzz(18); crown = 1
      if (++race.i === c.p.length) { race.t = at; near = race.on; finish(f) }
    }
  }
  last.copy(f.pos); pop = Math.max(0, pop - dt * 3)
  const c = on && track(near), b = race.active && !race.party && (race.rival ?? best(race.on)); for (let k = 0; k < 3; k++) if (c && (race.active || !k)) place(rings[k], c, race.i + k); else rings[k].visible = false
  if (c && race.i < c.p.length) { race.mark.p.copy(c.p[race.i]); race.mark.tag = race.active ? '' : c.name.toUpperCase() }
  rings[3].visible = pop > 0; if (pop > 0) { rings[3].position.copy(popped[0].p[popped[1]]); rings[3].quaternion.copy(popped[2]); rings[3].scale.setScalar(popped[0].size[popped[1]] * (1.5 - pop * .5)) }
  if (b) showGhost(b, race.t); else hide()
}
function flash(c, i) { place(rings[0], c, i); popped = [c, i, rings[0].quaternion.clone()]; pop = 1; jolt(.12) }

// The stopwatch: a tin plate with a button on top that is pushed at every ring. The time against the best run drops out below it
const INK = '#110f1c', PANEL = '#39395a', EDGE = '#6f6e84', CREAM = '#f3e4cf', AMBER = '#e8b050', GREEN = '#86f0a8', RED = '#d9542f'
const signed = d => (d < 0 ? '-' : '+') + Math.abs(d).toFixed(2)
export function drawRace(view, touch, shown) {
  const done = !race.active && race.last?.age < 9 && race.last; if (!shown || race.party || !race.active && !done) return
  const gap = done ? done.was && { d: done.t - done.was } : race.gap?.age < 2.2 && race.gap, out = gap && (done ? 12 : Math.round(12 * Math.min(1, race.gap.age * 9, (2.2 - race.gap.age) * 9)))
  plate(view, touch, time(done ? done.t : race.t), done ? done.won ? GREEN : CREAM : AMBER, done ? done.won ? done.beat ? 'FIRST' : 'BEST' : '' : `${race.i}/${track(race.on).p.length - 1}`, gap && signed(gap.d), gap?.d < 0 ? GREEN : RED, out)
}
// main on the watch, side next to it, below on a slip that drops out
export function plate(view, touch, main, c, side, below, belowC = CREAM, out = 12, at = null) { // at: its corner, for somewhere else than the middle
  const up = W < H, small = touch && !up, inside = view > .5, w = 70, k = touch ? 2 : 1
  const x = Math.round((up ? W * .5 : small ? W * (inside ? .72 : .385) : inside ? 92 : W / 2) - w * k / 2), y = Math.round(up ? safe.t + (inside ? 82 : 138) / scale : safe.t + 7 * k + 3)
  plate.scaled(k, () => {
    const push = Math.round(crown * 3); px(w / 2 - 5, -7 + push, 10, 8 - push, INK); px(w / 2 - 4, -6 + push, 8, 6 - push, RED)
    if (below) { const n = Math.max(w - 22, below.length * 6 + 7), x = Math.round((w - n) / 2); px(x, 17, n, out, INK); px(x + 1, 17, n - 2, Math.max(0, out - 1), '#242133'); if (out > 9) big(below, w / 2 + 1, 20, belowC, 1, false) }
    px(0, 0, w, 19, INK); px(1, 1, w - 2, 17, PANEL); px(1, 1, w - 2, 1, EDGE); px(4, 4, w - 8, 11, INK); big(main, w / 2 + 1, 6, c, 1, false); if (side) text(side, w + 4, 7, c === GREEN ? GREEN : CREAM, 0, true)
  }, ...at ?? [x, y])
}
plate.scaled = (k, draw, x = 0, y = 0) => { const { g } = hudParts; g.save(); g.translate(x, y); g.scale(k, k); draw(); g.restore() }
