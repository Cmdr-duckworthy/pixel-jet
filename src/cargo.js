// What the C-130 drops out of the back: tanks that fight on the player's side, supplies for the towns, and a stick of skydivers.
// fx.js asks for a drop, this opens the ramp and lets it go. main.js calls stepCargo() once per step.
import { Vector3, MathUtils } from 'three'
import { scene } from './render.js'
import { Build } from './jet.js'
import { box, paint } from './life.js'
import { tankModel, TANKS } from './armor.js'
import { Tank } from './tank.js'
import { ground, surface, blockAt, SIZE, BH } from './world.js'
import { CITY, cityDist, deck, baseDist } from './height.js'
import { hamlet } from './roads.js'
import { topOf } from './winch.js'
import { pilotModel, canopy } from './eject.js'
import { craft, stepArmour, fight, terrain, blowUp, war } from './foes.js'
import { hooks, mates, showShot, foeShell, explode, puff, say, buzz } from './fx.js'
import { mend } from './wear.js'
import * as sfx from './audio.js'

const V = () => new Vector3(), v = V(), aim = V(), STICK = 6, FULL = 110, REACH = 1300, { clamp } = MathUtils
// free: seconds of falling before the canopy opens, sink: how fast it comes down under it, wait: seconds before what has landed is cleared away, many: how many of a kind there can be at once
const KINDS = { tank: { free: .7, sink: 26, cloth: 2.3, many: 3, wait: 20 }, crate: { free: .8, sink: 22, cloth: 1.25, many: 8, wait: 60 }, diver: { free: 1.5, sink: 15, many: 18, wait: 25 } }
export const cargo = [] // everything that has been dropped. state: 'fall', 'down' or '' when it is free to be used again
const queue = [], hits = [], ramps = new Set()
hooks.drop = (f, A, ghost) => { queue.push({ f, kind: A.cargo, ghost, left: A.cargo === 'diver' ? STICK : 1, t: -.45, stick: { n: 0, best: '' } }); if (!ghost) { sfx.clunk(); buzz(30) } }

function make(kind) {
  const c = { kind, p: V(), v: V(), to: V(), state: '' }
  if (kind === 'diver') { c.man = pilotModel(); c.o = c.man.o; return c }
  if (kind === 'crate') { const b = new Build(); box(b, 0, .3, 0, 3, 2.4, 3, 0xe0a85c, 0xb98f63); box(b, 0, 0, 0, 3.3, .3, 3.3, 0x6f4c38); for (const s of [-1, 1]) { box(b, s * .8, .25, 0, .3, 2.55, 3.15, 0xf4f1e4); box(b, 0, .25, s * .8, 3.15, 2.55, .3, 0xf4f1e4) } c.o = b.mesh(paint) }
  // A tank under fire looks like a wingman to fx.js and like a player to whoever is after it
  else { c.m = tankModel(1); c.o = c.m.o; const t = new Tank(TANKS[1]); Object.assign(c, { t, name: 'TANK', ground: true, friend: true, vel: c.v, pos: c.p, mount: t.mount, spec: {}, full: FULL, hp: 0, shot: shell, shoot: () => showShot(t.mount, c.v, true) }) }
  c.cloth = canopy(); c.o.add(c.cloth); c.o.renderOrder = 2; scene.add(c.o); return c
}
const leave = c => { if (c.foe?.e.prey === c) c.foe.e.prey = null; c.foe = null; const i = mates.indexOf(c); if (i >= 0) mates.splice(i, 1) }
const clear = c => { leave(c); c.state = ''; c.o.visible = false }
export const clearCargo = () => { queue.length = hits.length = 0; cargo.forEach(clear); for (const f of ramps) f.ramp = 0; ramps.clear() }

