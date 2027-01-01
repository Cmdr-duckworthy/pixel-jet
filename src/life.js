// Traffic, trains, ships and the aircraft carrier. Where everything is depends only on the time, so friends in a room see the same without a single message;
// explosions already reach everyone, so what they destroy matches too.
import * as THREE from 'three'
import { scene, clock, DEEP } from './render.js'
import { Build, makeMat } from './jet.js'
import { CITY, CITIES, CARRIER as C, cityAt, height, hash, clamp } from './height.js'
import { POSTS, HALF, TRACKS, WAGONS, TRAINS, STATION, STOPS, at, slope, wagon, loose, armour, railNear, atStation } from './rail.js'
import { pointsNear, clear } from './roads.js'
import { STRETCH, dress, spanAt } from './spans.js'

const TAU = Math.PI * 2, INK = 0x303048
export const box = (b, x, y, z, w, h, l, top, side = top) => { // x, z: middle, y: underside
  const X = [x - w / 2, x + w / 2], Z = [z - l / 2, z + l / 2], Y = y + h, p = (i, h, k) => [X[i], h, Z[k]]
  b.poly([p(0, Y, 0), p(1, Y, 0), p(1, Y, 1), p(0, Y, 1)], top)
  for (const [i, k, m, n] of [[0, 0, 1, 0], [1, 0, 1, 1], [1, 1, 0, 1], [0, 1, 0, 0]]) b.poly([p(i, y, k), p(m, y, n), p(m, Y, n), p(i, Y, k)], side)
  return b
}
export const paint = makeMat(0xffffff), copies = makeMat(0xffffff) // copies: the same for instanced meshes, always with a colour each, so neither ever changes shader
paint.onBeforeCompile = copies.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <dithering_fragment>', 'if(length(vFogP)<800.)gl_FragColor.a=.5; // far off the ink outline would show through the haze') }
const glow = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), lining = glow.clone(), lamps = []
export const many = (b, n, m = paint) => { const o = new THREE.InstancedMesh(b.mesh().geometry, m === paint ? copies : m, n); o.frustumCulled = o.matrixAutoUpdate = false; if (o.castShadow = m === paint) { o.customDepthMaterial = DEEP; o.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3).fill(1), 3) } scene.add(o); if (m === glow) lamps.push(o); return o }
const HIDE = new THREE.Matrix4().makeScale(0, 0, 0)
export const put = (o, i, x, y, z, a, s = 1, tip = 0) => { // a: heading, 0 is north
  const m = o.instanceMatrix.array, k = i * 16, c = Math.cos(a) * s, n = Math.sin(a) * s, ct = Math.cos(tip), st = Math.sin(tip)
  m[k] = c; m[k + 1] = 0; m[k + 2] = n; m[k + 4] = -n * st; m[k + 5] = s * ct; m[k + 6] = c * st; m[k + 8] = -n * ct; m[k + 9] = -s * st; m[k + 10] = c * ct; m[k + 12] = x; m[k + 13] = y; m[k + 14] = z; m[k + 15] = 1
}
const pose = { x: 0, y: 0, z: 0, a: 0, tip: 0, s: 1 }
export const life = { t: 0, dead: new Map(), fleet: null, odd: null, roads: null, rescue: null, alarm: null, giants: null, things: [], dry: false, hole: null } // dead: what has been destroyed, and when it is back. fleet: the warships, filled in by fleet.js, like odd by odd.js, roads by traffic.js, rescue by rescue.js and alarm by folk.js. things: whatever else can be hit, listed anew every step by skies.js and country.js
export const gone = k => { const t = life.dead.get(k); if (t === undefined) return false; if (life.t < t) return true; life.dead.delete(k); return false }

