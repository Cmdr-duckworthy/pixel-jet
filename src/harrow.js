// Harrow Field, home in career mode: the porch with June and the job board, the two practice fields, the jobs that only exist in a career, and how one is seen through.
import * as THREE from 'three'
import { scene } from './render.js'
import { Build, jetModel, makeMat, paint as coat } from './jet.js'
import { box, paint, life } from './life.js'
import { chunks, ground, surface, resetWorld, BH } from './world.js'
import { BASE, CARRIER, VOLCANO, hash, height, baseDist } from './height.js'
import { FIELD, plots } from './farms.js'
import { figure } from './foot.js'
import { career, mist, patched, settle, done, flown, write, planeOf, JOBS, ACROSS, DOWN } from './career.js'
import { quest, offer, answer, drop, giveUp, route, nameOf, JOBS as CALLS } from './quests.js'
import { onStrip } from './station.js'
import { yard as mine } from './yard.js'
import * as luna from './moonbase.js'
import { canRail } from './railgun.js'
import { podMesh } from './raise.js'
import { blaze, shore } from './missions.js'
import { supply, jump, haul, ship, airship, warTrain, sat, build, join, dock, moon, north, far, survey, scoop, part } from './company.js'
import { goods, hullJob, boarding, escort as convoyed, share as kept } from './convoy.js'
import { place as town, FIELD_AT, gate } from './colony.js'
import { world } from './worlds.js'
import { MOON, aloft, lunar } from './lunar.js'
import { race } from './races.js'
import { COURSES, bored } from './racemap.js'
import { LOOK } from './rival.js'
import { DT } from './flight.js'
import { say, misting, player, swapTo, AMMO } from './fx.js'
import * as sfx from './audio.js'

const PORCH = new THREE.Vector3(BASE.x + 112, BASE.h, BASE.z + 6), INK = 0x303048, WOOD = 0xa87850, DARKER = 0x7d5840, CREAM = 0xf3e4cf
const floor = (x, z) => world.i ? MOON + lunar(x, z) : ground(x, z), dusts = j => j.kind === 'dust' || j.kind === 'field' // the first field on another planet is dusted like any other
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), title = s => s[0] + s.slice(1).toLowerCase()
export const home = f => f.spec.foot ? false : f.landed && f.speed < 4 && !canRail(f) && (onStrip(f.pos) || luna.onStrip(f.pos) || mine.shop && mine.dock.onStrip(f.pos)) || f.spec.ship ? f.speed < 3 && !career.job : (f.tank || f.landed) && f.speed < 4 && Math.abs(f.pos.x) < 3000 && Math.abs(f.pos.z + 500) < 3000 && f.pos.y < 100 && baseDist(f.pos.x, f.pos.z) === 0

