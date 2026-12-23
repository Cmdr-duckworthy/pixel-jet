// Two giants cross the map for whoever feels strong enough: a rigid airship along the coast and an armoured train on the railway. Both shoot at anything that comes close and come apart piece by piece.
// Like the warships their place depends only on the time and what is broken on explosions that reach everyone, so a room sees the same. What is gone and until when is in life.dead; flak.js works their guns.
import * as THREE from 'three'
import { scene } from './render.js'
import { Build } from './jet.js'
import { box, paint, life } from './life.js'
import { surface } from './world.js'
import { hash, clamp } from './height.js'
import { wagon, armour, WAGONS } from './rail.js'
import { explode, puff, fire, bang, say } from './fx.js'

const BACK = 600, NEAR = 650, SIDE = 0x6f6b84, TOP = 0x8f8ba2, DARK = 0x474a68, INK = 0x303048, RED = 0xb83a2e, BURNT = 0x4a4252, TAU = Math.PI * 2 // BACK: seconds until a new one comes. NEAR: how close it lets you come before it shoots
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), mesh = (b, up) => { const o = b.mesh(paint); o.receiveShadow = true; o.visible = false; (up ?? scene).add(o); return o }

// The airship, after the big rigid ones of the thirties: 320 long, five sections of hull over a skeleton of rings, fins, a gondola and four engines
const R = 27, CUT = [-160, -98, -36, 26, 90, 160], girth = z => R * Math.sqrt(Math.max(.002, 1 - Math.abs((z + 14) / (z < -14 ? 147 : 175)) ** 2.4)), ring = (z, k = 1) => Array.from({ length: 12 }, (_, i) => { const a = (i + .5) / 12 * TAU, r = girth(z) * k; return [Math.sin(a) * r, Math.cos(a) * r, z] })
const skin = CUT.slice(0, 5).map((from, s) => {
  const b = new Build(), n = 4, step = (CUT[s + 1] - from) / n
  for (let k = 0; k < n; k++) { const p = ring(from + k * step), q = ring(from + (k + 1) * step); for (let i = 0; i < 12; i++) { const j = (i + 1) % 12, up = i < 2 || i > 8; b.poly([p[i], p[j], q[j], q[i]], s === 2 && k > 0 && k < 3 ? RED : up ? k % 2 ? TOP : 0x9995ab : k % 2 ? SIDE : 0x67637b) } }
  if (s === 1) b.poly([[-5, -R - .3, -88], [5, -R - .3, -88], [5, -R - .3, -40], [-5, -R - .3, -40]], DARK)
  if (s === 4) for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), n = Math.sin(a); b.slab([[8, 96], [44, 122], [44, 146], [6, 152]], 0, 2, RED, 0x8a2f30, ([r, y, z]) => [r * n + y * c, r * c - y * n, z]) }
  return mesh(b)
})
const bones = CUT.slice(0, 5).map((from, s) => {
  const b = new Build(), n = 4, step = (CUT[s + 1] - from) / n
  for (let k = 0; k <= n; k++) { const p = ring(from + k * step, .97), q = ring(from + k * step + 1.6, .97); for (let i = 0; i < 12; i++) if (hash(s * 7 + k, i, 301) < .85) { const j = (i + 1) % 12; b.poly([p[i], p[j], q[j], q[i]], BURNT) } }
  for (let i = 0; i < 12; i += 2) for (let k = 0; k < n; k++) if (hash(s * 7 + k, i, 302) < .8) { const p = ring(from + k * step, .97)[i], q = ring(from + (k + 1) * step, .97)[i]; b.poly([p, [p[0] + 1.3, p[1] + 1.3, p[2]], [q[0] + 1.3, q[1] + 1.3, q[2]], q], i % 4 ? BURNT : DARK) }
  for (let i = 0; i < 5; i++) { const h = q => hash(s, i, q) - .5, z = from + 10 + (h(303) + .5) * 40; b.poly([[h(304) * 40, h(305) * 40, z], [h(306) * 44, h(307) * 44, z + 9], [h(308) * 44, h(309) * 44, z + 16]], i % 2 ? SIDE : INK) } // scraps of skin
  return mesh(b)
})
const pod = new Build().loft([[-9, 1.4, 1.4, -1.4], [-6, 3.4, 3.4, -3.4], [5, 3.2, 3.2, -3.2], [9, 1, 1, -1]], DARK, INK), cabin = new Build().loft([[-15, 2, 1.5, -2], [-11, 4.6, 3, -4.5], [11, 4.6, 3, -4.5], [15, 2.4, 3, -1.5]], TOP, SIDE).loft([[-13.6, 4, .8, -1.6], [-10.5, 4.8, .8, -1.6], [10.5, 4.8, .8, -1.6]], INK)
for (const s of [-1, 1]) box(pod, s * -4.5, -.4, 0, 6, .8, 3, INK)
const screw = new Build(); for (const a of [0, 1, 2]) screw.slab([[-.5, -8], [.5, -8], [.5, 8], [-.5, 8]], 0, .3, INK, INK, ([x, y, l]) => [x * Math.cos(a * 1.05) - l * Math.sin(a * 1.05), x * Math.sin(a * 1.05) + l * Math.cos(a * 1.05), y])

