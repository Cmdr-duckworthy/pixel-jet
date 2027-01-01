// The six daily jobs, one a day in turn. daily.js starts them, starts them again after a crash, and hands out the mark; this file is only what happens in each.
// at: where the red smoke stands. start(f): sets everything up and says where the jet begins, { p, a, v }. step: { say, lost, won, gold } as they come. gold: the dare was done too.
// far: how far away from `at` counts as having left. stop(): tidies up
import * as THREE from 'three'
import { scene } from './render.js'
import { Build, makeMat, jetModel, paint } from './jet.js'
import { box, life, gone, cables } from './life.js'
import { surface, detail } from './world.js'
import { height, CITIES, CARRIER, VOLCANO, deck } from './height.js'
import { bombMesh } from './tupolev.js'
import { canopy } from './eject.js'
import { WAGONS, wagon, loose, at as railAt, slope, railNear } from './rail.js'
import { spanOf, STRETCH, inTunnel } from './spans.js'
import { runaway } from './missions.js'
import { volcano } from './volcano.js'
import { COURSES } from './racemap.js'
import { LOOK } from './rival.js'
import { explode, bang, puff, fire, spray, spark, chunksPool, jolt, buzz, hurt, light, player } from './fx.js'
import * as sfx from './audio.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = a => (Math.random() - .5) * 2 * a, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), { clamp } = THREE.MathUtils, UP = V(0, 1, 0), v = V(), w = V(), Q = new THREE.Quaternion(), TAU = Math.PI * 2
export const hands = { full: false, let: false } // full: something hangs from the jet, so the gun button lets go of it. let: it was pressed
const once = make => { let o; return () => o ??= make() } // nothing is built before the day it is needed
const add = o => { o.visible = false; scene.add(o); return o }
const CITY = CITIES[0]

// 1. The biggest bomb there is comes down over the city under a parachute. Catch it by the cords, tow it out to sea, let go, and get away
const ROPE = 20, bomb = once(() => { const o = add(bombMesh(makeMat(0xffffff))), cloth = add(canopy()), rope = new Build(); o.scale.setScalar(2.2); cloth.scale.setScalar(3.2); box(rope, 0, 0, -.5, .35, .35, 1, 0xf3e4cf); return { o, cloth, rope: add(rope.mesh(makeMat(0xffffff))), p: V(), v: V() } })
const big = {
  name: 'The Big One', at: { x: CITY.x, z: -900 }, far: 9000, call: "THEY'VE DROPPED A GIANT BOMB OVER THE CITY. CATCH IT BY THE PARACHUTE CORDS", dare: "BET YOU CAN'T DROP IT IN THE VOLCANO",
  start() {
    const b = bomb(); b.p.set(CITY.x, 620, CITY.z); b.v.set(0, 0, 0); Object.assign(b, { held: false, free: 0, tick: 0, over: 0, sink: 0, gold: false }); hands.full = hands.let = false; volcano.hold = null
    return { p: V(this.at.x, 500, this.at.z), a: 0, v: 170 }
  },
  step(dt, t, f, alive) {
    const b = bomb(); if (b.over) { b.over += dt; if (b.gold && volcano.hold !== null) volcano.hold += dt; return b.over > 8 && alive ? { won: b.gold ? "YOU PUT IT IN THE VOLCANO! YOU'RE ACTUALLY INSANE" : 'YOU DID IT! NOBODY IN THE CITY EVEN KNOWS', gold: b.gold } : null }
    if ((b.tick -= dt) <= 0) { b.tick = b.free ? .28 : b.held ? .7 : 1.1; sfx.beep(b.free ? 1500 : 1150, .05, .06, b.p); spark(b.p.x, b.p.y + 6, b.p.z, 0, 0, 0, { size: b.held ? 2 : 9, life: .22, color: 0xff4030, spin: 0 }) }
    let say; const floor = surface(b.p.x, b.p.z)
    if (b.held) {
      if (!alive) { b.held = hands.full = false; b.free = .01 } else {
        const k = f.vel.length() / 100; f.vel.multiplyScalar(1 - .085 * k * dt); f.vel.y -= 3.5 * dt // twenty-seven tonnes on a string
        b.v.y -= 24 * dt; b.v.multiplyScalar(1 - .35 * dt); b.p.addScaledVector(b.v, dt); v.subVectors(b.p, f.pos); const d = v.length(); if (d > ROPE) { v.divideScalar(d); b.p.copy(f.pos).addScaledVector(v, ROPE); const out = w.subVectors(b.v, f.vel).dot(v); if (out > 0) b.v.addScaledVector(v, -out) }
        if (Math.random() < dt * 1.2) sfx.creak(.5)
        if (hands.let) { b.held = hands.full = false; b.free = .01; sfx.snap(); sfx.whoosh(); jolt(.5); buzz(60, 1); f.vel.y += 8; say = 'NOW GET OUT OF THERE!' } }
    } else {
      if (b.free) b.free += dt
      b.v.x *= 1 - dt * .6; b.v.z *= 1 - dt * .6; b.v.y += ((b.free ? b.free > 1 ? -40 : -60 : -7.5) - b.v.y) * Math.min(1, dt * 1.4); b.p.addScaledVector(b.v, dt)
      if (!b.free && alive && flat(f.pos, b.p) < 23 && f.pos.y > b.p.y - 5 && f.pos.y < b.p.y + 36) { b.held = hands.full = true; b.v.copy(f.vel).multiplyScalar(.4); f.vel.multiplyScalar(.72); sfx.ratchet(); sfx.clunk(); sfx.whoosh(); jolt(1); buzz(140, 1); say = "YOU'VE GOT IT! TOW IT OUT TO SEA. THE GUN BUTTON LETS GO" }
    }
    hands.let = false
    const drop = b.p.y < floor + (b.free || b.held ? 5 : 130)
    if (drop && b.sink < 4 && flat(b.p, VOLCANO) < 330 && b.free) { b.sink += dt; b.p.y = floor + 4; b.v.set(0, 0, 0); b.tick = Math.min(b.tick, .12); fire(b.p.x + R(12), b.p.y, b.p.z + R(12), 9, 20, .8) } // it sinks into the lava first
    else if (drop) { // where it went off decides how it went
      const p = b.p.clone(), hole = flat(p, VOLCANO) < 330, far = flat(p, CITY); this.hide(); b.over = .01; hands.full = false; b.gold = hole; explode(p.setY(Math.max(p.y, floor + 20)), 1100); if (hole) volcano.hold = 0
      if (!hole && far < 1750) { this.ruin = true; return { lost: "OH NO. THE CITY. IT'S GONE" } } if (!hole && height(p.x, p.z) > 0) { this.ruin = true; return { lost: 'THERE WERE PEOPLE THERE! I SAID THE SEA!' } }
      return { say }
    }
    b.o.visible = true; b.o.position.copy(b.p); b.o.quaternion.slerp(Q.setFromUnitVectors(w.set(0, 0, 1), b.held ? v.subVectors(f.pos, b.p).normalize() : UP), Math.min(1, dt * 4)); b.cloth.visible = true
    const open = b.held ? .22 : 1, up = b.held ? v.copy(f.vel).normalize().negate() : UP; b.cloth.position.copy(b.p).addScaledVector(up, b.held ? 4 : 5); b.cloth.quaternion.slerp(Q.setFromUnitVectors(UP, up), Math.min(1, dt * 5)); b.cloth.scale.set(3.2 * open, 3.2 * (b.held ? .7 : 1), 3.2 * open)
    if (b.rope.visible = b.held) { b.rope.position.copy(f.pos); v.subVectors(b.p, f.pos); b.rope.scale.set(1, 1, v.length()); b.rope.quaternion.setFromUnitVectors(w.set(0, 0, -1), v.normalize()) }
    return { say }
  },
  peek: bomb,
  hide() { const b = bomb(); b.o.visible = b.cloth.visible = b.rope.visible = false; hands.full = false }, stop() { this.hide(); if (volcano.hold !== null) volcano.rest = true },
}

