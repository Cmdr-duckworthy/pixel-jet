// Two fleets of warships in space, broadside to broadside. Every turret, engine and core of theirs is a thing of its own to shoot off. A ship without engines loses the shield over its core, and one without a core breaks in two.
// The missions in eras.js start one; in free flight and in the career the player sometimes comes across one, see meet(). main.js calls stepArmada() (or eras.js does) once per step and drawArmada() once per picture.
import * as THREE from 'three'
import { scene } from './render.js'
import { Build } from './jet.js'
import { hull, light, block } from './station.js'
import { foes, bang, say, foeShoot, foeMissile, fire, spark, jolt } from './fx.js'
import { lockedBy } from './threat.js'
import { spawn, cast, clearFoes } from './foes.js'
import * as sfx from './audio.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), { min, max, sin, cos, sqrt, random, floor, PI } = Math, R = n => (random() - .5) * 2 * n, UP = V(0, 1, 0), O = V()
const OURS = { top: 0xe6e9f2, side: 0x9aa3b8, low: 0x5b6480, trim: 0x3f8f9c, lamp: 0x9fe8ff, fire: 0x8fdcff }, THEIRS = { top: 0x8a4a48, side: 0x5e3346, low: 0x352438, trim: 0xd9733c, lamp: 0xffb04a, fire: 0xff7a3a }
// Each kind of ship: sections [z, half width, top, bottom] from bow to stern, what stands on it [x0, x1, y0, y1, z0, z1], where the turrets, engines and the core sit, and its hull
const KINDS = {
  frigate: { long: 130, secs: [[-65, 2, 2, -2], [-44, 8, 6, -5], [0, 12, 9, -8], [40, 13, 9, -8], [58, 10, 7, -6]], decks: [[-5, 5, 8, 17, 12, 34], [-3, 3, 17, 21, 16, 26], [-24, -11, -2, 2, 14, 44], [11, 24, -2, 2, 14, 44], [-1.5, 1.5, -15, -7, 0, 30]], guns: [[0, 10, -18], [0, -9, -14, 1]], jets: [[-8, 0, 60, 4], [8, 0, 60, 4]], core: [0, 23, 21], hp: 60 },
  cruiser: { long: 270, secs: [[-135, 3, 3, -3], [-100, 13, 9, -7], [-40, 20, 14, -11], [40, 24, 16, -14], [100, 21, 14, -12], [128, 16, 11, -9]], decks: [[-9, 9, 15, 30, 30, 62], [-6, 6, 30, 39, 36, 54], [-13, 13, 13, 18, -30, 16], [-44, -22, -4, 4, 30, 100], [22, 44, -4, 4, 30, 100], [-3, 3, -28, -12, 10, 70], [-5, 5, 10, 13, -90, -48]], guns: [[0, 18, -62], [0, 21, -6], [-33, 7, 62], [33, 7, 62], [0, -16, -30, 1]], jets: [[-11, 0, 131, 7], [11, 0, 131, 7], [-33, 0, 103, 4], [33, 0, 103, 4]], core: [0, 43, 45], hp: 130 },
  flagship: { long: 560, secs: [[-280, 5, 5, -5], [-220, 24, 15, -12], [-90, 40, 24, -20], [70, 50, 28, -26], [200, 44, 25, -22], [264, 34, 19, -17]], decks: [[-16, 16, 27, 58, 70, 130], [-10, 10, 58, 78, 82, 114], [-24, 24, 22, 32, -70, 40], [-14, 14, 32, 40, -40, 20], [-92, -46, -8, 8, 60, 210], [46, 92, -8, 8, 60, 210], [-104, -92, -30, 30, 90, 180], [92, 104, -30, 30, 90, 180], [-5, 5, -56, -22, 10, 150], [-10, 10, 14, 22, -190, -110], [-30, 30, -30, -20, -60, 60]], guns: [[0, 25, -150], [0, 43, -10], [-26, 28, 150], [26, 28, 150], [-69, 11, 120], [69, 11, 120], [-20, -33, -20, 1], [20, -33, -20, 1]], jets: [[-20, 0, 270, 11], [20, 0, 270, 11], [-69, 0, 213, 8], [69, 0, 213, 8]], core: [0, 84, 98], hp: 420 },
}
const cutAt = (secs, z) => { const i = max(1, secs.findIndex(s => s[0] >= z)), [a, b] = [secs[i - 1], secs[i]], k = (z - a[0]) / (b[0] - a[0]); return a.map((v, n) => v + (b[n] - v) * k) }
const shapes = {}
export function shape(kind, C) { // the bow half, the stern half and the lights of each, made once for a colour
  const K = KINDS[kind], key = kind + C.top; if (shapes[key]) return shapes[key]; const mid = cutAt(K.secs, 6), b = [new Build(), new Build()], l = [new Build(), new Build()], S = K.long / 270
  const halves = [[...K.secs.filter(s => s[0] < 6), mid], [mid, ...K.secs.filter(s => s[0] > 6)]]
  halves.forEach((h, i) => {
    b[i].loft(h, C.top, C.side); b[i].loft(h.map(([z, w, t, u]) => [z, w * 1.03, (t + u) / 2 + 1.6 * S, (t + u) / 2 - 1.6 * S]), C.trim) // a stripe along the side
    b[i].loft([mid.map((v, n) => n ? v * .96 : v - (i ? 0 : .5)), mid.map((v, n) => n ? v * .9 : v + (i ? .5 : 0))], 0x242133)
    for (let n = 1; n < h.length; n++) { const [z, w, t, u] = h[n - 1], [y, v, s] = h[n]; for (let k = 0; k < (y - z) / (9 * S) - 1; k++) { const q = (k + .5) * 9 * S / (y - z), W = w + (v - w) * q, m = (t + u) / 2 + (s + h[n][3] - t - u) / 2 * q, Z = z + (y - z) * q; for (const e of [-1, 1]) { if ((k * 7 + n * 3 + e) % 4) block(l[i], e * W * 1.02 - .3, e * W * 1.02 + .3, m + 2.4 * S, m + 3.4 * S, Z, Z + 4 * S, C.lamp); if (k % 2) block(b[i], e * W * .6 - 2 * S, e * W * .6 + 2 * S, m - 3 * S, m + (t - m) * .92, Z, Z + 5 * S, k % 4 > 1 ? C.low : C.side) } } }
  })
  for (const [x0, x1, y0, y1, z0, z1] of K.decks) { const i = +(z0 + z1 > 12); block(b[i], x0, x1, y0, y1, z0, z1, y1 < 0 ? C.low : C.side, C.top); if (y1 - y0 > 8 * S && x1 - x0 < 40 * S && y0 > 0) block(l[i], x0 - .3, x1 + .3, y1 - 3.4 * S, y1 - 2 * S, z0 - .3, z1 + .3, C.lamp); else if (x1 < 0 || x0 > 0) block(b[i], x0 - .4, x1 + .4, (y0 + y1) / 2 - S, (y0 + y1) / 2 + S, z0 + 4, z1 - 4, C.trim) }
  for (const [x, y, z, r] of K.jets) b[1].loft([[z - r * 1.6, r * 1.25, y + r * 1.1, y - r * 1.1], [z, r * 1.05, y + r, y - r]], 0x3a3448, 0x242133, x)
  return shapes[key] = { hulls: b.map(b => b.mesh(hull).geometry), lamps: l.map(b => b.mesh(light).geometry), boxes: [...K.secs.slice(1).map((s, i) => { const p = K.secs[i]; return [-max(s[1], p[1]) * .9, max(s[1], p[1]) * .9, min(s[3], p[3]), max(s[2], p[2]), p[0], s[0]] }), ...K.decks] }
}
const inst = (b, m, n) => { const o = new THREE.InstancedMesh(b.mesh(m).geometry, m, n); o.frustumCulled = false; o.count = 0; o.visible = false; scene.add(o); return o }, ball = (r, col, m) => { const b = new Build(), n = 8; for (let i = 0; i < n; i++) for (let k = 0; k < 4; k++) { const P = (i, k) => { const a = i / n * PI * 2, h = k / 4 * PI; return [sin(h) * cos(a) * r, cos(h) * r, sin(h) * sin(a) * r] }; b.poly([P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], col) } return b }
const COUNT = 48, base = new Build(), gunB = new Build(); block(base, -4, 4, -3, 2.4, -4, 4, 0x4a4252, 0x8b8398); block(gunB, -2.4, 2.4, 1, 4.4, -3, 3, 0xb8b0c0, 0xdbd2d0); for (const s of [-1, 1]) block(gunB, s * 1.3 - .5, s * 1.3 + .5, 2.2, 3.2, -11, -3, 0x303048)
const flame = new Build().loft([[0, 1, 1, -1], [1.2, .9, .9, -.9], [5, .1, .1, -.1]], 0xffffff)
const M = { base: inst(base, hull, COUNT), gun: inst(gunB, hull, COUNT), flame: inst(flame, light, COUNT), core: inst(ball(1, 0xffffff), light, 16), shell: inst(ball(1, 0xffffff), light, 16), bolt: inst(new Build().loft([[-9, .2, .2, -.2], [0, 1, 1, -1], [9, .2, .2, -.2]], 0xffffff), light, 64) }
M.shell.material = new THREE.MeshBasicMaterial({ color: 0x6fd8ff, transparent: true, opacity: .28, depthWrite: false, fog: false }); for (const k of ['flame', 'core', 'bolt']) M[k].instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(M[k].instanceMatrix.count * 3).fill(1), 3)