// Cars, laid out for the first city and moved to whichever is closest: a few to each lane, all at the lane's speed, shrinking away where the street leaves town
const LANES = [], EACH = 3, R = CITY.r - 50
for (const along of [0, 1]) for (let k = -10; k <= 12; k++) for (const dir of [-1, 1]) {
  const mid = along ? CITY.z : CITY.x, line = (along ? k + Math.round(CITY.z / 60) : k) * 60 + 6.5 + dir * (along ? 3.2 : -3.2), half = Math.sqrt(R * R - (line - mid) ** 2)
  if (half > 150) LANES.push({ along, dir, line, half, v: 15 + hash(k, dir, 90 + along) * 12, id: LANES.length })
}
export const CARS = LANES.length * EACH
export const carAt = (i, c) => { // c: the city
  const l = LANES[i / EACH | 0], n = i % EACH, L = l.half * 2, s = ((n + hash(l.id, n, 92) * .6) / EACH * L + life.t * l.v) % L - l.half, u = s * l.dir
  pose.s = clamp((l.half - Math.abs(s)) / 20, 0, 1); pose.a = l.along ? (l.dir > 0 ? Math.PI / 2 : -Math.PI / 2) : l.dir > 0 ? Math.PI : 0
  if (l.along) { pose.x = c.x + u; pose.z = l.line + c.z - CITY.z } else { pose.x = l.line + c.x - CITY.x; pose.z = c.z + u }
  if (life.pit(pose.x, pose.z)) pose.s = 0
  return pose
}
export const plate = (i, c) => i + CARS * CITIES.indexOf(c)
export const fill = (body, lights, n) => { const o = many(body, n), l = many(lights, n, glow); l.instanceMatrix = o.instanceMatrix; return [o, l] }
export const carsOf = n => fill(box(box(new Build(), 0, .5, 0, 2.8, 1.2, 6.4, 0xffffff, 0xd0d0d8), 0, 1.7, .4, 2.4, 1.1, 3.2, 0xffffff, INK), box(box(new Build(), 0, .8, -3.3, 2.6, .7, .3, 0xffe9a0), 0, .8, 3.3, 2.6, .7, .3, 0xe0402c), n)
const [cars, beams] = carsOf(CARS)
export const PAINT = [0xf4f1e4, 0xd9482f, 0x4d7792, 0xe0a85c, 0x7d7b85, 0xf0b850].map(c => new THREE.Color(c))
for (let i = 0; i < CARS; i++) cars.setColorAt(i, PAINT[hash(i, 3, 93) * 6 | 0])