// 2. A bomb in the last wagon goes off if the train ever slows down. Clear what lies on the track ahead, then shoot the wagon loose where there is nothing under it but air
const T = 2, FROM = 124, LAST = 404, PACE = 86, HEAPS = [176, 226, 276, 322, 368], POST = loose.long / 1424, seat = {}, heaps = [], ring = {}
const heap = () => { const b = new Build(); for (let i = 0; i < 9; i++) { const a = i * 2.4, r = i ? 3 + i % 3 * 1.6 : 0; box(b, Math.cos(a) * r, 2 + (i % 3) * 1.4 + (i ? 0 : 3), Math.sin(a) * r, 3.6 + i % 2, 3.4, 3.4 + i % 3, i % 3 ? 0x6f6488 : 0x8b8396) } box(b, 0, 8, 0, 9, 1, 1, 0x4a4252); return add(b.mesh(makeMat(0xffffff))) }
const wagonMesh = once(() => { const b = new Build(); box(b, 0, 3.4, 0, 5.2, 5.4, 21, 0x8a3b34); box(b, 0, 6.6, 0, 4.4, 1, 20, 0x5e2a2a); for (const z of [-7, 7]) box(b, 0, .6, z, 4, 1.4, 5, 0x2b2438); const o = add(b.mesh(makeMat(0xffffff))); return { o, v: V(), w: V() } })
const lamps = once(() => { const b = new Build(); for (const s of [-1, 1]) box(b, s * 2.8, 4.4, 0, .7, 1.6, 9, 0xff4030); box(b, 0, 7.6, 0, 1.2, 1, 1.2, 0xff4030); return add(b.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }))) })
const hook = once(() => { const b = new Build(); box(b, 0, 1.8, 0, 3, 1.6, 3.4, 0xffe9a0); return add(b.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }))) })
const train = {
  name: 'Do Not Stop The Train', get at() { const p = railAt(FROM - 20); return { x: p[0], z: p[2] } }, far: 9000, call: "THERE'S A BOMB IN THE LAST WAGON. IF THE TRAIN SLOWS DOWN IT GOES OFF, SO CLEAR THE TRACK AHEAD", dare: 'NOW TRY IT FLYING THROUGH EVERY TUNNEL RIGHT IN FRONT OF THE TRAIN',
  start() {
    life.dead.delete('t' + T); loose.n = T; loose.s = FROM * POST; loose.cut = false; Object.assign(ring, { off: 0, hp: 14, told: false, done: 0, inside: new Set(), fell: false })
    HEAPS.forEach((i, k) => { const o = heaps[k] ??= { o: heap() }, p = railAt(i); Object.assign(o, { i, hp: 26, x: p[0], y: p[1], z: p[2], up: true }); o.o.position.set(...p); o.o.rotation.y = k; o.o.visible = true })
    const a = railAt(FROM - 11), d = slope(FROM - 11); return { p: V(a[0], a[1] + 46, a[2]), a: Math.atan2(d[0], -d[1]), v: 130 }
  },
  step(dt, t, f, alive) {
    if (ring.fell) { // the wagon on its way down
      const g = wagonMesh(), { o } = g; ring.done += dt; g.v.y -= 30 * dt; o.position.addScaledVector(g.v, dt); o.rotateX(g.w.x * dt); o.rotateZ(g.w.z * dt); this.roll(dt); const l = lamps(); l.position.copy(o.position); l.quaternion.copy(o.quaternion); l.visible = o.visible && t % .3 < .15
      if (o.visible && o.position.y < Math.max(0, height(o.position.x, o.position.z)) + 2) { o.visible = false; explode(o.position.clone(), 95, false); bang(o.position.clone().setY(o.position.y + 30), 60, false) }
      return !o.visible && ring.done > 3 ? { won: "WE'RE OK! WE LOST A WAGON BUT WE'RE OK. THANK YOU", gold: ring.inside.size > 1 } : null
    }
    if (gone('t' + T)) return { lost: 'I SAID GUNS ONLY NEAR THE TRAIN! YOU BLEW IT UP!' }
    this.roll(dt); wagon(life.t, T, 0, seat); const front = V(seat.x, seat.y + 4, seat.z), post = loose.s / POST + 2.6; let say
    for (const h of heaps) if (h.up) {
      if (h.hp <= 0) { h.up = h.o.visible = false; bang(v.set(h.x, h.y + 5, h.z).clone(), 34, false); continue }
      if (Math.random() < (detail.saver ? .1 : .35)) puff(h.x + R(3), h.y + 9, h.z + R(3), 7, 3.6, 0xc23a30, 16) // somebody has lit a flare on each of them
      if (flat(f.pos, h) < 1500) life.things.push({ k: 'heap' + h.i, kind: 'rocks', x: h.x, y: h.y, z: h.z, w: 8, h: 11, boom: 20, back: 1, frail: false, chip: n => { h.hp -= n * 1.6; spark(h.x, h.y + 6, h.z, R(20), 14, R(20), { size: .6, life: .5, g: 30 }); return false }, bear: r => { h.hp -= r; return true } })
      if (post > h.i - .5) { explode(front.clone(), 70, false, true); life.dead.set('t' + T, life.t + 40); return { lost: "IT STOPPED. IT WENT OFF. THERE'S NOTHING LEFT" } }
    }
    if (alive && !f.tank) { const r = railNear(f.pos.x, f.pos.z); if (r && inTunnel(r, f.pos.y) && r.i > post + 1 && r.i < post + 13 && post > spanOf(Math.floor(r.i / STRETCH)).from) ring.inside.add(Math.floor(r.i / STRETCH)) }
    wagon(life.t, T, WAGONS - 1, seat); const l = lamps(), s = Math.sin(seat.a), c = -Math.cos(seat.a); l.visible = t % .5 < .25; l.position.set(seat.x, seat.y, seat.z); l.rotation.set(0, -seat.a, 0)
    const k = hook(), here = (loose.s - WAGONS / 2 * 25) / POST, span = spanOf(Math.floor(here / STRETCH)), over = span?.kind === 'bridge' && here > span.from - .5 && here < span.to + .5; k.visible = true; k.position.set(seat.x + s * 12.5, seat.y, seat.z + c * 12.5); k.rotation.y = -seat.a; k.material.color.setHex(over ? t % .16 < .08 ? 0xffffff : 0xff6040 : 0x8a7040)
    if (post > 250 && !ring.told) { ring.told = true; say = "BRIDGES COMING UP! WHEN WE'RE ON ONE, SHOOT THE LAST WAGON LOOSE" }
    if (post > 250) life.things.push({ k: 'hook', kind: 'hook', x: seat.x, y: seat.y - 1, z: seat.z, w: 13, h: 10, boom: 1, back: 1, frail: false, chip: n => { if (over) ring.hp -= n; spark(k.position.x, seat.y + 3, k.position.z, R(22), 12, R(22), { size: .5, life: .4, g: 30 }); return false }, bear: () => true })
    if (ring.hp <= 0) { const g = wagonMesh(), side = Math.random() < .5 ? 1 : -1; loose.cut = ring.fell = true; k.visible = false; g.o.visible = true; g.o.position.set(seat.x, seat.y, seat.z); g.o.rotation.set(0, -seat.a, 0); g.v.set(s * PACE * .8 - c * side * 17, 12, c * PACE * .8 + s * side * 17); g.w.set(-.6, 0, -side * 1.7); bang(k.position.clone(), 12, false); sfx.snap(); sfx.ratchet(); return { say: "IT'S OFF! IT'S FALLING!" } }
    if (post > LAST) { explode(v.set(seat.x, seat.y, seat.z).clone(), 80, false, true); life.dead.set('t' + T, life.t + 40); return { lost: "THAT WAS THE LAST BRIDGE. WE'RE OUT OF TIME" } }
    if (flat(f.pos, front) < 900 && Math.random() < .5) spark(front.x + R(3), seat.y + .6, front.z + R(3), R(10), 5 + Math.random() * 8, R(10), { size: .5, life: .4, g: 30 })
    return { say }
  },
  heaps, ring, seat,
  roll(dt) { loose.s += PACE * dt },
  stop() { for (const h of heaps) h.o.visible = false; lamps().visible = hook().visible = wagonMesh().o.visible = false; loose.cut = false; if (loose.n === T) runaway.halt(PACE) },
}