// near: whether the player is there. Nobody loses a ship before that. left: how many of theirs still fly, out of total. ours: how much of the player's own fleet is left, out of 100. won: called with whether it was won, when one met by chance is over
export const armada = { on: false, met: false, haul: false, t: 0, total: 0, left: 0, ours: 100, ships: [], wait: 0, won: null, mark: { p: V(), tag: 'BATTLE' } }
// haul: there is only one ship here, theirs, and it carries people: it has no core to shoot
const A = armada, bolts = [], a = V(), b = V(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), s1 = V(), look = new THREE.Matrix4(), tint = new THREE.Color()
let fighters = [], bite = 1, bay = 0, missile = 0, hot = 1
const at = (S, [x, y, z], out) => out.set(x, y, z).applyQuaternion(S.q).add(S.p)
function ship(kind, side, x, y, z, i) {
  const K = KINDS[kind], C = side > 0 ? OURS : THEIRS, G = shape(kind, C), S = { kind, K, C, G, side, p: V(), q: new THREE.Quaternion().setFromAxisAngle(UP, (side > 0 ? -1 : 1) * PI / 2), at: V(x, y, z), i, dead: 0, hp: K.hp, full: K.hp, parts: [], o: new THREE.Group(), halves: [] }
  G.hulls.forEach((g, i) => { const h = new THREE.Group(); h.add(new THREE.Mesh(g, hull), new THREE.Mesh(G.lamps[i], light)); S.halves.push(h); S.o.add(h) }); scene.add(S.o)
  const add = (what, l, hp, size, o = {}) => { const e = { what, l, S, p: V(), v: V(), hp, full: hp, last: hp, size, side: 1, z: 1, small: true, foe: side < 0, yaw: 0, up: 0, gun: random() * 4, ...o }; S.parts.push(e); if (side < 0) foes.push(e) }
  const k = kind === 'flagship' ? 2 : 1; for (const g of K.guns) add('gun', g, 16 * k, .8); for (const j of K.jets) add('jet', j, 34 * k, .5 + j[3] * .12, { boss: true, name: 'ENGINE' }); add('core', K.core, K.hp, .7 + K.long / 330, { boss: true, small: false, name: kind.toUpperCase() })
  return S
}
export function startArmada(size, at0, met = false) { // the player's place is behind their own line. Returns it
  stopArmada(); const line = size > 1 ? [['flagship', 'cruiser', 'frigate', 'cruiser', 'frigate'], ['flagship', 'cruiser', 'cruiser', 'frigate', 'cruiser', 'frigate', 'frigate']] : [['cruiser', 'frigate', 'cruiser', 'frigate'], ['cruiser', 'frigate', 'cruiser', 'frigate']]
  Object.assign(A, { on: true, met, t: 0, c: at0.clone() }); hot = size > 1 ? 1.5 : 1; bay = 6; missile = 14; fighters = []; let n = 0
  line.forEach((l, k) => { const side = k ? -1 : 1; l.forEach((kind, i) => { const spot = (i % 2 ? 1 : -1) * ceil2(i) * (size > 1 ? 430 : 360); A.ships.push(ship(kind, side, spot + side * 60, R(60) + (i % 3 - 1) * 90, side * (kind === 'flagship' ? 820 : 620 + (i % 3) * 110), n++)) }) })
  A.total = A.left = line[1].length; const tubes = A.ships.reduce((n, S) => n + (S.side < 0 ? S.K.guns.length : 0), 0); bite = A.ships.reduce((n, S) => n + (S.side > 0 ? S.hp : 0), 0) / (270 * tubes / 5 * .6); place(); return { p: at0.clone().add(V(0, 190, 1900)), a: 0 }
}
export function hauler(path) { // path(S): puts the ship where it is
  stopArmada(); Object.assign(A, { on: true, met: false, haul: true, t: 0, c: V(), total: 1, left: 1 }); hot = 1; const S = ship('cruiser', -1, 0, 0, 0, 0), k = S.parts.findIndex(e => e.what === 'core'); gone(S.parts[k]); S.parts.splice(k, 1); S.path = path; A.ships.push(S); place()
}
const ceil2 = i => floor((i + 1) / 2)
export function stopArmada() { for (const S of A.ships) { S.o.removeFromParent(); for (const e of S.parts) gone(e) } A.ships = []; A.on = A.haul = false; bolts.length = 0; for (const o of Object.values(M)) { o.count = 0; o.visible = false } if (fighters.length) clearFoes(); fighters = [] }
const gone = e => { e.hp = Math.min(e.hp, 0); const i = foes.indexOf(e); if (i >= 0) foes.splice(i, 1) }
function place() { // both lines drift past each other and back again
  for (const S of A.ships) {
    if (S.dead) { S.dead += 1 / 60; S.p.addScaledVector(S.v, 1 / 60); S.halves.forEach((h, i) => { const u = S.dead; h.position.set(0, -u * (i ? 2 : 3), (i ? 1 : -1) * u * 5); h.rotation.set((i ? 1 : -1) * u * .03, 0, u * (i ? .05 : -.04)) }); if (S.dead > 40) S.o.visible = false }
    else if (S.path) { b.copy(S.p); S.path(S); if (A.t) (S.v ??= V()).subVectors(S.p, b).multiplyScalar(60) }
    else { const x = S.at.x + S.side * 380 * sin(A.t * .03 + .2), z = S.at.z - S.side * 120 * min(1, A.t / 60), y = S.at.y + sin(A.t * .2 + S.i) * 8; b.copy(S.p); S.p.set(x, y, z).add(A.c); if (A.t) (S.v ??= V()).subVectors(S.p, b).multiplyScalar(60) }
    S.o.position.copy(S.p); S.o.quaternion.copy(S.q); if (S.side < 0 && !S.dead || !A.t) for (const e of S.parts) at(S, e.l, e.p)
  }
}
export const slowBattle = f => { if (!A.on || A.haul) return Infinity; const d = f.pos.distanceTo(A.c) - 1500; const { agile = 1 } = f.spec; return 330 * agile ** .5 + min(max(0, d) * .9, sqrt(3000 * agile * max(0, d))) } // no faster than what it can still stop from
export function struckArmada(p) { // is a point inside a ship?
  if (!A.on) return false
  for (const S of A.ships) { if (S.dead > 6 || a.subVectors(p, S.p).lengthSq() > (S.K.long * .6) ** 2) continue; a.applyQuaternion(q.copy(S.q).invert()); for (const [x0, x1, y0, y1, z0, z1] of S.G.boxes) if (a.x > x0 && a.x < x1 && a.y > y0 && a.y < y1 && a.z > z0 && a.z < z1) return true }
  return false
}
function lose(S) {
  S.dead = .01; S.v ??= V(); for (const e of S.parts) gone(e); for (const h of S.halves) h.children[1].visible = false
  const long = S.K.long, big = S.kind === 'flagship'; bang(S.p.clone(), big ? 190 : long * .45, false); S.pops = big ? 16 : 7; S.pop = .1; jolt(big ? 1.4 : .7)
  if (S.side < 0) { A.left--; say(A.left ? `${S.kind.toUpperCase()} DESTROYED. ${A.left} LEFT` : 'THE LAST ONE IS GONE') } else say(`WE LOST A ${S.kind.toUpperCase()}`)
}
function shoot(from, to, side, hit) { const d = from.distanceTo(to), i = bolts.length < 64 ? bolts.length : -1; if (i < 0) return; const v = to.clone().sub(from).normalize(), r = new THREE.Quaternion().setFromRotationMatrix(look.lookAt(O, v, UP)); for (let k = 0; k < 3 && bolts.length < 64; k++) bolts.push({ p: from.clone().addScaledVector(v, -k * 45).add(s1.set(R(3), R(3), R(3))), v, left: d + k * 45, side, hit: k ? null : hit, r }) } // three in a row, and the first one counts
export function stepArmada(dt, f, alive) {
  if (!A.on) return; A.t += dt; A.near = !A.met || f.pos.distanceTo(A.c) < 15000; place(); const live = A.ships.filter(S => !S.dead), foesLeft = live.filter(S => S.side < 0), ours = live.filter(S => S.side > 0)
  for (const S of A.ships) if (S.pops > 0 && (S.pop -= dt) <= 0) { S.pop = .16 + random() * .25; S.pops--; at(S, [R(S.K.long * .06), R(8), R(S.K.long * .45)], a); bang(a.clone(), S.K.long * (.08 + random() * .1), false) }
  for (const S of foesLeft) {
    const engines = S.parts.filter(e => e.what === 'jet' && e.hp > 0).length
    for (const e of S.parts) {
      if (e.v) e.v.copy(S.v ?? O); const most = e.boss ? 60 : 1e9; let loss = e.last - e.hp; if (loss > most) loss = most // one enormous bomb is not enough
      if (e.what === 'core' && engines) loss *= .2; e.hp = e.last - loss; e.last = e.hp
      if (e.hp <= 0 && !e.out) { e.out = true; gone(e); if (e.what === 'core') { lose(S); break } bang(e.p.clone(), e.what === 'jet' ? 30 : 15, false); if (e.what === 'jet') say(engines > 1 ? 'ENGINE GONE' : A.haul ? 'THEY ARE DRIFTING' : 'THEIR SHIELD IS DOWN') }
      if (e.out && e.what !== 'core' && random() < dt * 5) fire(e.p.x, e.p.y, e.p.z, 5, 6, .7)
      if (e.what === 'gun' && !e.out) turret(e, S, dt, f, alive, ours)
    }
  }
  for (const S of ours) for (const e of S.parts) if (e.what === 'gun') { at(S, e.l, e.p); if ((e.gun -= dt) <= 0 && foesLeft.length) { e.gun = 3.5 + random() * 3; const T = foesLeft[floor(random() * foesLeft.length)], k = T.parts.filter(p => p.what !== 'core' && !p.out), to = k[floor(random() * k.length)]; e.to = T.p; if (to) shoot(e.p, a.copy(to.p).add(b.set(R(12), R(9), R(12))), 1, () => { if (to.hp > to.full * .45) to.hp -= 1.5 }) } }
  for (let i = bolts.length - 1; i >= 0; i--) { const o = bolts[i], d = 900 * dt; o.p.addScaledVector(o.v, d); if ((o.left -= d) <= 0) { o.hit?.(); for (let k = 0; k < 4; k++) spark(o.p.x, o.p.y, o.p.z, R(40), R(40), R(40), { size: 1.6, life: .5, g: 0, color: o.side > 0 ? 0x9fe8ff : 0xffb04a }); if (random() < .3) fire(o.p.x, o.p.y, o.p.z, 4, 8, .6); bolts.splice(i, 1) } }
  for (const S of ours) if (S.hp <= 0) lose(S)
  const all = A.ships.filter(S => S.side > 0); A.ours = 100 * all.reduce((n, S) => n + max(0, S.hp), 0) / all.reduce((n, S) => n + S.full, 0)
  if (A.haul) return
  // Fighters out of whatever they have left, and missiles from the big ones
  fighters = fighters.filter(e => e.o.visible && e.hp > 0); const near = foesLeft.filter(S => S.p.distanceTo(f.pos) < 2600).sort((s, t) => s.p.distanceToSquared(f.pos) - t.p.distanceToSquared(f.pos))
  if (alive && near.length && (bay -= dt) <= 0) { bay = 7 / hot; if (fighters.length < 2 * hot) { const e = spawn(f, 1200); if (e) { cast(e, 64, { slow: 1.15, skill: .8 * hot, guns: true }); e.war = true; e.turn = 1.7; e.p.copy(near[0].p).add(a.set(R(40), -50, R(40))); e.d.subVectors(f.pos, e.p).normalize(); fighters.push(e) } } }
  const heavy = near.find(S => S.kind !== 'frigate' && S.parts.some(e => e.what === 'gun' && !e.out)); if (alive && heavy && heavy.p.distanceTo(f.pos) < 1800) { missile -= dt; if (missile < 1.5 && missile % .5 < dt) lockedBy(heavy.p); if (missile <= 0) { missile = 11 / hot; a.copy(heavy.p).setY(heavy.p.y + 60); foeMissile(a.clone(), b.subVectors(f.pos, a).normalize(), 'me') } }
  if (!A.met) return
  if (!A.left) finish(true); else if (!ours.length) finish(false); else if (!A.keep && f.pos.distanceTo(A.c) > 150000) finish(null)
  if (A.over && (A.over += dt) > 30 || A.over && f.pos.distanceTo(A.c) > 20000) { stopArmada(); A.over = 0 }
}
function finish(won) { if (A.over) return; A.over = .01; A.met = 'done'; A.wait = 900 + random() * 900; if (won !== null) { won ? sfx.fanfare(true) : sfx.drain(); A.won?.(won) } }
function turret(e, S, dt, f, alive, ours) { // the player first, when they are close enough and in sight of it
  const d = e.p.distanceTo(f.pos), up = e.l[3] ? -1 : 1, me = alive && d < 1050 && (f.pos.y - e.p.y) * up > -d * .25; e.gun -= dt
  if (me) { e.to = f.pos; if (e.gun <= 0) { e.burst = (e.burst ?? 0) + 1; e.gun = e.burst % 4 ? .15 : (2.6 + random() * 1.6) / hot; a.subVectors(f.pos, e.p).addScaledVector(f.vel, d / 620).normalize(); a.x += R(.03); a.y += R(.03); a.z += R(.03); foeShoot({ p: b.copy(e.p).setY(e.p.y + up * 4).clone(), d: a.normalize().clone() }) } return }
  if (e.gun <= 0 && ours.length) { e.gun = 3.5 + random() * 3; const T = ours[floor(random() * ours.length)]; e.to = T.p; const yes = random() < .6; shoot(e.p, at(T, [R(T.K.long * .06), R(8), R(T.K.long * .45)], b), -1, () => { if (yes && A.near) T.hp -= bite }) }
}
// Now and then a battle is going on somewhere in space. quiet: nothing else is. far: a place to have it, ahead of the player
export function meet(dt, f, quiet) {
  if (A.on || !quiet || !f.space) return; A.wait ||= 420 + random() * 600; if ((A.wait -= dt) > 0) return
  encounter(f); say('A BATTLE AHEAD. THE WHITE SHIPS ARE OURS')
}
export function encounter(f, low = 0) { const v = f.speed; a.set(0, 0, -1).applyQuaternion(f.q).setY(0).normalize(); startArmada(f.spec.guard ? 2 : 1, b.copy(f.pos).addScaledVector(a, 9000 + v * v / 3000 / (f.spec.agile ?? 1)).setY(max(low, f.pos.y - 100)), true); A.over = 0; A.keep = !!low; // a fast ship gets more room to slow down in. low: over a world, where it stays put until it is decided or they leave
  A.mark.p.copy(A.c); sfx.alarm() }
