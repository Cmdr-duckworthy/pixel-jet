// Harrow Field, home in career mode: the porch with June and the job board, the two practice fields, the jobs that only exist in a career, and how one is seen through.
import * as THREE from 'three'
import { scene } from './render.js'
import { Build, jetModel, makeMat, paint as coat } from './jet.js'
import { box, paint, life } from './life.js'
import { chunks, ground, surface, resetWorld } from './world.js'
import { BASE, CARRIER, hash, height, baseDist } from './height.js'
import { FIELD, plots } from './farms.js'
import { career, mist, patched, settle, done, flown, write, ACROSS, DOWN } from './career.js'
import { quest, offer, answer, drop, route, nameOf, JOBS as CALLS } from './quests.js'
import { race } from './races.js'
import { COURSES, bored } from './racemap.js'
import { LOOK } from './rival.js'
import { DT } from './flight.js'
import { say, misting, player, swapTo, AMMO } from './fx.js'
import * as sfx from './audio.js'

const PORCH = new THREE.Vector3(BASE.x + 112, BASE.h, BASE.z + 6), INK = 0x303048, WOOD = 0xa87850, DARKER = 0x7d5840, CREAM = 0xf3e4cf
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), title = s => s[0] + s.slice(1).toLowerCase()
export const home = f => !f.tank && f.landed && f.speed < 4 && Math.abs(f.pos.x) < 3000 && Math.abs(f.pos.z + 500) < 3000 && f.pos.y < 100 && baseDist(f.pos.x, f.pos.z) === 0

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
  box(a, 0, -1.2, 0, .35, 1.35, .45, CREAM); const m = j.mesh(paint); m.position.set(3.4, .8, 1.6); m.scale.setScalar(1.15); arm = a.mesh(paint); arm.position.set(.85, 2.45, 0); m.add(arm); porch.add(m)
  porch.position.copy(PORCH); porch.rotation.y = -Math.PI / 2
}
const solid = [{ k: 'porch', kind: 'porch', x: PORCH.x, y: PORCH.y, z: PORCH.z, w: 9, h: 13 }, { k: 'hangar', kind: 'porch', x: BASE.x + 113, y: BASE.h, z: BASE.z - 72, w: 21, h: 17 }].map(o => ({ ...o, bear: () => true })) // not to be blown up: it is all she has

// The practice fields are farms like any other, only that nobody but a career has them
const OWN = [{ x: 240, z: -112, name: 'east field' }, { x: 240, z: 16, name: 'south field' }], MINE = { '0,-1': { ...OWN[0], tone: .3 }, '0,0': { ...OWN[1], tone: .7 } }
export function openHarrow(on) { if (!!plots.own !== on) { plots.own = on ? MINE : null; resetWorld() } porch.visible = on; if (!on) { sheet.visible = false; begun = false } }

