// The rocket: up from a pad beside the airstrip, drop the ship, turn the booster round and set it down on its legs. The ship puts a new station in orbit by itself, see orbiters.js.
// main.js calls fly() instead of flying a jet, stepHaul() once per step and showHaul() once per picture
import * as THREE from 'three'
import { scene, camera } from './render.js'
import { Flight, DT, G } from './flight.js'
import { surface, blockAt, treeAt } from './world.js'
import { strip, deck, ss } from './height.js'
import { topOf } from './winch.js'
import { Build, shipMesh } from './jet.js'
import { orbiters, slot, make, placeAt } from './orbiters.js'
import { raise, start as startRaise, stop as stopRaise, step as stepRaise, show as showRaise } from './raise.js'
import { career, write, yards, setYard } from './career.js'
import { KINDS, build as rebuild, save as written } from './modules.js'
import { yard, model, drop, middle, siteOf } from './yard.js'
import * as luna from './moonbase.js'
import { gun } from './railgun.js'
import { spot } from './lunar.js'
import { startWalk, stopWalk } from './walk.js'
import { assemble, beam, block, hull, light, WHITE, PALE, GREY, BLACK, COAL } from './station.js'
import { saved, save } from './touch.js'
import * as sfx from './audio.js'
import { say, jolt, buzz, puff } from './fx.js'