// 3. An airship on fire drifts towards the city. In at the tail, four gas tanks on the way, and out through the nose
const LONG = 560, WIDTH = 92, girth = u => WIDTH * Math.sqrt(Math.max(0, 1 - Math.abs(u / 600) ** 2.7)), TANKS = [[330, .5, 46], [120, 3.6, 50], [-90, 1.9, 50], [-300, 5.2, 44]], BARS = [[405, .4, 34], [235, 2.2, 30], [235, 5.3, 34], [20, 1.1, 36], [-190, 3.9, 30], [-190, .8, 40], [-400, 2.6, 28]] // along it from tail (+) to nose (-), which way out from the middle, how far
const airship = once(() => {
  const o = new THREE.Group(), skin = new Build(), inner = new Build(), N = 18, at = (u, i, k = 1, n = N) => [Math.cos(i / n * TAU) * girth(u) * k, Math.sin(i / n * TAU) * girth(u) * k, u], S = 40, bar = (b, A, B, r, c) => { const d = V(...B).sub(v.set(...A)), x = V(-d.y, d.x, 0); if (x.lengthSq() < 1) x.set(1, 0, 0); x.normalize().multiplyScalar(r); const y = V().crossVectors(d, x).normalize().multiplyScalar(r), q = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => x.clone().multiplyScalar(i).addScaledVector(y, j)), P = (E, q) => [E[0] + q.x, E[1] + q.y, E[2] + q.z]; for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.poly([P(A, q[i]), P(A, q[j]), P(B, q[j]), P(B, q[i])], c) } }
  for (let u = -LONG + S; u < LONG; u += S) for (let i = 0; i < N; i++) {
    const h = Math.abs(Math.sin(u * 12.9 + i * 78.2) * 43758.5) % 1, burnt = u > 120 && h < .16; if (burnt) continue // the skin has burnt away in places
    const stripe = i > 6 && i < 9 ? 0xd9542f : (u / S | 0) % 2 ? 0xdbd2d0 : 0xc9c0cc; skin.poly([at(u, i), at(u, i + 1), at(u + S, i + 1), at(u + S, i)], h < .3 && u > 0 ? 0x5a5070 : stripe); inner.poly([at(u, i, .985), at(u, i + 1, .985), at(u + S, i + 1, .985), at(u + S, i, .985)], (i + (u / S | 0)) % 2 ? 0x3a2c40 : 0x33263a)
  }
  for (let u = -LONG + S; u <= LONG; u += S) for (let i = 0; i < N; i++) bar(inner, at(u, i, .95), at(u, i + 1, .95), 1.5, u % 80 ? 0x6f5a5a : 0xa07a5c) // ribs
  for (let i = 0; i < N; i += 3) for (let u = -LONG + S; u < LONG; u += S) bar(inner, at(u, i, .95), at(u + S, i, .95), 1, 0x7a6260)
  for (const [u, a, d] of BARS) { const c = Math.cos(a), s = Math.sin(a), h = Math.sqrt(girth(u) ** 2 * .9 - d * d); bar(inner, [c * d - s * h, s * d + c * h, u], [c * d + s * h, s * d - c * h, u], 3, 0xc99a5c); for (const k of [-.5, .5]) bar(inner, [c * d - s * h * k, s * d + c * h * k, u], [c * girth(u) * .94 - s * h * k, s * girth(u) * .94 + c * h * k, u], 1.4, 0xa07a5c) }
  for (let u = -LONG + 20; u < LONG; u += 40) { box(inner, 0, -girth(u) * .8, u, 9, 1, 34, 0x55444c); for (const s of [-1, 1]) box(inner, s * 5, -girth(u) * .8 + 2, u, 1.4, 1.4, 1.4, 0xffd890) } // a catwalk with a lamp every few steps
  const fins = new Build(); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, c = Math.cos(a), s = Math.sin(a); fins.poly([[c * 70, s * 70, 360], [c * 178, s * 178, 470], [c * 178, s * 178, 560], [c * 50, s * 50, 560]], 0xd9542f) }
  box(fins, 0, -WIDTH - 9, -120, 26, 18, 90, 0x8a8794, 0x4a4252)
  const dark = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), hull = makeMat(0xffffff); o.add(skin.mesh(hull), fins.mesh(hull), inner.mesh(dark))
  const petals = Array.from({ length: 6 }, (_, i) => { const b = new Build(), g = new THREE.Group(), e = -LONG + S, u = [e, -574, -596], q = (u, k) => { const r = u === -596 ? 4 : girth(u), a = (i + k) / 6 * TAU; return [Math.cos(a) * r, Math.sin(a) * r, u] }; for (let k = 0; k < 2; k++) b.poly([q(u[k], 0), q(u[k], .5), q(u[k], 1), q(u[k + 1], 1), q(u[k + 1], .5), q(u[k + 1], 0)], i % 2 ? 0xdbd2d0 : 0xc9c0cc); const m = b.mesh(hull), a = (i + .5) / 6 * TAU, x = Math.cos(a) * girth(e), y = Math.sin(a) * girth(e); m.position.set(-x, -y, -e); g.position.set(x, y, e); g.userData.axis = V(-Math.sin(a), Math.cos(a), 0); g.add(m); o.add(g); return g })
  const tanks = TANKS.map(([u, a, d]) => { const b = new Build(); for (let i = 0; i < 8; i++) for (let k = 0; k < 6; k++) { const q = (i, k) => [Math.cos(i / 8 * TAU) * Math.sin(k / 6 * Math.PI) * 11, Math.cos(k / 6 * Math.PI) * 11, Math.sin(i / 8 * TAU) * Math.sin(k / 6 * Math.PI) * 11]; b.poly([q(i, k), q(i + 1, k), q(i + 1, k + 1), q(i, k + 1)], k === 2 || k === 3 ? 0xffe9a0 : 0xe8803c) } const m = b.mesh(dark.clone()); m.position.set(Math.cos(a) * d, Math.sin(a) * d, u); o.add(m); return m })
  o.traverse(m => { m.frustumCulled = false }); return { o: add(o), petals, tanks, c: V(), hp: [], open: 0, end: 0 }
})
const inside = {
  name: 'Inside The Airship', at: { x: 3500, z: -1050 }, far: 6500, call: "THE AIRSHIP'S ON FIRE AND DRIFTING AT THE CITY. GO IN THE TAIL, HIT FOUR GAS TANKS, COME OUT THE NOSE", dare: 'NEXT TIME DO THE WHOLE THING UPSIDE DOWN',
  start() {
    const s = airship(), to = V(CITY.x, 0, CITY.z); s.c.set(2250, 330, -1700); s.a = Math.atan2(to.x - s.c.x, -(to.z - s.c.z)); Object.assign(s, { open: 0, end: 0, was: null, inn: false, flip: false, told: 0 }); s.hp = TANKS.map(() => 9); for (const m of s.tanks) m.visible = true; s.o.visible = true; s.o.rotation.set(0, -s.a, 0)
    const p = V(0, 10, 1500).applyQuaternion(s.o.quaternion).add(s.c); return { p, a: s.a, v: 150 }
  },
  step(dt, t, f, alive) {
    const s = airship(), { o, c } = s; let say
    c.x += Math.sin(s.a) * 11 * dt; c.z -= Math.cos(s.a) * 11 * dt; o.position.copy(c); o.position.y += Math.sin(t * .5) * 2; o.updateMatrixWorld()
    if (s.end) { s.end += dt; o.position.y -= s.end * s.end * 9; if (s.end < 3.4 && Math.random() < dt * 9) { const p = o.localToWorld(v.set(R(50), R(50), R(LONG))).clone(); bang(p, 46 + Math.random() * 40, false) } if (s.end > 3.6) o.visible = false; return s.end > 4 && alive ? { won: s.gold ? 'WERE YOU UPSIDE DOWN? THE WHOLE WAY?' : 'YOU CAME OUT THE FRONT! I THOUGHT YOU WERE DEAD', gold: s.gold } : null }
    if (flat(c, CITY) < 760) { for (let i = -2; i < 3; i++) explode(o.localToWorld(v.set(0, -40, i * 210)).clone(), 90, true, true); this.ruin = true; o.visible = false; return { lost: "IT'S COME DOWN ON THE CITY" } }
    const left = s.hp.filter(h => h > 0).length
    TANKS.forEach(([u, a, d], i) => { if (s.hp[i] <= 0) return; const p = s.tanks[i].getWorldPosition(w).clone(); s.tanks[i].material.color.setScalar(.8 + .3 * Math.sin(t * 7 + i)); if (p.distanceTo(f.pos) > 900) return
      const pop = () => { if (s.hp[i] > 0) return; s.tanks[i].visible = false; bang(p.clone(), 40, false); light(p, 90); jolt(.9); buzz(90, 1); for (let k = 0; k < 26; k++) fire(p.x + R(16), p.y + R(16), p.z + R(16), 26, 22, 1.4 + Math.random(), k * .02) }
      life.things.push({ k: 'gas' + i, kind: 'gas', x: p.x, y: p.y - 12, z: p.z, w: 12, h: 24, boom: 1, back: 1, frail: false, chip: n => { if (s.hp[i] > 0) { s.hp[i] -= n; pop() } return false }, bear: r => { if (s.hp[i] > 0) { s.hp[i] -= r; pop() } return true } }) })
    const q = o.worldToLocal(v.copy(f.pos)), r = Math.hypot(q.x, q.y), near = Math.abs(q.z) < LONG + 120
    // Where it is coming from decides whether it is inside: only through the open tail, or the nose once that has torn
    if (alive && near && s.was) {
      const g = girth(q.z), hull = q.z > -LONG + 40 && q.z < LONG
      if (!s.inn && hull && r < g) { if (s.was.z >= LONG - 1 && q.z < s.was.z && r < girth(LONG) - 3) { s.inn = true; s.flip = true; sfx.whoosh() } else { hurt(999, f, c); return {} } }
      else if (s.inn) {
        if (hull && r > g * .95 - 4) { hurt(40, f, c); jolt(.8); f.pos.addScaledVector(w.copy(q.set(q.x / r, q.y / r, 0)).applyQuaternion(o.quaternion), -7); return {} }
        for (const [u, a, d] of BARS) if (Math.min(s.was.z, q.z) - 3 < u && Math.max(s.was.z, q.z) + 3 > u && Math.abs(q.x * Math.cos(a) + q.y * Math.sin(a) - d) < 5.2 && s.hit !== u) { s.hit = u; hurt(34, f, c); jolt(1); sfx.impact(f.pos); buzz(80, 1); for (let k = 0; k < 12; k++) spark(f.pos.x, f.pos.y, f.pos.z, R(40), R(40), R(40), { size: .7, life: .6, g: 20 }) }
        if (w.set(0, 1, 0).applyQuaternion(f.q).y > -.15) s.flip = false
        if (!s.open && q.z < -170) { s.open = .01; bang(o.localToWorld(w.set(0, 0, -LONG)).clone(), 60, false) }
        if (q.z < -LONG + 20) { s.inn = false; s.hit = 0; if (!left) { s.end = .01; s.gold = s.flip; sfx.ignite(); jolt(1); buzz(160, 1) } else say = `${['', 'ONE TANK', 'TWO TANKS', 'THREE TANKS', 'FOUR TANKS'][left]} LEFT. GO ROUND AGAIN`; s.wait = 5 }
        else if (q.z > LONG + 4) s.inn = false
      }
    }
    (s.was ??= V()).copy(o.worldToLocal(v.copy(f.pos)))
    if (s.open && !s.inn && (s.wait -= dt) <= 0 && left) s.open = Math.max(0, s.open - dt); else if (s.open) s.open = Math.min(1, s.open + dt * 1.6)
    for (const g of s.petals) g.quaternion.setFromAxisAngle(g.userData.axis, -1.9 * s.open * (2 - s.open))
    if (!detail.saver || Math.random() < .3) { // fire along the back, and inside wherever the jet is
      const u = 120 + Math.random() * 300, a = Math.random() * TAU, p = o.localToWorld(w.set(Math.cos(a) * girth(u), Math.sin(a) * girth(u), u)); if (p.distanceTo(f.pos) < 2600) { fire(p.x, p.y, p.z, 10, 30, 1.4); if (Math.random() < .5) puff(p.x, p.y + 20, p.z, 60, 6, 0x3a3042, 26) }
      if (s.inn) for (let i = 0; i < 2; i++) { const u = clamp(s.was.z - 90 - Math.random() * 200, -500, 540), a = Math.random() * TAU, p = o.localToWorld(w.set(Math.cos(a) * girth(u) * .86, Math.sin(a) * girth(u) * .86, u)); fire(p.x, p.y, p.z, 8, 17, .9) } }
    if (!s.told && s.inn) s.told = 1; return { say }
  },
  peek: airship,
  stop() { airship().o.visible = false },
}

