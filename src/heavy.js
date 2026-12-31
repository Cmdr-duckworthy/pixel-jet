// What makes something big feel heavy: the ground jumps when it lands, dust is driven out from under it, the sound comes late and low, and whoever is in the way is thrown.
import * as THREE from 'three'
import { Build } from './jet.js'
import { box, many } from './life.js'
import { detail, surface } from './world.js'
import { AMMO, sel, foes, foeShoot, bang, puff, fire, spark, spray, chunksPool, jolt, buzz, hurt, player } from './fx.js'
import * as sfx from './audio.js'

const R = a => (Math.random() - .5) * 2 * a
export const few = n => Math.ceil(n * (detail.saver ? .4 : 1))
// k: how heavy, 1 is a railway wagon. me: where the player is. dust: its colour
export function thud(p, k, me, dust = 0xcfada1) {
  const y = Math.max(0, surface(p.x, p.z)), d = Math.hypot(p.x - me.x, p.y - me.y, p.z - me.z), near = k / (1 + d / 190), n = few(10 + k * 6), wide = 26 + k * 16
  sfx.quake(p, Math.min(1.6, .5 + k * .35)); if (near > .12) { jolt(Math.min(1.7, near * 1.1)); if (near > .35) buzz(50 + k * 20, Math.min(1, near)) }
  for (let i = 0; i < n; i++) { const a = i / n * 6.283; spray(p.x + Math.cos(a) * 5, y + 2, p.z + Math.sin(a) * 5, Math.cos(a) * wide * 1.7, 4 + Math.random() * 5, Math.sin(a) * wide * 1.7, { size: 2 + k, end: 6 + k * 3, life: 1.5 + k * .3, color: dust, drag: 1.9, spin: 0 }) }
  for (let i = 0; i < few(4 + k * 3); i++) chunksPool.add(p.x + R(6), y + 2, p.z + R(6), R(wide), 14 + Math.random() * wide * .8, R(wide), { size: 1 + Math.random() * (1 + k * .7), life: 5, color: i % 2 ? 0x4a3230 : 0x6f4c38, g: 40 })
}
let sore = 0
export const heal = dt => { sore -= dt }
export function ram(f, from, n, x, z, up = 0) { // hit by something that does not stop for a car. x, z: which way it throws it
  if (sore > 0 || player.hp <= 0) return false
  sore = .7; hurt(n, f, from); sfx.boom(f.pos, 26); jolt(1.3); buzz(160, 1)
  if (f.landed) { f.pos.x += x * .12; f.pos.z += z * .12; f.v *= .55 } else { f.vel.x += x; f.vel.z += z; f.vel.y += up }
  return true
}
// What more than one boss needs
export const armed = (name, goal) => AMMO[sel]?.name === name ? goal : 'SWAP TO ' + name // the step that is on, or first the weapon it takes
export const once = make => { let o; return () => o ??= make() }, glowing = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })
export const list = (e, on) => { const i = foes.indexOf(e); if (on && i < 0) foes.push(e); else if (!on && i >= 0) foes.splice(i, 1) } // whether it can be hit
export const target = (name, full, size, more) => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), hp: full, full, size, side: 1, z: 1, foe: true, boss: true, ground: true, name, o: { quaternion: new THREE.Quaternion(), visible: true }, ...more })
const a = new THREE.Vector3(), M = new THREE.Matrix4(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), S = new THREE.Vector3()
// Heavy things thrown in a high arc at where the player is going to be. size 0: only fire, else a lump of wall that turns as it flies
const lobs = Array.from({ length: 14 }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), q: new THREE.Quaternion(), turn: new THREE.Quaternion(), size: 0, hit: 0 })), lumps = once(() => many(box(box(box(new Build(), 0, -.5, 0, 1, 1, 1, 0x8b8396, 0x5a5070), 0, -.2, 0, 1.03, .14, 1.03, 0xffc870), 0, .2, 0, 1.03, .14, 1.03, 0x35324a), lobs.length))
export function lob(p, f, { size = 0, hit = 30, slow = 0, wide = 22 } = {}) {
  const c = lobs.find(c => !c.on); if (!c) return; const dx = f.pos.x - p.x, dz = f.pos.z - p.z, T = 1.9 + slow + Math.hypot(dx, dz) / 900
  c.on = true; c.size = size; c.hit = hit; c.p.copy(p); c.turn.setFromEuler(new THREE.Euler(R(.03), R(.03), R(.03))); c.v.set((dx + f.vel.x * T * .9 + R(wide)) / T, 20 * T + (f.pos.y - p.y) / T, (dz + f.vel.z * T * .9 + R(wide)) / T); sfx.cannon(c.p)
}
export function stepLobs(dt, tick, f, alive, dust) {
  for (const c of lobs) {
    if (!c.on) continue; c.v.y -= 40 * dt; c.p.addScaledVector(c.v, dt); c.q.premultiply(c.turn); const near = 9 + c.size * .5
    if (!c.size) spark(c.p.x, c.p.y, c.p.z, 0, 0, 0, { size: 6, life: .12, color: 0xffd070, spin: 6 }); if (tick % 2) { if (!c.size) fire(c.p.x, c.p.y, c.p.z, 2, 6, .5); puff(c.p.x, c.p.y, c.p.z, 5 + c.size * .3, 1.4, c.size ? 0x8b8396 : 0x3a3042, 2) }
    if (c.p.y > surface(c.p.x, c.p.z) + 1 && !(alive && c.p.distanceTo(f.pos) < near)) continue
    c.on = false; bang(c.p.clone(), 24 + c.size * .5, false); thud(c.p, 1 + c.size / 14, f.pos, dust); const d = c.p.distanceTo(f.pos), far = 30 + c.size * .6; if (alive && d < far) hurt(c.hit * (1 - d / far * .9), f, c.p.clone())
  }
}
export const clearLobs = () => { for (const c of lobs) c.on = false; lumps().visible = false }
export function drawLobs() { const o = lumps(); o.visible = true; lobs.forEach((c, i) => o.setMatrixAt(i, c.on && c.size ? M.compose(c.p, c.q, S.setScalar(c.size)) : HIDE)); o.instanceMatrix.needsUpdate = true }
// Guns that take turns, five shots at a time. from: where they stand. What drives is hard to hit, what flies is a little easier. g: { cool, shots }
export function guns(g, dt, f, from, rest = 3, reach = 1) {
  if ((g.cool -= dt) > 0) return; const high = !f.landed && f.pos.y - surface(f.pos.x, f.pos.z) > 45, near = from.filter(p => p.distanceTo(f.pos) < (high ? 900 : 560) * reach).sort((x, y) => x.distanceToSquared(f.pos) - y.distanceToSquared(f.pos)).slice(0, 2)
  if (!near.length) { g.cool = .4; return } const p = near[g.shots % near.length]; g.cool = ++g.shots % 5 ? .12 : rest; const miss = high ? .055 : .065
  a.copy(f.pos).addScaledVector(f.vel, p.distanceTo(f.pos) / 620).sub(p).normalize(); a.x += R(miss); a.y += R(miss * .5); a.z += R(miss); foeShoot({ p: p.clone(), d: a.normalize().clone() })
}