// The train: an engine and five wagons, all plate and rivets. Guns on 1, 3 and 5
const plated = Array.from({ length: WAGONS }, (_, i) => {
  const b = new Build()
  if (!i) { b.loft([[-14, 1.2, 3.4, .8], [-11, 3.5, 5, .7]], RED, 0x8a2f30).loft([[-11, 3.2, 7, .8], [3, 3.4, 7.4, .8]], DARK, INK).loft([[3, 3.8, 9.4, .8], [12, 3.8, 9.2, .8]], SIDE, DARK); box(b, 0, 7, -7, 2, 3.4, 2, INK); box(b, 0, 6.6, -10.9, 1.6, 1.2, .6, 0xffd070); box(b, 0, 6.6, 6, 7.8, 1.2, 4, INK) }
  else { b.loft([[-11.6, 3.7, 7.4, .8], [11.6, 3.7, 7.4, .8]], i % 2 ? SIDE : 0x7a7690, DARK); box(b, 0, 7.2, 0, 5, .8, 22, DARK); for (const s of [-1, 1]) for (let k = -2; k < 3; k++) box(b, s * 3.7, 4.4, k * 4.2, .4, .8, 2, INK); box(b, 0, 2, 0, 7.7, .8, 23.4, RED) }
  return mesh(b)
})

const top = new Build().loft([[-3, 2.4, 3.2, 0], [3, 2.8, 3.2, 0]], RED, 0x8a2f30).mesh(paint).geometry, barrels = new Build().loft([[-11, .45, .45, -.45], [1, .6, .6, -.6]], INK, INK, -1).loft([[-11, .45, .45, -.45], [1, .6, .6, -.6]], INK, INK, 1).mesh(paint).geometry
function mount(k, ship, sec, x, y, z, flip) { // the same shape as the turrets in fleet.js
  const o = new THREE.Group(), t = new THREE.Mesh(top, paint), gun = new THREE.Mesh(barrels, paint); gun.position.set(0, 1.8, -2); t.add(gun); t.scale.setScalar(1.3); o.add(t); o.visible = false; scene.add(o)
  return { k, ship, sec, at: V(x, y, z), faces: 0, flip, o, top: t, gun, yaw: 0, up: 0, low: flip ? -.2 : -.5, p: V(), v: V(), hp: 0, foe: true, ground: true, side: 1, cool: 2 + sec, left: 0, out: false, back: BACK, range: 760, blind: 4, free: true, name: '' }
}
const zep = { k: 'zep', x: 0, y: 0, z: 0, a: 0, size: 1, far: 1e9, on: false, wild: false, hit: -99 }, train = { k: 'armour', x: 0, y: 0, z: 0, a: 0, size: .6, far: 1e9, on: false, wild: false, hit: -99 }
export const giants = { zep, train, list: [zep, train], met: 0 } // met: which of them have been announced
const carts = [1, 3, 5].map(i => ({ a: 0, i, get wild() { return train.wild } }))
export const giantGuns = [mount('zt0', zep, 1, 0, R, -66), mount('zt1', zep, 3, 0, R - 1, 58), mount('zt2', zep, 2, 0, -R - 4, -6, true), ...carts.map((c, i) => mount('at' + i, c, c.i, 0, 8, 0))]