// 4. The engine stops high up, the ship is a long way off, and there is a storm in between
const cell = V(1850, 950, 3100)
const glide = {
  name: 'No Engine', at: { x: 1850, z: 1500 }, far: 12000, call: "YOUR ENGINE'S GONE. THE CARRIER'S STRAIGHT AHEAD AND YOU GET ONE GO AT IT", dare: 'NOW DO IT AND CATCH THE FIRST WIRE', late: 0,
  start() { this.hit = -1; this.next = 2; this.ice = 0; return { p: V(1850, 1250, 7300), a: 0, v: 165 } },
  step(dt, t, f, alive) {
    if (!alive) return; f.cut = 9; let say; if (!f.landed) f.vel.addScaledVector(v.copy(f.vel).normalize(), 7.5 * clamp((f.pos.y - 30) / 120, 0, 1) * dt) // a dead engine brakes much harder than a glider would like
    if (this.next > 0 && (this.next -= dt) <= 0) this.next = 1.6 + Math.random() * 3.5, sfx.creak(clamp(f.speed / 260, .2, 1))
    const d = f.pos.distanceTo(cell), k = clamp(1.3 - d / 620, 0, 1)
    if (d < 5000 && Math.random() < (detail.saver ? .12 : .4)) { const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * 430; puff(cell.x + Math.cos(a) * r, cell.y + R(560), cell.z + Math.sin(a) * r, 190, 9, [0x4a4660, 0x3a3650, 0x5a5670][Math.random() * 3 | 0], 4) }
    if (d < 4000 && Math.random() < dt * .7) { const p = v.copy(cell).add(w.set(R(300), R(400), R(300))).clone(); light(p, 420); for (let i = 0; i < 14; i++) spark(p.x + R(10), p.y - i * 34, p.z + R(10), 0, 0, 0, { size: 5, life: .22, color: 0xeafff6, spin: 0 }); sfx.thunder(p) }
    if (k > 0) { f.vel.x += R(90) * k * dt * 4; f.vel.y += (R(110) - 14) * k * dt * 4; if (Math.random() < k * dt * 1.4) { jolt(.7 * k); buzz(60, k); if (Math.random() < .35) hurt(9, f, cell) } }
    if (this.hit < 0) this.hit = cables.findIndex(c => c.by === 'me')
    if (f.landed) { const on = deck(f.pos.x, f.pos.z); if (!on) return { lost: 'NOT A SHIP' }; if (f.speed < 3) { f.cut = 0; return { won: this.hit === 0 ? 'NO ENGINE AND YOU GOT THE FIRST WIRE? OH COME ON' : "YOU'RE DOWN! YOU'RE DOWN! NOBODY UP HERE WAS BREATHING", gold: this.hit === 0 } } }
    return { say }
  },
  stop(f) { if (f && f.cut > 0) f.cut = 0 },
}

