// What a jet does to the ground when it flies low: spray off the sea, dust or leaves off the land, and trees that bend away from it.
import * as THREE from 'three'
import { gust, ground, detail } from './world.js'
import { cityDist, forest, leaf, CITY } from './height.js'
import { spray } from './fx.js'
import { season } from './season.js'

const v = new THREE.Vector3(), R = a => (Math.random() - .5) * 2 * a
export function under(f) { // what is thrown up here, and in which colours
  const h = ground(f.pos.x, f.pos.z)
  if (h <= 0) return { h: 0, wet: true, c: 0xf3f8f8, d: 0xcfe0e4 }
  if (h < 6) return { h, c: 0xecd3a8, d: 0xcfa590 } // sand
  if (cityDist(f.pos.x, f.pos.z) < CITY.r) return { h, c: 0xdbd2d0, d: 0xb39ca5 }
  if (h > 420) return { h, c: 0xf9f4f3, d: 0xdbd2d0 } // snow
  if (forest(f.pos.x, f.pos.z) > .48) return { h, leaves: true, c: season.snow ? 0xf9f4f3 : 0xd8c0a0, d: season.bits[Math.min(3, leaf(f.pos.x, f.pos.z) * 4 | 0)] }
  if (season.snow) return { h, c: 0xf9f4f3, d: 0xdbd2d0 }
  return { h, c: 0xd8c0a0, d: 0xceb084 }
}
let bend = 0
export function stepWash(dt, me, all) { // me: this player's jet, or null. all: everyone in the air
  for (const f of all) {
    const speed = f.vel.length(), fast = speed / (f.spec?.slow ?? 1); if (fast < 70) continue
    const s = under(f), up = f.pos.y - s.h, k = (1 - up / (s.leaves ? 42 : 30)) * Math.min(1.3, fast / 160); if (k <= .05) continue
    v.copy(f.vel).divideScalar(speed); const x = -v.z, z = v.x
    for (let n = detail.level > 1 ? 2 : 3; n--;) for (const e of [-1, 1]) if (Math.random() < k) { // two walls, thrown out and up behind it
      const back = Math.random() * speed * dt * 2 - 4, w = e * (3 + Math.random() * 3)
      spray(f.pos.x - v.x * back + x * w, s.h + 1, f.pos.z - v.z * back + z * w, x * e * (11 + R(5)) + f.vel.x * .6, (s.wet ? 19 : 9) * k + R(4), z * e * (11 + R(5)) + f.vel.z * .6, { size: .8, end: (s.wet ? 3.4 : 5) * (.6 + k * .5), life: (s.wet ? .9 : 1.5) + Math.random() * .7, color: Math.random() < .5 ? s.c : s.d, g: s.wet ? 26 : 5, drag: 1.1, spin: 0 })
    }
    if (s.leaves && Math.random() < k) spray(f.pos.x + R(14), s.h + 6, f.pos.z + R(14), f.vel.x * .3 + R(12), 12 + R(6), f.vel.z * .3 + R(12), { size: .9, end: .7, life: 2, color: season.bits[Math.random() * 4 | 0], g: 9, drag: .9, spin: 4 })
  }
  // shortcut: only this player's own jet bends the trees; give the shader a second line if friends should too
  const want = me && me.vel.length() > 60 ? 1 : 0; bend += (want - bend) * Math.min(1, dt * 3); gust.value[1].w = bend
  if (me) { const l = me.vel.length() || 1; gust.value[0].set(me.pos.x, me.pos.y, me.pos.z, Math.min(1.4, l / 160)); gust.value[1].set(me.vel.x / l, me.vel.y / l, me.vel.z / l, bend) }
}
