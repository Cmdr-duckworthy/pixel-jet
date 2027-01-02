// Three of the calls in quests.js that need more than a town: an airliner to escort, a train that can't brake, and a forest fire.
// find(f): sets the job up near the player and says who is calling and from where, or nothing if this is no place for it. step: { count, won, lost } as they come. stop: tidies up, whatever the outcome
import { Quaternion, Vector3 } from 'three'
import { scene } from './render.js'
import { height, forest as wood, baseDist, cityDist } from './height.js'
import { surface, ground, treeAt, fellTree } from './world.js'
import { TRAINS, wagon, loose, armour, timetable, railNear } from './rail.js'
import { life, gone } from './life.js'
import { skies } from './skies.js'
import { spawn } from './foes.js'
import { foes, hooks, topUp, explode, bang, puff, fire, spark, spray, buzz, jolt } from './fx.js'
import * as sfx from './audio.js'

const V = (x, y, z) => new Vector3(x, y, z), R = n => (Math.random() - .5) * n, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)

// Raiders go for the airliner, not for the player, until somebody shoots at them
let plane = null, raiders = [], to = 0, hull = 0, wait = 0
const prey = { id: 0, tank: false, landed: false, bank: 0, speed: 118, spec: {}, pos: V(), vel: V(), q: null }
const high = (p, d) => { let m = 0; for (let s = -800; s < 13000; s += 120) m = Math.max(m, height(p.x + d.x * s, p.z + d.z * s)); return m + 190 }
export const escort = {
  limit: 130, call: "WE'VE GOT FIGHTERS COMING IN BEHIND US AND 200 PEOPLE ON BOARD. CAN ANYONE HELP?", late: "THEY'VE BROKEN OFF. WE'RE OKAY. COULD'VE USED YOU THOUGH",
  find(f) {
    const a = Math.random() * 6.3, b = Math.random() * 6.3; prey.vel.set(Math.sin(b), 0, -Math.cos(b)); prey.pos.set(f.pos.x + Math.sin(a) * 1700, 0, f.pos.z - Math.cos(a) * 1700); prey.pos.y = high(prey.pos, prey.vel); if (prey.pos.y > 640) return
    plane ??= (() => { const o = skies.liner.clone(false); scene.add(o); return o })(); plane.rotation.set(0, -b, 0); prey.q = plane.quaternion; prey.vel.multiplyScalar(prey.speed); raiders = []; to = 4; hull = 100; wait = 0; life.dead.delete('escort'); return { name: 'FLIGHT 27', p: prey.pos }
  },
  step(dt, t, f, on) { // on: once the call has been answered
    prey.pos.addScaledVector(prey.vel, dt); plane.position.copy(prey.pos); plane.visible = true
    if (gone('escort')) return { lost: "YOU HIT US! WHAT ARE YOU DOING? WE'RE GOING DOWN!" }
    life.things.push({ k: 'escort', kind: 'airliner', x: prey.pos.x, y: prey.pos.y - 4, z: prey.pos.z, w: 20, h: 14, back: 40, boom: 34, frail: false })
    if (!on) return
    for (const e of [...raiders]) if (e.hp <= 0 && e.down) { raiders.splice(raiders.indexOf(e), 1); to-- } else if (!e.o.visible) raiders.splice(raiders.indexOf(e), 1)
      else { if (e.hp < e.full || flat(e.p, f.pos) < 160) e.prey = null; if (e.prey && e.p.distanceTo(prey.pos) < 520) hull -= dt * 1.5 }
    if (!to) return { won: "THAT'S THE LAST OF THEM. THANK YOU. DRINKS ARE ON US, SERIOUSLY" }
    if (flat(f.pos, prey.pos) < 1500 && raiders.length < Math.min(2, to) && (wait -= dt) <= 0) { const e = spawn({ pos: prey.pos, q: plane.quaternion }, 750); wait = 3; if (e) { if (to === 4 && !raiders.length) sfx.alarm(); e.prey = prey; e.next = 1e9; raiders.push(e) } }
    if (hull < 60) { const p = plane.localToWorld(V(-15, -2, 4)); if (Math.random() < .5) puff(p.x, p.y, p.z, 3, 3, 0x4a4252, 4); if (hull < 30 && Math.random() < .4) fire(p.x, p.y, p.z, 2, 5, .5) }
    if (hull <= 0) { for (const s of [-20, 0, 20]) explode(plane.localToWorld(V(0, 0, s)), 34, false, true); return { lost: "MAYDAY, MAYDAY, WE'RE GOING DOWN, WE'RE" } }
    return { count: to, say: hull < 60 && hull + dt * 4 >= 60 ? "ENGINE ONE'S ON FIRE! GET THEM OFF US!" : '' }
  },
  stop(ok) { if (plane) plane.visible = false; const l = raiders; raiders = []; for (const e of l) e.prey = null; return l },
}

