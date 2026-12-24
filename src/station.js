// Halo Station: two rings turning around a landing strip that stays still, on its way round above the home region.
// Where it is depends on the time alone, so friends in a room see it in the same place. main.js calls stepStation() once per step, before anything moves.
// Everything here is in the station's own axes: x to the right, y up from the deck, z back towards whoever is coming in
import * as THREE from 'three'
import { scene, camera, clock, shade } from './render.js'
import { HIGH } from './flight.js'
import { aloft } from './lunar.js'
import { Build } from './jet.js'

const LAP = 720, AWAY = 40000, SPIN = .03, { smoothstep, clamp } = THREE.MathUtils
export const LONG = 700, WIDE = 45 // half of the strip
export const station = { p: new THREE.Vector3(0, 111000, 0), v: new THREE.Vector3(), a: 0, t: null, spin: 0, near: false, built: 5 } // built: how many of its five parts are up, fewer than all only in career mode. a: which way the strip points, like a jet's heading
const WHITE = 0xf3f1ee, PALE = 0xc9ccd6, GREY = 0x8f95ab, BLACK = 0x24262e, COAL = 0x33353f, GLASS = 0x1c2850, WARM = 0xffe9a0, COLD = 0xcbe8ff

const block = (b, x0, x1, y0, y1, z0, z1, col, top = col) => { // a plain box
  const P = (x, y, z) => [x, y, z]; b.poly([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], top).poly([P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1)], col)
  for (const z of [z0, z1]) b.poly([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)], col); for (const x of [x0, x1]) b.poly([P(x, y0, z0), P(x, y0, z1), P(x, y1, z1), P(x, y1, z0)], col)
}
const wedge = (b, r0, r1, a0, a1, z0, z1, col, out = col) => { // the same bent round the middle
  const P = (r, a, z) => [Math.sin(a) * r, Math.cos(a) * r, z]
  for (const z of [z0, z1]) b.poly([P(r0, a0, z), P(r1, a0, z), P(r1, a1, z), P(r0, a1, z)], col)
  for (const [r, c] of [[r0, col], [r1, out]]) b.poly([P(r, a0, z0), P(r, a1, z0), P(r, a1, z1), P(r, a0, z1)], c)
  for (const a of [a0, a1]) b.poly([P(r0, a, z0), P(r1, a, z0), P(r1, a, z1), P(r0, a, z1)], col)
}
const beam = (b, from, to, w, col) => {
  const p = new THREE.Vector3(...from), q = new THREE.Vector3(...to), d = q.clone().sub(p).normalize(), s = new THREE.Vector3(0, 0, 1); if (Math.abs(d.z) > .9) s.set(1, 0, 0)
  const u = s.clone().cross(d).normalize().multiplyScalar(w), v = d.clone().cross(u).normalize().multiplyScalar(w), at = (o, i, k) => o.clone().addScaledVector(u, i).addScaledVector(v, k).toArray(), C = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
  C.forEach(([i, k], n) => { const [j, l] = C[(n + 1) % 4]; b.poly([at(p, i, k), at(p, j, l), at(q, j, l), at(q, i, k)], col) })
}
function ring(b, lit, R, deep, wide, n, dark, from = 0, to = n) { // windowed segments between black ribs
  const r0 = R - deep / 2, r1 = R + deep / 2, w = wide / 2, step = Math.PI * 2 / n
  for (let i = from; i < to; i++) {
    const a = i * step, e = a + step, black = dark(i), rib = 3.2 / R
    wedge(b, r0, r1, a, e, -w, w, black ? COAL : WHITE, black ? BLACK : PALE); wedge(b, r0 - 3, r1 + 4, a - rib, a + rib, -w - 3, w + 3, BLACK)
    for (const s of [-1, 1]) {
      const g = step * .16, z = s * w, Z = s * (w + 1); if (black) { for (let k = 0; k < 3; k++) wedge(b, r0 + deep * (.25 + k * .2), r0 + deep * (.33 + k * .2), a + g, e - g, z, Z, GREY); continue }
      wedge(b, R - deep * .2, R + deep * .26, a + g, e - g, z, Z, GLASS); wedge(b, r0 + deep * .1, r0 + deep * .18, a + g, a + step * .5, z, Z, GREY)
      for (let k = 0; k < 3; k++) if ((i * 7 + k * 3 + s) % 4) { const c = a + g + (step - 2 * g) * (k + .15) / 3; wedge(lit, R - deep * .13, R + deep * .19, c, c + (step - 2 * g) * .22, z, s * (w + 1.6), (i + k) % 5 ? WARM : COLD) }
    }
    if (!black) wedge(b, r0 - 1, r0, a + step * .2, e - step * .2, -w * .6, w * .6, GLASS)
  }
}
// The five parts it is built from, each in the pieces that raise.js puts together one by one. draw(b, l): the shape and what shines. at: where a piece hinges. turns: goes round with the rings
export const STRUTS = [100, 140, 180, 220, 260].map(d => d * Math.PI / 180), TILT = .55
const drum = (b, z0, z1, r, col) => { for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, P = (k, z) => [Math.sin(a + k) * r, -38 + Math.cos(a + k) * r, z]; b.poly([P(0, z0), P(Math.PI / 6, z0), P(Math.PI / 6, z1), P(0, z1)], col); for (const z of [z0, z1]) b.tri([0, -38, z], P(0, z), P(Math.PI / 6, z), BLACK) } }
const TANKS = [[[-520, -400, 16, WHITE], [-400, -380, 20, BLACK], [-380, -220, 24, WHITE]], [[-220, -205, 26, BLACK], [-205, -70, 22, PALE], [-70, 0, 30, WHITE]], [[0, 70, 30, WHITE], [70, 90, 32, BLACK], [90, 250, 24, WHITE]], [[250, 266, 26, BLACK], [266, 420, 20, PALE], [420, 520, 15, BLACK]]]
function strip(b, l, i) { // a quarter of the strip, with its paint, its lamps and the box below
  const z0 = -LONG + i * 350, z1 = z0 + 350, mark = (x0, x1, a, c) => { a = Math.max(a, z0); c = Math.min(c, z1); if (a < c) b.poly([[x0, .5, a], [x1, .5, a], [x1, .5, c], [x0, .5, c]], WHITE) }
  block(b, -WIDE, WIDE, -7, 0, z0, z1, PALE, 0x3b3d47); for (const s of [-1, 1]) block(b, s * WIDE, s * (WIDE + 3), -7, .5, z0, z1, WHITE); block(b, -34, 34, -22, -7, Math.max(z0, -560), Math.min(z1, 560), WHITE)
  for (let z = -600; z < 600; z += 60) mark(-1, 1, z, z + 34)
  for (const s of [-1, 1]) { mark(s * 40, s * 41.5, z0, z1); for (let k = 0; k < 6; k++) mark(s * (7 + k * 5.4), s * (10 + k * 5.4), 630, 685), mark(s * (7 + k * 5.4), s * (10 + k * 5.4), -685, -630); for (const z of [480, 380, -480]) mark(s * 12, s * 21, z, z + 45) }
  for (let z = -LONG + 10; z < LONG; z += 40) if (z >= z0 && z < z1) for (const s of [-1, 1]) block(l, s * WIDE - .9, s * WIDE + .9, .5, 2.2, z, z + 2, z > 620 ? 0x5fd8a0 : z < -620 ? 0xff6a4a : WARM)
}
function tower(b, l) { // clear of the wingtips
  block(b, 54, 74, -7, 34, -170, -130, WHITE); block(b, 51, 77, 34, 44, -174, -126, BLACK); block(b, 57, 71, 44, 50, -165, -135, PALE); beam(b, [64, 50, -150], [64, 74, -150], .8, GREY); beam(b, [45, -4, -150], [60, -4, -150], 4, COAL)
  for (const [x0, x1, z0, z1] of [[50.4, 51, -171, -129], [77, 77.6, -171, -129], [54, 74, -126, -125.4]]) block(l, x0, x1, 37, 41, z0, z1, WARM)
}
const ENDS = [[-1, -1], [-1, 1], [1, -1], [1, 1]] // which end, which side
function panel(b, e, s, n) { // solar cells above and below the boom, each half a white frame full of dark cells
  const z = e * 440, P = (x, k, up = 0) => [s * x, -24 + Math.sin(TILT) * k + Math.cos(TILT) * up, z + Math.cos(TILT) * k - Math.sin(TILT) * up]
  for (const h of [-1, 1]) {
    const x = 88 + n * 120, k0 = h * 5, k1 = h * 66, q = (x0, x1, a, c, up, col) => b.poly([P(x0, a, up), P(x1, a, up), P(x1, c, up), P(x0, c, up)], col); q(x, x + 112, k0, k1, 0, PALE)
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) for (const up of [.8, -.8]) q(x + 3 + i * 21.6, x + 22.6 + i * 21.6, k0 + h * (2.5 + j * 19.5), k0 + h * (20 + j * 19.5), up, (i * 3 + j * 5 + n) % 4 ? 0x24305a : 0x34507a)
  }
}
function truss(b, i) { // between the two rings, with a lift shaft in every other one
  const a = i * Math.PI / 3, at = (r, side, z) => [Math.sin(a) * r + Math.cos(a) * side, Math.cos(a) * r - Math.sin(a) * side, z]
  for (const x of [-9, 9]) for (const z of [-11, 11]) beam(b, at(264, x, z), at(402, x, z), 1.6, WHITE)
  for (let k = 0; k < 5; k++) { const r = 266 + k * 27, s = k % 2 ? 1 : -1; for (const z of [-11, 11]) beam(b, at(r, -9 * s, z), at(r + 27, 9 * s, z), 1.1, COAL); for (const x of [-9, 9]) beam(b, at(r, x, -11 * s), at(r + 27, x, 11 * s), 1.1, COAL) }
  if (i % 2) beam(b, at(264, 0, 0), at(402, 0, 0), 5.5, PALE)
}
function hoop(b) { // the rings run on it. It is held up from below so that the way in is clear
  for (let i = 0; i < 24; i++) wedge(b, 206, 219, i * Math.PI / 12, (i + 1) * Math.PI / 12, -18, 18, i % 2 ? BLACK : COAL)
  for (const a of STRUTS) for (const z of [-14, 14]) beam(b, [Math.sin(a) * 30, -32 + Math.cos(a) * 12, z * 3], [Math.sin(a) * 208, Math.cos(a) * 208, z], 3.4, a === Math.PI ? BLACK : WHITE)
}
const O = [0, 0, 0], CUT = [0, 5, 9, 13, 18, 22, 26]
export const PARTS = [
  TANKS.map(l => ({ at: [0, -38, (l[0][0] + l[2][1]) / 2], draw: b => l.forEach(d => drum(b, ...d)) })),
  [...[-350, -350, 0, 350].map((z, i) => ({ at: [0, 0, z], draw: (b, l) => strip(b, l, i) })), { at: [64, -7, -150], draw: tower }],
  [...ENDS.map(([e, s]) => ({ at: [s * 20, -24, e * 440], draw: b => beam(b, [s * 20, -24, e * 440], [s * 445, -24, e * 440], 2.6, WHITE) })), ...ENDS.flatMap(([e, s]) => [0, 1, 2].map(n => ({ at: [s * (88 + n * 120), -24, e * 440], draw: b => panel(b, e, s, n) })))],
  [{ at: O, draw: hoop }, ...[0, 1, 2, 3].map(i => ({ at: O, turns: true, mid: (i + .5) * Math.PI / 2, draw: (b, l) => ring(b, l, 245, 44, 60, 20, i => i % 5 === 2, i * 5, i * 5 + 5) }))],
  [...[0, 1, 2, 3, 4, 5].map(i => ({ at: O, turns: true, mid: i * Math.PI / 3, truss: true, draw: b => truss(b, i) })), ...[0, 1, 2, 3, 4, 5].map(i => ({ at: O, turns: true, mid: (CUT[i] + CUT[i + 1]) / 26 * Math.PI, draw: (b, l) => ring(b, l, 430, 60, 90, 26, i => i % 13 === 4 || i % 13 === 5 || i % 13 === 10, CUT[i], CUT[i + 1]) }))],
]
const hull = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, emissive: 0x15161b, fog: false }), light = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false })
const o = new THREE.Group(), turning = new THREE.Group(); o.add(turning)
let made = -1, put = []
export function assemble(n) { // the first n parts, as one mesh each for what stands still and what turns
  station.built = n; if (made === n) return; made = n
  for (const m of put) { m.removeFromParent(); m.geometry.dispose() } put = []; const kinds = [0, 1, 2, 3].map(() => new Build()), all = PARTS.slice(0, n).flat()
  for (const p of all) p.draw(kinds[p.turns ? 2 : 0], kinds[p.turns ? 3 : 1])
  kinds.forEach((b, i) => { if (!all.some(p => i < 2 ? !p.turns : p.turns) || i === 1 && n < 2) return; const m = b.mesh(i % 2 ? light : hull); m[i % 2 ? 'castShadow' : 'receiveShadow'] = i % 2 === 0; put.push(m); (i > 1 ? turning : o).add(m) })
}
export function piece(p) { // one by itself, hung from where it hinges
  const b = new Build(), l = new Build(), g = new THREE.Group(); p.draw(b, l); g.position.set(...p.at); g.add(b.mesh(hull)); const m = l.mesh(light); if (m.geometry.attributes.position?.count) { m.castShadow = false; g.add(m); g.lit = m }
  for (const c of g.children) c.position.set(-p.at[0], -p.at[1], -p.at[2]); (p.turns ? turning : o).add(g); g.home = g.position.clone(); g.part = p; return g
}
export { turning }
assemble(5)
const star = new THREE.Mesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: 0xfffdf5, fog: false })) // far off it is a bright point of light
o.visible = star.visible = false; scene.add(o, star)
export const model = o
export { block, beam, ring, hull, light, WHITE, PALE, GREY, BLACK, COAL, GLASS, WARM, COLD } // moonbase.js is built the same way