function release({ f, kind, ghost, stick, left }) {
  const mine = cargo.filter(c => c.kind === kind); let c = mine.find(c => !c.state)
  if (!c) { if (mine.length < KINDS[kind].many) cargo.push(c = make(kind)); else clear(c = mine.reduce((a, b) => a.at < b.at ? a : b)) } // the one that has been out longest makes room
  Object.assign(c, { state: 'fall', at: ++count, age: 0, open: 0, ghost, stick, set: false }); c.p.set(kind === 'diver' ? left % 2 - .5 : 0, -.9, 5.5).applyQuaternion(f.q).add(f.pos); c.v.copy(f.vel).multiplyScalar(.9); c.v.y -= 3; c.o.visible = true
  c.o.quaternion.copy(f.q); c.turn = Math.atan2(c.v.x, -c.v.z); if (c.m) { mend(c.m); c.m.material.color.set(0xffffff); c.m.turret.visible = true } if (!ghost) { sfx.whoosh(); buzz(18) }
}
let count = 0
const free = (x, z) => { const y = ground(x, z); return y > 3 && !deck(x, z) && [[0, 0], [7, 0], [-7, 0], [0, 7], [0, -7]].every(([a, b]) => Math.abs(ground(x + a, z + b) - y) < 5 && !blockAt(x + a, y + 4, z + b)) }
function pickSpot(c) { // the crew of a tank steer for the nearest open ground, if there is any
  const s = Math.max(1, (c.p.y - surface(c.p.x, c.p.z)) / KINDS.tank.sink); c.to.set(c.p.x + c.v.x * Math.min(s, 1.6) * .6, 0, c.p.z + c.v.z * Math.min(s, 1.6) * .6)
  for (let i = 0; i < 90; i++) { const a = i * 2.4, r = Math.sqrt(i) * 11, x = c.to.x + Math.cos(a) * r, z = c.to.z + Math.sin(a) * r; if (free(x, z)) { c.to.set(x, 0, z); return } }
}
function fall(c, dt, t) {
  const K = KINDS[c.kind], high = c.p.y - surface(c.p.x, c.p.z); c.age += dt
  const up = c.age > K.free || c.age > .3 && high < 90
  if (up) {
    if (!c.set) { c.set = true; if (!c.ghost) sfx.whoosh(); if (c.m) pickSpot(c) }
    c.v.y += (-K.sink - c.v.y) * 2.6 * dt; const k = 1 - Math.exp(-1.5 * dt), left = Math.max(.4, high / K.sink)
    if (c.m) { v.subVectors(c.to, c.p).setY(0).divideScalar(left).clampLength(0, 45); c.v.x += (v.x - c.v.x) * k; c.v.z += (v.z - c.v.z) * k } else { c.v.x -= c.v.x * k; c.v.z -= c.v.z * k }
  } else c.v.y -= 34 * dt
  aim.copy(c.p); c.p.addScaledVector(c.v, dt)
  const y = c.m ? surface(c.p.x, c.p.z) : topOf(c.p.x, c.p.z, c.p.y)
  if (!c.m && y > aim.y + 3) { c.p.x = aim.x; c.p.z = aim.z; c.v.x *= -.5; c.v.z *= -.5 } // only a wall: bounces off and floats on down beside it
  else if (c.p.y <= y) { c.p.y = y; land(c) }
  const size = Math.min(1, .35 + c.age * .8)
  if (c.man) { c.man.pose(c.p, c.v, t + c.at, dt, up); c.o.scale.setScalar(size); return }
  c.open += ((up && c.state === 'fall' ? 1 : 0) - c.open) * Math.min(1, 4 * dt); c.o.position.copy(c.p); c.o.scale.setScalar(size); c.o.rotation.set(Math.sin(t * 1.6 + c.at) * .1, -c.turn, Math.cos(t * 1.2 + c.at) * .1); c.cloth.visible = c.open > .05; c.cloth.scale.set(c.open, .35 + .65 * c.open, c.open).multiplyScalar(K.cloth)
}
const town = p => { if (cityDist(p.x, p.z) < CITY.r + 60) return true; const a = Math.floor(p.x / SIZE), b = Math.floor(p.z / SIZE); for (const i of [-1, 0, 1]) for (const k of [-1, 0, 1]) { const h = hamlet(a + i, b + k); if (h && Math.hypot(h.x - p.x, h.z - p.z) < 190) return true } return false }
const won = (name, n) => { hooks.score?.('DIVE', n, { name }); sfx.fanfare(); buzz(40, .8) }
function land(c) {
  const wet = c.p.y <= .1 && ground(c.p.x, c.p.z) < 0, roof = c.p.y > surface(c.p.x, c.p.z) + BH / 2; c.state = 'down'; c.age = 0; c.wet = wet
  for (let i = 0; i < (c.m ? 10 : 4); i++) puff(c.p.x + Math.cos(i) * 2, c.p.y + 1, c.p.z + Math.sin(i) * 2, c.m ? 6 : 3.5, .9, wet ? 0xf3f8f8 : 0xc4aa80)
  sfx.impact(c.p); c.v.set(0, 0, 0); if (c.ghost) return
  if (c.kind === 'crate' && !wet && town(c.p)) won('SUPPLIES DELIVERED', roof ? 1500 : 1000)
  if (c.kind === 'diver') { // counted once the last of the six is down
    const s = c.stick; if (!wet) { s.good = (s.good ?? 0) + 1; const best = deck(c.p.x, c.p.z) ? 'CARRIER' : roof ? 'ROOFTOP' : baseDist(c.p.x, c.p.z) === 0 ? 'AIRSTRIP' : ''; if (best) s.best = best }
    if (++s.n === STICK && s.good) won(s.best ? s.best + ' JUMP' : s.good === STICK ? 'ALL SIX DOWN' : s.good + ' OF SIX ON LAND', s.good * (s.best ? 300 : 150))
  }
  if (c.m) {
    if (wet) return say('TANK LOST AT SEA')
    c.hp = FULL; c.quit = c.down = false; Object.assign(c, fight(), { cool: 1 }); c.t.reset(c.p, c.turn); c.o.scale.setScalar(1); mates.push(c); say('TANK ON THE GROUND'); hooks.score?.('DIVE', 500, { name: 'TANK DELIVERED' })
  }
}

