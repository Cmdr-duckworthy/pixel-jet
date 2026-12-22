import * as THREE from 'three'
import { jetModel } from './jet.js'
import { tankModel, TANKS } from './armor.js'
import { Tank, wrap } from './tank.js'
import { surface, ground, solid, blockAt, chunks, BH } from './world.js'
import { foes, foeShoot, foeShell, explode, trail, dust, say } from './fx.js'
import * as sfx from './audio.js'

// Enemy jets and tanks: a few at a time, only while the switch is on.
const V = () => new THREE.Vector3(), UP = V().set(0, 1, 0), O = V()
const goal = V(), rel = V(), side = V(), look = new THREE.Matrix4(), q = new THREE.Quaternion()
const pool = Array.from({ length: 3 }, (_, i) => { const { o } = jetModel(i % 2, true); return { o, p: V(), v: V(), d: V(), up: V(), out: V(), hp: 0, foe: true } })
export const war = { on: false, next: 6, room: false } // room: friends only, no computer enemies
export function setRoom(on) { war.room = on; if (on) for (const e of [...pool, ...armour]) remove(e) }
export function setWar(on) { war.on = on; war.next = 6; if (!on) for (const e of [...pool, ...armour]) remove(e) }
const remove = e => { e.hp = 0; e.down = 0; e.o.visible = false; const i = foes.indexOf(e); if (i >= 0) foes.splice(i, 1) }

export function spawn(f, ahead = 1300) {
  const e = pool.find(e => !e.o.visible); if (!e) return
  rel.set(0, 0, -1).applyQuaternion(f.q); const a = Math.atan2(rel.x, -rel.z) + (Math.random() - .5) * 1.4
  e.p.set(f.pos.x + Math.sin(a) * ahead, 0, f.pos.z - Math.cos(a) * ahead)
  e.p.y = Math.max(surface(e.p.x, e.p.z) + 260, f.pos.y + 60 + Math.random() * 80)
  e.d.subVectors(f.pos, e.p).setY(0).normalize(); e.up.copy(UP); e.v.copy(e.d).multiplyScalar(150)
  Object.assign(e, { hp: 10, down: 0, away: 0, cool: 2, burst: 0, t: Math.random() * 9 }); e.o.visible = true; foes.push(e)
  return e
}

