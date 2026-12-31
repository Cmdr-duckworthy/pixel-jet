// What makes something big feel heavy: the ground jumps when it lands, dust is driven out from under it, the sound comes late and low, and whoever is in the way is thrown.
import { detail, surface } from './world.js'
import { spray, chunksPool, jolt, buzz, hurt, player } from './fx.js'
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