// The train leaves its timetable and speeds up. Guns wear the engine down; anything heavier throws it off the track. Once it has stopped it waits for its place in the timetable to catch up
const pose = {}, motor = { p: V(), v: V(), hp: 0, full: 30, size: 1.6, foe: true, name: 'ENGINE', side: 1, z: 1, o: { quaternion: new Quaternion() } }
let v = 0, broke = false
const pull = n => { const i = foes.indexOf(motor); if (n && i < 0) foes.push(motor); else if (!n && i >= 0) foes.splice(i, 1) }
export const runaway = {
  limit: 110, call: "WE'VE GOT NO BRAKES! SHOOT THE ENGINE OUT. JUST GUNS, OR WE'LL COME OFF THE RAILS!", late: 'IT CAME OFF AT THE BEND. WE WERE TOO LATE',
  find(f) {
    const near = []; for (let n = 0; n < TRAINS; n++) { wagon(life.t, n, 0, pose); const d = flat(pose, f.pos), x = pose.x, z = pose.z; wagon(life.t + 1, n, 0, pose); if (d > 500 && d < 3200 && Math.hypot(pose.x - x, pose.z - z) > 50 && !gone('t' + n) && !(armour.on && n === armour.n) && cityDist(x, z) > 900 && loose.n < 0) near.push([d, n]) }
    if (!near.length) return; const n = near.sort((a, b) => a[0] - b[0])[0][1]
    loose.s = timetable(life.t, n); loose.n = n; v = 62; broke = false; motor.hp = motor.full; this.place(); return { name: 'TRAIN ' + (n + 1), p: motor.p }
  },
  place() { wagon(life.t, loose.n, 0, pose); motor.p.set(pose.x, pose.y + 4, pose.z); motor.v.set(Math.sin(pose.a), 0, -Math.cos(pose.a)).multiplyScalar(v) },
  step(dt, t, f, on, left) {
    if (gone('t' + loose.n)) return { lost: 'YOU BLEW IT OFF THE TRACK! THERE WERE PEOPLE ON THAT!' }
    this.roll(dt); if (!on) return
    pull(!broke); if (flat(f.pos, motor.p) < 1800 && v > 70 && Math.random() < .7) spark(pose.x + R(6), pose.y + .6, pose.z + R(6), R(12), 6 + Math.random() * 10, R(12), { size: .5, life: .5, g: 30 })
    if (!broke && motor.hp <= 0) { broke = true; pull(false); sfx.ratchet(); bang(motor.p.clone(), 9, false) }
    if (broke) { if (Math.random() < .4) puff(motor.p.x, motor.p.y + 3, motor.p.z, 4, 3, 0x4a4252, 8); if (v === 0) return { won: "WE'VE STOPPED. OH THANK GOD, WE'VE STOPPED" } }
    else if (left <= 0) explode(motor.p.clone(), 24, true, true)
    return { count: motor.hp }
  },
  halt(s) { v = s; broke = true }, // somebody else's train, to be stopped
  roll(dt) { v = broke ? Math.max(0, v - 14 * dt) : Math.min(105, v + 2 * dt); loose.s += (loose.n % 2 ? -1 : 1) * v * dt; this.place() },
  stop() { pull(false); broke = true; return [] },
  // Between calls: rolls out, then waits until the timetable has come past
  rest(dt) { if (loose.n < 0) return; if (gone('t' + loose.n)) { loose.n = -1; return } this.roll(dt); const d = timetable(life.t, loose.n) - loose.s, w = ((d + loose.long / 2) % loose.long + loose.long) % loose.long - loose.long / 2; if (v === 0 && w * (loose.n % 2 ? -1 : 1) >= 0) loose.n = -1 },
}