export const JUNE = { x: PORCH.x - 1.6, z: PORCH.z + 3.4 }, OTIS = { x: PORCH.x - 7, z: PORCH.z - 13 }
// The porch faces the runway, so the plane that taxis up sees the board and June next to it
const porch = new THREE.Group(); porch.visible = false; scene.add(porch)
let arm
{
  const b = new Build(); box(b, 0, -1, 0, 20, 1.8, 10, WOOD, DARKER); box(b, 0, -1, 6, 8, 1, 2, DARKER) // floor and step
  for (const x of [-9, 9]) for (const z of [-4, 4]) box(b, x, .8, z, .8, 8.4, .8, CREAM, 0xcdb79c)
  for (let i = 0; i < 10; i++) box(b, -9 + i * 2, .8, -4.6, 1.9, 8, .4, i % 2 ? 0x8a9a55 : 0x7d8c4c) // the wall behind
  b.poly([[-11, 8.6, 6.4], [11, 8.6, 6.4], [11, 12, -5.6], [-11, 12, -5.6]], 0xb23a32).poly([[-11, 8.2, 6.4], [11, 8.2, 6.4], [11, 11.6, -5.6], [-11, 11.6, -5.6]], 0x7a2f3c)
  for (let i = 0; i < 5; i++) b.poly([[-10 + i * 5, 8.68, 6.4], [-9.4 + i * 5, 8.68, 6.4], [-9.4 + i * 5, 12.08, -5.6], [-10 + i * 5, 12.08, -5.6]], 0xd9542f)
  box(b, -3.6, 2, -4, 9.4, 5.2, .4, DARKER); box(b, -3.6, 2.4, -3.8, 8.6, 4.4, .3, 0xc49a64) // the board, and the tickets on it
  for (const [x, y, c] of [[-6.5, 4.4, CREAM], [-4.2, 4.2, 0xfffdf5], [-1.8, 4.5, CREAM], [-6.2, 2.7, 0xfffdf5], [-3.6, 2.6, 0xf0d594]]) { box(b, x, y, -3.6, 1.6, 1.9, .2, c); box(b, x, y + 1.6, -3.45, .5, .4, .2, 0xd9542f) }
  box(b, 7, .8, -2.6, 3, 2.4, 2.4, WOOD, DARKER); box(b, 7.4, 3.2, -2.6, 1.1, 1, 1.1, 0x7cc7c4, 0x4a8f8c); box(b, 6.2, 3.2, -2.4, .5, .6, .5, CREAM) // the kettle
  box(b, 0, 12.4, 2.6, 12, 2.4, .4, CREAM, 0xe8b050); for (const x of [-5, 5]) box(b, x, 9.4, 2.6, .5, 3.2, .5, DARKER); for (let i = 0; i < 6; i++) box(b, -4.5 + i * 1.8, 13, 2.9, 1.2, 1.2, .2, INK) // a name nobody has repainted
  porch.add(b.mesh(paint))
  const j = new Build(), a = new Build(); for (const s of [-1, 1]) box(j, s * .3, 0, 0, .5, 1.3, .55, 0x3f5f8a); box(j, 0, 1.25, 0, 1.3, 1.3, .7, CREAM); box(j, 0, 1.2, .1, 1.1, .8, .7, 0x3f5f8a); box(j, -.85, 1.2, 0, .35, 1.3, .45, CREAM)
  box(j, 0, 2.6, 0, .75, .8, .75, 0xe0a987); box(j, 0, 3.2, 0, 1.9, .16, 1.9, 0xf0d594); box(j, 0, 3.3, 0, .95, .5, .95, 0xe9c47e); box(j, 0, 2.6, -.42, .8, .9, .2, 0xdcd8e4)
  box(a, 0, -1.2, 0, .35, 1.35, .45, CREAM); const m = j.mesh(paint); m.position.set(3.4, .8, 1.6); m.scale.setScalar(1.15); { const k = figure(paint, { top: 0x4d7792, low: 0x3f5f8a, hat: 0xd9542f, visor: 0, pack: 0x4d7792, stripe: CREAM, bulk: 1.2 }); k.o.position.set(-13, 0, 7); k.o.scale.setScalar(1.12); k.o.rotation.y = 2.6; k.arms[1].rotation.x = 1.1; porch.add(k.o) } /* Otis, on his way back to the shed */ arm = a.mesh(paint); arm.position.set(.85, 2.45, 0); m.add(arm); porch.add(m)
  porch.position.copy(PORCH); porch.rotation.y = -Math.PI / 2
}
const solid = [{ k: 'porch', kind: 'porch', x: PORCH.x, y: PORCH.y, z: PORCH.z, w: 9, h: 13 }, { k: 'hangar', kind: 'porch', x: BASE.x + 113, y: BASE.h, z: BASE.z - 72, w: 21, h: 17 }].map(o => ({ ...o, bear: () => true })) // not to be blown up: it is all she has

// Otis's bigger shed, there from the first plane that does not fit in the old one
const shed = new THREE.Group(); shed.visible = false; scene.add(shed)
const SHED = { k: 'shed', kind: 'porch', x: BASE.x + 124, y: BASE.h, z: BASE.z - 150, w: 17, h: 16, bear: () => true }
{
  const b = new Build(), N = 8, R = 16, arch = (i, r = R) => { const a = Math.PI * i / N; return [-Math.cos(a) * r, Math.sin(a) * r * .72 + 3.5] }
  box(b, 0, -1, 0, 38, 1.4, 36, 0x8b8396, 0x6f6e84)
  for (let i = 0; i < N; i++) { const [x, y] = arch(i), [X, Y] = arch(i + 1), [u, v] = arch(i, R - .7), [U, w] = arch(i + 1, R - .7); b.poly([[x, y, -15], [X, Y, -15], [X, Y, 15], [x, y, 15]], i % 2 ? 0x9a5a48 : 0xb0705a).poly([[u, v, -15], [U, w, -15], [U, w, 15], [u, v, 15]], i % 2 ? 0x4a4252 : 0x3a3553).poly([[u, v, 15], [U, w, 15], [X, Y, 15], [x, y, 15]], CREAM).poly([[0, 0, -15], [X, Y, -15], [x, y, -15]], 0x7d5840) }
  for (const s of [-1, 1]) { box(b, s * (R - .4), 0, 0, .8, 3.6, 30, 0x9a5a48, 0x7d5840); box(b, s * (R + 1.2), 0, 14.4, 5, 12, .7, 0x4d7792, 0x3b5a78); for (let i = 0; i < 4; i++) box(b, s * (R + 1.2), 1 + i * 2.8, 14.9, 4.6, .3, .2, 0x6f9db4) } // the doors stand open
  b.poly([[-R, 0, -15], [R, 0, -15], [R, 3.5, -15], [-R, 3.5, -15]], 0x7d5840); for (const x of [-7, 0, 7]) { box(b, x, 12.6 - Math.abs(x) * .28, 0, .5, .5, 26, 0x55597a); box(b, x, 12.2 - Math.abs(x) * .28, 8, 2.4, .4, 1, 0xffe9a0) }
  for (const [x, z, h, c] of [[-12, -11, 3, 0xd9542f], [-8.6, -12, 2, 0x4d7792], [12, -11, 2.4, 0xe8b050], [11.4, -7.6, 1.6, 0x8a9a55]]) box(b, x, .4, z, 3, h, 2.4, c) // tool chests
  box(b, 0, 15.6, 15.4, 13, 2.6, .4, CREAM, 0xe8b050); for (let i = 0; i < 7; i++) box(b, -5.1 + i * 1.7, 16.3, 15.7, 1.1, 1.2, .2, INK)
  shed.add(b.mesh(paint)); shed.position.set(SHED.x, SHED.y, SHED.z); shed.rotation.y = -Math.PI / 2
}
export const showShed = () => { shed.visible = !!career.on && career.data.own.some(r => planeOf(r).cost >= 30000 && r !== 11) }