export const hideArmada = () => { for (const S of A.ships) S.o.visible = false; for (const o of Object.values(M)) o.visible = false }
export function drawArmada(t) {
  if (!A.on) return; const n = { base: 0, gun: 0, flame: 0, core: 0, shell: 0, bolt: 0 }, put = (k, p, r, s, col) => { const i = n[k]; if (i >= M[k].instanceMatrix.count) return; M[k].setMatrixAt(i, m.compose(p, r, s)); if (col !== undefined) M[k].setColorAt(i, tint.set(col)); n[k]++ }
  for (const S of A.ships) {
    S.o.visible = S.dead < 40; if (S.dead) continue; const engines = S.parts.some(e => e.what === 'jet' && !e.out)
    for (const e of S.parts) {
      if (e.out) continue; const big = S.kind === 'flagship' ? 2 : S.kind === 'cruiser' ? 1.3 : 1; if (S.side > 0) at(S, e.l, e.p)
      if (e.what === 'gun') { a.copy(e.to ?? S.p).sub(e.p); const up = e.l[3] ? -1 : 1; if (!e.to) a.set(0, 0, -1).applyQuaternion(S.q); q.copy(S.q); if (up < 0) q.multiply(e.flip ??= new THREE.Quaternion().setFromAxisAngle(V(0, 0, 1), PI)); put('base', e.p, q, s1.setScalar(big)); look.lookAt(O, a, b.set(0, up, 0)); e.aim ??= new THREE.Quaternion().copy(q); e.aim.slerp(q.setFromRotationMatrix(look), .08); put('gun', e.p, e.aim, s1.setScalar(big)) }
      else if (e.what === 'jet') { const r = e.l[3]; put('flame', e.p, S.q, s1.set(r, r, r * (1.1 + .12 * sin(t * 31 + e.l[0]))), S.C.fire) }
      else { const r = big * 5; put('core', e.p, S.q, s1.setScalar(r * (.85 + .1 * sin(t * 5 + S.i))), S.side > 0 ? 0x9fe8ff : engines ? 0xffb04a : t % .4 < .2 ? 0xffffff : 0xff4a30); if (engines) put('shell', e.p, S.q, s1.setScalar(r * 1.5)) }
    }
  }
  for (const o of bolts) put('bolt', o.p, o.r, s1.set(2, 2, 2.2), o.side > 0 ? 0x9fe8ff : 0xff8a3a)
  for (const k in M) { M[k].count = n[k]; M[k].visible = n[k] > 0; M[k].instanceMatrix.needsUpdate = true; if (M[k].instanceColor) M[k].instanceColor.needsUpdate = true }
}
