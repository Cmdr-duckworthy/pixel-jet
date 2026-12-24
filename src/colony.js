// The colony on the far world and the ship its people come in. What stands there is three numbers in the save (scan.js, known()): col, how many steps are done, hurt, what the ship went through, and town, how often somebody has flown there since.
// Nothing is decided here. company.js says when a step is done, convoy.js flies the ship, raise.js shows it being built and landing. main.js calls stepColony() once per step and drawColony() once per picture
import * as THREE from 'three'
import { scene, camera } from './render.js'
import { Build } from './jet.js'
import { MOON, aloft, lunar, tide } from './lunar.js'
import { world, WORLDS, DECK, terrain } from './worlds.js'
import { hash, BASE } from './height.js'
import { stuff } from './planet.js'
import { body, mat as skin } from './folk.js'
import { block, beam, hull, light, station, place as beside, WHITE, PALE, GREY, BLACK, GLASS } from './station.js'
import { known } from './scan.js'
import { sky } from './stars.js'
import { rail } from './moonbase.js'
import { puff } from './fx.js'
import * as sfx from './audio.js'

const { clamp, smoothstep } = THREE.MathUtils, TAU = Math.PI * 2, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const STEPS = ['Food', 'Shelter', 'Power', 'Water'] // what each delivery brings, in this order. col 5: the ship is built, 6: the families are on it, 7: it has landed, 8: the first field is dusted
const later = () => nth() > 1 && !sky.at // the other three at home got their people without a ship
const nth = () => world.i || 1 // which world this is about: the one they are on, else the first
export const col = () => { const n = known(nth()).col ?? 0; return n === 7 && show.mode === 'scene' ? 6 : n } // nobody lives there before the ramp is down
// hurt: what each of the three drums went through, 0 to 3, as one number
export const hurts = n => [n % 4, (n >> 2) % 4, n >> 4], hurtOf = l => l[0] + l[1] * 4 + l[2] * 16, sore = () => hurts(known(nth()).hurt ?? 0).reduce((a, b) => a + b)