// Dr Vale's control centre beside the pad, with the station so far on a big screen that faces the runway
const centre = new THREE.Group(), CENTRE = { k: 'centre', kind: 'porch', x: BASE.x - 118, y: BASE.h, z: BASE.z - 176, w: 17, h: 13, bear: () => true }, wall = document.createElement('canvas'); centre.visible = false; scene.add(centre); wall.width = 96; wall.height = 48
const film = new THREE.CanvasTexture(wall); film.magFilter = film.minFilter = THREE.NearestFilter; film.generateMipmaps = false
{
  const b = new Build(); box(b, 0, -1, 0, 36, 1.5, 30, 0x8b8396, 0x6f6e84); box(b, 0, .5, -2, 32, 10, 20, CREAM, 0xc9b99c); box(b, 0, 10.5, -2, 33, .9, 21, 0x55597a, 0x3a3553); box(b, 0, 6.4, 8.1, 26, 2.6, .3, 0x1c2850); for (let i = 0; i < 9; i++) box(b, -12 + i * 3, 6.7, 8.3, 1.9, 2, .2, i * 7 % 4 ? 0xffe9a0 : 0x34507a)
  box(b, -8, .5, 8.2, 4, 5, .3, 0x2f6a6e); box(b, 0, 9.4, 8.4, 33, 1, .4, 0x2f8a86, 0x236a66)
  box(b, 3, 11.4, -4, 25, 13.4, 1, 0x3a3553, 0x242133); for (const x of [-7, 13]) box(b, x, 11, -6, .9, 12, 3, 0x55597a) // the screen's frame and its legs
  box(b, -13, 11.4, -7, 1.4, 7, 1.4, 0x55597a); for (let i = 0; i < 10; i++) { const P = (k, r, z) => [-13 + Math.sin(k * Math.PI / 5) * r, 19 + Math.cos(k * Math.PI / 5) * r + z * .5, -7 + z]; b.poly([P(i, .5, 0), P(i + 1, .5, 0), P(i + 1, 5, 2.4), P(i, 5, 2.4)], i % 2 ? CREAM : 0xe6e9f2) } box(b, -13, 19, -4.6, .4, .4, 4, 0xe8b050)
  const m = new THREE.Mesh(new THREE.PlaneGeometry(23, 11.5), new THREE.MeshBasicMaterial({ map: film })); m.position.set(3, 18.1, -3.4); centre.add(b.mesh(paint), m); centre.position.set(CENTRE.x, CENTRE.y, CENTRE.z); centre.rotation.y = Math.PI / 2
}
export function showCentre() { // drawn like the plans on her desk: white is up there, amber is what comes next
  centre.visible = !!career.on && career.data.met.vale !== undefined; if (!centre.visible) return
  const g = wall.getContext('2d'), n = career.data.up, q = (x, y, w, h) => g.fillRect(x, y, w, h), ink = k => { g.fillStyle = g.strokeStyle = n > k ? '#f3e4cf' : n === k ? '#e8b050' : '#3f3a5c' }
  g.fillStyle = '#1b1830'; q(0, 0, 96, 48); g.fillStyle = '#2b2748'; for (let i = 8; i < 96; i += 8) { q(i, 0, 1, 48); if (i < 48) q(0, i, 96, 1) }
  ink(5); g.lineWidth = 4; g.beginPath(); g.arc(66, 24, 19, 0, 7); g.stroke(); ink(4); g.lineWidth = 3; g.beginPath(); g.arc(66, 24, 10, 0, 7); g.stroke(); ink(3); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) q(66 + s * (5 + i * 5) - 2, 25, 4, 2); ink(2); q(63, 22, 6, 2); ink(1); q(65, 24, 2, 3)
  ink(0); q(14, 22, 16, 4); q(20, 14, 4, 20); q(10, 15, 24, 3); q(10, 30, 24, 3); film.needsUpdate = true
}

