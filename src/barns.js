// Six old planes under sheets, in barns that look like any other. Nothing marks them and nobody says where they are: walk in, pull the sheet, patch it from what lies about, and nurse it home.
// How far each one is lives in career.data.barn, see career.js. Every barn can be opened, and most hold hay.
import * as THREE from 'three'
import { scene } from './render.js'
import { Build, paint as coat } from './jet.js'
import { box, paint, life } from './life.js'
import { surface } from './world.js'
import { hash, height } from './height.js'
import { sites } from './farms.js'
import { pointsNear, grade } from './roads.js'
import { country } from './country.js'
import { career, write, OLD, planeOf } from './career.js'
import { PAINTS, worn, feat } from './looks.js'
import { ROOMS } from './foot.js'
import { say, puff, fire, buzz, jolt } from './fx.js'
import * as sfx from './audio.js'

const RED = 0xb83a2e, WOOD = 0x964748, INNER = 0x7d5840, CREAM = 0xf3e4cf
// Every farm within reach of an Ag Cat with level ground under its barn. shortcut: worked out once, as finding them takes a third of a second. If the land ever changes, barns.mjs says so
const FARMS = [[-18, 3], [-16, -8], [-15, -9], [-14, -2], [-14, 5], [-7, -17], [-5, 11], [-5, 13], [-4, 13], [-4, 14], [-3, 15], [-1, -17], [0, -4], [1, -18], [1, 17], [3, 14], [3, 15], [3, 17], [4, 10], [4, 14], [5, 16], [10, 15], [13, 8], [14, -7], [14, 5], [15, 7], [16, 8]]
const land = (cx, cz) => { const roads = pointsNear(cx, cz); return [roads, (x, z) => roads.length ? grade(roads, x, z, height(x, z)) : height(x, z)] }
const farmAt = (cx, cz) => { const [roads, at] = land(cx, cz), f = sites(cx, cz, roads, at).farm; if (!f) return null; const h = [[0, 0], [-10, -15], [10, -15], [-10, 15], [10, 15], [0, 24]].map(([x, z]) => at(f.x - 24 + x, f.z + 34 + z)); return Math.max(...h) - Math.min(...h) < 1.7 && h[0] > 9 && f }
let known = null
export function places() { // one for each of OLD: { k: chunk, x, z } of the barn
  const { s } = career.data.barn; if (known?.s === s) return known
  const out = FARMS.map(([cx, cz], i) => [hash(s, i, 700), cx, cz]).sort((a, b) => a[0] - b[0]).slice(0, OLD.length).map(([, cx, cz]) => { const f = farmAt(cx, cz); return { k: cx + ',' + cz, x: f.x - 24, z: f.z + 34, f } })
  return known = Object.assign(out, { s })
}