// The ship: 420 long, nose to -z, middle at 0. Sections in the order they are put together
const ORANGE = 0xd9542f, GOLD = 0xe8b050, SOIL = 0x6f4c38, LEAF = [0x5fc987, 0x3f9a60, 0x86c070]
const at = (i, r, z, y = 0, n = 12) => { const a = (i + .5) / n * TAU; return [Math.sin(a) * r, y + Math.cos(a) * r, z] }
const tube = (b, z0, z1, r0, r1, c, y = 0, n = 12) => { for (let i = 0; i < n; i++) b.poly([at(i, r0, z0, y, n), at(i + 1, r0, z0, y, n), at(i + 1, r1, z1, y, n), at(i, r1, z1, y, n)], typeof c === 'function' ? c(i) : c); return b }
const lid = (b, z, r, c, y = 0) => b.poly(Array.from({ length: 12 }, (_, i) => at(i, r, z, y)), c)
const arch = (x, y, z, r, tall, long, n, k) => (i, j) => { const a = i / n * TAU, e = j / k * Math.PI / 2; return [x + Math.cos(a) * Math.cos(e) * r, y + Math.sin(e) * tall, z + Math.sin(a) * Math.cos(e) * long] }
const drum = k => (b, lit) => { // homes: three rows of four windows down each side
  const z = -143.5 + k * 57.3, w = lit[k]; tube(b, z - 7, z + 1, 10.6, 10.6, GREY); lid(b, z, 27, PALE); tube(b, z, z + 4, 27, 31, PALE); tube(b, z + 4, z + 44.8, 31, 31, i => i % 6 === 5 ? 0x55597a : WHITE); tube(b, z + 44.8, z + 48.8, 31, 27, PALE); lid(b, z + 48.8, 27, PALE); tube(b, z + 22.6, z + 26, 31.3, 31.3, k ? 0xc9ccd6 : GOLD)
  for (const s of [-1, 1]) for (const a of [-.52, 0, .52]) for (let i = 0; i < 4; i++) { const Z = z + 5.6 + i * 10.6 + (i > 1) * 1.2, P = (u, v, o) => { const e = a + v / 31, r = 30 + o; return [s * Math.cos(e) * r, Math.sin(e) * r, Z + u] }; b.poly([P(-.9, -4.3, .6), P(7.2, -4.3, .6), P(7.2, 4.3, .6), P(-.9, 4.3, .6)], BLACK); w.poly([P(0, -3.4, 1), P(6.3, -3.4, 1), P(6.3, 3.4, 1), P(0, 3.4, 1)], (i * 5 + Math.round(a * 4) + k) % 4 ? 0xffe9a0 : 0xffd070) }
}
export const SECTIONS = [
  b => { tube(b, -210, -183.5, .4, 24.5, i => i % 2 ? 0x3a3553 : 0x4a4252); tube(b, -183.5, -181, 24.5, 24.5, ORANGE); lid(b, -181, 24.5, 0x3a3553); tube(b, -181, -149, 21, 21, i => i % 6 === 5 ? 0x55597a : WHITE); lid(b, -149, 21, PALE); tube(b, -168, -164, 21.3, 21.3, GOLD); for (const s of [-1, 1]) block(b, s * 19 - 1.6, s * 19 + 1.6, 4, 10, -178, -169, GLASS) }, // the heat shield, and the bridge behind it
  drum(0), drum(1), drum(2),
  b => { // the garden: a box of earth under a cage of glass
    tube(b, 22, 29, 10.6, 10.6, GREY); block(b, -22, 22, -24.4, 24.4, 28.8, 87.3, WHITE, SOIL); for (const s of [-1, 1]) { block(b, s * 22, s * 22.6, 12, 17, 29.4, 86.6, 0x3f9a60); for (let i = 0; i < 4; i++) block(b, s * 22, s * 22.8, -20, 8, 33 + i * 14, 34.4 + i * 14, PALE) }
    const P = arch(0, 24.4, 58, 22, 20, 29.2, 14, 4), w = .035; for (let i = 0; i < 14; i++) for (let j = 0; j < 4; j++) { b.poly([P(i - w, j), P(i + w, j), P(i + w, j + 1), P(i - w, j + 1)], WHITE); if (j) b.poly([P(i, j), P(i + 1, j), P(i + 1, j + .08), P(i, j + .08)], WHITE); if ((i * 3 + j) % 7 === 0) b.poly([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], 0xa9d4dc) }
    for (let i = 0; i < 5; i++) for (let k = 0; k < 7; k++) { const x = -14 + i * 7, z = 37 + k * 7, h = 4 + hash(i, k, 71) * 7; if ((x / 21) ** 2 + ((z - 58) / 28) ** 2 > .8) continue; const c = LEAF[(i + k) % 3]; for (const [u, v] of [[1.8, 0], [0, 1.8]]) b.poly([[x - u, 24.6 + h * .4, z - v], [x, 24.6, z], [x + u, 24.6 + h * .4, z + v], [x, 24.6 + h, z]], c) }
  },
  b => { tube(b, 86, 93, 10.6, 10.6, GREY); block(b, -24, 24, -27.4, 27.4, 92.4, 156, WHITE, PALE); for (const s of [-1, 1]) { block(b, s * 24, s * 24.7, -1, 1, 92.4, 156, 0x55597a); for (const z of [92.4, 123.2, 154.4]) block(b, s * 24, s * 24.7, -27.4, 27.4, z, z + 1.8, 0x55597a) } block(b, 24, 24.9, -25, -2, 126, 153, 0x242133); block(b, -20, 20, 27.4, 28, 104, 144, GOLD) }, // the hold. The dark square is where the ramp comes down
  b => { tube(b, 155, 162, 10.6, 10.6, GREY); lid(b, 161.4, 21, PALE); tube(b, 161.4, 193, 21, 21, i => i % 6 === 5 ? 0x55597a : WHITE); lid(b, 193, 21, BLACK); tube(b, 170, 174, 21.4, 21.4, ORANGE); for (const y of [-15.5, 0, 15.5]) { tube(b, 193, 210, 4.6, 7.8, 0x55597a, y, 10); tube(b, 209.8, 195, 7.2, 3.4, BLACK, y, 10) } },
  b => { for (const z of [-133.6, -19, 103, 171.8]) for (const s of [-1, 1]) { for (const k of [-1, 1]) beam(b, [s * 17, -20, z], [s * 24, -48, z + k * 9], 2, GREY); block(b, s * 24 - 3, s * 24 + 3, -49, -47, z - 13, z + 13, BLACK, GREY) } },
]
const RAMP = 23, flameMat = new THREE.MeshBasicMaterial({ color: 0xbfeaff, fog: false }), group = (...m) => { const g = new THREE.Group(); g.add(...m); return g }
export function section(k) { const b = new Build(), l = [0, 1, 2].map(() => new Build()); SECTIONS[k](b, l); const g = group(b.mesh(hull)); if (k > 0 && k < 4) { g.lit = l[k - 1].mesh(light); g.add(g.lit) } return g } // one by itself, for the scene in which it is built
export const ship = (() => {
  const b = new Build(), l = [0, 1, 2].map(() => new Build()); SECTIONS.slice(0, 7).forEach(s => s(b, l)); const o = group(b.mesh(hull)), legs = new Build(), ramp = new Build(), sled = new Build(); SECTIONS[7](legs)
  block(ramp, 0, RAMP, -.8, .8, -11, 11, PALE, 0x8b8396); for (let i = 1; i < 6; i++) block(ramp, i * 4 - .4, i * 4 + .4, .8, 1.4, -10, 10, BLACK)
  for (const s of [-1, 1]) { block(sled, s * 17, s * 23, -48, -42, -190, 176, GOLD, 0xf0c860); for (let z = -170; z < 180; z += 57) { beam(sled, [s * 20, -42, z], [s * 14, -26, z], 2.4, WHITE); block(sled, -21, 21, -33, -30, z - 2.5, z + 2.5, 0x55597a) } }
  o.legs = legs.mesh(hull); o.ramp = ramp.mesh(hull); o.ramp.position.set(24.4, -25, 139.5); o.sled = sled.mesh(hull); o.lamps = l.map(b => b.mesh(light)); o.flames = [-15.5, 0, 15.5].map(y => { const m = new THREE.Mesh(new THREE.ConeGeometry(6.4, 60, 8).rotateX(Math.PI / 2).translate(0, 0, 30), flameMat); m.position.set(0, y, 209); return m })
  o.add(o.legs, o.ramp, o.sled, ...o.lamps, ...o.flames); o.visible = false; scene.add(o); return o
})()
const lids = ship.children.filter(m => m.material === hull)
// How it stands: legs 0 to 1, ramp 0 shut to 1 down, burn 0 to 1, hurt: three drums, which lights are still on
export function dressShip({ legs = 0, ramp = 0, burn = 0, sled = false, hurt = [0, 0, 0] }, t = 0) {
  ship.legs.visible = legs > 0; ship.legs.scale.y = Math.max(.01, legs); ship.legs.position.y = -20 * (1 - legs); ship.sled.visible = sled; ship.ramp.rotation.z = 1.55 - ramp * 2.62
  ship.flames.forEach((f, i) => { f.visible = burn > .02; f.scale.set(.6 + burn * .4, .6 + burn * .4, burn * (.85 + .3 * Math.abs(Math.sin(t * 41 + i)))) }); ship.lamps.forEach((m, i) => m.geometry.setDrawRange(0, Math.round(m.geometry.attributes.position.count / 24 * (1 - hurt[i] * .28)) * 24 || 0))
  const m = world.i ? stuff : hull; for (const o of lids) o.material = m
}