// 5. Rock blocks the crater, and the pressure is building. Dive in, break it with whatever the jet carries, and be gone when it goes
const plugMesh = once(() => { const b = new Build(), N = 12, q = (i, k) => { const a = i / N * TAU, r = [96, 82, 52, 20][k] * (1 + .12 * Math.sin(i * 5 + k * 2)), y = [-6, 13, 25, 31][k] + 4 * Math.sin(i * 3 + k); return [Math.cos(a) * r, y, Math.sin(a) * r] }; for (let k = 0; k < 3; k++) for (let i = 0; i < N; i++) b.poly([q(i, k), q((i + 1) % N, k), q((i + 1) % N, k + 1), q(i, k + 1)], [0x4a3a42, 0x5a464a, 0x3a3038][(i + k * 2) % 3]); b.poly(Array.from({ length: N }, (_, i) => q(i, 3)), 0x5a464a)
  const crack = new Build(); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; for (let k = 0; k < 3; k++) { const A = [94, 66, 34, 6], y = [2, 19, 29, 33], e = a + .16 * (k % 2 ? 1 : -1), g = a + .16 * (k % 2 ? -1 : 1); crack.poly([[Math.cos(e) * A[k], y[k] + 1, Math.sin(e) * A[k]], [Math.cos(e + .06) * A[k], y[k] + 1, Math.sin(e + .06) * A[k]], [Math.cos(g + .06) * A[k + 1], y[k + 1] + 1, Math.sin(g + .06) * A[k + 1]], [Math.cos(g) * A[k + 1], y[k + 1] + 1, Math.sin(g) * A[k + 1]]], 0xff8a30) } }
  const o = add(b.mesh(makeMat(0xffffff))), glow = crack.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); o.add(glow); o.position.set(VOLCANO.x, VOLCANO.lake, VOLCANO.z); return { o, glow, hp: 0, blow: 0, rocks: [] } })