export function stepStation(dt, now) { // now: the time everyone shares. It is followed smoothly, because it does not tick as evenly as the game
  const s = station; s.t = s.t === null || Math.abs(now - s.t) > 1 ? now : s.t + dt + (now - s.t - dt) * .02
  const k = s.t / LAP * Math.PI * 2 % (Math.PI * 2), x = Math.sin(k) * AWAY, z = -1500 - Math.cos(k) * AWAY
  s.d = Math.hypot(x - s.p.x, z - s.p.z) > 100 ? null : [x - s.p.x, z - s.p.z, k + Math.PI / 2 - s.a]; s.p.set(x, s.p.y, z); s.a = k + Math.PI / 2
  s.v.set(Math.sin(s.a), 0, -Math.cos(s.a)).multiplyScalar(AWAY * Math.PI * 2 / LAP); s.spin = s.t * SPIN % (Math.PI * 2)
}
const v = new THREE.Vector3(), turn = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0)
// Whoever is close moves along with it, so a jet's own speed is its speed past the station
export function carry(f) {
  if (!station.built) { station.near = false; f.drift = 0; return }
  const s = station, near = s.near = f.pos.distanceTo(s.p) < 3000, k = s.d ? 1 - smoothstep(f.pos.distanceTo(s.p), 5000, 30000) : 0; f.drift = k; if (!k) return
  const [x, z, a] = s.d; f.pos.x += x * k; f.pos.z += z * k; if (!near) return
  v.subVectors(f.pos, s.p); turn.setFromAxisAngle(UP, -a); v.applyQuaternion(turn); f.pos.copy(s.p).add(v); f.vel.applyQuaternion(turn); f.q.premultiply(turn); if (f.landed) f.heading += a
}
export const local = (p, out = v) => { const x = p.x - station.p.x, z = p.z - station.p.z, s = Math.sin(station.a), c = Math.cos(station.a); return out.set(x * c + z * s, p.y - station.p.y, z * c - x * s) }
export const place = (x, y, z) => new THREE.Vector3(station.p.x + x * Math.cos(station.a) - z * Math.sin(station.a), station.p.y + y, station.p.z + x * Math.sin(station.a) + z * Math.cos(station.a))
export const onStrip = p => { local(p); return station.built > 1 && Math.abs(v.x) < WIDE && Math.abs(v.z) < LONG && Math.abs(v.y) < 8 }
const at = new THREE.Vector3()
// The deck as the wheels feel it. On the way in it seems to go on a little lower down, so that the wheels come out in time
export function floor(x, z) { if (station.built < 2) return -1e5; at.set(x, station.p.y, z); local(at); return Math.abs(v.x) < WIDE && Math.abs(v.z) < LONG ? station.p.y : Math.abs(v.x) < 120 && Math.abs(v.z) < LONG + 600 ? station.p.y - 30 : -1e5 }
function solid({ x, y, z }) {
  const Z = Math.abs(z), X = Math.abs(x), n = station.built
  if (Z < 520 && Math.hypot(x, y + 38) < 24) return n > 0
  if (Z < LONG && X < WIDE + 3 && y < -.8 && y > -22) return n > 1
  if (x > 51 && x < 77 && z > -174 && z < -126 && y > -8 && y < 50) return n > 1
  if (X > 86 && X < 444 && Math.abs(Z - 440) < 58 && Math.abs(y + 24 - (z - Math.sign(z) * 440) * Math.tan(TILT)) < 4) return n > 2
  if (Z > 48 || n < 4) return false
  const r = Math.hypot(x, y); if (n > 4 && r > 397 && r < 465 || Z < 33 && r > 219 && r < 268 || Z < 18 && r > 205 && r < 220) return true
  const a = Math.atan2(x, y); if (Z < 15 && r > 267 && r < 400) return n > 4 && Math.abs(Math.sin((a - station.spin) * 3)) * r / 3 < 10
  return r < 206 && y < -30 && STRUTS.some(b => Math.abs(Math.sin(a - b)) * r < 6 && Math.cos(a - b) > 0)
}
// Did anything between two places run into it? Both are where they are now, in the station's own axes, because at Mach 30 one step is longer than a ring is thick
export function hit(from, to) {
  const n = Math.min(80, Math.ceil(from.distanceTo(to) / 5)) || 1
  for (let i = 1; i <= n; i++) if (solid(at.lerpVectors(from, to, i / n))) return true
  return false
}
const FAR = 2400
export function drawStation() { // the lens only sees 4,000 units, so further off it is drawn closer and smaller: it looks the same
  if (aloft(camera.position.y) || !station.built && !o.busy) { o.visible = star.visible = shade.on = false; return }
  const d = v.subVectors(station.p, camera.position).length(), k = Math.min(1, FAR / d); o.visible = d < 60000; shade.on = d < 3000
  if (o.visible) { o.position.copy(camera.position).addScaledVector(v, k); o.scale.setScalar(k); o.rotation.y = -station.a; turning.rotation.z = -station.spin - (o.lag ?? 0) }
  star.visible = d > 9000 && (camera.position.y > HIGH || clock.dark > .3 && clock.storm < .5); if (star.visible) { star.position.copy(camera.position).addScaledVector(v, 2900 / d); star.scale.setScalar(clamp(26 * 9000 / d, 5.5, 14)) }
}