// The one barn close by, with an inside: walls, a roof, and two doors that slide
const g = new THREE.Group(), doors = [-1, 1].map(s => { const b = new Build(); box(b, 0, 0, 0, 4, 8, .4, CREAM); box(b, 0, .6, .1, 3, 6.8, .4, 0x8b403f); const m = b.mesh(paint); m.position.set(s * 2, 0, 15.2); m.userData.s = s; return m }), rot = new THREE.Group()
{
  const b = new Build(); for (const s of [-1, 1]) { box(b, s * 9.8, -4, 0, .4, 14, 30, RED, WOOD); box(b, s * 7, -4, 14.8, 6, 14, .4, RED, WOOD); for (const z of [-10, 0, 10]) { box(b, s * 9.3, 0, z, .6, 10, .6, INNER); b.slab([[s * 9.4, z - .3], [s * 2, z - .3], [s * 2, z + .3], [s * 9.4, z + .3]], 10, .5, INNER) } }
  box(b, 0, -4, -14.8, 20, 14, .4, RED, WOOD); box(b, 0, 8, 14.8, 8, 2, .4, RED, WOOD); box(b, 0, -4, 0, 19.4, 4.12, 29.4, 0xa08058, INNER)
  for (const s of [-1, 1]) { b.poly([[s * 11, 9.5, -16], [s * 7, 15, -16], [s * 7, 15, 16], [s * 11, 9.5, 16]], 0x4a4a68).poly([[s * 7, 15, -16], [0, 18, -16], [0, 18, 16], [s * 7, 15, 16]], 0x55597a); b.poly([[-10, 10, s * 15], [-7, 15, s * 15], [0, 18, s * 15], [7, 15, s * 15], [10, 10, s * 15]], RED) }
  for (const [x, y, z] of [[-7.6, .1, -12], [-4.4, .1, -12.6], [-6, 2.3, -12.4], [7.6, .1, -12.5], [8, .1, 9.5]]) { box(b, x, y, z, 3, 2.2, 2, 0xe8b050, 0xc98a34); for (const d of [-.8, .8]) box(b, x + d, y - .02, z, .15, 2.26, 2.06, 0x9a6428) } // hay
  box(b, 8.2, 2.2, -4, 2, .3, 6, 0xa87850, INNER); for (const z of [-6.5, -1.5]) box(b, 8.2, 0, z, 1.8, 2.2, .3, INNER); box(b, 8.4, 2.5, -5, .9, .8, 1.2, 0x4d7792) // a bench
  const silo = new Build(), ring = (r, y) => Array.from({ length: 8 }, (_, i) => [16 + Math.cos(i * .7854) * r, y, -8 + Math.sin(i * .7854) * r]), A = ring(4.5, -4), B = ring(4.5, 23), C = ring(.5, 27); for (let i = 0; i < 8; i++) { const j = (i + 1) % 8; silo.poly([A[i], A[j], B[j], B[i]], i % 2 ? 0xc5cad6 : 0xa5a9bd).poly([B[i], B[j], C[j], C[i]], 0x8f95ab) }
  g.add(b.mesh(paint), silo.mesh(paint), ...doors, rot); g.visible = false; scene.add(g)
}
const cloth = (() => { const b = new Build().loft([[-4.6, .7, .9, -1.4], [-3.4, 1.3, 1.6, -1.4], [-1.2, 1.5, 2.3, -1.4], [.6, 1.4, 2, -1.4], [3, .9, 1.5, -1.3], [4.6, .5, 1.5, -1.2]], 0xc9c0ac, 0x8f8670); for (const s of [-1, 1]) b.poly([[0, 1.9, -2.4], [s * 5, .9, -2], [s * 5.3, .7, .3], [0, 1.7, 1]], 0xb9ae98).poly([[s * 5, .9, -2], [s * 5.2, -1.2, -2.2], [s * 5.5, -1.3, .5], [s * 5.3, .7, .3]], 0x9f957e).poly([[0, 1.9, -2.4], [s * 5, .9, -2], [s * 5.2, -1.2, -2.2], [0, -.6, -2.9]], 0xa89e88).poly([[0, 1.7, 1], [s * 5.3, .7, .3], [s * 5.5, -1.3, .5], [0, -.6, 1.5]], 0x9f957e); const m = b.mesh(paint); m.position.y = 1.6; m.rotation.y = Math.PI; return m })()
const BITS = [['THE WIRE', [-7.6, 0, 5]], ['THE FUEL CAN', [7.4, 0, 3]], ['THE GLUE', [7.9, 2.5, -2.4]]].map(([name, p], i) => { const b = new Build(); if (!i) for (let k = 0; k < 8; k++) box(b, Math.cos(k * .785) * .7, .1, Math.sin(k * .785) * .7, .5, .5, .5, 0x8a8894, 0x55597a); else if (i === 1) { box(b, 0, .1, 0, 1.1, 1.5, .7, 0xd9482f, 0xa8382c); box(b, .2, 1.6, 0, .5, .3, .3, 0x303048) } else { box(b, 0, 0, 0, .8, 1, .8, 0x7cc7c4, 0x4a8f8c); box(b, 0, 1, 0, .3, .9, .3, 0xa87850) } const o = b.mesh(paint); o.position.set(...p); return { name, o, p } })
rot.add(cloth, ...BITS.map(b => b.o))