// The cargo yard: what is still to go to the moon waits here on a slab, under a crane
const yard = new THREE.Group(), YARD = { k: 'yard', kind: 'porch', x: BASE.x - 118, y: BASE.h, z: BASE.z - 40, w: 21, h: 12, bear: () => true }, boxes = []; yard.visible = false; scene.add(yard)
{
  const b = new Build(); box(b, 0, -1, 0, 44, 1.5, 46, 0x8b8396, 0x6f6e84); for (const s of [-1, 1]) for (const z of [-21, 21]) box(b, s * 20, .5, z, 1.6, 21, 1.6, 0xe8b050, 0xb88030); for (const s of [-1, 1]) box(b, s * 20, 21, 0, 2, 1.6, 46, 0xe8b050, 0xb88030); box(b, 0, 22.6, 6, 43, 2, 3, 0xe8b050, 0xb88030); box(b, 5, 19, 6, 4, 3.6, 5, 0x3a3553); box(b, 5, 13, 6, .4, 6, .4, INK)
  for (let i = 0; i < 9; i++) box(b, -20 + i * 5, .5, 22.4, 2.5, .3, 1, i % 2 ? 0xe8b050 : INK); box(b, -20, 5, 0, .5, 5, 16, CREAM, 0xe8b050); yard.add(b.mesh(paint)); yard.position.set(YARD.x, YARD.y, YARD.z)
  for (let i = 0; i < 6; i++) { const m = podMesh(); m.scale.setScalar(.62); m.position.set(-9 + i % 2 * 18, .5, -14 + (i >> 1) * 14); m.rotation.y = i % 2 * .12; yard.add(m); boxes.push(m) }
}
export function showYard() { const c = career.data; yard.visible = !!career.on && c.up > 5 && (c.own.includes(14) || c.own.includes(18)); boxes.forEach((m, i) => { m.visible = i >= c?.moon + (career.job?.kind === 'moon') }) }

// The departure hall, from the day the ship is ready: a long glass front, a clock and a roof like a wing. The families wait in front of it, see colony.js
const hall = new THREE.Group(), HALL = { k: 'hall', kind: 'porch', x: gate.hall.x, y: BASE.h, z: gate.hall.z, w: 17, h: 14, bear: () => true }; hall.visible = false; scene.add(hall)
{
  const b = new Build(); box(b, 0, -1, 3, 52, 1.5, 42, 0x8b8396, 0x6f6e84); box(b, 0, .5, -4, 46, 9, 18, CREAM, 0xc9b99c); box(b, 0, 1.4, 5.1, 40, 6.8, .4, 0x2f6a6e); for (let i = 0; i < 9; i++) { box(b, -18 + i * 4.5, 1.6, 5.4, 3.7, 4.4, .2, i % 4 === 1 ? 0xffe9a0 : 0x7cc7c4); box(b, -20.2 + i * 4.5, .5, 5.5, .5, 8.6, .5, CREAM) } box(b, 0, .5, 5.8, 7, 5.6, .3, 0xffe9a0)
  b.poly([[-26, 10, 12], [26, 10, 12], [26, 13.4, -2], [-26, 13.4, -2]], 0x2f8a86).poly([[-26, 13.4, -2], [26, 13.4, -2], [26, 9.6, -15], [-26, 9.6, -15]], 0x236a66).poly([[-26, 9.5, 12], [26, 9.5, 12], [26, 12.9, -2], [-26, 12.9, -2]], 0x1c4a52); for (const x of [-24, 24]) box(b, x, .5, 11, .9, 9.6, .9, CREAM)
  box(b, -13, 10.6, 12.2, 21, 3, .5, 0x1c2850); for (let i = 0; i < 6; i++) box(b, -21.4 + i * 3.3, 11.4, 12.5, 2.2, 1.5, .2, 0xe8b050); box(b, 14, 10, 12.2, 5, 5, .6, CREAM, 0xe8b050); box(b, 14, 12.4, 12.6, .5, 2, .2, INK); box(b, 14.8, 12.2, 12.6, 1.8, .5, .2, INK)
  for (const [x, z, c] of [[-16, 17, 0xd9542f], [-14, 19, 0x4d7792], [16, 18, 0xe8b050], [18.6, 16.6, 0x7d5840], [17, 21, 0xd9542f]]) { box(b, x, .5, z, 2.2, 1.8, 1.2, c); box(b, x, 2.3, z, .9, .3, .3, INK) } for (const x of [-8, 8]) { box(b, x, 1.3, 9, 7, .4, 1.6, WOOD); for (const s of [-1, 1]) box(b, x + s * 2.8, .5, 9, .4, .8, 1.4, INK) }
  hall.add(b.mesh(paint)); hall.position.set(HALL.x, HALL.y, HALL.z); hall.rotation.y = Math.PI / 2
}
export const showHall = () => { hall.visible = !!career.on && (career.data.worlds[1]?.col ?? 0) > 4 }

// The practice fields are farms like any other, only that nobody but a career has them
const OWN = [{ x: 240, z: -112, name: 'east field' }, { x: 240, z: 16, name: 'south field' }], MINE = { '0,-1': { ...OWN[0], tone: .3 }, '0,0': { ...OWN[1], tone: .7 } }
export function openHarrow(on) { if (!!plots.own !== on) { plots.own = on ? MINE : null; resetWorld() } porch.visible = on; showShed(); showCentre(); showYard(); showHall(); if (!on) { sheet.visible = poles.visible = false; begun = false } }

