// The stations the player puts together: what each module looks like, where the station hangs, and what it does for whoever is near. modules.js has the rules, design.js the page.
// One above home, one above the moon and one above each world. The worlds of other stars can have one as well. They do not move, unlike Halo. shortcut: friends do not see each other's. main.js calls stepYard() once per step and drawYard() once per picture
import * as THREE from 'three'
import { scene, camera, clock } from './render.js'
import { HIGH } from './flight.js'
import { MOON, aloft } from './lunar.js'
import { Build } from './jet.js'
import { world } from './worlds.js'
import { planet } from './planet.js'
import { sky, system, placeOf } from './stars.js'
import { yards, farYards } from './career.js'
import { block, beam, hull, light, WHITE, PALE, GREY, BLACK, COAL, GLASS, WARM, COLD } from './station.js'
import { kit } from './orbiters.js'
import { DIRS, PLACES, across, build, balance, read } from './modules.js'
import { foes, crewShoot } from './fx.js'
import { known, learn } from './scan.js'

export const CELL = 60, HALF = 450, WIDE = 45, UP = 10 // half of a strip, how far its deck is above the middle of its cell
const { clamp } = THREE.MathUtils, FAR = 2400, SPEED = 950, STILL = new THREE.Vector3(), AMBER = 0xe8b050, BLUE = 0x34507a, NIGHT = 0x24305a, LEAF = 0x86c06a, CARGO = [0xd9772f, 0x4d7792, 0xe8b050, 0x8a4a3a]
const mid = c => c.map(v => v * CELL), ax = d => d >> 1, sign = d => d % 2 ? -1 : 1
// b: what stands, l: what shines. on: does it work, or is it dark
function draw(b, l, m, on, boxes) {
  const d = m.port, a = ax(d), s = across(d, m.turn), c = mid(m.cells[0]), D = DIRS[d], S = DIRS[s], N = [0, 1, 2].map(i => 1 - Math.abs(D[i]) - Math.abs(S[i])), lit = on ? l : new Build(), { drum } = kit(b, lit, boxes, m.kind === 1 ? AMBER : m.kind === 6 ? 0xd9772f : COAL)
  const P = (u, v = 0, w = 0) => c.map((q, i) => q + D[i] * u + S[i] * v + N[i] * w) // u: outwards, v: along the wings, w: across both
  const box = (o, u, v, w, hu, hv, hw, col, top = col, hard = true) => { const p = P(u, v, w), h = [0, 1, 2].map(i => Math.abs(D[i]) * hu + Math.abs(S[i]) * hv + Math.abs(N[i]) * hw); block(o, p[0] - h[0], p[0] + h[0], p[1] - h[1], p[1] + h[1], p[2] - h[2], p[2] + h[2], col, top); if (hard && o === b) boxes.push([p[0] - h[0], p[0] + h[0], p[1] - h[1], p[1] + h[1], p[2] - h[2], p[2] + h[2]]) }
  const can = (u, v, w, long, r, col, end = col) => { const R = (i, x) => { const p = Math.sin(i * Math.PI / 4) * r, q = Math.cos(i * Math.PI / 4) * r; return P(u + x, v + p, w + q) }, L = long / 2; for (let i = 0; i < 8; i++) { b.poly([R(i, -L), R(i + 1, -L), R(i + 1, L), R(i, L)], i % 2 ? col : PALE); for (const e of [-1, 1]) b.poly([R(i, e * L), R(i + 1, e * L), P(u + e * (L + r * .5), v, w)], end) } const p = P(u, v, w), h = [0, 1, 2].map(i => Math.abs(D[i]) * L + (1 - Math.abs(D[i])) * r); boxes.push(p.flatMap((q, i) => [q - h[i], q + h[i]])) }
  if (m.kind && m.kind !== 3 && m.kind !== 10) { beam(b, P(-42), P(-16), 6, GREY); beam(b, P(-31), P(-29), 8.5, on ? AMBER : COAL) } // the collar it hangs from
  if (m.kind === 0) { drum('y', ...c, 26, 21); for (const e of DIRS) { const p = c.map((q, i) => q + e[i] * 15), q = c.map((q, i) => q + e[i] * 30); beam(b, p, q, 7, PALE); beam(b, c.map((q, i) => q + e[i] * 27), q, 9, COAL) } }
  else if (m.kind === 1) { const p = P(30); drum('xyz'[a], ...p, 74, 16); for (const v of [-1, 1]) beam(b, P(60), P(60, v * 30), 6, GREY); beam(b, P(60), P(90), 6, GREY) }
  else if (m.kind === 2) { beam(b, P(-16), P(30), 3.2, GREY); box(b, 0, 0, 0, 7, 9, 7, WHITE)
    for (const e of [-1, 1]) { box(b, 0, e * 78, 0, 1.2, 68, 1.2, PALE); for (let i = 0; i < 6; i++) for (const f of [-1, 1]) { box(b, f * 12.5, e * (20 + i * 22), 0, 10, 9.6, .7, i % 2 ? BLUE : NIGHT, i % 2 ? BLUE : NIGHT, false); if (on) box(lit, f * 12.5, e * (20 + i * 22), 0, 9, .5, .9, 0x6f9ad0, 0x6f9ad0, false) } boxes.push([...P(-24, e * 10, -2).map((q, i) => [q, P(24, e * 148, 2)[i]].sort((x, y) => x - y)).flat()]) } }
  else if (m.kind === 3) { const y = c[1] + UP, x = m.cells[1][0] * CELL, z = c[2] + 7 * CELL
    block(b, x - WIDE, x + WIDE, y - 9, y, z - HALF, z + HALF, GREY, 0x4a4e60); for (let i = -7; i < 8; i++) { block(b, x - WIDE - 2, x - WIDE, y - 10, y + .6, z + i * 60 - 26, z + i * 60 + 26, i % 2 ? AMBER : BLACK); block(b, x + WIDE, x + WIDE + 2, y - 10, y + .6, z + i * 60 - 26, z + i * 60 + 26, i % 2 ? AMBER : BLACK) }
    const paint = (x0, x1, z0, z1, col = WHITE, o = b, h = .25) => o.poly([[x + x0, y + h, z + z0], [x + x1, y + h, z + z0], [x + x1, y + h, z + z1], [x + x0, y + h, z + z1]], col); for (let i = -6; i < 7; i++) paint(-1.4, 1.4, i * 60 - 14, i * 60 + 14); for (const e of [-1, 1]) for (let i = 0; i < 6; i++) paint(-36 + i * 13, -29 + i * 13, e * 424 - 16, e * 424 + 16)
    for (let i = -7; i < 8; i++) for (const e of [-1, 1]) block(lit, x + e * 42 - 1, x + e * 42 + 1, y, y + 1.4, z + i * 60 - 1, z + i * 60 + 1, i % 7 ? COLD : AMBER); beam(b, [x, y - 9, z - 380], [x, y - 9, z + 380], 7, COAL); beam(b, [x, c[1] - 30, z], [x, y - 9, z], 9, PALE); for (const e of [-1, 1]) beam(b, [x, c[1] - 26, z + e * 14], [x, y - 12, z + e * 170], 3, GREY)
    boxes.push([x - WIDE - 3, x + WIDE + 3, y - 22, y - .8, z - HALF, z + HALF]) }
  else if (m.kind === 4) { box(b, 0, 0, 0, 16, 10, 10, WHITE, PALE); CARGO.forEach((col, i) => box(b, 0, (i % 2 ? 1 : -1) * 18, (i > 1 ? 1 : -1) * 8, 18, 7.4, 7.4, col)); box(lit, 17, 0, 0, .6, 6, 6, WARM); beam(b, P(16), P(30), 6, GREY) }
  else if (m.kind === 5) { for (const v of [-1, 1]) for (const w of [-1, 1]) can(0, v * 11, w * 11, 26, 9.5, WHITE, AMBER); beam(b, P(-16), P(30), 4, COAL); for (const v of [-1, 1]) box(lit, 0, v * 20.6, 11, 9, .4, 1, COLD, COLD, false) }
  else if (m.kind === 6) { box(b, 0, 0, 0, 20, 20, 15, WHITE, PALE); box(b, 0, 0, 15.6, 16, 16, 1, COAL); box(lit, 0, 0, 16.8, 13, 13, .4, WARM); beam(b, P(14, 16, 14), P(24, 26, 30), 1.8, AMBER); beam(b, P(24, 26, 30), P(4, 20, 38), 1.5, AMBER); beam(b, P(20), P(30), 6, GREY) }
  else if (m.kind === 7) { box(b, -14, 0, 0, 4, 22, 22, WHITE, PALE); for (let i = 0; i < 8; i++) for (let k = 0; k < 3; k++) { const Q = (i, k) => { const e = i * Math.PI / 4, r = Math.cos(k * Math.PI / 6) * 21; return P(-10 + Math.sin(k * Math.PI / 6) * 30, Math.sin(e) * r, Math.cos(e) * r) }; (on && (i + k) % 3 ? l : b).poly([Q(i, k), Q(i + 1, k), Q(i + 1, k + 1), Q(i, k + 1)], on ? (i + k) % 2 ? LEAF : 0xa8d890 : (i + k) % 2 ? 0x4c5a58 : 0x3d4a4c) } boxes.push([0, 1, 2].flatMap(i => [c[i] - 22, c[i] + 22])) }
  else if (m.kind === 8) { drum('xyz'[a], ...P(-6), 14, 13); const Q = (i, r, u) => P(u, Math.sin(i * Math.PI / 5) * r, Math.cos(i * Math.PI / 5) * r); for (let i = 0; i < 10; i++) { b.poly([Q(i, 3, 10), Q(i + 1, 3, 10), Q(i + 1, 25, 24), Q(i, 25, 24)], i % 2 ? WHITE : PALE); b.poly([Q(i, 25, 24), Q(i + 1, 25, 24), Q(i + 1, 27, 23), Q(i, 27, 23)], COAL) } beam(b, P(10), P(34), 1, GREY); box(lit, 35, 0, 0, 1.6, 1.6, 1.6, 0xff6a4a) }
  else if (m.kind === 11) { const Q = (i, r, w) => P(120 + Math.cos(i * Math.PI / 12) * r, Math.sin(i * Math.PI / 12) * r, w); beam(b, P(-16), P(48), 6, GREY); for (let i = 0; i < 24; i++) { const k = i % 4 ? 0xcfc6d8 : 0xf4f1e4; for (const e of [-1, 1]) { b.poly([Q(i, 58, e * 7), Q(i + 1, 58, e * 7), Q(i + 1, 76, e * 3), Q(i, 76, e * 3)], k); lit.poly([Q(i, 56, e * 7.4), Q(i + 1, 56, e * 7.4), Q(i + 1, 58, e * 7.4), Q(i, 58, e * 7.4)], on ? 0x9fdcff : COAL) } b.poly([Q(i, 58, -7), Q(i + 1, 58, -7), Q(i + 1, 58, 7), Q(i, 58, 7)], 0xa89ec0).poly([Q(i, 76, -3), Q(i + 1, 76, -3), Q(i + 1, 76, 3), Q(i, 76, 3)], 0x8b8396)
      if (i % 2) boxes.push([Q(i, 60, -6), Q(i + 1, 76, 6)].reduce((A, B) => A.map((v, n) => [Math.min(v, B[n]) - 3, Math.max(v, B[n]) + 3])).flat()) } }
  else if (m.kind === 9) { box(b, -8, 0, 0, 8, 12, 12, GREY, PALE); box(b, 6, 0, 0, 7, 9, 10, WHITE, WHITE); for (const v of [-1, 1]) { beam(b, P(8, v * 4, 0), P(34, v * 4, 0), 1.7, BLACK); box(lit, 34.6, v * 4, 0, .6, 1.2, 1.2, 0xff6a4a) } box(lit, 6, 0, 10.6, 5, 6, .4, on ? WARM : COAL) }
  else if (m.kind === 10) { const y = c[1] + UP; for (const x of [-9, 9]) block(b, c[0] + x - 2, c[0] + x + 2, y - 6, y - 1, c[2] - 270, c[2] + 30, PALE); for (let i = 0; i < 10; i++) { const z = c[2] + 16 - i * 30; for (const x of [-15, 15]) block(b, c[0] + x - 3, c[0] + x + 3, y - 14, y + 13, z - 3, z + 3, i % 2 ? COAL : WHITE); block(b, c[0] - 18, c[0] + 18, y - 16, y - 10, z - 3, z + 3, COAL); for (const x of [-11.6, 11.6]) block(lit, c[0] + x - .4, c[0] + x + .4, y - 8, y + 11, z - 2, z + 2, 0x6fd0ff) } boxes.push([c[0] - 20, c[0] + 20, y - 18, y - 3, c[2] - 270, c[2] + 30]); for (const e of [-1, 1]) boxes.push([c[0] + e * 15 - 4, c[0] + e * 15 + 4, y - 14, y + 13, c[2] - 270, c[2] + 30]) }
}
class Flat extends Build { constructor(col) { super(); this.one = col } tri(a, b, d) { super.tri(a, b, d, this.one) } } // what is not there yet is one colour
// The whole of it as one object. ghost: show what waits on the ground as well, in blue, and next: a module being tried out
export function model(all, on, ghost = false, next = null) {
  const b = new Build(), l = new Build(), boxes = [], g = new THREE.Group(), add = (m, mat) => { if (!m.geometry.attributes.position.count) return; m.castShadow = false; if (mat === hull) m.castShadow = m.receiveShadow = true; g.add(m) }
  all.forEach((m, i) => m.state && draw(b, l, m, on[i], boxes)); if (b.p.length) add(b.mesh(hull), hull); if (l.p.length) add(l.mesh(light))
  if (ghost) for (const [list, col] of [[all.filter(m => !m.state), 0x4d7792], [next ? [next] : [], 0x86f0a8]]) if (list.length) { const f = new Flat(col); for (const m of list) draw(f, f, m, true, []); add(f.mesh(hull)) }
  g.boxes = boxes; return g
}
export const drop = g => { g.removeFromParent(); g.traverse(m => m.geometry?.dispose()) }