export const PAD = { x: -92, z: -300 } // from the middle of the airstrip
export const padAt = p => { const s = strip(p.x, p.z), v = new THREE.Vector3(s.x + PAD.x, 0, s.z + PAD.z); v.y = surface(v.x, v.z); return v }
const BURN = 26, NOSE = 45, { clamp, smoothstep } = THREE.MathUtils // seconds of fuel on the way up, and how far the top is from the middle of the booster
const turn = new THREE.Quaternion(), X = new THREE.Vector3(1, 0, 0), Y = new THREE.Vector3(0, 1, 0), Z = new THREE.Vector3(0, 0, 1), a = new THREE.Vector3(), up = new THREE.Vector3()
export class Rocket extends Flight {
  // stage 0: on the pad, 1: climbing, 2: turning round, 3: falling, 4: down. left and right tell friends in a room whether the ship is gone and how far the legs are out
  reset(pos, heading) {
    super.reset(pos, heading); this.vel.set(0, 0, 0)
    Object.assign(this, { heading, speed: 0, throttle: 0, stage: 0, t: 0, fuel: 1, tiltX: 0, tiltY: 0, round: 0, left: 0, right: 0, home: null, aim: null, done: false, high: 0 }); this.upright()
  }
  settle(heading) { super.settle(heading); this.gear = 0; this.wheels = false }
  get falling() { return this.stage === 3 }
  get canDrop() { return this.stage === 1 && this.pos.y > 2500 }
  upright() { this.q.setFromAxisAngle(Y, -this.heading).multiply(turn.setFromAxisAngle(Z, -this.tiltX)).multiply(turn.setFromAxisAngle(X, Math.PI / 2 - this.tiltY + this.round)) }
  drop() {
    if (!this.canDrop) return
    this.stage = 2; this.t = 0; this.left = 1; this.throttle = 0; launch(this)
    const r = 120 + Math.random() * 140, b = Math.random() * 6.28; this.aim = a.set(Math.cos(b) * r, 0, Math.sin(b) * r).add(this.home).clone() // it comes back near the pad, not onto it
    say('STAGE AWAY'); sfx.clunk(); sfx.whoosh(); jolt(.6); buzz(60)
  }
  // One step. Answers 'crash', 'land', 'again' or nothing
  fly({ pitch, roll, yaw, throttle }) {
    const { pos, vel } = this; this.t += DT; this.cut = Math.max(0, this.cut - DT)
    if (this.stage === 0) {
      this.home ??= pos.clone()
      if (this.throttle > .05 || throttle > .3) { if (!this.throttle) { this.t = 0; sfx.ignite(); buzz(80, 1) } this.throttle = Math.min(1, this.throttle + DT / 1.4); jolt(this.throttle * .5); this.smoke(3) }
      if (this.throttle < 1) return
      this.stage = 1; this.t = 0; this.landed = false; say('LIFTOFF')
    }
    if (this.stage === 4) return this.t > 1 && throttle > .3 ? 'again' : undefined
    const most = this.stage === 1 ? .5 : .32, k = 1 - Math.exp(-2.6 * DT), free = this.stage !== 2
    this.tiltX += (free * roll * most - this.tiltX) * k; this.tiltY += (free * -pitch * most - this.tiltY) * k; this.heading += yaw * .8 * DT
    let push = 0
    if (this.stage === 1) { this.fuel = Math.max(0, this.fuel - DT / BURN); this.throttle = this.cut ? 0 : 1; push = this.throttle * (36 + 84 * (1 - this.fuel)); jolt(.12 + .2 * Math.exp(-pos.y / 900)) }
    if (this.stage === 2) { // over onto its head, a burn that sends it home, and back upright
      this.round = Math.PI * smoothstep(this.t, 1, 2.6); this.throttle = 0
      if (this.done) { this.round = Math.PI * (1 + smoothstep(this.t, 0, 1.8)); if (this.t > 1.8) { this.stage = 3; this.round = 0; this.done = false; this.fuel = 1; say('BRING IT HOME') } }
      else if (this.t > 2.6) { this.throttle = 1; vel.y -= 600 * DT; jolt(.25); if (vel.y < -Math.min(700, pos.y / 8)) { this.done = true; this.t = 0 } }
    }
    if (this.stage === 3) {
      const want = this.fuel > 0 && !this.cut ? Math.max(0, throttle) : 0, was = this.throttle; this.throttle += clamp(want - was, -4 * DT, 4 * DT); this.fuel = Math.max(0, this.fuel - this.throttle * DT / 9); push = 64 * this.throttle
      if (!was && this.throttle) { sfx.ignite(); buzz(50) } if (this.throttle) jolt(.2)
    }
    this.upright(); up.set(0, 0, -1).applyQuaternion(this.q)
    vel.y -= G * DT; vel.addScaledVector(up, push * DT)
    const thick = Math.exp(-pos.y / 4000)
    if (vel.y < 0) vel.y += Math.min(-vel.y, 20 / 180 ** 2 * vel.y * vel.y * thick * DT)
    if (this.stage > 1) { // the fins steer it as it falls. High up it drifts home by itself, the last stretch is the player's
      const sin = Math.sin(this.heading), cos = Math.cos(this.heading), grip = 42 * clamp(-vel.y / 120, .25, 1) / .32
      vel.x += (cos * this.tiltX + sin * this.tiltY) * grip * DT; vel.z += (sin * this.tiltX - cos * this.tiltY) * grip * DT
      if (this.stage === 2 && !this.throttle && !this.done) {} // still going the way it was
      else if (pos.y > 2500) { const s = 1 - Math.exp(-.8 * DT), left = clamp((pos.y - 2500) / Math.max(150, -vel.y), 1, 40); vel.x += ((this.aim.x - pos.x) / left - vel.x) * s; vel.z += ((this.aim.z - pos.z) / left - vel.z) * s }
      else { const s = Math.exp(-(pos.y - this.home.y < 90 ? 1 : .45) * DT); vel.x *= s; vel.z *= s }
    }
    const foot = pos.y - this.spec.stand, floor = topOf(pos.x, pos.z, foot), high = this.high = foot - floor
    if (this.stage === 3) {
      if (high < 460 && !this.right) { sfx.clunk(); buzz(30) } if (high < 460) this.right = Math.min(1, this.right + DT * .9)
      if (high < 30 && this.throttle > .2) vel.y = Math.max(vel.y, -7 - high * 1.6) // the exhaust cushions the last few metres
    }
    const drop = vel.y; pos.addScaledVector(vel, DT); this.speed = vel.length(); this.g = push / G; this.bank = 0
    if (this.throttle && (this.stage === 1 && pos.y < 5000 || high < 60) && (this.speed > 150 || (this.t * 60 | 0) % 2)) this.smoke(high < 60 ? 2 : 1, high)
    if (this.stage === 3 && foot + vel.y * DT <= floor) {
      if (floor < 1 || drop < -19 || Math.hypot(vel.x, vel.z) > 15 || Math.hypot(this.tiltX, this.tiltY) > .24 || this.right < 1) return 'crash'
      pos.y = floor + this.spec.stand; this.tiltX = this.tiltY = 0; this.upright(); this.settle(this.heading); this.stage = 4; this.t = 0
      const off = Math.hypot(pos.x - this.home.x, pos.z - this.home.z); say(deck(pos.x, pos.z) ? 'ON DECK' : off < 12 ? 'BULLSEYE' : 'BOOSTER LANDED'); return 'land'
    }
    for (const z of [18, 0, this.left ? -18 : -NOSE + 2]) { a.set(0, 0, z).applyQuaternion(this.q).add(pos); if (a.y < surface(a.x, a.z, a.y) || blockAt(a.x, a.y, a.z) || treeAt(a.x, a.y, a.z, 2) && this.stage < 3) return 'crash' }
  }
  smoke(n, high = 3) { for (let i = 0; i < n; i++) { a.set(0, 0, 24).applyQuaternion(this.q).add(this.pos); if (high < 60) { const b = Math.random() * 6.28, r = 6 + Math.random() * 26; puff(a.x + Math.cos(b) * r, this.pos.y - this.spec.stand - high + 3, a.z + Math.sin(b) * r, 13, 2.6, i % 2 ? 0xf3f1ee : 0xdbd2d0, 3) } else puff(a.x, a.y - 4, a.z, 7, 2.2, 0xdbd2d0, 0) } }
}