// Enemy tanks drive with the same model as the player's, steered by the computer
const armour = [0, 1, 1].map(kind => { const m = tankModel(kind); m.material.color.set(0xc8606c); return { m, o: m.o, t: new Tank(TANKS[kind]), p: V(), v: V(), hp: 0, foe: true, ground: true, full: kind ? 14 : 26 } })
export const terrain = { ground, blocked: (x, y, z) => !!blockAt(x, y, z) }
export function spawnTank(f, near = f.tank ? 420 : 1000) {
  const e = armour.find(e => !e.o.visible); if (!e) return
  rel.set(0, 0, -1).applyQuaternion(f.mount.q)
  for (let i = 0; i < 40; i++) { // somewhere ahead on dry, open, fairly flat ground
    const a = Math.atan2(rel.x, -rel.z) + (Math.random() - .5) * (1.6 + i * .1), d = near * (1 + Math.random() * .7), x = f.pos.x + Math.sin(a) * d, z = f.pos.z - Math.cos(a) * d, y = ground(x, z)
    if (y < 4 || y > 130 || [[14, 0], [-14, 0], [0, 14], [0, -14]].some(([a, b]) => Math.abs(ground(x + a, z + b) - y) > 5 || blockAt(x + a * .5, y + 4, z + b * .5))) continue
    if (i < 25 && !open(goal.set(x, y + 3, z), f.mount.pos)) continue // in plain sight if possible
    e.t.reset(goal.set(x, y, z), a + Math.PI); e.p.copy(e.t.mount.pos); e.m.material.color.set(0xc8606c)
    Object.assign(e, { hp: e.full, down: 0, cool: 3, burst: 0, gap: 0, back: 0, stall: 0, blind: 0, jam: 0, side: Math.random() < .5 ? 1 : -1, sees: false, t0: Math.random() * 20 | 0 }); e.o.visible = true; foes.push(e)
    return e
  }
}
function stepArmour(e, dt, f, alive) {
  const t = e.t
  if (e.hp <= 0) { // burnt-out hulk, left standing for a while
    if (!e.down) { foes.splice(foes.indexOf(e), 1); say('TARGET DOWN'); e.m.material.color.set(0x4a4252); t.aimPitch = -.14; explode(e.p.clone(), 24, false) }
    e.down += dt; t.step({ drive: 0, steer: 0 }, terrain); e.m.pose(t); if (Math.random() < .5) trail(e.p, true); if (e.down > 12) remove(e); return
  }
  rel.subVectors(f.pos, e.p); const dist = rel.length(), flat = Math.hypot(rel.x, rel.z); if (flat > 2600) return remove(e)
  // Close in, then circle; back off and turn when something is in the way
  let want = Math.atan2(rel.x, -rel.z); e.blind = e.sees ? 0 : e.blind + dt
  if (flat < (e.sees ? 330 : e.blind > 4 ? 30 : 90)) want += e.side * (flat < 200 ? 2.2 : 1.35) // no line of sight: come closer
  if (e.t0 % 10 === 0) { // look along a fan of headings and take the clear one nearest to where it wants to go
    e.way = 0
    for (const k of [0, .4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9]) if (clearRoad(t, want + k * e.side)) { e.way = k * e.side; break }
  }
  want += e.way ?? 0
  const turn = wrap(want - t.yaw); let drive = Math.abs(turn) > 1.2 ? .25 : .8, steer = THREE.MathUtils.clamp(turn * 2, -1, 1)
  e.stall = t.stuck || t.speed < 2 && drive > .5 ? e.stall + dt : 0
  if (e.stall > .5) { e.back = 1.5; e.stall = 0; e.side = -e.side }
  if (e.back > 0) { e.back -= dt; drive = -1; steer = e.side }
  else if (e.sees && flat < 420 && e.cool < .6) drive *= .15 // hold the clear line until the shot is away
  e.jam = t.speed < 2 && Math.abs(drive) > .5 ? e.jam + dt : Math.max(0, e.jam - dt * 2); if (e.jam > 12 && flat > 200) return remove(e) // wedged somewhere out of the fight: let a new one come
  // Aim ahead of the target; needs a clear line before it fires
  const speed = f.tank ? 430 : 620; goal.copy(f.pos).addScaledVector(f.vel, dist / speed); if (f.tank) goal.y += 2
  rel.subVectors(goal, t.mount.pos); t.aimYaw = Math.atan2(rel.x, -rel.z); t.aimPitch = THREE.MathUtils.clamp(Math.atan2(rel.y, Math.hypot(rel.x, rel.z)), -.2, 1.2)
  t.step({ drive, steer }, terrain); dust(t); e.m.pose(t); e.p.copy(t.mount.pos); e.v.copy(t.vel)
  if (++e.t0 % 20 === 0) e.sees = open(e.p, f.mount.pos)
  const on = Math.abs(wrap(t.aimYaw - t.tYaw)) < .05 && Math.abs(t.aimPitch - t.gPitch) < .05
  e.cool -= dt
  if (alive && on && e.sees && e.cool <= 0 && dist < 700) {
    if (f.tank) { e.cool = 3 + Math.random() * 1.4; e.m.fire(); foeShell(e, goal.add(side.set(Math.random() - .5, Math.random() * .3, Math.random() - .5).multiplyScalar(dist * .045))) }
    else { e.cool = 2.8; e.burst = 6 }
  }
  if (e.burst > 0 && (e.gap -= dt) <= 0) { e.gap = .11; e.burst--; foeShoot({ p: e.p, d: side.set(0, 0, -1).applyQuaternion(t.mount.q) }) }
}
const clearRoad = (t, a) => { for (let d = 8; d <= 48; d += 8) for (const b of [-3, 3]) { const x = t.pos.x + Math.sin(a) * d + Math.cos(a) * b, z = t.pos.z - Math.cos(a) * d + Math.sin(a) * b, y = ground(x, z); if (y < 2 || blockAt(x, y + 3, z)) return false } return true }
const open = (a, b) => { const n = Math.ceil(a.distanceTo(b) / 12); for (let i = 1; i < n; i++) { side.lerpVectors(a, b, i / n); side.y += 1.5; if (solid(side.x, side.y, side.z)) return false } return true }