// Trains between the big cities, on a viaduct with a track each way. It is built in stretches, as they come into sight
const SEEN = 2900, stretches = Array.from({ length: Math.ceil(POSTS / STRETCH) }, (_, n) => ({ n, o: null, p: at(n * STRETCH + STRETCH / 2) }))
function viaduct({ n }) {
  const b = new Build()
  for (let i = n * STRETCH; i < Math.min(POSTS, (n + 1) * STRETCH); i++) {
    const p = at(i), q = at(i + 1), u = slope(i), v = slope(i + 1), y = p[1], z = q[1], on = (p, u, r, y) => [p[0] - u[1] * r, y, p[2] + u[0] * r], deck = (r, w, h, c) => b.poly([on(p, u, r - w, y + h), on(p, u, r + w, y + h), on(q, v, r + w, z + h), on(q, v, r - w, z + h)], c)
    deck(0, HALF, 0, 0x7c7690); deck(0, HALF, -3, 0x4a3b53)
    for (const r of [-HALF, HALF]) b.poly([on(p, u, r, y + 1), on(p, u, r, y - 3), on(q, v, r, z - 3), on(q, v, r, z + 1)], 0xc9b8b8)
    for (const t of [-TRACKS, TRACKS]) for (const r of [t - 1.6, t + 1.6]) deck(r, .3, .4, INK)
    if (i % 2 || clear(pointsNear(Math.floor(p[0] / 480), Math.floor(p[2] / 480)), p[0], p[2]) < 17) continue // no pillar on a road
    const g = Math.max(height(p[0], p[2]), -30); box(b, p[0], g - 14, p[2], 6, y - g + 11, 6, 0xa89aa8)
  }
  const inner = dress(n, b), o = b.mesh(paint); o.matrixAutoUpdate = false; if (inner) { const i = inner.mesh(lining); i.matrixAutoUpdate = false; o.add(i) } scene.add(o); return o
}
{ // a platform and a roof on both sides
  const b = new Build(), e = new Build(), l = STATION * 48 - 6
  for (const s of [-1, 1]) {
    box(b, s * 12, -3, 0, 7, 4.6, l, 0xdbd2d0, 0xa89aa8); box(b, s * 9, 1.6, 0, .8, .1, l, 0xf0b850); box(b, s * 12.4, 9, 0, 8, .8, l - 20, 0xd9482f, 0xf4f1e4); box(e, s * 12.4, 8.5, 0, 1.2, .4, l - 26, 0xffd070)
    for (let i = -3; i <= 3; i++) { box(b, s * 14, 1.6, i * 24, .8, 7.4, .8, INK); if (i % 2) box(b, s * 14.4, 1.6, i * 24 + 12, 1.4, 1.6, 6, 0x4d7792) }
  }
  var halts = [many(b, STOPS.length), many(e, STOPS.length, glow)]
  STOPS.forEach((s, i) => { const [x, y, z] = at(s), [dx, dz, up] = slope(s); for (const o of halts) put(o, i, x, y, z, Math.atan2(dx, -dz), 1, Math.atan(up)) })
}
export const engine = many(box(box(new Build().loft([[-12, 1.6, 4, 1.2], [-7, 3, 7, 1]], 0xf4f1e4, 0xd9482f), 0, 1, 2.5, 6, 6, 19, 0xf4f1e4, 0xd9482f), 0, 4.2, 2.5, 6.2, 1.5, 18, INK), TRAINS)
export const wagons = many(box(box(new Build(), 0, 1, 0, 6, 6, 23, 0xe6e2da, 0xd9482f), 0, 4.2, 0, 6.2, 1.5, 21, INK), TRAINS * (WAGONS - 1))
const windows = many(box(new Build(), 0, 4.3, 0, 6.5, 1.1, 20, 0xffd070), TRAINS * WAGONS, glow)

// Cargo ships on wide loops off the east coast
const SHIPS = [[2950, -1000, 800, 1750, 0], [2950, -1000, 800, 1750, .5], [2650, -2850, 850, 800, .2], [2650, -2850, 850, 800, .7], [3000, 1300, 750, 800, .4]]
const stack = (i, j) => 4 + (hash(i, j, 95) * 3 | 0) * 4
export const onDeck = (u, w) => { const i = clamp(Math.round((w + 40) / 13), 0, 5), j = clamp(Math.round(u / 5.6 + 1), 0, 2); return [j * 5.6 - 5.6, 9 + stack(i, j), i * 13 - 40] } // the closest container somebody could stand on
const shipAt = i => {
  const [x, z, rx, rz, p] = SHIPS[i], a = life.t * 11 / Math.sqrt((rx * rx + rz * rz) / 2) + p * TAU, dx = Math.cos(a) * rx, dz = Math.sin(a) * rz
  pose.x = x + Math.sin(a) * rx; pose.z = z - Math.cos(a) * rz; pose.a = Math.atan2(dx, -dz); return pose
}
{
  var ship = new Build().loft([[-64, .6, 11, 0], [-50, 7, 10, -2], [-36, 9.5, 9, -3], [58, 9.5, 9, -3], [62, 7, 9, 0]], 0x8a4a48, 0x4a3b53)
  const COL = [0xd9482f, 0x4d7792, 0xe0a85c, 0x7d8a4a, 0xf4f1e4]
  for (let i = 0; i < 6; i++) for (let j = 0; j < 3; j++) box(ship, j * 5.6 - 5.6, 9, i * 13 - 40, 5.2, stack(i, j), 12.2, COL[hash(i, j, 96) * 5 | 0])
  box(ship, 0, 9, 46, 17, 13, 9, 0xf4f1e4); box(ship, 0, 18, 45.6, 17.4, 2, 9, INK); box(ship, 0, 22, 49, 5, 6, 5, 0xd9482f, 0xb83a2e)
  for (const s of [-1, 1]) ship.poly([[s * 1, .7, -66], [s * 9.6, .7, -34], [s * 12, .7, -36], [s * 3, .7, -68]], 0xf3f8f8).poly([[s * 2, .7, 62], [s * 8, .7, 60], [s * 15, .7, 130]], 0xcfe0e4)
}
const ships = many(ship, SHIPS.length), shipLamps = many(box(box(box(new Build(), 0, 18.4, 41, 14, 1.2, .6, 0xffe9a0), 0, 29, 49, 1.6, 1.6, 1.6, 0xe0402c), 0, 12, -58, 1.6, 1.6, 1.6, 0xfffdf5), SHIPS.length, glow)