// The ship after it has let go: away into the sky, and later at the station
const ship = shipMesh(); ship.visible = false; scene.add(ship)
export const haul = { what: 'station', t: -1, on: 0, out: false, ship } // t: since it left, on: seconds into the picture of it arriving
const v = new THREE.Vector3(), SHOW = 7
// A satellite, for whoever pays for one. It goes where the seventh small station would be
const sat = Object.create(slot(7)); { const b = new Build(); block(b, -5, 5, -5, 5, -7, 7, 0xd9a441, 0xe8b050); for (const s of [-1, 1]) { beam(b, [s * 5, 0, 0], [s * 11, 0, 0], .5, GREY); block(b, s * 11, s * 47, -.4, .4, -7, 7, PALE); for (let i = 0; i < 4; i++) block(b, s * (12 + i * 9), s * (20 + i * 9), -.7, .7, -6, 6, i % 2 ? 0x24305a : 0x34507a) } for (let i = 0; i < 10; i++) { const P = (k, r, z) => [Math.sin(k * Math.PI / 5) * r, Math.cos(k * Math.PI / 5) * r, z]; b.poly([P(i, .5, -9), P(i + 1, .5, -9), P(i + 1, 7, -13), P(i, 7, -13)], WHITE) } beam(b, [0, 0, -7], [0, 0, -15], .4, COAL); sat.o = new THREE.Group(); sat.body = new THREE.Group(); sat.body.add(b.mesh(hull)); sat.o.add(sat.body); sat.o.visible = false; scene.add(sat.o) }
// A module for the player's own station above home rides along whenever the rocket goes up
const piece = Object.create(slot(8)); Object.assign(piece, { a: 0, wheel: false, o: null })
function ride() {
  const all = rebuild(yards()[0] ?? []), k = all?.findIndex(m => !m.state) ?? -1; if (k < 0) return false; all[k].state = 1; setYard(0, written(all)); yard.hold = k
  if (piece.o) drop(piece.o); const c = middle(all[k]), m = model([all[k]], [true]); m.position.copy(c).negate(); piece.k = KINDS[all[k].kind].name; piece.p = c.add(siteOf(0)); piece.o = new THREE.Group(); piece.body = new THREE.Group(); piece.body.add(m); piece.o.add(piece.body); scene.add(piece.o); return true
}
const load = () => haul.what === 'piece' ? piece : haul.what === 'sat' ? sat : slot(saved.parts)
function launch(f) { arrive(); haul.t = 0; haul.on = 0; ship.position.set(0, 0, -33).applyQuaternion(f.q).add(f.pos); ship.quaternion.copy(f.q); v.copy(f.vel); haul.what = !career.on ? 'station' : ['build', 'hull'].includes(career.job?.kind) ? 'raise' : ride() ? 'piece' : 'sat'; if (haul.what === 'station') { saved.parts = (saved.parts ?? 0) + 1; save() } } // parts: how many stations it has put up
export function arrive() { // whatever was going on is over: the sky is as it is written down. In career mode that is the player's own
  if (yard.hold >= 0 && haul.t >= 0) { yard.hold = -1; if (piece.o) piece.o.visible = false }
  stopRaise(); if (haul.on && haul.what !== 'raise') load().body.scale.setScalar(1); sat.o.visible = false; haul.t = -1; haul.on = 0; ship.visible = false; if (ship.parent !== scene) scene.add(ship); orbiters.shown = career.on ? Math.min(1, career.data.up) : saved.parts ?? 0; assemble(career.on ? Math.max(0, career.data.up - 1) : 5)
  stopWalk(); const c = career.on && career.data, n = c ? c.moon : 6; luna.assemble(n); gun.free = n > 5; if (c) spot.set(...c.spot, +(n > 0)); else spot.set(0, 0, 1)
}
arrive()
const OVER = { raise: () => career.data.up < 2 ? 'OUR FIRST STATION' : career.data.up < 6 ? `HALO, PART ${career.data.up - 1} OF 5` : 'HALO IS FINISHED', sat: () => 'SATELLITE IN ORBIT', piece: () => `${piece.k.toUpperCase()} IS UP`, station: () => `STATION ${saved.parts} IN ORBIT` }
const finish = () => { const { n } = raise, s = n > 13 ? n > 14 ? 'THEY ARE HOME' : 'THE COLONY SHIP IS READY' : n > 6 ? n > 12 ? 'THE RAILGUN WORKS' : `MOON BASE, LOAD ${n - 6} OF 6` : OVER[haul.what](); arrive(); say(s); if (n === 12) { luna.assemble(6); startWalk(haul.f) } }
// Load n has been let go over the moon. n 7: the last cable is in, so the lights come on
export function dig(n, f) { if (n === 7) { career.data.moon = 6; write() } arrive(); Object.assign(haul, { t: 0, on: 1e-3, what: 'raise', f }); asked = -9; startRaise(6 + n) }
export function land(f, hurt) { arrive(); Object.assign(haul, { t: 0, on: 1e-3, what: 'raise', f }); asked = -9; startRaise(15, hurt) } // the colony ship comes down, see convoy.js
export const arriving = () => !haul.on ? null : haul.what === 'raise' ? raise.n === 1 ? slot(1) : null : load()
let asked = -9
export function skip() { if (haul.t - asked < 2) finish(); else { asked = haul.t; say('AGAIN TO SKIP') } } // a scene, twice so that nobody loses one by accident
export function stepHaul(dt, f, alive) {
  if (haul.t < 0) return
  haul.t += dt
  if (haul.on) { haul.on += dt; if (haul.what === 'raise' ? stepRaise(dt) : haul.on > SHOW || !alive || !f.landed) finish(); return }
  if (haul.t < 10) { v.addScaledVector(up.set(0, 0, -1).applyQuaternion(ship.quaternion), (haul.t > .7 ? 260 : 25) * dt); ship.position.addScaledVector(v, dt) }
  if (alive && f.stage === 4 && f.t > 2.2) { haul.on = 1e-3; haul.out = false; asked = -9; if (haul.what === 'raise') { ship.visible = false; return startRaise(career.job?.kind === 'hull' || career.data.worlds[1]?.col === 5 ? 14 : career.data.up) } make(load()).add(ship); sfx.whoosh(); return }
  if (haul.t > 100) finish()
}
export function showHaul(t, orbit) { // moves the camera up there while the ship lets the new station go and it unfolds
  if (haul.on && haul.what === 'raise') { ship.visible = false; return raise.n && showRaise(orbit, t) }
  ship.visible = haul.t >= 0 && (haul.on > 0 || haul.t < 10); ship.userData.flame.visible = haul.on ? haul.on > 4.4 : haul.t > .7; ship.userData.flame.scale.z = .9 + .3 * Math.abs(Math.sin(t * 47))
  if (!haul.on) return
  const s = load(), come = 1 - ss(0, 2.4, haul.on), open = ss(2.4, 4, haul.on), away = Math.max(0, haul.on - 4.4) ** 2 * 60
  ship.quaternion.identity(); ship.position.set(-34 * open, 118 * open - come * 30, 62 + come * 330 - away - open * 20)
  s.body.scale.setScalar(Math.max(.001, open * (1 + .12 * Math.sin(open * Math.PI))))
  if (open > .05 && !haul.out) { haul.out = true; sfx.clunk(); sfx.fanfare() }
  camera.clearViewOffset(); camera.position.copy(placeAt(s, -230 + haul.on * 9, 95, 300 - haul.on * 12)); camera.lookAt(placeAt(s, 0, 12, 10)); camera.fov = 50; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
}