// Where a job is, out of what is around: the same all day
const ISLES = ['Gull Rock', 'Heron Isle', 'Little Skerry', 'Lantern Isle', 'Teapot Island', 'Seal Point']
export function where(kind, seed, day, ride) {
  const r = n => hash(day, seed * 7 + n, 610), far = planeOf(ride)?.rate >= 1000 ? 5200 : 2800
  if (kind === 'dust') {
    const far = career.data.flights > 1 && day % 3 ? [...chunks.values()].filter(c => c.sites.farm && !plots.own?.[c.cx + ',' + c.cz]).map(c => c.sites.farm).filter(f => { const d = flat(f, BASE); return d > 500 && d < 2300 }).sort((a, b) => a.x - b.x || a.z - b.z) : [], f = far[Math.floor(r(1) * far.length)]
    return f ? { x: f.x, z: f.z, name: title(nameOf(f.x, f.z)) + ' field' } : OWN[career.data.flights > 1 ? day % 2 : seed]
  }
  if (kind === 'parcel' || kind === 'mail') { const p = route(BASE, r(2), r(3), far); return p && { ...p, quick: kind === 'mail', name: title(p.to.name) } }
  if (JOBS[kind].town || kind === 'jump') { const p = route(BASE, r(4 + kind.length), r(3), far, ride === 2 || ride === 3); return p && { x: p.town.x, z: p.town.z, town: p.town, heavy: kind === 'front', name: title(p.town.name) } }
  if (kind === 'haul') return north
  if (kind === 'field') { const p = town(); return p && { x: p.x + FIELD_AT.x, z: p.z + FIELD_AT.z, name: 'first field' } }
  if (kind === 'fire') {
    if (day % 3 === 1) { const a = r(5) * 6.28, x = VOLCANO.x + Math.sin(a) * 370, z = VOLCANO.z + Math.cos(a) * 370; return { x, z, name: 'volcano slope', ok: (x, z) => { const d = Math.hypot(x - VOLCANO.x, z - VOLCANO.z); return d > 230 && d < 520 && height(x, z) > 8 } } }
    if (day % 3 === 2) for (let i = 0; i < 6; i++) { const p = route(BASE, r(20 + i), .5, far); if (p && shore(p.town.x, p.town.z)) return { x: p.town.x, z: p.town.z, name: title(p.town.name) + ' fire', spots: p.town.houses.map(h => ({ x: h.x + 7, z: h.z + 7, y: height(h.x + 7, h.z + 7) + BH })) } }
    return { name: 'forest fire' }
  }
  if (day % 3 !== 1) for (let i = 0; i < 60; i++) { // an island: dry in the middle and deep water most of the way round
    const a = r(10 + i) * 6.28, d = 1300 + r(80 + i) * 1700, x = Math.round(BASE.x + Math.sin(a) * d), z = Math.round(BASE.z - Math.cos(a) * d)
    if (height(x, z) > 4 && [0, 1, 2, 3, 4, 5, 6, 7].filter(n => [170, 260].every(e => height(x + Math.sin(n * .785) * e, z + Math.cos(n * .785) * e) < -4)).length > 5) return { x, z, name: ISLES[Math.floor(r(9) * ISLES.length)] }
  }
  return { x: CARRIER.x, z: CARRIER.z, name: 'the carrier' }
}