// Arresting cables, only for show: the wheels are caught wherever they touch. The one a jet takes stretches into a V behind it, drops when it stops, then slides back
const ENDS = [-28, 16]
export const cables = [0, 1, 2, 3].map(i => ({ z: C.l / 2 - 60 - i * 26, x: -6, pull: 0, y: 0, by: null, met: false, dir: -1, rest: 0 })) // x, pull: how far the middle has been drawn out. y: how far off the deck it is
const rope = many(box(new Build(), 0, 0, 0, .8, .5, 1, 0xf3eee4), cables.length * 2)
const lay = () => { // each half runs from its anchor to the middle
  cables.forEach((c, i) => ENDS.forEach((e, j) => { const dx = c.x - e, len = Math.hypot(dx, c.pull), k = (i * 2 + j) * 16, m = rope.instanceMatrix.array, ux = dx / len, uz = c.pull / len
    m.set([-uz, 0, ux, 0, 0, 1, 0, 0, dx, c.y, c.pull, 0, C.x + (e + c.x) / 2, C.y + .7 + c.y / 2, C.z + c.z + c.pull / 2, 1], k) }))
  rope.instanceMatrix.needsUpdate = true
}
lay()
export function stepCables(dt, jets) { // jets: { pos, vel, held } for whoever is on the deck
  let moved = false
  for (const j of jets) if (j.held && !cables.some(c => c.by === j.id) && Math.abs(j.vel.z) > 25) { // the last one crossed if that was just now, otherwise the next one ahead
    const dir = Math.sign(j.vel.z), past = c => (j.pos.z - C.z - c.z) * dir, free = cables.filter(c => !c.by)
    const c = free.filter(c => past(c) >= 0 && past(c) < 18).sort((a, b) => past(a) - past(b))[0] ?? free.filter(c => past(c) < 0).sort((a, b) => past(b) - past(a))[0]
    if (c) Object.assign(c, { by: j.id, dir, met: false })
  }
  for (const c of cables) {
    const j = c.by && jets.find(j => j.id === c.by)
    if (j?.held) { // hooked on just behind the tail
      const to = j.pos.z - C.z - c.z - c.dir * 5; if (!c.met && to * c.dir <= 0) continue
      const k = c.met ? .5 : .3; c.met = true; c.pull += (to - c.pull) * k; c.x += (clamp(j.pos.x - C.x, ENDS[0] + 3, ENDS[1] - 3) - c.x) * k; c.y += (1.3 - c.y) * .3; c.rest = .9; moved = true
    } else {
      c.by = null; if (!c.pull && !c.y) continue
      moved = true; c.y = Math.max(0, c.y - 6 * dt); if ((c.rest -= dt) > 0) continue // lies slack for a moment first
      const k = Math.exp(-3 * dt); c.pull *= k; c.x = -6 + (c.x + 6) * k; if (Math.abs(c.pull) < .1) { c.pull = 0; c.x = -6 }
    }
  }
  if (moved) lay()
}