export function stepFoes(dt, f, alive) {
  if (war.on && !war.room && alive && !foes.length && !pool.some(e => e.o.visible) && !armour.some(e => e.o.visible && !e.down) && (war.next -= dt) <= 0) {
    war.next = 22 + Math.random() * 22
    const n = Math.random() < .4 ? 2 : 1; let tanks = 0
    for (let i = 0; i < n; i++) if (Math.random() < .5 && spawnTank(f)) tanks++; else spawn(f, 1300 + i * 160)
    say(tanks === 2 ? 'TWO ENEMY TANKS' : tanks && n > 1 ? 'ENEMY JET AND TANK' : tanks ? 'ENEMY TANK' : n > 1 ? 'TWO ENEMY JETS' : 'ENEMY JET'); sfx.alarm()
  }
  for (const e of armour) if (e.o.visible) stepArmour(e, dt, f, alive)
  for (const e of pool) {
    if (!e.o.visible) continue
    e.t += dt
    if (e.hp <= 0) { // shot down: burn, spin and hit the ground
      if (!e.down) { e.down = .01; foes.splice(foes.indexOf(e), 1); say('TARGET DOWN'); explode(e.p.clone(), 26, false) }
      e.down += dt; e.v.y -= 34 * dt; e.p.addScaledVector(e.v, dt); e.o.rotateZ(7 * dt); e.o.rotateX(-.5 * dt); e.o.position.copy(e.p); trail(e.p, true)
      if (e.p.y < surface(e.p.x, e.p.z) || solid(e.p.x, e.p.y, e.p.z) || e.down > 9) { explode(e.p.clone(), 38); remove(e) }
      continue
    }
    rel.subVectors(f.pos, e.p); const dist = rel.length()
    if (dist > 3400) { remove(e); continue }
    if (e.away > 0) { e.away -= dt; goal.copy(e.out) }
    else {
      goal.copy(rel).addScaledVector(f.vel, dist / 620)
      if (dist < 150 || !alive) { e.away = 2 + Math.random() * 1.5; e.out.set(Math.random() - .5, .25 + Math.random() * .3, Math.random() - .5).addScaledVector(e.d, .3).addScaledVector(f.vel, .004) }
    }
    goal.normalize()
    if (e.chased > 0) { e.chased -= dt; side.crossVectors(e.d, UP).normalize(); goal.copy(e.d).addScaledVector(side, Math.sin(e.t * 1.7) * 1.5).normalize() } // weave when a missile is on it
    const look1 = Math.max(surface(e.p.x + e.d.x * 260, e.p.z + e.d.z * 260), surface(e.p.x + e.d.x * 90, e.p.z + e.d.z * 90))
    if (e.p.y < look1 + 80 || solid(e.p.x + e.d.x * 150, e.p.y + e.d.y * 150 - 12, e.p.z + e.d.z * 150)) { goal.y = Math.max(goal.y, 0) + 1.1; goal.normalize() }
    const angle = e.d.angleTo(goal)
    side.copy(goal).addScaledVector(e.d, -goal.dot(e.d)) // direction of the turn, which is where the canopy points
    if (angle > .001) e.d.lerp(goal, Math.min(1, .95 * dt / angle)).normalize()
    e.up.lerp(rel.copy(UP).multiplyScalar(.5).addScaledVector(side, 1.6), 3 * dt).normalize()
    e.v.copy(e.d).multiplyScalar(!e.away && dist > 500 ? 290 : 150); e.p.addScaledVector(e.v, dt)
    e.o.position.copy(e.p); e.o.quaternion.slerp(q.setFromRotationMatrix(look.lookAt(O, e.d, e.up)), .2)
    if (solid(e.p.x, e.p.y, e.p.z)) { e.hp = 0; continue }
    e.cool -= dt
    if (alive && !e.away && dist < 620 && angle < .09 && e.cool <= 0) { e.burst = 7; e.cool = 2.6 }
    if (e.burst > 0 && (e.gap = (e.gap ?? 0) - dt) <= 0) { e.gap = .1; e.burst--; foeShoot(e) }
  }
}

// Seeker: enemies first, otherwise the building nearest the nose. Holding it in view for a moment locks it.
export const seeker = { target: null, lock: 0, beep: 0 }
const LOCK = .75
const alive = g => g.foe ? g.hp > 0 : g.b.alive > g.full * .5
const cone = (g, f, nose) => { rel.subVectors(g.p, f.pos); const d = rel.length(); return d > 1700 || d < 60 ? 9 : rel.angleTo(nose) }
const clear = (from, to, b) => { // nothing standing between the jet and the target
  const n = Math.ceil(from.distanceTo(to) / 14)
  for (let i = 3; i < n; i++) {
    side.lerpVectors(from, to, i / n)
    if (side.x > b.x - 8 && side.x < b.x1 + 8 && side.z > b.z - 8 && side.z < b.z1 + 8) return true
    if (solid(side.x, side.y, side.z)) return false
  }
  return true
}
export function stepSeeker(dt, f, nose, on, tick) {
  const s = seeker
  if (!on) { s.target = null; s.lock = 0; return }
  if (s.target && (!alive(s.target) || cone(s.target, f, nose) > (s.target.foe ? .62 : .42))) { s.target = null; s.lock = 0 }
  if (tick % 8 === 0 && !(s.target?.foe)) {
    let best = null, score = .5
    for (const e of foes) { const a = cone(e, f, nose); if (a < score) { score = a; best = e } }
    if (!best && !s.target) {
      score = .24; let hit = null
      for (const c of chunks.values()) for (const b of c.buildings) {
        const full = b.nx * b.nz * b.ny; if (b.alive < full * .5) continue
        goal.set((b.x + b.x1) / 2, b.y + b.ny * BH * .7, (b.z + b.z1) / 2); const a = cone({ p: goal }, f, nose) + goal.distanceTo(f.pos) / 9000
        if (a < score && clear(f.pos, goal, b)) { score = a; hit = { c, b, full, p: goal.clone() } }
      }
      if (hit) best = { ...hit, v: O }
    }
    if (best && best !== s.target) { s.target = best; s.lock = 0; s.beep = 0 }
  }
  if (!s.target) return
  const was = s.lock; s.lock = Math.min(1, s.lock + dt / LOCK)
  s.beep -= dt
  if (s.lock === 1 && was < 1) { sfx.beep(1250, .22, .12); s.beep = .45 }
  else if (s.beep <= 0) { s.beep = s.lock < 1 ? .13 : .45; sfx.beep(s.lock < 1 ? 780 : 1250, .05, s.lock < 1 ? .09 : .04) }
}