// Everything that can be broken. hard: the damage it takes. at: where it is on the airship, as one or two upright cylinders
const part = (k, hard, at, w, h, more) => ({ k, hard, hurt: 0, at, w, h, ...more })
const hulls = CUT.slice(0, 5).map((z, i) => part('z' + i, 150, [.27, .73].map(u => V(0, -girth(z + (CUT[i + 1] - z) * u), z + (CUT[i + 1] - z) * u)), i % 4 ? 26 : 22, 0, { boom: 46, i }))
const pods = [[-1, -66], [1, -66], [-1, 58], [1, 58]].map(([s, z], i) => part('zp' + i, 60, [V(s * 32, -14, z)], 8, 8, { boom: 24, sec: z < 0 ? 1 : 3, o: mesh(pod), screw: mesh(screw) })), gondola = part('zg', 90, [V(0, -R - 3, -92)], 12, 9, { boom: 30, sec: 1, o: mesh(cabin) })
const wagons = plated.map((o, i) => part('a' + i, i ? 80 : 200, null, 9, 9, { boom: i ? 30 : 44, o, i, x: 0, y: 0, z: 0, a: 0, tip: 0 })), all = [...hulls, ...pods, gondola, ...wagons]
Object.assign(giants, { hulls, pods, wagons })
const gone = p => life.dead.has(p.k), since = p => life.t - life.dead.get(p.k) + BACK, lost = () => hulls.filter(gone)
const bear = (p, own) => (r, at) => { // a blast: whether it still holds. Less of it reaches the parts next door
  own.hit = life.t; if ((p.hurt += r * (1 - Math.min(1, ...p.things.map(o => Math.max(0, Math.hypot(at.x - o.x, at.z - o.z) - o.w) / r / .7)))) < p.hard) return true
  p.points = 1000; p.text = ''
  if (own === zep ? !gone(zep) && p.i !== undefined && lost().length > 1 : !p.i && !gone(train)) { life.dead.set(own.k, life.t + BACK); p.points = 6000; p.text = own === zep ? 'AIRSHIP DOWN' : 'ARMOURED TRAIN DOWN' }
  return false
}
const chip = p => n => { if ((p.shots = (p.shots ?? 0) + n) < 9) return false; p.shots = 0; return true } // guns: every ninth round counts as a small blast
for (const p of all) { const own = wagons.includes(p) ? train : zep; p.things = (p.at ?? [0]).map(() => ({ k: p.k, kind: own === zep ? 'airship' : 'armour', x: 0, y: 0, z: 0, w: p.w, h: p.h, boom: p.boom, back: BACK, foe: true, bear: bear(p, own), chip: chip(p), own: p })) }
life.giants = { reset() { for (const p of all) p.hurt = 0; zep.hit = train.hit = -99; zep.crashed = false } }