// The carrier lies still, deck at C.y, bow to the north
{
  const w = C.w / 2, l = C.l / 2, y = C.y, D = 0x5a5870, W = 0xf3eee4, b = new Build()
  const out = [[-w * .55, -l], [w * .5, -l], [w, -l * .55], [w, l], [-w * .8, l], [-w, l * .45], [-w, -l * .4]]
  b.slab(out, y - 1.5, 3, D, 0x4a4660)
  b.loft([[-l - 6, 1, y - 3, 4], [-l * .7, w * .62, y - 3, -4], [l * .9, w * .7, y - 3, -4], [l, w * .6, y - 3, 0]], 0x77748e, 0x5b5872)
  const flat = (x, z, a, c, col, h = .3) => b.poly([[x - a / 2, y + h, z - c / 2], [x + a / 2, y + h, z - c / 2], [x + a / 2, y + h, z + c / 2], [x - a / 2, y + h, z + c / 2]], col)
  flat(-6, 0, 42, C.l - 8, 0x4e4a66, .15)
  for (const x of [-27, 15]) flat(x, 0, 1.2, C.l - 8, W)
  for (let i = -6; i <= 6; i++) flat(-6, i * 24, 1, 12, W)
  for (let i = 0; i < 6; i++) flat(-23.5 + i * 7, l - 14, 3.4, 16, W)
  for (const { z } of cables) { // where the arresting cables come out of the deck
    flat(-6, z, 44, 5, 0x3a3750, .25)
    for (const x of [-29, 17]) { box(b, x, y, z, 3.4, 1.8, 6, 0xf0b850, 0xb8862c); box(b, x, y + 1.8, z, 1.6, .8, 2.4, INK) }
  }
  for (const [x, z] of [[27, -90], [27, -55], [28, 95], [28, 125]]) { flat(x, z, 16, 22, 0x6f6b84); b.slab([[x, z - 7], [x + 5, z + 5], [x, z + 3], [x - 5, z + 5]], y + 2, .8, 0xd6d9e2, 0x8a8fa8).loft([[z - 9, .3, y + 2.6, y + 1.6], [z - 2, 1, y + 3.4, y + 1.2], [z + 6, .8, y + 3, y + 1.4]], 0xe6e9f2, 0x8a8fa8, x) } // parked jets
  const [ix, iz, iw, il] = C.tower
  box(b, ix, y, iz, iw, 16, il, 0x8a879e, 0x77748e); box(b, ix, y + 16, iz - 4, iw, 7, il * .5, 0x9a97ae, 0x85829a); box(b, ix, y + 18.5, iz - 4.2, iw + .6, 2.2, il * .5 + .8, INK); box(b, ix, y + 23, iz, 3, 13, 3, 0x6a6782); box(b, ix, y + 31, iz, 9, 1.2, 1.2, 0x6a6782)
  for (const s of [-1, 1]) b.poly([[s * 4, .7, -l - 8], [s * w * .72, .7, -l * .6], [s * (w * .72 + 4), .7, -l * .6]], 0xf3f8f8)
  const o = b.mesh(paint); o.position.set(C.x, 0, C.z); scene.add(o)
  const e = new Build(), lamp = (x, z, c) => box(e, x, y + .3, z, 1.7, .8, 1.7, c)
  for (let i = -8; i <= 8; i++) for (const x of [-27, 15]) lamp(x, i * 20, 0xffe9a0)
  for (let i = 0; i < 7; i++) { lamp(-27 + i * 7, l - 3, 0x7cc7c4); lamp(-27 + i * 7, 4 - l, 0xe0402c) }
  box(e, ix, y + 36, iz, 2, 2, 2, 0xe0402c); box(e, ix, y + 18.8, iz - 4.2, iw + 1, 1.4, il * .5 + 1, 0xffd070)
  const g = new THREE.Mesh(e.mesh().geometry, glow); g.position.copy(o.position); scene.add(g); lamps.push(g)
}