// here: the barn close by. open: how far the doors are. which: the plane in it, or -1. out: which one is being flown home. bits: how many things have been picked up
export const barns = { farmAt, FARMS, here: null, open: 0, which: -1, out: -1, bits: 0, places, g }
const opened = new Set(), torn = new THREE.Mesh(new THREE.BoxGeometry(1.5, .08, 1.1).translate(.75, 0, 0), paint); { const n = torn.geometry.attributes.position.count; torn.geometry.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(.35), 3)) }
let rides = [], shown = null, pull = 0, cough = 9
export const setupBarns = list => { rides = list }
export const old = i => OLD.some(p => p.ride === i), broken = i => career.on && old(i) && !career.data.own.includes(i)
const RUST = [{ c: [0x9a6a48, 0x6b4a3a, 0x5a4a48], kind: 7 }, { c: [0xc5cad0, 0x9aa1aa, 0x8a8f98] }, { c: [0x9aa468, 0x838d58, 0xa8583c] }]
export function lookOf(i) { const n = career.on && old(i) ? career.data.barn.p[planeOf(i).old] : 6; return n < 6 && !career.data.own.includes(i) ? RUST[n < 3 ? 0 : n < 5 ? 1 : 2] : PAINTS[worn(!!planeOf(i)?.car)[0]] }
const local = (f, [x, , z]) => Math.hypot(f.pos.x - g.position.x - x, f.pos.z - g.position.z - z)
export function chore(f) { // what the job button does in and at a barn, on foot
  const b = barns, w = b.which, { barn } = career.data ?? {}; if (!b.here) return null
  if (!opened.has(b.here.k)) return local(f, [0, 0, 18]) < 7 && b.here.flat ? { say: 'Open', go() { opened.add(b.here.k); sfx.ratchet(); buzz(40); if (w < 0) say('JUST HAY') } } : null
  if (w < 0) return null
  if (!barn.p[w]) return local(f, [0, 0, 0]) < 8 ? { say: 'Pull the sheet', go() { barn.p[w] = 1; write(); pull = .01; b.bits = 0; sfx.whoosh(); buzz(60, 1); jolt(.3); for (let i = 0; i < 14; i++) puff(g.position.x + (Math.random() - .5) * 9, g.position.y + 1 + Math.random() * 2, g.position.z + (Math.random() - .5) * 9, 2.4, 1.4, 0xc4aa80, 1); say(OLD[w].name.toUpperCase()) } } : null
  const i = BITS.findIndex((o, n) => !(b.bits >> n & 1) && local(f, o.p) < 3.6); if (i >= 0) return { say: 'Take it', go() { b.bits |= 1 << i; sfx.clunk(); say(BITS[i].name) } }
  if (local(f, [0, 0, 0]) > 7) return null
  if (b.bits < 7) return { say: 'Look at it', go() { say(['NEEDS WIRE', 'NEEDS FUEL', 'NEEDS GLUE'].filter((_, n) => !(b.bits >> n & 1))[0]) } }
  return { say: 'Fly it', go() { const { x, z } = b.here.farm, X = x + 8, Z = z + 48; b.out = w; cough = 7; sfx.ratchet(); b.ride(OLD[w].ride, new THREE.Vector3(X, surface(X, Z), Z), Math.PI / 2); say('GET IT HOME') } }
}
export const lost = () => { if (barns.out < 0) return; rides[OLD[barns.out].ride].f.sick = false; barns.out = -1; barns.bits = 0; torn.removeFromParent() } // crashed, or left behind: it is back under its roof
export function stepBarns(dt, f, alive, atHome) {
  const b = barns, walk = !!f.spec.foot; country.still = career.on ? places().filter((_, i) => career.data.barn.p[i] < 2).map(p => p.k) : []; country.walk = walk
  if (b.out >= 0 && f.ride === OLD[b.out].ride) {
    f.sick = true; const o = rides[f.ride].model.o; if (torn.parent !== o) { torn.position.set(1.6, .25, .2); o.add(torn) } torn.rotation.z = .3 + Math.min(1, f.speed / 40) * (.35 + Math.sin(performance.now() * .031) * .4)
    if (alive && !f.landed) {
      if ((cough -= dt) < 0) { cough = 7 + Math.random() * 9; if (f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y) > 60) { f.strike(1 + Math.random() * 1.2); sfx.dry(); buzz(60, .7) } }
      if (Math.random() < (f.cut > 0 ? .8 : .12)) puff(f.pos.x, f.pos.y + .4, f.pos.z, 1.6, 1.3, f.cut > 0 ? 0x4a4258 : 0x8b8396)
    }
    if (atHome) { const w = b.out; career.data.barn.p[w] = 2; feat('old' + 'ABCDEFIJKL'[w]); write(); lost(); sfx.fanfare(); buzz(90, 1); say('OTIS IS SPEECHLESS'); return 'found' }
  } else if (b.out >= 0 && !walk) lost()
}
export function drawBarns(f, dt) { // the barn close by takes the place of the plain one
  const b = barns; let at = null, d = 230; for (const o of life.things) if (o.kind === 'barn') { const l = Math.hypot(o.x - f.pos.x, o.z - f.pos.z); if (l < d && f.pos.y < 900) { d = l; at = o } }
  if (at?.k !== b.here?.k) { if (b.here) delete ROOMS[b.here.k]; b.here = at; b.open = at && opened.has(at.k) ? 1 : 0; b.bits = 0; pull = 0; if (at) { const h = [[-10, -15], [10, -15], [-10, 15], [10, 15], [0, 20]].map(([x, z]) => surface(at.x + x, at.z + z) - at.y); at.farm = { x: at.x + 24, z: at.z - 34 }; at.flat = h.every(v => Math.abs(v) < 1.9); ROOMS[at.k] = { w: 10, d: 15, door: 0, a: 0, up: .12 } } }
  country.own = at?.k; g.visible = !!at; if (!at) { put(null); return } g.position.set(at.x, at.y, at.z)
  b.which = career.on ? places().findIndex((p, i) => 'f' + p.k === at.k && career.data.barn.p[i] < 2 && b.out !== i) : -1
  const open = opened.has(at.k); b.open = Math.max(0, Math.min(1, b.open + (open ? dt : -dt) / 1.1)); ROOMS[at.k].door = b.open > .9 ? 4.2 : 0; for (const o of doors) o.position.x = o.userData.s * (2 + b.open * 3.9)
  const n = b.which >= 0 ? career.data.barn.p[b.which] : -1; if (pull) pull = Math.min(1, pull + dt / .8)
  cloth.visible = n === 0 || pull > 0 && pull < 1; cloth.position.set(0, 1.6 + pull * 2, -pull * 7); cloth.scale.set(1, 1 - pull * .8, 1); BITS.forEach((o, i) => { o.o.visible = n === 1 && !(b.bits >> i & 1) }); put(n === 1 ? OLD[b.which].ride : null, at)
}
function put(i, at) { if (shown !== null && shown !== i) rides[shown].model.o.visible = false; shown = i; if (i === null) return; const { model: m, f } = rides[i]; coat(m, RUST[0]); m.o.visible = true; m.o.position.set(at.x, at.y + f.spec.stand + .1, at.z); m.o.quaternion.setFromAxisAngle(new THREE.Vector3(0, 1, 0), Math.PI); m.park(true) }
export const hideBarns = () => { g.visible = false; country.own = null; put(null) }