const M = new THREE.Matrix4(), T = new THREE.Matrix4(), P = V(), Q = new THREE.Quaternion(), S = V(), PATH = [1300, -2300, 1250, 2000], HIGH = 300, SPEED = 26
const place = (o, m) => { m.decompose(o.position, o.quaternion, o.scale); o.visible = true }
const cutAt = () => { const l = lost().map(p => p.i); return l.length ? l.reduce((a, b) => Math.abs(b - 2) < Math.abs(a - 2) ? b : a) : 2 }
// Where a part of the airship is: with the ship, or with the half of it that is going down
function stand(sec, x, y, z, out) {
  out.makeRotationY(-zep.a).setPosition(zep.x, zep.y, zep.z); const d = zep.down
  if (d > 0) { const bow = sec < zep.cut, hinge = bow ? CUT[zep.cut] : CUT[zep.cut + 1], u = Math.min(1, d / 11), low = 1.6 * d * d + d * 4; out.multiply(T.makeTranslation(0, -low, hinge + (bow ? -d : d) * 2.2)).multiply(T.makeRotationX((bow ? 1 : -1) * .75 * u * u)).multiply(T.makeRotationZ((bow ? .35 : -.5) * u)).multiply(T.makeTranslation(0, 0, -hinge)) }
  return out.multiply(T.makeTranslation(x, y, z))
}
function drop(p, x, y, z) { // broken off: falls away turning over, and goes up in smoke where it lands
  const d = since(p), low = 14 * d * d + 3 * d; if (d > 12) { p.o.visible = false; return }
  if (y - low < surface(x, z)) { if (!p.landed) { p.landed = true; if (d < 11.5) bang(V(x, surface(x, z) + 2, z), 22, false) } p.o.visible = false; return }
  p.landed = false; p.o.visible = true; p.o.position.set(x + d * 5, y - low, z); p.o.rotation.set(d * 1.3, d * .8, d * 1.9); if (Math.random() < .5) puff(p.o.position.x, p.o.position.y, p.o.position.z, 4, 4, 0x3a3042, 5)
}
let was = false
export function stepGiants(t, dt, f, on, alive) { // on: there are giants in this kind of game. t: the same for everyone in a room
  armour.on = on; if (!on) { if (was) { for (const o of [...skin, ...bones, ...plated, gondola.o, ...pods.flatMap(p => [p.o, p.screw]), ...giantGuns.map(g => g.o)]) o.visible = false; for (const g of giantGuns) g.off = true; zep.on = train.on = zep.wild = train.wild = was = false } return }
  was = true; for (const p of all) if (p.hurt >= p.hard && !gone(p) || gone(p) && life.dead.get(p.k) <= t) { p.hurt = 0; life.dead.delete(p.k) }
  for (const b of [zep, train]) { b.down = gone(b) ? since(b) : -1; if (gone(b) && b.down > BACK) { life.dead.delete(b.k); b.down = -1; b.crashed = false; for (const p of all) if ((b === train) === wagons.includes(p)) { p.hurt = 0; life.dead.delete(p.k) } } b.on = b.down < 0 }

  // The airship
  const [cx, cz, rx, rz] = PATH, a = t * SPEED / Math.sqrt((rx * rx + rz * rz) / 2)
  if (zep.on || !zep.x) { zep.x = cx + Math.sin(a) * rx; zep.z = cz - Math.cos(a) * rz; zep.y = HIGH + Math.sin(t * .2) * 5; zep.a = Math.atan2(Math.cos(a) * rx, -Math.sin(a) * rz); zep.cut = cutAt() }
  zep.far = Math.hypot(zep.x - f.pos.x, zep.z - f.pos.z); const seen = zep.far < 3300 && zep.down < 14 && !zep.crashed
  hulls.forEach((p, i) => {
    const dead = gone(p), split = zep.down > 0 && i === zep.cut; skin[i].visible = bones[i].visible = false; if (seen && !split) { place(dead ? bones[i] : skin[i], stand(i, 0, 0, 0, M)); skin[i].castShadow = zep.far < 900 }
    p.things.forEach((o, k) => { const at = p.at[k]; stand(i, 0, 0, at.z, M); P.setFromMatrixPosition(M); o.x = P.x; o.z = P.z; o.y = P.y - (dead ? 0 : -at.y); o.h = dead ? 0 : -at.y * 2; if (!dead && zep.on) life.things.push(o) })
    if (seen && zep.far < 2400 && (dead && since(p) < 90 || zep.down >= 0 || p.hurt > p.hard * .5) && Math.random() < (dead || zep.down >= 0 ? .55 : .2)) { stand(i, (Math.random() - .5) * 30, (Math.random() - .3) * 30, CUT[i] + Math.random() * 60, M); P.setFromMatrixPosition(M); if (dead || zep.down >= 0) fire(P.x, P.y, P.z, 6, 13 + Math.random() * 9, 1); puff(P.x, P.y + 8, P.z, 16, 7, Math.random() < .5 ? 0x3a3042 : 0x5a5070, 12) }
  })
  for (const p of [...pods, gondola]) {
    const at = p.at[0], [o] = p.things; stand(p.sec, at.x, at.y, at.z, M); P.setFromMatrixPosition(M); if (p.screw) p.screw.visible = false
    if (gone(p) || !zep.on && gone(hulls[p.sec])) { if (gone(p) && seen) drop(p, P.x, P.y, P.z); else p.o.visible = false; continue }
    o.x = P.x; o.y = P.y - p.h / 2; o.z = P.z; if (zep.on) life.things.push(o)
    if (seen) { place(p.o, M); if (p.screw) { M.multiply(T.makeTranslation(0, 0, 9.4)).multiply(T.makeRotationZ(zep.on ? t * 19 % TAU : 0)); place(p.screw, M) } } else p.o.visible = false
  }
  if (zep.down > 0 && !zep.crashed) for (const [i, z] of [[0, -130], [4, 125]]) { stand(i, 0, 0, z, M); P.setFromMatrixPosition(M); const y = surface(P.x, P.z); if (P.y < y + 12) { zep.crashed = true; for (const k of [-120, -60, 0, 60, 120]) { const x = zep.x - k * Math.sin(zep.a), w = zep.z + k * Math.cos(zep.a); explode(V(x, surface(x, w) + 4, w), 60, true, 'net') } break } } // every game does this for itself

  // The train. A wagon that is hit jumps off the viaduct where it was; when the engine goes the others follow one after another
  let nearest = 1e9
  for (const p of wagons) {
    if (!gone(p)) {
      wagon(t, armour.n, p.i, p); if (!p.i) Object.assign(train, { x: p.x, y: p.y, z: p.z, a: p.a })
      if (train.down > p.i * .45) { life.dead.set(p.k, life.dead.get('armour')); p.hurt = p.hard; explode(V(p.x, p.y + 5, p.z), 30, false, 'net') }
    }
    const far = Math.hypot(p.x - f.pos.x, p.z - f.pos.z), dead = gone(p); nearest = Math.min(nearest, far); p.o.visible = far < 2600 && !(dead && since(p) > 40)
    if (!dead) { const [o] = p.things; o.x = p.x; o.y = p.y; o.z = p.z; if (train.on) life.things.push(o); if (p.o.visible) { p.o.position.set(p.x, p.y, p.z); p.o.rotation.set(p.tip, -p.a, 0, 'YXZ'); p.o.castShadow = far < 700 } p.floor = undefined; continue }
    if (!p.o.visible) continue
    const d = since(p), s = p.i % 2 ? 1 : -1, off = Math.min(d, 2.4) * 11 * s, x = p.x + Math.cos(p.a) * off, z = p.z + Math.sin(p.a) * off; p.floor ??= surface(p.x + Math.cos(p.a) * 26 * s, p.z + Math.sin(p.a) * 26 * s)
    const y = Math.max(p.floor + 2, p.y + 8 * d - 16 * d * d); p.o.position.set(x, y, z); p.o.rotation.set(0, -p.a + s * Math.min(d, 2.4) * .3, -s * Math.min(d * 1.5, 3.5), 'YXZ')
    if (far < 1500 && Math.random() < .3 * (1 - d / 40)) { fire(x, y + 5, z, 3, 7, .8); puff(x, y + 8, z, 11, 5, 0x3a3042, 12) }
  }
  train.far = nearest

  // Guns ride along. Knocked out ones are in life.dead like everything else
  for (const g of giantGuns) {
    if (g.ship === zep) { g.off = !zep.on || gone(hulls[g.sec]); stand(g.sec, g.at.x, g.at.y, g.at.z, M); if (g.flip) M.multiply(T.makeRotationZ(Math.PI)); M.decompose(g.o.position, g.o.quaternion, S); g.o.visible = seen && !g.off && !gone(g) && zep.far < 1800 }
    else { const p = wagons[g.sec]; g.ship.a = p.a; g.off = !train.on || gone(p); g.o.position.set(p.x, p.y + g.at.y - .4, p.z); g.o.rotation.set(0, -p.a, 0); g.o.visible = !g.off && !gone(g) && nearest < 1500 }
    g.p.copy(g.o.position); g.p.y += g.flip ? -2 : 2
  }
  zep.wild = zep.on && (zep.far < NEAR || t - zep.hit < 40); train.wild = train.on && (nearest < NEAR * .8 || t - train.hit < 40)
  for (const [i, b] of [zep, train].entries()) { const bit = 1 << i; if (b.on && alive && b.far < 1100 && !(giants.met & bit)) { giants.met |= bit; say(i ? 'ARMOURED TRAIN' : 'ENEMY AIRSHIP') } else if (b.far > 2600) giants.met &= ~bit }
}