// The settlement, on the most level side of the light. x and z are from its middle, y from the ground there
const home = { key: '', x: 0, y: 0, z: 0 }
export function place() { // where its middle is, or null without a light
  const b = known(nth()).beacon; if (!b) return null; if (world.card?.gas) return Object.assign(home, { key: '', x: DECK.x, z: DECK.z, y: tide.y }) // the platform is the place
  const key = b.join() + nth() + '/' + sky.at, WORLD = WORLDS[nth()]; if (home.key === key) return home
  let best = 1e9; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, x = Math.round(b[0] + Math.sin(a) * 230), z = Math.round(b[1] - Math.cos(a) * 230), h = []; for (let u = -200; u <= 200; u += 80) for (let v = -200; v <= 200; v += 80) h.push(terrain(x + u, z + v, WORLD)); const d = Math.max(...h) - Math.min(...h) + i * .01; if (d < best) { best = d; Object.assign(home, { key, x, z, y: terrain(x, z, WORLD) }) } }
  return home
}
export const FIELD_AT = { x: 70, z: -30, w: 128, d: 96 }, SHIP_AT = { x: -170, z: 10 }
export const low = (x, z) => world.card?.gas ? 0 : terrain(home.x + x, home.z + z, WORLDS[nth()]) - home.y
const shell = (b, x, y, z, r, tall, c, n = 12, k = 4) => { const P = arch(x, y, z, r, tall, r, n, k); for (let i = 0; i < n; i++) for (let j = 0; j < k; j++) b.poly([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], typeof c === 'function' ? c(i, j) : c) }
const crate = (b, x, z, y, c, s = 5) => { block(b, x - s, x + s, y, y + s * 1.6, z - s, z + s, c, 0xceb084); block(b, x - s - .2, x + s + .2, y + s * .6, y + s * .9, z - s - .2, z + s + .2, 0x3a3553) }
const tent = (b, x, z, c) => { const y = low(x, z) - 1, P = (i, r, h) => [x + Math.sin((i + .5) * Math.PI / 3) * r, y + h, z + Math.cos((i + .5) * Math.PI / 3) * r]; for (let i = 0; i < 6; i++) b.poly([P(i, 13, 0), P(i + 1, 13, 0), P(i + 1, 12, 5), P(i, 12, 5)], i ? 0xf3e4cf : 0x3a3553).poly([P(i, 13.6, 4.8), P(i + 1, 13.6, 4.8), P(0, 0, 19)], i % 2 ? c : 0xf3e4cf); beam(b, [x, y + 18, z], [x, y + 23, z], .5, GREY) }
const dome = (b, l, x, z, r, tall) => { const y = low(x, z); block(b, x - r * .9, x + r * .9, y - 14, y + .6, z - r * .9, z + r * .9, 0x9a553f); shell(b, x, y, z, r, tall, (i, j) => j === 1 && i % 3 === 0 ? GLASS : (i + j) % 6 ? WHITE : PALE); for (let i = 0; i < 12; i += 2) { const a = (i + .5) / 12 * TAU, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; block(l, X - 1.3, X + 1.3, y + 3, y + 5.6, Z - 1.3, Z + 1.3, i % 4 ? 0xffd070 : 0x5fd8a0) } }
const house = (b, l, n) => { // one of the town's: a stack of floors in the colours of the ground, windows on every side
  const x = -84 + n % 5 * 40 + hash(n, 1, 72) * 8, z = -98 - Math.floor(n / 5) * 42 + hash(n, 2, 72) * 6, y = low(x, z), w = 9 + hash(n, 3, 72) * 4, floors = [4, 7, 5, 3, 4][n % 5] + Math.floor(hash(n, 4, 72) * 3), h = floors * 7 + 4, c = [0xcf8f78, 0xe3cdbb, 0xb36852, 0xd8b888][n % 4]
  block(b, x - w - 1, x + w + 1, y - 22, y + 1, z - w - 1, z + w + 1, 0x834c4c); block(b, x - w, x + w, y + 1, y + h, z - w, z + w, c, 0x906752); block(b, x - w * .5, x + w * .4, y + h, y + h + 4, z - w * .4, z + w * .5, WHITE, PALE); beam(b, [x + w * .7, y + h, z], [x + w * .7, y + h + 10, z], .6, GREY); block(l, x + w * .7 - .8, x + w * .7 + .8, y + h + 10, y + h + 11.6, z - .8, z + .8, 0xff6a4a)
  for (let k = 0; k < floors; k++) for (const s of [-1, 1]) for (const u of [-.45, .45]) { const Y = y + 4 + k * 7, on = hash(n * 9 + k, s * 3 + u * 2, 73) < .75 ? n % 3 ? 0xffe9a0 : 0x7fe8c0 : 0x55597a, i = u * w * 1.1; block(l, x + i - 2, x + i + 2, Y, Y + 3.8, z + s * w - .25, z + s * w + .25, on); block(l, x + s * w - .25, x + s * w + .25, Y, Y + 3.8, z + i - 2, z + i + 2, on) }
  return [x - w, x + w, z - w, z + w, y + h]
}
export const lived = () => col() >= (later() ? 4 : 8) // do people live there for good?
export const MOST = 15, count = () => { const c = known(nth()), n = col(); return later() ? n < 4 ? 0 : clamp(3 + (c.town ?? 0), 1, MOST) : n < 7 ? 0 : clamp(4 - Math.floor(sore() / 3) + (n > 7 ? 2 : 0) + (c.town ?? 0), 1, MOST) } // how many houses
const rows = draw => { const { x, z, w, d } = FIELD_AT, P = (u, v, h) => [x + u, low(x + u, z + v) + h, z + v]; for (let k = 0; k < d; k += 8) for (let i = 0; i < w; i += 16) draw(P, i, k) }
// Everything there may be, in the order it comes: [step, or 100 + the number of a house, draw]
const PIECES = [
  [1, (b, l) => { for (const [x, z, y, c] of [[-8, 34, 0, 0xd9a441], [4, 36, 0, 0xc98a5a], [-3, 34, 8, 0xd9a441], [15, 30, 0, 0xd9a441]]) crate(b, x, z, low(x, z) + y, c); for (const x of [-36, 0, 36]) for (const s of [-1, 1]) beam(b, [x + s * 9, low(x, 0) - 2, 4], [x, low(x, 0) + 17, 4], .7, GREY) }], // half-built: poles without canvas
  [2, (b, l) => { tent(b, -36, 4, 0xd9542f); tent(b, 0, 4, 0xe8b050); tent(b, 36, 4, 0x4d7792); const y = low(64, 10); beam(b, [64, y - 3, 10], [64, y + 32, 10], .9, WHITE); block(b, 64.5, 79, y + 23, y + 31.5, 9.7, 10.3, GOLD, ORANGE); block(l, 63.2, 64.8, y + 32, y + 33.6, 9.2, 10.8, 0xffd070) }],
  [3, (b, l) => { const x = -58, z = -44, y = low(x, z); beam(b, [x, y - 4, z], [x, y + 34, z], 1.8, WHITE); b.poly([[x - 15, y + 28, z - 9], [x + 15, y + 40, z - 9], [x + 15, y + 40, z + 9], [x - 15, y + 28, z + 9]], 0x34507a); for (let i = 1; i < 5; i++) { const u = i / 5; b.poly([[x - 15 + 30 * u - .4, y + 28.3 + 12 * u, z - 9], [x - 15 + 30 * u + .4, y + 28.3 + 12 * u, z - 9], [x - 15 + 30 * u + .4, y + 28.3 + 12 * u, z + 9], [x - 15 + 30 * u - .4, y + 28.3 + 12 * u, z + 9]], WHITE) } block(b, x - 5, x + 5, y - 2, y + 6, z + 6, z + 14, GOLD); block(l, x - 2, x + 2, y + 2, y + 4, z + 13.8, z + 14.3, 0x86f0a8); for (const [X, r] of [[-34, 19], [2, 29], [42, 16]]) for (let i = 0; i < 12; i++) { const a = i / 12 * TAU, q = (i + 1) / 12 * TAU; beam(b, [X + Math.cos(a) * r, low(X, -52) + 1, -52 + Math.sin(a) * r], [X + Math.cos(q) * r, low(X, -52) + 1, -52 + Math.sin(q) * r], 1.4, PALE) } }],
  [4, (b, l) => { dome(b, l, -34, -52, 19, 20); dome(b, l, 2, -52, 29, 27); dome(b, l, 42, -52, 16, 15) }],
  ...Array.from({ length: MOST }, (_, n) => [100 + n, (b, l) => house(b, l, n)]),
  [7, b => rows((P, i, k) => b.poly([P(i, k + 1, .5), P(i + 16, k + 1, .5), P(i + 16, k + 7, .5), P(i, k + 7, .5)], SOIL))],
  [8, b => rows((P, i, k) => { b.poly([P(i, k + 4, .4), P(i + 16, k + 4, .4), P(i + 16, k + 4.4, 3 + hash(i, k, 74) * 1.6), P(i, k + 4.4, 3 + hash(i + 16, k, 74) * 1.6)], LEAF[(i / 16 + k / 8) % 3]); b.poly([P(i, k + 2.4, .6), P(i + 16, k + 2.4, .6), P(i + 16, k + 5.6, 1.8), P(i, k + 5.6, 1.8)], LEAF[(i / 16 + k / 8 + 1) % 3]) })],
]
const here = k => k < 100 ? col() >= k : count() > k - 100
export const town = new THREE.Group(); town.visible = false; scene.add(town)
let laid = '', boxes = [], rising = null
const drawn = l => { const b = new Build(), lit = new Build(), g = new THREE.Group(); for (const p of l) { const r = p[1](b, lit); if (r) boxes.push(r) } for (const [q, m] of [[b, stuff], [lit, light]]) { const o = q.mesh(m); if (o.geometry.attributes.position?.count) { o.castShadow = o.receiveShadow = m === stuff; g.add(o) } } return g }
const wipe = g => { g.traverse(o => o.geometry?.dispose()); g.removeFromParent() }
function lay() { // builds what the save says, when it says something new. What has just been added comes up out of the ground by itself while somebody is there
  const p = place(), key = p ? [p.key, col(), count()].join() : ''; if (key === laid) return; const was = laid.split(','), now = key.split(','), more = was[0] === now[0] && was[1] === now[1] && laid !== '' && aloft(camera.position.y) && !!world.i; laid = key
  town.children.slice().forEach(wipe); boxes = []; rising = null; if (!p || !col() || world.card?.gas) return // shortcut: the platform looks the same at every step, give it houses if anybody asks
  const all = PIECES.filter(q => here(q[0])), old = q => q[0] < 100 ? q[0] <= +was[2] : q[0] - 100 < +was[3], fresh = more ? all.filter(q => !old(q)) : []
  town.add(drawn(all.filter(q => !fresh.includes(q)))); if (fresh.length) { const o = drawn(fresh); rising = { o, t: 0 }; o.position.y = -60; o.scale.y = .01; town.add(o) }
  if (col() > 6) boxes.push([SHIP_AT.x - 31, SHIP_AT.x + 31, SHIP_AT.z - 205, SHIP_AT.z + 205, low(SHIP_AT.x, SHIP_AT.z) + 80]); if (col() > 3) boxes.push([-50, 56, -80, -26, low(0, -52) + 24]); if (col() > 1) boxes.push([-46, 46, -8, 16, low(0, 4) + 17])
}
export const relay = () => { laid = '' } // the light was moved, or another career
export function hit(o) { // does a point lie inside a house, a dome or the ship?
  if (!world.i || world.card.gas || !col()) return false; const p = place(); if (!p) return false; const x = o.x - p.x, z = o.z - p.z, y = o.y - MOON - p.y
  return Math.abs(x) < 260 && Math.abs(z) < 300 && boxes.some(([a, b, c, d, h]) => x > a && x < b && z > c && z < d && y < h)
}