// Fire creeps from tree to tree. The jet has one load of water, let go by itself when it passes low over the flames; skimming the sea fills it up again
let spots = [], creep = 0, water = 0, sip = 0, told = false, tick = 0, wet = false, ok = null, most = 17
// Water on its way down: { f, left, ghost }. The jets of a fire call let theirs go by themselves, the CL-415 when the player says so
const pours = [], pouring = f => pours.some(p => p.f === f && !p.ghost)
hooks.pour = (f, left, ghost) => { pours.push({ f, left, ghost }); if (!ghost) { sfx.clunk(); sfx.whoosh(); buzz(40); jolt(.3) } }
export function stepWater(dt, f, alive) {
  for (const p of [...pours]) {
    if ((p.left -= dt) <= 0) pours.splice(pours.indexOf(p), 1); const { f } = p, wide = f.spec.scoop ? 1.5 : 1
    for (let i = 0; i < 3 * wide; i++) spray(f.pos.x + R(6), f.pos.y - 3, f.pos.z + R(6), f.vel.x * .7 + R(16), -26 + R(8), f.vel.z * .7 + R(16), { size: 3 * wide, end: 9 * wide, life: 1.5, color: i ? 0xdfeceb : 0x9fd8ff, g: 22, drag: .8 }) // falls a little way ahead of where it was let go
    if (!p.ghost && f.pos.y - surface(f.pos.x, f.pos.z) < 170) spots = spots.filter(s => { const hit = flat(s, f.pos) < 50 * wide; if (hit) for (let i = 0; i < 5; i++) puff(s.x, s.y + 6, s.z, 16, 6, 0xe6e9f2, 14); return !hit })
  }
  if (!alive || !f.spec.scoop) return
  if (ground(f.pos.x, f.pos.z) < -2 && f.speed > 25 && f.pos.y - f.spec.stand < 9) {
    sip += dt; for (const s of [-1, 1]) spray(f.pos.x + R(3), 1, f.pos.z + R(3), f.vel.z * s * .12 + R(6), 13 + R(5), -f.vel.x * s * .12 + R(6), { size: 1.6, end: 5, life: .7, color: 0xdfeceb, g: 30 })
    if (sip > .28) { sip = 0; const i = topUp(); if (i >= 0) { sfx.notch(); buzz(12) } if (i === 5) { sfx.ratchet(); sfx.clunk(); buzz(40) } }
  } else sip = 0
}
const burns = (x, z, k = .47) => { const y = height(x, z); return y > 9 && y < 250 && wood(x, z) > k && baseDist(x, z) > 100 && cityDist(x, z) > 800 && !(railNear(x, z)?.d < 25) }
export const shore = (x, z) => { for (let r = 200; r < 2100; r += 190) for (let i = 0; i < 12; i++) if (height(x + Math.cos(i / 1.91) * r, z + Math.sin(i / 1.91) * r) < -9) return true }
const heart = V(); const centre = () => { heart.set(0, 0, 0); for (const s of spots) heart.add(s); return heart.multiplyScalar(1 / (spots.length || 1)).setY(heart.y + 30) }
export const blaze = {
  limit: 240, call: "THE FOREST'S ON FIRE. YOU'VE GOT WATER ON BOARD, SO GO IN LOW AND DROP IT", late: "IT'S GOT TOO BIG, WE'RE PULLING EVERYONE OUT",
  place: null, // career mode's own fires: { spots } for houses, or { x, z, ok } for anywhere else
  find(f) {
    creep = 14; water = 1; sip = 0; told = wet = false; ok = burns; most = 17
    if (this.place?.spots) { spots = this.place.spots.slice(0, 5).map(p => V(p.x, p.y, p.z)); const all = this.place.spots; most = all.length; ok = (x, z) => all.some(p => Math.hypot(p.x - x, p.z - z) < 24); return { name: this.place.name, p: centre() } }
    if (this.place) { ok = this.place.ok; const { x, z } = this.place; spots = [V(x, height(x, z), z)]; for (let k = 0; k < 90 && spots.length < 8; k++) this.spread(); return { name: this.place.name, p: centre() } }
    for (let i = 0; i < 70; i++) {
      const a = Math.random() * 6.3, d = 900 + Math.random() * 1700, x = f.pos.x + Math.sin(a) * d, z = f.pos.z - Math.cos(a) * d; if (!burns(x, z, .53) || !shore(x, z)) continue
      spots = [V(x, height(x, z), z)]; for (let k = 0; k < 60 && spots.length < 7; k++) this.spread(); if (spots.length < 7) continue
      return { name: 'FOREST', p: centre() }
    }
  },
  spread() { const s = spots[Math.random() * spots.length | 0], a = Math.random() * 6.3, x = s.x + Math.cos(a) * 46, z = s.z + Math.sin(a) * 46; if (ok(x, z) && !spots.some(o => Math.hypot(o.x - x, o.z - z) < 34)) spots.push(V(x, height(x, z), z)) },
  step(dt, t, f, on) {
    tick++; let say = ''; const near = !!spots[0] && flat(f.pos, spots[0]) < 2600
    if (near) spots.forEach((s, i) => { if ((tick + i * 5) % 9 === 0) fire(s.x + R(26), s.y + 7, s.z + R(26), 8, 26 + Math.random() * 14, 1.1); if ((tick + i * 7) % 40 === 0) puff(s.x, s.y + 26, s.z, 10, 7, i % 2 ? 0x6f6488 : 0x5a5070, 16) })
    if (!on) return
    if ((near || !this.place) && (creep -= dt) <= 0) { creep = 11; for (let i = 0, n = spots.length; i < 12 && spots.length === n; i++) this.spread(); const s = spots[Math.random() * spots.length | 0], h = near && treeAt(s.x, s.y + 4, s.z, 12); if (h) fellTree(h, R(2), R(2)) }
    const low = f.pos.y - surface(f.pos.x, f.pos.z), was = wet, { scoop } = f.spec
    if (!scoop && water && low < 130 && spots.some(s => flat(s, f.pos) < 60 + f.speed * .25)) { water = 0; hooks.pour(f, 1, false) }
    wet = pouring(f); if (!spots.length) return { won: "IT'S OUT! THAT WAS SOME GOOD FLYING" }
    if (was && !wet && !told) { told = true; say = scoop ? 'GOOD HIT! SKIM THE WATER TO FILL UP AGAIN' : 'WE NEED MORE. SKIM THE SEA TO FILL UP' }
    if (!scoop && !wet && !water && !f.landed && low < 24 && ground(f.pos.x, f.pos.z) < -2) {
      sip += dt; if (tick % 3 === 0) spray(f.pos.x, 1, f.pos.z, R(14), 16, R(14), { size: 2, end: 5, life: .7, color: 0xdfeceb, g: 30 })
      if (sip > .8) { sip = 0; water = 1; sfx.ratchet(); sfx.clunk(); buzz(40); say = "YOU'RE FULL. GO, GO!" }
    }
    if (spots.length >= most) return { lost: this.late }
    return { count: spots.length, say }
  },
  stop() { spots = []; return [] },
  get state() { return { spots, water } },
}