// Where a job is, out of what is around: the same all day
const ISLES = ['Gull Rock', 'Heron Isle', 'Little Skerry', 'Lantern Isle', 'Teapot Island', 'Seal Point']
export function where(kind, seed, day) {
  const r = n => hash(day, seed * 7 + n, 610)
  if (kind === 'dust') {
    const far = career.data.flights > 1 && day % 3 ? [...chunks.values()].filter(c => c.sites.farm && !plots.own?.[c.cx + ',' + c.cz]).map(c => c.sites.farm).filter(f => { const d = flat(f, BASE); return d > 500 && d < 2300 }).sort((a, b) => a.x - b.x || a.z - b.z) : [], f = far[Math.floor(r(1) * far.length)]
    return f ? { x: f.x, z: f.z, name: title(nameOf(f.x, f.z)) + ' field' } : OWN[career.data.flights > 1 ? day % 2 : seed]
  }
  if (kind === 'parcel') { const p = route(BASE, r(2), r(3)); return p && { ...p, name: title(p.to.name) } }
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
function lay(f) { // follows the ground
  const at = [], uv = [], idx = [], W = FIELD.w / 8, D = FIELD.d / 8
  for (let k = 0; k <= D; k++) for (let i = 0; i <= W; i++) { at.push(f.x + i * 8, ground(f.x + i * 8, f.z + k * 8) + .45, f.z + k * 8); uv.push(i / W, k / D); if (i < W && k < D) { const n = k * (W + 1) + i; idx.push(n, n + W + 1, n + 1, n + 1, n + W + 1, n + W + 2) } }
  const g = sheet.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere(); ink.fillStyle = '#fff'; ink.fillRect(0, 0, FIELD.w, FIELD.d); dye.needsUpdate = true; sheet.visible = true
}
const squares = new Uint8Array(ACROSS * DOWN), work = { share: 1, extra: 0, n: 0, near: false, laid: false, level: 0, all: 0, told: 0 }
const SAY = [[.25, 'THAT IS A TIDY START'], [.5, 'HALF WAY. MIND THE TRACTOR'], [.75, 'I CAN SMELL IT FROM THE PORCH. LOVELY']]
export const dusting = { squares, work, sheet }
export const dust = {
  limit: 1e6, late: '', get call() { return career.data.flights ? `DUST THE ${career.job.at.name.toUpperCase()}. LOW AND LEVEL` : 'DUST THE EAST FIELD. FLY LOW AND PRESS FIRE. ROWS NOT CIRCLES' },
  find() { const f = career.job.at; squares.fill(0); Object.assign(work, { share: 0, extra: 0, n: 0, near: false, laid: false, level: 0, all: 0, told: 0 }); return { name: f.name.toUpperCase(), p: new THREE.Vector3(f.x + FIELD.w / 2, Math.max(0, height(f.x + FIELD.w / 2, f.z + FIELD.d / 2)) + 26, f.z + FIELD.d / 2) } },
  step(dt, t, f, on, left, alive) {
    if (!on || !alive) return
    const at = career.job?.at; if (!at) return; const dx = f.pos.x - at.x, dz = f.pos.z - at.z, far = Math.hypot(dx - FIELD.w / 2, dz - FIELD.d / 2)
    if (far < 1200 && !work.laid && chunks.size) { work.laid = true; lay(at) }
    if (far < 400 && !f.landed) work.near = true
    if (misting(f) && f.pos.y - f.spec.stand - surface(f.pos.x, f.pos.z) < 24) {
      const was = Uint8Array.from(squares), n = mist(squares, dx, dz)
      if (n) { work.n += n; work.share = work.n / squares.length; ink.fillStyle = '#8fb07e'; squares.forEach((v, i) => { if (v && !was[i]) ink.fillRect(i % ACROSS * 8, Math.floor(i / ACROSS) * 8, 8, 8) }); dye.needsUpdate = true; work.all++; work.level += Math.abs(f.bank) < .22 }
    }
    work.extra = work.all ? .2 * Math.max(0, work.level / work.all - .5) * 2 : 0
    if (work.share > .97) { work.share = 1; return { won: 'EVERY LAST ROW. THE KETTLE IS ON' } }
    if (work.near && (f.landed || far > 750)) return work.share > .08 ? { won: work.share > .7 ? 'THAT WILL DO NICELY. COME HOME' : 'I PAY FOR WHAT YOU SPRAY. IT IS A START' } : { lost: 'THE FIELD IS STILL DRY LOVE' }
    const s = SAY[work.told]; if (s && work.share > s[0]) { work.told++; return { say: s[1] } }
  },
  stop() { sheet.visible = false; return [] },
}
// Post for somewhere without a runway. It is on board already: come down on the water and stop beside it
export const isle = {
  limit: 420, late: 'THE TIDE WENT OUT WITHOUT IT', get call() { return `POST FOR ${career.job.at.name.toUpperCase()}. LAND ON THE WATER BESIDE IT` },
  find() { const a = career.job.at; return { name: a.name.toUpperCase().slice(0, 15), p: new THREE.Vector3(a.x, Math.max(0, height(a.x, a.z)) + 45, a.z) } },
  step(dt, t, f, on, left, alive) { if (on && alive && f.landed && f.speed < 5 && flat(f.pos, career.job.at) < 330) return { won: 'DRY AS A BONE. HOW DID YOU DO THAT' } },
  stop: () => [],
}

Object.assign(CALLS, { dust, isle })

// Someone to race: Kestrel in a Mustang, round the course at a pace that suits what you fly, and a little better every time you win
let mustang = null
const curve = c => new THREE.CatmullRomCurve3(c.p, false, 'centripetal')
export function rivalRun(i, slow, wins) {
  const c = COURSES[i], line = curve(c), N = (c.p.length - 1) * 40, v = Math.min(1.25, 1 + wins * .04) * 132 * slow, at = [], splits = [], p = new THREE.Vector3(), was = line.getPoint(0), d = new THREE.Vector3(), m = new THREE.Matrix4(), q = new THREE.Quaternion(), O = new THREE.Vector3(), up = new THREE.Vector3(), turn = new THREE.Vector3(), before = c.n[0].clone(); let t = 0, due = 0
  for (let k = 0; k <= N; k++) {
    line.getPoint(k / N, p); t += p.distanceTo(was) / v; if (k && k % 40 === 0) splits.push(+t.toFixed(3))
    if (t >= due - 1e-6 || k === N) { d.copy(p).sub(was).normalize(); if (!k) d.copy(c.n[0]); turn.subVectors(d, before); before.copy(d); const y = bored(p.x, p.y, p.z) === undefined ? Math.max(p.y, Math.max(0, height(p.x, p.z)) + 9) : p.y; up.set(turn.x * 9, 1, turn.z * 9).normalize(); q.setFromRotationMatrix(m.lookAt(O, d, up)); while (due <= t + 1e-6) { at.push(...[p.x, y, p.z].map(v => Math.round(v * 10)), ...q.toArray().map(v => Math.round(v * 500))); due += DT * 6 } }
    was.copy(p)
  }
  mustang ??= (() => { const j = jetModel(8, true); coat(j, LOOK); return j.o })(); return { t, splits, at, o: mustang }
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

// Seeing a job through. Returns 'home' when a race is over and it is time to go back
let begun = false, hurt = false, wait = 0
export const running = () => begun
export function forget() { settle(false); done(); begun = false; race.rival = null; drop() } // the player starts over, or leaves
export function stepHarrow(dt, t, f, alive) {
  const j = career.job, near = flat(f.pos, PORCH)
  if (near < 1800) { life.things.push(...solid); arm.rotation.z = near < 160 && !f.landed || near < 60 ? 2.5 + Math.sin(t * 9) * .4 : .1 }
  if (f.landed && !f.tank && Math.abs(f.pos.x - PORCH.x) < 11 && Math.abs(f.pos.z - PORCH.z) < 15) { f.pos.x = PORCH.x - 11.5; f.v = 0; f.throttle = 0 } // nobody drives into the porch
  if (alive && !f.landed) flown(dt)
  if (player.hp < 80) hurt = true; else if (hurt && player.hp >= 100) { hurt = false; if (alive) { patched(player.side * (1 + Math.random() * 2.4), (Math.random() - .5) * 1.2 - .8); write(); return 'aged' } }
  if (!j) return
  if (j.kind === 'race') {
    if (!begun) { begun = true; wait = 0 }
    if (race.last?.beat !== undefined) { if (!wait) { const won = race.last.beat, n = settle(won); say(won ? `PAID ${n}` : 'KESTREL WAS FIRST'); wait = 6 } }
    if (wait && (wait -= dt) <= 0) { done(); begun = false; race.rival = null; return 'home' }
    return
  }
  if (!begun) { if (alive && (wait -= dt) <= 0) { wait = 1; if (offer(f, j.kind, j.at)) { begun = true; if (j.kind !== 'duel') { answer(f); if (j.kind === 'dust') swapTo(AMMO.findIndex(a => a.spray)) } } } return }
  if (quest.stage === 'bye' && !career.over) { const n = settle(quest.won, j.kind === 'dust' ? work.share : 1, j.kind === 'dust' ? work.extra : 0); if (n) say(`PAID ${n}`) }
  if (!quest.stage) { settle(false); done(); begun = false } // the last words are said, or the call was let go
}
