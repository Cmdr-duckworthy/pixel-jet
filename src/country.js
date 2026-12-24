// Farms with a barn, a tractor and cows, and wind turbines on the hills. The tractor and the blades follow the time; only the cows mind who comes past.
import * as THREE from 'three'
import { Build } from './jet.js'
import { box, many, put, life, gone } from './life.js'
import { chunks, surface } from './world.js'
import { hash } from './height.js'
import { FIELD } from './farms.js'
import { puff } from './fx.js'

const RED = 0xb83a2e, CREAM = 0xf3e4cf, INK = 0x303048, NEAR = 1900, FARMS = 8, HERD = 8, MILLS = 18, TOWER = 62
const barn = new Build(); box(barn, 0, -4, 0, 20, 14, 30, RED, 0x964748)
for (const s of [-1, 1]) { barn.poly([[s * 11, 9.5, -16], [s * 7, 15, -16], [s * 7, 15, 16], [s * 11, 9.5, 16]], 0x4a4a68).poly([[s * 7, 15, -16], [0, 18, -16], [0, 18, 16], [s * 7, 15, 16]], 0x55597a); barn.poly([[-10, 10, s * 15], [-7, 15, s * 15], [0, 18, s * 15], [7, 15, s * 15], [10, 10, s * 15]], RED); box(barn, 0, 0, s * 15, 8, 8, .5, CREAM); box(barn, 0, .6, s * 15.1, 6.8, 6.8, .5, 0x8b403f) }
const silo = Array.from({ length: 8 }, (_, i) => [Math.cos(i / 8 * 6.2832), Math.sin(i / 8 * 6.2832)]), ring = (r, y) => silo.map(([a, b]) => [16 + a * r, y, -8 + b * r]); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8, A = ring(4.5, -4), B = ring(4.5, 23), C = ring(.5, 27); barn.poly([A[i], A[j], B[j], B[i]], i % 2 ? 0xc5cad6 : 0xa5a9bd).poly([B[i], B[j], C[j], C[i]], 0x8f95ab) }
const cow = new Build(); box(cow, 0, 1.3, 0, 1.5, 1.6, 3.4, CREAM); box(cow, 0, 1.6, .4, 1.6, 1.1, 1.2, INK); box(cow, .1, 2.3, -.9, 1.2, .7, .9, INK); box(cow, 0, 1.9, -2.3, .9, 1, 1.3, CREAM); box(cow, 0, 1.7, -2.9, 1, .5, .4, 0xcea9a8); for (const x of [-.5, .5]) for (const z of [-1.3, 1.3]) box(cow, x, 0, z, .4, 1.4, .4, INK)
const plough = new Build(); box(plough, 0, 1.6, -1.6, 1.8, 1.6, 3.6, 0xd9542f); box(plough, 0, 1.6, 1.4, 2.6, 1.6, 2.2, 0xd9542f); box(plough, 0, 3.2, 1.4, 2.2, 1.9, 2, 0x55597a); box(plough, 0, 5, 1.4, 2.6, .3, 2.4, 0xd9542f); box(plough, .6, 3.2, -2.6, .3, 1.6, .3, INK)
for (const s of [-1, 1]) { box(plough, s * 1.7, 0, 1.6, .8, 3.2, 3.2, INK); box(plough, s * 1.3, 0, -2.6, .6, 1.8, 1.8, INK) } box(plough, 0, .3, 5, 7, .7, 1, 0x7b8099); box(plough, 0, .8, 3.6, .4, .4, 3, INK)
const tower = new Build(); { const A = silo.map(([a, b]) => [a * 1.9, -8, b * 1.9]), B = silo.map(([a, b]) => [a, TOWER, b]); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; tower.poly([A[i], A[j], B[j], B[i]], 0xf4f1e4) } box(tower, 0, TOWER - .6, .6, 2.6, 2.6, 6, 0xdbd2d0) }
const blades = new Build(); for (let i = 0; i < 3; i++) { const a = i / 3 * 6.2832, c = Math.cos(a), s = Math.sin(a), q = (r, w, z) => [s * r + c * w, c * r - s * w, z]; blades.poly([q(1, -.8, 0), q(8, -1.7, .3), q(28, -.4, .2), q(28, .3, 0), q(1, .8, 0)], 0xf9f4f3) } box(blades, 0, -1, 0, 2, 2, 1.4, 0xd9482f)
const barns = many(barn, FARMS), cows = many(cow, FARMS * HERD), tractors = many(plough, FARMS), towers = many(tower, MILLS), sails = many(blades, MILLS), M = new THREE.Matrix4(), T = new THREE.Matrix4()
const all = [barns, cows, tractors, towers, sails], herds = new Map(), ROWS = FIELD.w / 8, ROW = FIELD.d - 12, PACE = 7
export const country = { barns, cows, tractors, towers, sails, herds } // own: the barn that barns.js draws. still: farms nobody works on. walk: the player is on foot, and every wall counts