// A see-through sheet over the crops: every sprayed square goes a shade darker, and that is all there is to show how far along it is
const cloth = document.createElement('canvas'); cloth.width = FIELD.w; cloth.height = FIELD.d; const ink = cloth.getContext('2d')
const dye = new THREE.CanvasTexture(cloth); dye.magFilter = dye.minFilter = THREE.NearestFilter; dye.generateMipmaps = false; dye.flipY = false
const sheet = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map: dye, fog: false, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, blending: THREE.CustomBlending, blendSrc: THREE.ZeroFactor, blendDst: THREE.SrcColorFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); sheet.visible = false; sheet.frustumCulled = false; scene.add(sheet)
const poles = new THREE.Group(); poles.visible = false; scene.add(poles) // a flag at each corner, to be seen from the runway and over snow
{ const b = new Build(); for (let i = 0; i < 6; i++) box(b, 0, i * 6, 0, 1.6, 6, 1.6, i % 2 ? CREAM : 0xe8622e, i % 2 ? 0xd8c9a8 : 0xb8481e); box(b, 5.4, 28, 0, 9, 7, .5, 0xffb02e, 0xe8622e); for (let i = 0; i < 4; i++) poles.add(b.mesh(paint)) }
function lay(f) { // follows the ground
  const at = [], uv = [], idx = [], W = FIELD.w / 8, D = FIELD.d / 8
  for (let k = 0; k <= D; k++) for (let i = 0; i <= W; i++) { at.push(f.x + i * 8, floor(f.x + i * 8, f.z + k * 8) + .45, f.z + k * 8); uv.push(i / W, k / D); if (i < W && k < D) { const n = k * (W + 1) + i; idx.push(n, n + W + 1, n + 1, n + 1, n + W + 1, n + W + 2) } }
  const g = sheet.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); ink.fillStyle = '#ffdf9c'; ink.fillRect(0, 0, FIELD.w, FIELD.d); ink.fillStyle = '#f2c274'; for (let z = 8; z < FIELD.d; z += 16) ink.fillRect(0, z - 1, FIELD.w, 2); ink.fillStyle = '#ff7a2a'; for (const [x, z, w, d] of [[0, 0, FIELD.w, 3], [0, FIELD.d - 3, FIELD.w, 3], [0, 0, 3, FIELD.d], [FIELD.w - 3, 0, 3, FIELD.d]]) ink.fillRect(x, z, w, d)
  dye.needsUpdate = true; sheet.visible = poles.visible = true; poles.children.forEach((o, i) => { const x = f.x + (i % 2) * FIELD.w, z = f.z + (i >> 1) * FIELD.d; o.position.set(x, floor(x, z), z) })
}
const squares = new Uint8Array(ACROSS * DOWN), work = { share: 1, extra: 0, n: 0, near: false, laid: false, level: 0, all: 0, told: 0 }
const SAY = [[.25, "THAT'S A NICE START, LOVE"], [.5, "YOU'RE HALFWAY THERE. WATCH OUT FOR THE TRACTOR"], [.75, 'NEARLY DONE! I CAN SMELL IT FROM THE HOUSE']]
export const dusting = { squares, work, sheet }
const grown = () => { career.data.worlds[1].col = 8; write(); return "IT'S GREEN! LOOK AT IT, IT'S ACTUALLY COMING UP GREEN!" }
export const dust = {
  limit: 1e6, late: '', get call() { return career.job.kind === 'field' ? 'THIS IS IT, OUR FIRST FIELD! SAME AS AT HOME, NICE AND LOW' : career.data.flights ? `CAN YOU DO THE ${career.job.at.name.toUpperCase()} TODAY? STAY LOW AND KEEP HER LEVEL` : 'START WITH THE EAST FIELD, LOVE. FLY LOW, PRESS FIRE AND KEEP TO STRAIGHT ROWS' },
  find() { const f = career.job.at; squares.fill(0); Object.assign(work, { share: 0, extra: 0, n: 0, near: false, laid: false, level: 0, all: 0, told: 0 }); return { name: f.name.toUpperCase(), p: new THREE.Vector3(f.x + FIELD.w / 2, (world.i ? floor(f.x + 64, f.z + 48) : Math.max(0, height(f.x + FIELD.w / 2, f.z + FIELD.d / 2))) + 26, f.z + FIELD.d / 2) } },
  step(dt, t, f, on, left, alive) {
    if (!alive) work.near = false; if (!on || !alive) return
    const at = career.job?.at; if (!at) return; const dx = f.pos.x - at.x, dz = f.pos.z - at.z, far = Math.hypot(dx - FIELD.w / 2, dz - FIELD.d / 2)
    if (far < 1200 && !work.laid && chunks.size) { work.laid = true; lay(at) }
    if (far < 400 && !f.landed) work.near = true
    const high = f.pos.y - f.spec.stand - surface(f.pos.x, f.pos.z, f.pos.y), over = misting(f) && dx > -20 && dz > -20 && dx < FIELD.w + 20 && dz < FIELD.d + 20
    if (over && high >= 70) { if ((work.high = (work.high ?? 0) - dt) <= 0) { work.high = 2; say('TOO HIGH') } } else if (over) {
      const was = Uint8Array.from(squares), n = mist(squares, dx, dz, 11 + high * .07) // the higher, the wider it drifts
      if (n) { work.n += n; work.share = work.n / squares.length; ink.fillStyle = '#8fb07e'; squares.forEach((v, i) => { if (v && !was[i]) ink.fillRect(i % ACROSS * 8, Math.floor(i / ACROSS) * 8, 8, 8) }); dye.needsUpdate = true; work.all++; work.level += Math.abs(f.bank) < .22 }
    }
    work.extra = work.all ? .2 * Math.max(0, work.level / work.all - .5) * 2 : 0
    if (work.share > .97) { work.share = 1; return { won: career.job.kind === 'field' ? grown() : "YOU DIDN'T MISS A SINGLE ROW! COME IN, THE KETTLE'S ON" } }
    if (work.near && work.share > .08 && (f.landed || far > 750 && work.share > .7)) return { won: career.job.kind === 'field' && work.share > .7 ? grown() : work.share > .7 ? "THAT'LL DO FINE. COME ON HOME" : "WELL, I CAN ONLY PAY FOR WHAT YOU SPRAYED. YOU'LL GET THE HANG OF IT" }
    const s = SAY[work.told]; if (s && work.share > s[0]) { work.told++; return { say: s[1] } }
  },
  stop() { sheet.visible = poles.visible = false; return [] },
}
// Post for somewhere without a runway. It is on board already: come down on the water and stop beside it
export const isle = {
  limit: 420, late: "TOO LATE, THEY'VE GONE HOME. I'LL SEND IT TOMORROW", get call() { return `I'VE GOT POST FOR ${career.job.at.name.toUpperCase()}. YOU'LL HAVE TO LAND ON THE WATER NEXT TO IT` },
  find() { const a = career.job.at; return { name: a.name.toUpperCase().slice(0, 15), p: new THREE.Vector3(a.x, Math.max(0, height(a.x, a.z)) + 45, a.z) } },
  step(dt, t, f, on, left, alive) { if (on && alive && f.landed && f.speed < 5 && flat(f.pos, career.job.at) < 330) return { won: "IT'S NOT EVEN WET! I WAS SURE IT'D BE WET" } },
  stop: () => [],
}