// Anything here a jet or a shot can run into: ships and trains as boxes
const solids = [...SHIPS.map((_, i) => ({ k: 's' + i, kind: 'ship', w: 10, l: 64, y0: 0, y1: 20 })), ...Array.from({ length: TRAINS * WAGONS }, (_, i) => ({ k: 't' + (i / WAGONS | 0), kind: 'train', w: 3.4, l: 12.5, y0: 0, y1: 8 }))].map(e => ({ ...e, x: 0, y: 0, z: 0, a: 0, on: false }))
const reach = (e, x, z) => { const dx = x - e.x, dz = z - e.z, c = Math.cos(e.a), s = Math.sin(e.a); return Math.hypot(Math.max(Math.abs(dx * c + dz * s) - e.w, 0), Math.max(Math.abs(dz * c - dx * s) - e.l, 0)) }
export function lifeAt(x, y, z) {
  const b = life.roads.at(x, y, z); if (b) return b
  for (const o of life.things) if (Math.abs(x - o.x) < o.w && Math.abs(z - o.z) < o.w && y > o.y && y < o.y + o.h && Math.hypot(x - o.x, z - o.z) < o.w) return o
  if (y > 200) return null
  if (x > 1500) { const w = y < 62 && life.fleet.at(x, y, z); if (w) return w; if (z < -6000) return life.odd(x, y, z); if (y < 26) for (let i = 0; i < SHIPS.length; i++) { const e = solids[i]; if (e.on && y < e.y1 && Math.abs(x - e.x) < 70 && Math.abs(z - e.z) < 70 && !reach(e, x, z)) return e } return null }
  const r = railNear(x, z), s = r && spanAt(r, y); if (s) return s; if (!r || r.d > 16) return null
  if (y > r.y - 3 && y < r.y + 1 && r.d < HALF || r.d > HALF && r.d < 15.5 && y > r.y - 3 && y < r.y + 9.8 && atStation(r.i)) return { kind: 'track' }
  for (let i = SHIPS.length; i < solids.length; i++) { const e = solids[i]; if (e.on && y > e.y && y < e.y + e.y1 && !reach(e, x, z)) return e }
  return null
}
export const carNear = (p, r) => { // the car closest to a point on the ground
  const e = life.rescue.near(p, r); if (e) return e
  const t = cityAt(p.x, p.z); if (Math.abs(p.y - t.h) > r + 4 || Math.hypot(p.x - t.x, p.z - t.z) > R + r) return life.roads.near(p, r)
  for (let i = 0; i < CARS; i++) { const c = carAt(i, t); if (c.s > .5 && Math.hypot(c.x - p.x, c.z - p.z) < r && !gone(plate(i, t))) return { i, x: c.x, y: t.h, z: c.z } }
  return null
}
// An explosion: returns what it destroyed, for the fireworks. Ships take a few good hits, counted the same way on everyone's game
const FULL = 100
export function takeCars(p, r) { // the cars there, which are then gone for a while
  const out = [], t = cityAt(p.x, p.z)
  if (Math.abs(p.y - t.h) < r && Math.hypot(p.x - t.x, p.z - t.z) < R + r) for (let i = 0; i < CARS; i++) {
    const c = carAt(i, t); if (c.s > .5 && Math.hypot(c.x - p.x, c.z - p.z) < r * .8 && !gone(plate(i, t))) { life.dead.set(plate(i, t), life.t + 60); out.push({ x: c.x, y: t.h + 1, z: c.z, r: 8, first: 'car', body: cars, a: c.a, tint: PAINT[hash(i, 3, 93) * 6 | 0] }) }
  }
  return out
}
export function strikeLife(p, r) {
  const out = takeCars(p, r)
  for (const e of solids) if (e.on && !life.dead.has(e.k) && Math.abs(p.y - e.y - 6) < r + 12 && reach(e, p.x, p.z) < r * .5) {
    if (e.kind === 'ship') { if ((e.hurt = (e.hurt ?? 0) + r) < FULL) continue; e.hurt = 0 }
    life.dead.set(e.k, life.t + (e.kind === 'ship' ? 100 : 75)); let first = e.kind // named once, on its first piece
    for (const o of solids) if (o.k === e.k) { o.on = false; for (const n of o.kind === 'ship' ? [-.7, -.2, .3, .8] : [0]) out.push({ x: o.x - Math.sin(o.a) * o.l * n, y: o.y + 8, z: o.z + Math.cos(o.a) * o.l * n, r: 24, first }), first = '' }
  }
  const borne = new Set() // one blast counts once for all the parts of a moored ship
  for (const o of life.things) if (!gone(o.k) && !borne.has(o.k) && Math.abs(p.y - o.y - o.h / 2) < r * .7 + o.h / 2 && Math.hypot(p.x - o.x, p.z - o.z) < r * .7 + o.w) { borne.add(o.k); if (o.bear?.(r, p)) continue; life.dead.set(o.k, life.t + o.back); out.push({ x: o.x, y: o.y + o.h * .6, z: o.z, r: o.boom, first: o.kind, foe: o.foe, points: o.own?.points, text: o.own?.text }) }
  life.fleet.strike(p, r, out); life.roads.strike(p, r, out); life.rescue.strike(p, r, out); return out
}

