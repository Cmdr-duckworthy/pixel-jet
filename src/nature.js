// Small life with nothing to do with the fight: birds that scatter, crew waving on the carrier, whales. Where everything is depends only on the time, like life.js; only the scattering answers to jets.
import * as THREE from 'three'
import { clock } from './render.js'
import { Build } from './jet.js'
import { CARRIER as C, hash, ss } from './height.js'
import { box, many } from './life.js'
import { surface } from './world.js'
import { puff } from './fx.js'

const TAU = Math.PI * 2, M = new THREE.Matrix4(), T = new THREE.Matrix4(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), col = new THREE.Color()
// Birds: a flock to some squares of the map, circling until a jet comes close
const CELL = 850, EACH = 11, MOST = 6, flocks = new Map()
const birds = many(new Build().poly([[0, 0, -.9], [.3, 0, .2], [0, .1, .9], [-.3, 0, .2]], 0xffffff).poly([[0, .05, -.4], [2.1, 1, .1], [1.9, 1, .5], [0, .05, .4]], 0xffffff).poly([[0, .05, -.4], [-2.1, 1, .1], [-1.9, 1, .5], [0, .05, .4]], 0xffffff), EACH * MOST); birds.castShadow = false; birds.setColorAt(0, col.set(0))
const near = []
function stepBirds(t, dt, p, jets) {
  let n = 0; const cx = Math.round(p.x / CELL), cz = Math.round(p.z / CELL); near.length = 0
  if (clock.dark < .7 && clock.storm < .5) for (let i = -1; i <= 1; i++) for (let k = -1; k <= 1; k++) {
    const X = cx + i, Z = cz + k, key = X + ',' + Z; let f = flocks.get(key)
    if (!f) { if (flocks.size > 150) flocks.clear(); const x = (X + (hash(X, Z, 101) - .5) * .7) * CELL, z = (Z + (hash(X, Z, 102) - .5) * .7) * CELL, g = surface(x, z); flocks.set(key, f = { x, z, y: g + 28 + hash(X, Z, 103) * 45, on: hash(X, Z, 104) < .62 && g < 260, tone: g <= 0 ? 0xfffdf5 : 0x39395a, scared: 99 }) }
    if (f.on) { f.d = Math.hypot(p.x - f.x, p.y - f.y, p.z - f.z); near.push(f) }
  }
  near.sort((a, b) => a.d - b.d)
  for (const f of near.slice(0, MOST)) {
    f.scared += dt; if (f.scared > 16 && jets.some(j => Math.hypot(j.x - f.x, j.y - f.y, j.z - f.z) < 120)) f.scared = 0
    const s = f.scared, out = s < 16 ? 95 * (1 - Math.exp(-s * 1.3)) * (1 - ss(8, 16, s)) : 0, fast = s < 5 ? 2.2 : 1; col.set(f.tone)
    for (let i = 0; i < EACH; i++) {
      const a = t * .42 + f.x + (i % 2 ? 1 : -1) * (i + 1 >> 1) * .13, w = hash(i, 7, 105) * TAU, r = 24 + (i % 3) * 3 // a loose V round a circle; each bird has its own way out
      const x = f.x + Math.sin(a) * r + Math.sin(w) * out, z = f.z - Math.cos(a) * r + Math.cos(w) * out, y = f.y + Math.sin(t * .7 + i) * 2 + out * (.15 + hash(i, 9, 106) * .35), away = Math.min(1, out / 30) * (s < 8 ? 1 : -1)
      const h = Math.atan2(Math.cos(a) * (1 - Math.abs(away)) + Math.sin(w) * away, -(Math.sin(a) * (1 - Math.abs(away)) + Math.cos(w) * away))
      M.makeRotationY(-h).scale(at.set(1, Math.sin(t * 9 * fast + i * 2) * 1.1, 1)).setPosition(x, y, z); birds.setMatrixAt(n, M); birds.setColorAt(n++, col)
    }
  }
  birds.count = n; birds.visible = n > 0; birds.instanceMatrix.needsUpdate = birds.instanceColor.needsUpdate = n > 0
}
const at = new THREE.Vector3()