function shell(c, to) { const e = c.foe.e; foeShell(c, to, true); if (Math.random() < .65) hits.push({ e, t: c.p.distanceTo(e.p) / 430 }) } // the shell is only for show, so a tank never wrecks the town it was sent to
const hurt = (e, n) => { if (e.hp <= 0) return; e.hp -= n; e.by = null; e.side = Math.random() < .5 ? -1 : 1; if (e.hp <= 0) say('TANK GOT ONE') } // nobody blames the player for it
const good = e => e.hp > 0 && e.o.visible && !e.quit
function guard(c, dt) {
  if (c.hp <= 0) {
    if (!c.gone) { c.gone = .01; leave(c); blowUp(c); c.m.material.color.set(0x4a4252); explode(c.p.clone(), 22, false, true); say('TANK LOST') }
    c.t.step({ drive: 0, steer: 0 }, terrain); c.m.pose(c.t); if ((c.gone += dt) > 10) clear(c); else if (Math.random() < .3) puff(c.p.x, c.p.y + 2, c.p.z, 4, 1.6, 0x5a5070, 12); return
  }
  c.gone = 0
  if (c.foe && (!good(c.foe.e) || c.foe.pos.distanceTo(c.p) > REACH * 1.4)) { if (c.foe.e.prey === c) c.foe.e.prey = null; c.foe = null }
  if (!c.foe && (c.look = (c.look ?? 0) - dt) <= 0) {
    c.look = .5; let best = null, d = REACH; for (const e of craft()) if (good(e) && !e.wing) { const r = e.p.distanceTo(c.p); if (r < d && !cargo.some(o => o.foe?.e === e)) { d = r; best = e } }
    if (best) c.foe = { e: best, pos: best.p, vel: best.v, mount: { pos: best.p }, spec: {}, tank: !!best.ground }
  }
  if (c.foe) {
    if (war.mode === 'solo') c.foe.e.prey ??= c // keeps it busy, as a wingman does
    if (c.burst > 0 && c.gap <= dt && Math.random() < .4) hurt(c.foe.e, 1)
    stepArmour(c, dt, c.foe, true); if (!c.o.visible) clear(c)
  } else { c.t.aimPitch = 0; c.t.step({ drive: 0, steer: 0 }, terrain); c.m.pose(c.t); c.p.copy(c.t.mount.pos); c.v.copy(c.t.vel) }
}
export function stepCargo(dt, t, f, alive) {
  for (let i = queue.length; i--;) {
    const q = queue[i]; ramps.add(q.f); if (!q.ghost && (!alive || q.f !== f)) q.left = 0
    for (q.t += dt; q.left && q.t > 0; q.t -= .3) { release(q); q.left-- }
    if (!q.left && q.t > .5) queue.splice(i, 1)
  }
  for (const o of ramps) { o.ramp = clamp((o.ramp ?? 0) + (queue.some(q => q.f === o) ? 2.4 : -1.6) * dt, 0, 1); if (!o.ramp) ramps.delete(o) }
  for (let i = hits.length; i--;) if ((hits[i].t -= dt) <= 0) hurt(hits.splice(i, 1)[0].e, 9)
  for (const c of cargo) {
    if (!c.state) continue
    if (c.state === 'fall') { fall(c, dt, t); continue }
    if (c.p.distanceTo(f.pos) > 3000) { clear(c); continue }
    if (c.m && !c.ghost && !c.wet) { guard(c, dt); if (!c.state) continue } else if ((c.age += dt) > KINDS[c.kind].wait) { clear(c); continue }
    if (c.wet) { c.p.y -= (c.kind === 'tank' ? 2 : .25) * dt; if (c.age > 6) { clear(c); continue } }
    if (c.man) { if (c.age < 4) c.man.pose(c.p, c.v, t, dt, false, true) } // stands there once the canopy has sunk
    else if (c.open > .02) { c.open *= 1 - 2.5 * dt; c.cloth.visible = c.open > .05; c.cloth.scale.set(c.open, c.open * .5, c.open).multiplyScalar(KINDS[c.kind].cloth) }
    if (!c.man && (c.wet || c.ghost || !c.m)) { c.o.position.copy(c.p); if (!c.wet) c.o.rotation.set(0, -c.turn, 0) }
  }
}