// People: a few of the ones from home, each to and fro along a line of their own. crowd takes [x, y, z, heading, how wide they step, where in the step, wave]
const PEOPLE = 40, crowd = new THREE.InstancedMesh(body.mesh().geometry, skin, PEOPLE), mood = new THREE.InstancedBufferAttribute(new Float32Array(PEOPLE * 4), 4), WEAR = [0xd9482f, 0xf0b850, 0x4d7792, 0xf4f1e4, 0x7d9a5a, 0xa03c3c, 0x7cc7c4].map(c => new THREE.Color(c)), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = V(0, 1, 0), S = V(1.6, 1.6, 1.6), P = V()
crowd.geometry.setAttribute('mood', mood); for (let i = 0; i < PEOPLE; i++) crowd.setColorAt(i, WEAR[i * 5 % 7]); crowd.frustumCulled = false; crowd.visible = false; scene.add(crowd)
let heads = 0
const stand = (x, y, z, a, step, phase, wave) => { if (heads >= PEOPLE) return; crowd.setMatrixAt(heads, M.compose(P.set(x, y, z), Q.setFromAxisAngle(Y, -a), S)); mood.setXYZW(heads, wave, step, phase, heads * .377 % 1); heads++ }
const walkers = Array.from({ length: 26 }, (_, i) => { const h = n => hash(i, n, 75), across = i % 2, row = i % 3, x = across ? -84 + h(1) * 160 : -64 + (i % 4) * 40, z = across ? [20, -76, -118][row] : -20 - h(2) * 90; return { x, z, u: across ? 1 : 0, w: across ? 0 : 1, long: 24 + h(3) * 40, v: 2.4 + h(4) * 2, off: h(5) * 50 } })
export const out = { t: -1 } // people coming down the ramp: seconds since it opened, or -1. raise.js counts
function people(t) {
  const p = home, X = SHIP_AT.x + 47, Z = SHIP_AT.z + 139.5
  if (out.t >= 0) { for (let i = 0; i < 26; i++) { const k = (out.t - i * .55) * 9; if (k < 0) continue; const s = Math.min(k, 110 + i % 5 * 14), x = X - 20 + s, z = Z + Math.sin(i * 2.4) * 7 * Math.min(1, s / 30) - Math.max(0, s - 30) * (.3 + i % 3 * .25), on = s === k, deck = Math.max(0, 22 - s) * .95; stand(p.x + x, MOON + p.y + low(x, z) + deck, p.z + z, on ? Math.PI / 2 - .4 : 2.2 + i, on ? .7 : 0, t * 7 + i, on ? 0 : i % 3 ? 1 : 0) } return }
  const n = col() < (later() ? 4 : 7) ? 0 : Math.min(26, 8 + count() * 2); for (let i = 0; i < n; i++) { const o = walkers[i], s = (t * o.v + o.off) % (o.long * 2), back = s > o.long, d = back ? o.long * 2 - s : s, x = o.x + o.u * d, z = o.z + o.w * d; stand(p.x + x, MOON + p.y + low(x, z), p.z + z, Math.atan2(o.u, -o.w) + (back ? Math.PI : 0), .6, t * 6 + i, Math.hypot(camera.position.x - p.x - x, camera.position.z - p.z - z) < 160 ? 1 : 0) }
}
// The families at Harrow Field: in front of the hall, and across to the plane that takes them. gate: seconds since they set off, or -1. to: the plane
export const gate = { t: -1, to: V(), hall: { x: BASE.x - 118, z: BASE.z + 74 }, here: false }
function waitingRoom(t) {
  const { x, z } = gate.hall, y = BASE.h + .4; for (let i = 0; i < 12; i++) { const X = x + 24 + i % 4 * 4.4, Z = z - 15 + Math.floor(i / 4) * 13 + i % 4 * 2, k = gate.t < 0 ? 0 : clamp((gate.t - i * .35) / 5, 0, 1); if (k === 1) continue; const u = gate.to.x - X, w = gate.to.z - Z; stand(X + u * k, y, Z + w * k, k ? Math.atan2(u, -w) : 1.57 + Math.sin(t * .4 + i) * .5, k ? .7 : 0, t * 8 + i, !k && i % 4 === 0 ? .6 : 0) }
}