// Deck crew, well clear of the landing strip
const CREW = [[21, -40], [23, -37], [21, -4], [22.5, -1], [21, 45], [23, 48], [25.5, 47], [33, 58], [35, 62], [21, 72], [22, 105], [34, 108], [24, -72], [35, -104], [-35.5, 58], [-36, 62], [-35.5, -18]], VEST = [0xf0b850, 0xd9482f, 0x7d9a5a, 0xf4f1e4, 0x4d7792]
const crew = many(box(box(box(new Build(), 0, 0, 0, .8, 1.1, .5, 0x4a4a68), 0, 1.1, 0, 1.1, 1.1, .6, 0xffffff), 0, 2.25, 0, .6, .6, .6, 0xe6c0a0), CREW.length), arms = many(box(new Build(), 0, 0, 0, .34, 1.5, .34, 0xffffff), CREW.length * 2)
CREW.forEach((_, i) => { col.set(VEST[i % VEST.length]); crew.setColorAt(i, col); arms.setColorAt(i * 2, col); arms.setColorAt(i * 2 + 1, col) })
let glad = 0
function stepCrew(t, dt, p, jets) {
  const d = Math.hypot(p.x - C.x, p.z - C.z); crew.visible = arms.visible = d < 1000; if (d >= 1000) return
  let who = null, best = 420; for (const j of jets) { const d = Math.hypot(j.x - C.x, j.y - C.y, j.z - C.z); if (d < best) { best = d; who = j } } glad += ((who ? 1 : 0) - glad) * Math.min(1, dt * 3)
  CREW.forEach(([x, z], i) => {
    const X = C.x + x, Z = C.z + z, h = who ? Math.atan2(who.x - X, -(who.z - Z)) : hash(i, 1, 107) * TAU, both = i % 3 === 0, hop = both ? Math.abs(Math.sin(t * 5 + i)) * .5 * glad : 0
    M.makeRotationY(-h).setPosition(X, C.y + .2 + hop, Z); crew.setMatrixAt(i, M)
    for (const s of [0, 1]) { const up = (s && !both ? .12 : 1) * glad, a = (s ? -1 : 1) * (.15 + up * (2.75 + Math.sin(t * 9 + i * 2) * .45)); T.makeRotationZ(Math.PI - a).setPosition(s ? .7 : -.7, 2, 0).premultiply(M); arms.setMatrixAt(i * 2 + s, T) }
  })
  crew.instanceMatrix.needsUpdate = arms.instanceMatrix.needsUpdate = true
}

// Whales: they roll through the surface to breathe, and now and then one leaps clear of it
const PODS = [[2950, -900, 380, 850], [1550, -2000, 200, 340]], POD = 3, WAVE = 11
const whales = many(new Build().loft([[-13, .8, 1, -1.6], [-10, 2.6, 2.2, -2.6], [-3, 3.6, 3, -3.2], [5, 2.4, 2, -1.8], [12, .7, .6, -.4]], 0x4a5a78, 0xcbd5db).slab([[0, 11], [4.6, 14.5], [3.4, 15.4], [0, 13.4], [-3.4, 15.4], [-4.6, 14.5]], .2, .5, 0x4a5a78, 0x4a5a78).slab([[3, -5], [8, -1], [6.6, .4], [2.6, -2]], -1.4, .4, 0x4a5a78, 0xcbd5db).slab([[-3, -5], [-8, -1], [-6.6, .4], [-2.6, -2]], -1.4, .4, 0x4a5a78, 0xcbd5db), PODS.length * POD)
function stepWhales(t, p) {
  let any = false
  PODS.forEach(([cx, cz, rx, rz], n) => {
    const close = Math.hypot(p.x - cx, p.z - cz) < 2600
    for (let k = 0; k < POD; k++) {
      const i = n * POD + k; if (!close) { whales.setMatrixAt(i, HIDE); continue } any = true
      const a = t * 5 / Math.sqrt((rx * rx + rz * rz) / 2) + n * 2 - k * .06, q = t / WAVE + hash(i, 1, 108), turn = Math.floor(q), u = q - turn, leap = hash(i, turn, 109) < .2
      const x = cx + Math.sin(a) * rx + (k - 1) * 24, z = cz - Math.cos(a) * rz + (k % 2) * 18, h = Math.atan2(Math.cos(a) * rx, -Math.sin(a) * rz), l = Math.min(1, Math.max(0, (u - .3) / .3))
      const y = leap ? -11 + 27 * Math.sin(l * Math.PI) : -5.5 + 5.2 * Math.sin(u * TAU), tip = leap ? Math.cos(l * Math.PI) * 1 : Math.cos(u * TAU) * .28
      whales.setMatrixAt(i, M.makeRotationY(-h).multiply(T.makeRotationX(tip)).setPosition(x, y, z))
      if (Math.hypot(p.x - x, p.z - z) > 1300) continue
      if (!leap && u > .2 && u < .3 && Math.random() < .5) puff(x + Math.sin(h) * 8, 3 + Math.random() * 5, z - Math.cos(h) * 8, 3.5, 1.4, 0xf3f8f8, 9)
      if (leap && (Math.abs(l - .13) < .04 || Math.abs(l - .87) < .06)) for (let b = 0; b < 2; b++) puff(x + (Math.random() - .5) * 16, 1, z + (Math.random() - .5) * 16, 7, 1.5, 0xf3f8f8, 11)
    }
  })
  whales.visible = any; whales.instanceMatrix.needsUpdate = any
}
export function stepNature(t, dt, p, jets) { stepBirds(t, dt, p, jets); stepCrew(t, dt, p, jets); stepWhales(t, p) } // p: where this player is. jets: everyone in the air
export const nature = { flocks, birds, crew, arms, whales, PODS }
