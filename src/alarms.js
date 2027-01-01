// A sonic boom over a city sets off the alarms of the cars below it: lights that blink along the streets, and the nearest ones are heard
import { life, carAt, plate, gone, CARS } from './life.js'
import { cityAt, CITY } from './height.js'
import { spark } from './fx.js'
import { detail } from './world.js'
import * as sfx from './audio.js'

const MOST = 40, BEAT = .5, AMBER = 0xffb03a
export const alarms = new Map() // plate -> { i, city, from, until, beat }
export function setOff(p, r) { // p: under the bang
  const c = cityAt(p.x, p.z); if (Math.hypot(p.x - c.x, p.z - c.z) > CITY.r + r) return false
  for (let i = 0; i < CARS && alarms.size < MOST; i++) { const k = plate(i, c), q = carAt(i, c); if (alarms.has(k) || q.s < .5 || gone(k) || Math.hypot(q.x - p.x, q.z - p.z) > r) continue; const from = life.t + .25 + Math.random() * .8; alarms.set(k, { i, city: c, from, until: from + 12 + Math.random() * 9, beat: -1 }) } // one after the other, as the bang gets there
  return true
}
export function stepAlarms(p) { // p: whoever listens
  if (!alarms.size) return
  const near = []
  for (const [k, e] of alarms) {
    if (life.t > e.until || life.t < e.from - 3 || gone(k)) { alarms.delete(k); continue }
    const n = Math.floor((life.t - e.from) / BEAT); if (n < 0 || n === e.beat) continue
    e.beat = n; const c = carAt(e.i, e.city), d = Math.hypot(c.x - p.x, e.city.h - p.y, c.z - p.z); near.push([d, c.x, e.city.h + 1, c.z, n, e.i]); if (detail.saver && e.i % 2) continue
    const sin = Math.sin(c.a), cos = Math.cos(c.a); for (const [s, l] of [[-1, 3.3], [1, 3.3], [-1, -3.3], [1, -3.3]]) spark(c.x + cos * s * 1.3 + sin * l, e.city.h + 1.4, c.z + sin * s * 1.3 - cos * l, 0, 0, 0, { size: 2.4, life: BEAT * .65, color: AMBER, spin: 0 })
  }
  for (const [d, x, y, z, n, i] of near.sort((a, b) => a[0] - b[0]).slice(0, 2)) if (d < 1100) sfx.beep((n % 2 ? 690 : 880) + i % 5 * 47, .2, .05 * (1 - d / 1100), { x, y, z })
}