Object.assign(CALLS, { dust, isle, supply, jump, haul, ship, airship, warTrain, sat, build, join, dock, moon, far, survey, scoop, part, settle: convoyed, goods, hull: hullJob, board: boarding, convoy: convoyed })

// Someone to race: Kestrel in a Mustang, round the course at a pace that suits what you fly, and a little better every time you win
let mustang = null; const ace = () => mustang ??= (() => { const j = jetModel(8, true); coat(j, LOOK); return j.o })()
const curve = c => new THREE.CatmullRomCurve3(c.p, false, 'centripetal')
export function rivalRun(i, slow, wins) {
  const c = COURSES[i], line = curve(c), N = (c.p.length - 1) * 40, v = Math.min(1.25, 1 + wins * .04) * 132 * slow, at = [], splits = [], p = new THREE.Vector3(), was = line.getPoint(0), d = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), O = new THREE.Vector3(), up = new THREE.Vector3(), turn = new THREE.Vector3(), before = c.n[0].clone(); let t = 0, due = 0
  for (let k = 0; k <= N; k++) {
    line.getPoint(k / N, p); t += p.distanceTo(was) / v; if (k && k % 40 === 0) splits.push(+t.toFixed(3))
    if (t >= due - 1e-6 || k === N) { d.copy(p).sub(was).normalize(); if (!k) d.copy(c.n[0]); turn.subVectors(d, before); before.copy(d); const y = bored(p.x, p.y, p.z) === undefined ? Math.max(p.y, Math.max(0, height(p.x, p.z)) + 9) : p.y; up.set(turn.x * 9, 1, turn.z * 9).normalize(); q.setFromRotationMatrix(m.lookAt(O, d, up)); while (due <= t + 1e-6) { at.push(...[p.x, y, p.z].map(v => Math.round(v * 10)), ...q.toArray().map(v => Math.round(v * 500))); due += DT * 6 } }
    was.copy(p)
  }
  return { t, splits, at, o: ace() }
}

// Old scars: a patch where every hole was, and paint that fades with the hours. Only looks
const rivet = new Build(); box(rivet, 0, 0, 0, .8, .05, .62, 0xc5cad6, 0x8b8396); for (const x of [-.32, .32]) for (const z of [-.22, .22]) box(rivet, x, .05, z, .08, .03, .08, 0x55597a); const metal = makeMat(0xffffff), RAY = new THREE.Raycaster(), V = new THREE.Vector3(), DOWNWARD = new THREE.Vector3(0, -1, 0), FADED = new THREE.Color(.86, .82, .76)
export function age(model, log) { // no log: as new
  for (const o of model.scars ?? []) o.removeFromParent(); model.scars = []; if (!log) return
  const at = model.o.position.clone(), q = model.o.quaternion.clone(); model.o.position.set(0, 0, 0); model.o.quaternion.identity(); model.o.updateMatrixWorld(true)
  const hull = model.o.children.filter(c => c.isMesh && !c.userData.gear && !c.userData.arm && c.geometry.attributes.color)
  for (const [i, [x, z]] of log.patch.entries()) { RAY.set(V.set(x, 6, z), DOWNWARD); const h = RAY.intersectObjects(hull, false)[0]; if (!h) continue; const o = rivet.mesh(metal); o.position.set(x, h.point.y, z); o.rotation.y = i * 1.3; o.userData.gear = true; model.o.add(o); model.scars.push(o) }
  model.o.position.copy(at); model.o.quaternion.copy(q); const worn = Math.min(1, log.h / 36000); model.material.color.lerp(FADED, worn * .8); model.base = model.material.color.clone()
}