const pose = { x: 0, z: 0, a: 0 }
function tractorAt(f, t) { // up one row and down the next, with a half circle in between, and at the end all the way back
  const leg = ROW + Math.PI * 4, s = (t * PACE + f.tone * 5000) % (leg * ROWS * 2), n = s / leg | 0, u = s - n * leg, row = n < ROWS ? n : ROWS * 2 - 1 - n, back = n % 2, side = n % ROWS === ROWS - 1 ? 0 : n < ROWS ? 1 : -1
  const e = Math.max(0, u - ROW) / 4, y = u < ROW ? u : ROW + Math.sin(e) * 4; pose.x = f.x + 4 + row * 8 + side * (1 - Math.cos(e)) * 4; pose.z = f.z + (back ? FIELD.d - 6 - y : 6 + y); pose.a = (back ? 0 : Math.PI) + (back ? 1 : -1) * (side || 1) * e; return pose
}
export function stepCountry(t, dt, p, riders, things) {
  let b = 0, c = 0, r = 0, m = 0
  for (const k of chunks.values()) {
    const { farm: f, mills } = k.sites; if (!f && !mills.length) continue
    if (Math.hypot(k.x + 240 - p.x, k.z + 240 - p.z) > NEAR) { herds.delete(k.k); continue }
    if (f && b < FARMS) {
      const id = 'f' + k.k, x = f.x - 24, z = f.z + 34, y = f.y ??= Math.max(8, surface(x, z)), d = Math.hypot(p.x - f.x, p.z - f.z)
      if (!gone(id)) { if (id !== country.own) put(barns, b++, x, y, z, 0); things.push({ k: id, kind: 'barn', x, y, z, w: country.walk ? 19 : 12, h: 18, back: 120, boom: 22, frail: false }) }
      const q = 'q' + k.k, w = tractorAt(f, t); if (!gone(q) && !country.still?.includes(k.k)) { const g = surface(w.x, w.z), ahead = surface(w.x + Math.sin(w.a) * 4, w.z - Math.cos(w.a) * 4); put(tractors, r++, w.x, g, w.z, w.a, 1, Math.atan2(ahead - g, 4)); things.push({ k: q, kind: 'tractor', x: w.x, y: g, z: w.z, w: 2.5, h: 5, back: 90, boom: 10, frail: true }); if (d < 800 && Math.random() < .12) puff(w.x - Math.sin(w.a) * 6, g + 1, w.z + Math.cos(w.a) * 6, 3, 1.6, 0xc4aa80, 1) }
      if (d > 900) { herds.delete(k.k); continue }
      let herd = herds.get(k.k); if (!herd) herds.set(k.k, herd = Array.from({ length: HERD }, (_, i) => { const a = hash(i, k.cx, 144) * 6.28, l = Math.sqrt(hash(i, k.cz, 145)) * 30; return { hx: f.x + 170 + Math.cos(a) * l, hz: f.z + 48 + Math.sin(a) * l, x: f.x + 170 + Math.cos(a) * l, z: f.z + 48 + Math.sin(a) * l, a: a * 3, id: hash(i, k.cx + k.cz, 146), fear: 0, gone: 0, y: 0 } }))
      for (const o of herd) {
        if ((o.gone -= dt) > 0) continue
        o.y = surface(o.x, o.z)
        for (const j of riders) if (Math.hypot(j.pos.x - o.x, j.pos.y - o.y, j.pos.z - o.z) < (j.tank ? 30 : 95 + o.id * 40) && j.vel.lengthSq() > 25) { if (o.fear <= 0) o.run = Math.atan2(o.x - j.pos.x, -(o.z - j.pos.z)) + (o.id - .5) * 1.6; o.fear = 2.5 + o.id * 3 }
        const home = Math.hypot(o.hx - o.x, o.hz - o.z); let v = 0, to = o.a
        if (o.fear > 0) { o.fear -= dt; if (home < 75) { v = 15 + o.id * 5; to = o.run } } else if (home > 2) { v = 2.2; to = Math.atan2(o.hx - o.x, -(o.hz - o.z)) }
        const turn = Math.atan2(Math.sin(to - o.a), Math.cos(to - o.a)); o.a += turn * Math.min(1, dt * 7); o.x += Math.sin(o.a) * v * dt; o.z -= Math.cos(o.a) * v * dt
        const hop = v > 5 ? Math.abs(Math.sin(t * 11 + o.id * 9)) * .8 : 0; put(cows, c++, o.x, o.y + hop, o.z, o.a, 1.15, v > 5 ? Math.sin(t * 11 + o.id * 9) * .16 : 0)
      }
    }
    for (const [i, o] of mills.entries()) {
      const id = 'w' + k.k + i; if (m >= MILLS || gone(id)) continue
      const a = hash(k.cx >> 2, k.cz >> 2, 147) * .8 - .4; put(towers, m, o.x, o.y, o.z, a)
      M.makeRotationY(-a).multiply(T.makeRotationZ(t * (.9 + i * .07) + i * 2)).setPosition(o.x + Math.sin(a) * 3.2, o.y + TOWER + .7, o.z - Math.cos(a) * 3.2); sails.setMatrixAt(m++, M)
      things.push({ k: id, kind: 'turbine', x: o.x, y: o.y, z: o.z, w: 2, h: TOWER + 3, back: 120, boom: 20, frail: false })
    }
  }
  for (const [o, n] of [[barns, b], [cows, c], [tractors, r], [towers, m], [sails, m]]) { o.count = n; o.visible = n > 0; o.instanceMatrix.needsUpdate = n > 0 }
}
const before = life.alarm
life.alarm = (p, r) => { before(p, r); for (const h of herds.values()) for (const o of h) { const d = Math.hypot(o.x - p.x, o.y - p.y, o.z - p.z); if (d < r * .6) o.gone = 60; else if (d < r * 3 + 60) { o.fear = 5; o.run = Math.atan2(o.x - p.x, -(o.z - p.z)) } } }