const FULL = 250, plug = {
  name: 'The Plug', at: { x: VOLCANO.x - 1500, z: VOLCANO.z + 500 }, far: 6500, call: "THE VOLCANO'S BLOCKED AND IT'S GOING TO BLOW. BREAK THE ROCK, THEN GET OUT FAST", dare: 'NEXT TIME, STAY IN THERE TILL IT STARTS TO GO',
  start() { const p = plugMesh(); Object.assign(p, { hp: FULL, blow: 0, gold: false }); p.rocks.length = 0; p.o.visible = true; p.o.scale.setScalar(1); volcano.hold = -1000; return { p: V(this.at.x, 780, this.at.z), a: Math.atan2(1500, 500), v: 170 } },
  step(dt, t, f, alive) {
    const p = plugMesh(), d = flat(f.pos, VOLCANO), crater = d < 150 && f.pos.y < VOLCANO.top + 90, broken = p.hp / FULL; let say
    p.glow.material.color.setScalar(p.blow ? 1.2 + .5 * Math.sin(t * 20) : (.4 + .6 * (1 - broken)) * (.9 + .3 * Math.sin(t * 5)))
    if (!p.blow) {
      life.things.push({ k: 'plug', kind: 'rocks', x: VOLCANO.x, y: VOLCANO.lake - 20, z: VOLCANO.z, w: 84, h: 38, boom: 1, back: 1, frail: false, chip: n => { p.hp -= n * .5; return false }, bear: r => { p.hp -= r; return true } })
      if (Math.random() < .3) puff(VOLCANO.x + R(80), VOLCANO.lake + 22, VOLCANO.z + R(80), 16, 3, 0x8b8396, 24)
      if (p.hp <= 0) { p.blow = .01; jolt(1.2); buzz(200, 1); sfx.quake(p.o.position, 1); say = "IT'S GOING! GET OUT! GET OUT!" }
      return { say }
    }
    const was = p.blow; p.blow += dt; const T = p.blow, START = 4.5, DEADLY = 6
    if (T < START) { if (Math.random() < dt * 6) { sfx.quake(p.o.position, .7); jolt(d < 1500 ? .5 : .15) } p.o.position.y = VOLCANO.lake + Math.sin(T * 40) * T * .5; for (let i = 0; i < 2; i++) fire(VOLCANO.x + R(70), VOLCANO.lake + 20, VOLCANO.z + R(70), 6, 14, .7); return {} }
    if (was < START) { volcano.hold = 0; p.gold = alive && crater; for (let i = 0; i < 10; i++) { const a = i / 10 * TAU + Math.random(), s = 60 + Math.random() * 130; p.rocks.push({ p: V(VOLCANO.x, VOLCANO.top, VOLCANO.z), v: V(Math.cos(a) * s, 130 + Math.random() * 90, Math.sin(a) * s) }) } }
    if (was < DEADLY && T >= DEADLY) { p.o.visible = false; bang(V(VOLCANO.x, VOLCANO.top, VOLCANO.z), 190, false); for (let i = 0; i < 30; i++) chunksPool.add(VOLCANO.x + R(60), VOLCANO.top, VOLCANO.z + R(60), R(130), 90 + Math.random() * 120, R(130), { size: 6 + Math.random() * 8, life: 9, color: i % 2 ? 0x3a3042 : 0xe0603c, g: 30, trail: i < 14 }); if (alive && crater) { hurt(999, f, p.o.position); return {} } }
    volcano.hold = T - START
    for (const r of p.rocks) { if (!r.v) continue; r.v.y -= 30 * dt; r.p.addScaledVector(r.v, dt); if (Math.random() < .8) { fire(r.p.x, r.p.y, r.p.z, 3, 13, .5); puff(r.p.x, r.p.y, r.p.z, 9, 2.4, 0x4a4252, 4) } if (alive && r.p.distanceTo(f.pos) < 13) { hurt(30, f, r.p); jolt(1); r.v = null } else if (r.p.y < surface(r.p.x, r.p.z)) { explode(r.p.clone(), 34, false, true); r.v = null } }
    return T > DEADLY + 5 && alive && d > 420 ? { won: p.gold ? 'YOU WAITED FOR IT? WHAT IS WRONG WITH YOU' : "IT'S LETTING OFF STEAM. I THINK THE ISLAND'S GOING TO BE OKAY", gold: p.gold } : null
  },
  peek: plugMesh,
  stop() { plugMesh().o.visible = false; if (volcano.hold < 0) volcano.hold = null; else volcano.rest = true },
}