// The pad itself: concrete, a ring to aim for, lamps and the stand that holds the rocket. One set, always at the airstrip nearest to whoever is looking
const b = new Build(), lit = new Build(), disc = (r, y, col, n = 24) => b.poly(Array.from({ length: n }, (_, i) => [Math.cos(i / n * 6.2832) * r, y, Math.sin(i / n * 6.2832) * r]), col)
disc(34, .3, 0x6f6c7e); disc(24, .36, 0xf3e4cf); disc(21.5, .42, 0x57546a); disc(9, .48, 0xe8b050); disc(7.4, .54, 0x57546a)
for (let i = 0; i < 12; i++) { const c = Math.cos(i * Math.PI / 6) * 31, s = Math.sin(i * Math.PI / 6) * 31; block(lit, c - .8, c + .8, .3, 1.8, s - .8, s + .8, i % 3 ? 0xffe9a0 : 0xff6a4a) }
{ const x = -31; block(b, x - 4, x + 4, 0, 3, -4, 4, COAL); for (const i of [-3, 3]) for (const k of [-3, 3]) block(b, x + i - .5, x + i + .5, 3, 62, k - .5, k + .5, 0xd9542f); for (let y = 8; y < 62; y += 9) { block(b, x - 3.6, x + 3.6, y, y + 1, -3.6, 3.6, y % 2 ? WHITE : GREY) } block(b, x - 4, x + 4, 62, 64, -4, 4, PALE); block(lit, x - .6, x + .6, 64, 67, -.6, .6, 0xff6a4a) }
const arms = new Build(); for (const y of [30, 52]) { block(arms, 3, 28, y, y + 2, -1.2, 1.2, WHITE); block(arms, 26.5, 28.4, y - 1, y + 3, -2.6, 2.6, BLACK) }
const ground = new THREE.Group(), slab = b.mesh(hull), arm = arms.mesh(hull); slab.receiveShadow = true; arm.position.x = -31; ground.add(slab, lit.mesh(light), arm); ground.visible = false; scene.add(ground)
export function showPad(f, on) { const p = padAt(camera.position); ground.visible = on && (!career.on || career.data.met.vale !== undefined) && camera.position.y < 9000 && p.distanceTo(camera.position) < 4000; ground.position.copy(p); arm.rotation.y = arm.rotation.y + ((f.spec.rocket && f.stage === 0 && !f.throttle ? 0 : 1.7) - arm.rotation.y) * .05; }
