import * as THREE from 'three'
import { scene } from './render.js'
import { jet, foeMesh } from './jet.js'
import { surface, solid, chunks, BH } from './world.js'
import { foes, foeShoot, explode, trail, say } from './fx.js'
import * as sfx from './audio.js'

// Enemy jets: a few at a time, only while the switch is on.
const V = () => new THREE.Vector3(), UP = V().set(0, 1, 0), O = V()
const goal = V(), rel = V(), side = V(), look = new THREE.Matrix4(), q = new THREE.Quaternion()
const pool = Array.from({ length: 3 }, () => { const o = foeMesh(); o.visible = false; scene.add(o); return { o, p: V(), v: V(), d: V(), up: V(), out: V(), hp: 0, foe: true } })
export const war = { on: false, next: 6 }
export function setWar(on) { war.on = on; war.next = 6; if (!on) for (const e of pool) remove(e) }
const remove = e => { e.hp = 0; e.down = 0; e.o.visible = false; const i = foes.indexOf(e); if (i >= 0) foes.splice(i, 1) }

export function spawn(f, ahead = 1300) {
  const e = pool.find(e => !e.o.visible); if (!e) return
  const a = Math.atan2(f.vel.x, -f.vel.z) + (Math.random() - .5) * 1.4
  e.p.set(f.pos.x + Math.sin(a) * ahead, 0, f.pos.z - Math.cos(a) * ahead)
  e.p.y = Math.max(surface(e.p.x, e.p.z) + 260, f.pos.y + 60 + Math.random() * 80)
  e.d.subVectors(f.pos, e.p).setY(0).normalize(); e.up.copy(UP); e.v.copy(e.d).multiplyScalar(150)
  Object.assign(e, { hp: 10, down: 0, away: 0, cool: 2, burst: 0, t: Math.random() * 9 }); e.o.visible = true; foes.push(e)
  return e
}

export function stepFoes(dt, f, alive) {
  if (war.on && alive && !foes.length && !pool.some(e => e.o.visible) && (war.next -= dt) <= 0) {
    war.next = 22 + Math.random() * 22
    const n = Math.random() < .4 ? 2 : 1; for (let i = 0; i < n; i++) spawn(f, 1300 + i * 160)
    say(n > 1 ? 'TWO BANDITS' : 'BANDIT'); sfx.alarm()
  }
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