const SINK = 14
export function stepLife(t, p, level = 0) { // t: seconds, the same for everyone in a room. p: only what is near this player gets moved
  life.t = t; const dark = clock.dark > .1, city = cityAt(p.x, p.z), town = Math.hypot(p.x - city.x, p.z - city.z) < 1900
  for (const o of lamps) o.visible = dark
  cars.visible = town; if (!town) beams.visible = false
  if (town) {
    cars.count = beams.count = level > 1 ? CARS >> 1 : CARS; cars.castShadow = level < 1
    for (let i = 0; i < cars.count; i++) { const c = carAt(i, city); put(cars, i, c.x, city.h, c.z, c.a, gone(plate(i, city)) || life.hole && Math.hypot(c.x - life.hole.x, c.z - life.hole.z) < life.hole.r + 8 ? 0 : c.s) }
    cars.instanceMatrix.needsUpdate = true
  }
  let made = false; for (const v of stretches) { const near = Math.hypot(v.p[0] - p.x, v.p[2] - p.z) < SEEN + 200; if (near && !v.o && !made) { v.o = viaduct(v); made = true } if (v.o) v.o.visible = near } // one a frame
  engine.count = wagons.count = windows.count = 0
  for (let i = 0; i < TRAINS * WAGONS; i++) { // all of them have a place, only the near ones are drawn
    const k = i % WAGONS, w = wagon(t, i / WAGONS | 0, k, pose), e = solids[SHIPS.length + i]; e.on = !gone(e.k) && !(armour.on && armour.n === (i / WAGONS | 0)) && !(loose.cut && k === WAGONS - 1 && loose.n === (i / WAGONS | 0)); e.safe = loose.n === (i / WAGONS | 0); e.x = w.x; e.y = w.y; e.z = w.z; e.a = w.a
    if (e.on && Math.hypot(w.x - p.x, w.z - p.z) < SEEN) for (const o of [k ? wagons : engine, windows]) put(o, o.count++, w.x, w.y, w.z, w.a, 1, w.tip)
  }
  for (let i = 0; i < SHIPS.length; i++) {
    const s = shipAt(i), e = solids[i], down = gone(e.k) ? 100 - life.dead.get(e.k) + t : -1; if (down < 0 || !e.x) { e.x = s.x; e.z = s.z; e.a = s.a } // a sinking ship stays where it was hit
    e.on = down < 0 && !life.dry; if (down < SINK && !life.dry) put(ships, i, e.x, down < 0 ? Math.sin(t * .7 + i) * .4 - .2 : -down * down * .2, e.z, e.a, 1, down < 0 ? 0 : down * .035); else ships.setMatrixAt(i, HIDE)
    put(shipLamps, i, e.x, 0, e.z, e.a, +e.on)
  }
  for (const o of [engine, wagons, windows, ships, shipLamps]) o.instanceMatrix.needsUpdate = true
  life.fleet.step(t, p); life.roads.step(t, p, level)
}
export const resetLife = () => { life.dead.clear(); life.fleet.reset(); life.giants.reset(); life.rescue.reset(); for (const e of solids) e.hurt = 0 }