export const BERTH = [640, 0, 0] // where it is built, from the middle of Halo
export const show = { mode: '', sled: false, p: V(), q: new THREE.Quaternion() } // the ship while convoy.js or raise.js has it: mode 'fly' or 'scene', else it is where the save says. sled: it waits on the moon for its turn on the rail
export function stepColony(dt) { if (rising) { rising.t += dt; if (Math.random() < .5 && place()) puff(home.x + (Math.random() - .5) * 120, MOON + home.y + 4, home.z - 40 + (Math.random() - .5) * 90, 10, 2, 0xd18f67, 3); if (rising.t > 5) { rising.o.position.y = 0; rising.o.scale.y = 1; rising = null; sfx.clunk() } } }
const off = V()
export function drawColony(t) {
  const c = camera.position, n = col(), there = !!world.i && !world.card.gas && aloft(c.y); heads = 0; ship.visible = town.visible = false
  if (place()) lay()
  if (there && n && Math.hypot(c.x - home.x, c.z - home.z) < 2900 && c.y - MOON < 2900) {
    town.visible = true; town.position.set(home.x, MOON + home.y, home.z); if (rising) { const k = smoothstep(rising.t, 0, 5); rising.o.scale.y = Math.max(.01, k); rising.o.position.y = -30 * (1 - k) }
    if (Math.hypot(c.x - home.x, c.z - home.z) < 900) people(t)
  }
  if (gate.here && Math.hypot(c.x - gate.hall.x, c.z - gate.hall.z) < 700 && c.y < 500) waitingRoom(t)
  crowd.count = heads; crowd.visible = heads > 0; if (heads) { crowd.instanceMatrix.needsUpdate = true; mood.needsUpdate = true }
  // The ship itself: flying, in a scene, landed, on its sled or beside Halo
  const s = show; if (s.mode === 'scene') ship.visible = true; else if (s.mode === 'fly') { off.subVectors(s.p, c); ship.quaternion.copy(s.q) }
  else if (there && n > 6) { off.set(home.x + SHIP_AT.x, MOON + home.y + low(SHIP_AT.x, SHIP_AT.z) + 48.6, home.z + SHIP_AT.z).sub(c); ship.quaternion.identity(); if (off.length() > 2900) return; dressShip({ legs: 1, ramp: 1, hurt: hurts(known(nth()).hurt ?? 0) }) }
  else if (!world.i && aloft(c.y) && (n === 6 || s.sled)) { rail(250, off); off.y += MOON + 52; off.sub(c); ship.quaternion.identity(); dressShip({ sled: true }) }
  else if (!aloft(c.y) && c.y > 60000 && n === 5) { off.copy(beside(...BERTH)).sub(c); ship.quaternion.setFromAxisAngle(Y, -station.a); dressShip({}) }
  else return
  if (s.mode !== 'scene') { const d = off.length(), k = Math.min(1, 2400 / d); if (d > 60000) return; ship.visible = true; ship.position.copy(c).addScaledVector(off, k); ship.scale.setScalar(k) }
}
export const hideColony = () => { ship.visible = town.visible = crowd.visible = false }