// 6. Kestrel draws a line of smoke through the canyon. Stay in it
const STILL = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }, NONE = Array(6).fill(false), ace = once(() => { const jet = jetModel(4, 0xffffff), line = new THREE.CatmullRomCurve3(COURSES[0].at.map(([x, z, y]) => V(x, y, z)), false, 'centripetal'); paint(jet, LOOK); return { jet, line, long: line.getLength(), p: V(), v: V(), trail: [], e: { barrel: 0, gear: 0, fan: 0, cut: 0, throttle: 1, speed: 0, spec: {}, bank: 0, aoa: 0, g: 1 } } }), look = new THREE.Matrix4(), on = V()
const follow = {
  name: 'Follow Kestrel', at: { x: -4330, z: -4750 }, far: 11000, call: "IT'S KESTREL. SEE IF YOU CAN STAY IN MY SMOKE", dare: "BET YOU CAN'T BE IN FRONT OF ME BY THE END",
  start() { const k = ace(), p = k.line.getPointAt(0), n = k.line.getTangentAt(0); Object.assign(k, { s: 140, speed: 120, out: -5, me: 0, spin: 0, roll: 9 }); k.trail.length = 0; k.jet.o.visible = true; return { p: p.clone().addScaledVector(n, -170).setY(p.y + 4), a: Math.atan2(n.x, -n.z), v: 135 } },
  step(dt, t, f, alive) {
    const k = ace(), slow = clamp(f.spec.slow ?? 1, .5, 1.15), gap = k.s - k.me; let say
    k.speed += ((gap < 60 ? 172 : gap < 190 ? 150 : gap < 420 ? 128 : 100) * slow - k.speed) * Math.min(1, dt * .8); k.s += k.speed * dt
    for (let i = 0; i < 12; i++) { const u = k.me + 14; if (u < k.long && k.line.getPointAt(u / k.long, on).distanceToSquared(f.pos) < k.line.getPointAt(Math.max(0, k.me) / k.long, v).distanceToSquared(f.pos)) k.me = u; else break } // how far along the player is
    if (k.s >= k.long - 5) { k.jet.o.visible = false; const gold = k.me > k.long - 160 && k.me > k.s - 20; return { won: gold ? "OKAY, YOU BEAT ME. WE'RE NOT TELLING ANYONE" : "HUH, YOU'RE STILL THERE. NOT BAD", gold: gold || k.me > k.s } }
    const u = k.s / k.long, dir = k.line.getTangentAt(u), next = k.line.getTangentAt(Math.min(1, (k.s + 90) / k.long)), turn = dir.x * next.z - dir.z * next.x; k.line.getPointAt(u, k.p); const wob = V(Math.sin(k.s / 95) * 13, Math.sin(k.s / 140 + 1) * 8, Math.cos(k.s / 95) * 13); k.p.add(wob) // not quite the middle, so just holding the line is not enough
    if ((k.roll -= dt) < 0) { k.roll = 7 + Math.random() * 6; k.spin = 1 } k.spin = Math.max(0, k.spin - dt * .9)
    Q.setFromRotationMatrix(look.lookAt(w.set(0, 0, 0), dir, v.set(-dir.z * turn * 4, 1, dir.x * turn * 4))); k.jet.o.quaternion.slerp(Q, 1 - Math.exp(-7 * dt)); k.jet.o.position.copy(k.p); k.e.speed = k.speed; k.e.pos = k.p; k.e.q = k.jet.o.quaternion; k.e.vel = k.v.copy(dir).multiplyScalar(k.speed); k.jet.pose(k.e, STILL, NONE, t, 0, 0); if (k.spin) k.jet.o.rotateZ(k.spin * TAU)
    const last = k.trail.at(-1); if (!last || last.distanceTo(k.p) > 7) { k.trail.push(k.p.clone()); if (k.trail.length > 110) k.trail.shift(); for (const [x, color] of [[-5.5, 0xe8b050], [5.5, 0xf3e4cf]]) { w.set(x, 0, 2).applyQuaternion(k.jet.o.quaternion).add(k.p); spray(w.x, w.y, w.z, 0, 0, 0, { size: 1.6, end: 2.8, life: 5.5, color, drag: .4, spin: 0 }) } }
    if (alive) { const here = k.trail.some(p => p.distanceToSquared(f.pos) < 34 * 34) || k.p.distanceTo(f.pos) < 40, ahead = k.me > k.s && k.long - k.s < 2200; k.out = here ? Math.min(0, k.out + dt * 9) : ahead ? k.out : k.out + dt; if (k.out > 3) { sfx.beep(520, .12, .1); return { lost: "HA! I'VE LOST YOU ALREADY!" } } }
    return { say }
  },
  peek: ace,
  stop() { ace().jet.o.visible = false },
}
export const LIST = [big, train, inside, glide, plug, follow]