// Kestrel wants the same ticket, and flies straight there. Get there first and it is worth a little more
const chase = { t: 0, all: 0, from: new THREE.Vector3(), to: new THREE.Vector3(), beaten: false }
function rivals(dt, f, alive, j) {
  const c = chase, go = quest.stage === 'go'
  if (!c.all) { if (!go || !j.rival) return; c.from.set(BASE.x - 60, BASE.h + 60, BASE.z + 420); c.to.copy(quest.mark.p); c.t = 0; c.beaten = false; c.all = 16 + c.from.distanceTo(c.to) / (112 * (f.spec.slow ?? 1)); say('KESTREL IS AFTER IT TOO') }
  c.t += dt; const u = c.t / c.all, o = ace(), x = c.from.x + (c.to.x - c.from.x) * u, z = c.from.z + (c.to.z - c.from.z) * u
  o.visible = u < 1.3 && flat(f.pos, { x, z }) < 2800; o.position.set(x, Math.max(c.from.y + (c.to.y + 40 - c.from.y) * u, surface(x, z) + 45) + Math.sin(c.t) * 3 + (c.beaten ? (u - c.off) * 900 : 0), z); o.rotation.set(0, Math.atan2(c.from.x - c.to.x, c.from.z - c.to.z), Math.sin(c.t * .7) * .2)
  if (c.beaten || !go) return
  if (alive && flat(f.pos, c.to) < 420) { c.beaten = true; c.off = u; j.pay = Math.round(j.pay * .12) * 10; say('YOU WERE FIRST') } else if (u >= 1) { c.beaten = true; c.off = u; career.job.who = 'kestrel'; giveUp("TOO SLOW! I'VE GOT THIS ONE") }
}
// Seeing a job through. Returns 'home' when a race is over and it is time to go back
const AWAY = ['join', 'survey', 'goods', 'trade', 'convoy', 'second', 'field', 'scoop', 'settle'] // these end far from home, so home comes to you
let begun = false, hurt = false, wait = 0, tries = 0
export function forget() { settle(false); done(); begun = false; tries = chase.all = 0; if (mustang) mustang.visible = false; race.rival = null; drop() } // the player starts over, or leaves
export function stepHarrow(dt, t, f, alive) {
  const j = career.job, near = flat(f.pos, PORCH)
  if (near < 1800) { life.things.push(...solid); if (shed.visible) life.things.push(SHED); if (centre.visible) life.things.push(CENTRE); if (yard.visible) life.things.push(YARD); if (hall.visible) life.things.push(HALL); arm.rotation.z = near < 160 && !f.landed || near < 60 ? 2.5 + Math.sin(t * 9) * .4 : .1 }
  if (f.landed && !f.tank && Math.abs(f.pos.x - PORCH.x) < 11 && Math.abs(f.pos.z - PORCH.z) < 15) { f.pos.x = PORCH.x - 11.5; f.v = 0; f.throttle = 0 } // nobody drives into the porch
  if (alive && !f.landed && !f.tank) flown(dt)
  if (player.hp < 80) hurt = true; else if (hurt && player.hp >= 100) { hurt = false; if (alive) { patched(player.side * (1 + Math.random() * 2.4), (Math.random() - .5) * 1.2 - .8); write(); return 'aged' } }
  if (!j) return
  if (j.kind === 'race') {
    if (!begun) { begun = true; wait = 0 }
    if (race.last?.beat !== undefined) { if (!wait) { const won = race.last.beat, n = settle(won); say(won ? `PAID ${n}` : 'KESTREL WAS FIRST'); wait = 6 } }
    if (wait && (wait -= dt) <= 0) { done(); begun = false; race.rival = null; return 'home' }
    return
  }
  if (!begun) {
    if (!alive || (wait -= dt) > 0) return; const as = [JOBS[j.kind].as ?? j.kind].flat(); wait = 1
    blaze.place = j.kind === 'fire' && j.at.x !== undefined ? j.at : null; const found = offer(f, as[(career.data.day + tries++) % as.length], j.at) // not every call has a place for it at once
    if (found) { begun = quest.mark.plate = true; tries = 0; if (j.kind !== 'duel') answer(f); if (dusts(j)) swapTo(AMMO.findIndex(a => a.spray)); if (j.kind === 'supply') swapTo(1); if (j.kind === 'jump') swapTo(2) } else if (tries > 40) { tries = 0; say("DON'T WORRY, THEY SORTED IT OUT THEMSELVES"); done() }
    return
  }
  if (j.rival || chase.all) rivals(dt, f, alive, j)
  if (quest.stage === 'bye' && !career.over) { const n = settle(quest.won, dusts(j) ? work.share : ['convoy', 'second', 'settle'].includes(j.kind) ? kept() : 1, dusts(j) ? work.extra : 0); if (n) say(`PAID ${n}${career.wages ? ' AND ' + career.wages : ''}`); if (career.news) setTimeout(say, 2600, career.news.toUpperCase()); if (career.part) setTimeout(say, career.news ? 5200 : 2600, `A PART FOR THE ${career.part.toUpperCase()}`) }
  if (!quest.stage) { settle(false); done(); begun = false; chase.all = 0; if (mustang) mustang.visible = false; blaze.place = null; if (AWAY.includes(j.kind)) return 'home' } // the last words are said, or the call was let go
}