const SITES = [0, 1, 2, 3, 4, 5].map(i => i ? new THREE.Vector3(9000, MOON + 30000, -6000) : new THREE.Vector3(0, 96000, -1500))
export const siteOf = i => SITES[Math.min(i, 5)], here = y => planet.dark || sky.at && !(world.i && aloft(y)) ? -1 : aloft(y) ? world.i ? placeOf(sky.at, world.i) : 5 : 0 // all but the one above home hang in the same spot, each over its own world
// The ring that works at a station: its middle seen from the middle of the station, and the way through
export function ringOf(s) { const k = s.all.findIndex((m, i) => m.kind === 11 && s.on[i]); if (k < 0) return null; const m = s.all[k], D = DIRS[m.port], S = DIRS[across(m.port, m.turn)]; return { c: new THREE.Vector3(...mid(m.cells[0]).map((v, i) => v + D[i] * 120)), n: new THREE.Vector3(...[0, 1, 2].map(i => 1 - Math.abs(D[i]) - Math.abs(S[i]))) } }
export const partner = i => { const all = [...PLACES, ...farYards(yards())], l = all.filter(k => k !== i && ringOf(stateOf(k))); return l.length ? l.find(k => all.indexOf(k) > all.indexOf(i)) ?? l[0] : -1 } // which one a ring leads to: the next in the row, home first and then from star to star
let ahead = 0
function through(f) { // through the ring this step? 1 or -1: which way, or 0
  const g = yard.gate; if (!g) return ahead = 0; v.copy(f.pos).sub(siteOf(yard.at)).sub(g.c); const d = v.dot(g.n), was = ahead; ahead = d; return was && Math.sign(was) !== Math.sign(d) && Math.abs(d - was) < 400 && v.addScaledVector(g.n, -d).length() < 56 ? Math.sign(d) : 0
}
export const stateOf = i => { const all = build(yards()[i] ?? []) ?? []; return { all, ...balance(all) } }
export const works = (i, kind) => { const s = stateOf(i); return s.all.filter((m, k) => m.kind === kind && s.on[k]).length } // how many of a kind work at that place
// at: which place the one that is loaded belongs to. dock: its strip, for whoever comes near. gun: there is a railgun on it. shop: there is a workshop
export const yard = { at: -1, list: null, o: null, s: null, dock: null, gun: false, shop: false, near: false, hold: -1, held: -1 } // hold: a module that is still on its way up
const v = new THREE.Vector3(), w = new THREE.Vector3(), star = new THREE.Mesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: 0xffe9a0, fog: false })); star.visible = false; scene.add(star)
export function load(y) { // whichever hangs above where they are
  const i = here(y), list = i < 0 ? null : yards()[i] ?? null; if (i === yard.at && list === yard.list && yard.hold === yard.held) return; yard.held = yard.hold
  if (yard.o) drop(yard.o); Object.assign(yard, { at: i, list, o: null, s: null, dock: null, gun: false, shop: false, gate: null }); if (!list?.some(n => read(n).state)) return
  const s = yard.s = stateOf(i); if (yard.off) s.on = s.on.map(() => false); const p = siteOf(i), strip = s.all.find(m => m.kind === 3 && m.state), has = k => s.all.some((m, n) => m.kind === k && s.on[n]); if (!s.all.length) return
  yard.o = model(s.all.map((m, k) => k === yard.hold ? { ...m, state: 0 } : m), s.on); yard.o.visible = false; scene.add(yard.o); yard.shop = has(6); yard.gun = has(10) && has(3)
  const c = strip ? v.set(...mid(strip.cells[22])).setY(strip.cells[0][1] * CELL + UP).add(p).clone() : p.clone(), local = (q, out = w) => out.subVectors(q, c), boxes = yard.o.boxes, off = c.clone().sub(p); yard.gate = ringOf(s)
  yard.dock = { p: c, a: 0, strip: !!strip, local, place: (x, y, z) => new THREE.Vector3(c.x + x, c.y + y, c.z + z), onStrip: q => !!strip && Math.abs(q.x - c.x) < WIDE && Math.abs(q.z - c.z) < HALF && Math.abs(q.y - c.y) < 8,
    floor: (x, z) => !strip ? -1e6 : Math.abs(x - c.x) < WIDE && Math.abs(z - c.z) < HALF ? c.y : Math.abs(x - c.x) < 120 && Math.abs(z - c.z) < HALF + 600 ? c.y - 30 : -1e6,
    hit(a, b) { const n = Math.min(80, Math.ceil(a.distanceTo(b) / 5)) || 1; for (let i = 1; i <= n; i++) { v.lerpVectors(a, b, i / n).add(off); if (boxes.some(([x0, x1, y0, y1, z0, z1]) => v.x > x0 && v.x < x1 && v.y > y0 && v.y < y1 && v.z > z0 && v.z < z1)) return true } return false } }
}
// The turrets fire at whatever attacks, as long as it is near and they have power
let gap = 0, burst = 0
function guard(dt) {
  const s = yard.s, p = siteOf(yard.at); if (!foes.length || (gap -= dt) > 0) return; gap = .09; burst = (burst + 1) % 22; if (burst > 9) return
  s.all.forEach((m, k) => { if (m.kind !== 9 || !s.on[k] || m.state !== 1) return
    v.set(...mid(m.cells[0])).add(p); let best = null, d = 1900; for (const e of foes) { const n = e.friend || e.wing || e.quit || !(e.hp > 0) ? 1e9 : e.p.distanceTo(v); if (n < d) { d = n; best = e } } if (!best) return
    w.copy(best.p).addScaledVector(best.v, d / SPEED).sub(v).normalize(); crewShoot(v.clone().addScaledVector(w, 40), w.clone().add(new THREE.Vector3((Math.random() - .5) * .012, (Math.random() - .5) * .012, 0)), STILL, false, 2) })
}
export function spy() { const n = yard.s ? yard.s.all.filter((m, k) => m.kind === 8 && yard.s.on[k]).length : 0, l = n && [1, 2, 3, 4].map(i => known(i, 0)).filter(k => k.scan < 6).sort((a, b) => b.scan - a.scan)[0]; if (l) { l.scan = Math.min(6, l.scan + n * 2); learn() } } // free flight has no jobs to finish: the telescopes look when somebody lands
export const fuel = () => 1 + Math.min(4, (sky.at ? system(sky.at).map((_, i) => placeOf(sky.at, i)).slice(1) : PLACES).reduce((n, i) => n + works(i, 5), 0)) * .15 // how much further a tank goes
export function stepYard(dt, f) { load(f.pos.y); yard.near = !!yard.o && f.pos.distanceTo(siteOf(yard.at)) < 3000; if (yard.near) { guard(dt); const way = through(f); if (way) yard.cross?.(way) } else ahead = 0; return yard.near ? yard.dock : null }
export const berth = (y, strip = true) => { load(y); return yard.dock && (yard.dock.strip || !strip) ? yard.dock : null } // where somebody lost out here can start again
export const middle = m => m.kind === 3 ? v.set(...mid(m.cells[22])).clone() : v.set(...m.cells[0]).add(w.set(...(m.kind === 1 ? m.cells[1] : m.cells[0]))).multiplyScalar(CELL / 2).clone() // roughly, from the middle of the station
export function drawYard(t) {
  star.visible = false; if (!yard.o) return; yard.o.visible = false; if (here(camera.position.y) !== yard.at) return
  const p = siteOf(yard.at), d = v.subVectors(p, camera.position).length(), k = Math.min(1, FAR / d)
  if (d < 40000) { yard.o.visible = true; yard.o.position.copy(camera.position).addScaledVector(v, k); yard.o.scale.setScalar(k) }
  if (d > 7000 && (camera.position.y > HIGH || clock.dark > .3 && clock.storm < .5)) { star.visible = true; star.position.copy(camera.position).addScaledVector(v, 2900 / d); star.scale.setScalar(clamp(20 * 9000 / d, 5, 11)) }
}
export const hideYard = () => { star.visible = false; if (yard.o) yard.o.visible = false }
