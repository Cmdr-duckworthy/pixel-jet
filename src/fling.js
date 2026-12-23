// Cars caught in a rocket's blast: thrown up and head over heels, one bounce, and only then do they blow up. Only for show; what was hit is settled in life.js.
import * as THREE from 'three'
import { life, many } from './life.js'
import { surface, blockAt } from './world.js'
import * as sfx from './audio.js'

const MAX = 24, G = 30, UP = 36, OUT = 20, HIGH = 1.6, copies = new Map(), up = new THREE.Vector3(0, 1, 0), one = new THREE.Vector3(1, 1, 1), white = new THREE.Color(1, 1, 1)
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), at = new THREE.Vector3() // HIGH: from the road to the middle of a car
export const flung = []
// d: what strikeLife returned: where, body (the mesh it is drawn with), a (heading), tint. p, r: the blast. done: called where it ends up. False if too many are in the air
export function fling(d, p, r, done) {
  if (flung.length >= MAX) return false
  if (!copies.has(d.body)) copies.set(d.body, many({ mesh: () => d.body }, MAX))
  let x = d.x - p.x, z = d.z - p.z; const far = Math.hypot(x, z), a = far > 1 ? Math.atan2(z, x) : Math.random() * 6.28, k = (1 - .35 * Math.min(1, far / r)) * Math.min(1, r / 45) * (d.r > 8 ? .75 : 1) // closer goes higher, trucks are heavier
  x = Math.cos(a); z = Math.sin(a)
  flung.push({ d, done, bounced: false, p: new THREE.Vector3(d.x, d.y + HIGH - 1, d.z), v: new THREE.Vector3(x * OUT * k, UP * k * (.85 + Math.random() * .15), z * OUT * k), q: new THREE.Quaternion().setFromAxisAngle(up, -d.a), axis: new THREE.Vector3(z, Math.random() - .5, -x).normalize(), w: 3.5 + Math.random() * 3 })
  return true
}
export function stepFling(dt, smoke) {
  for (const o of copies.values()) o.count = 0
  for (let i = flung.length; i--;) {
    const e = flung[i], { p, v } = e; v.y -= G * dt; p.addScaledVector(v, dt); e.q.premultiply(q.setFromAxisAngle(e.axis, e.w * dt))
    const y = Math.max(surface(p.x, p.z), life.roads.deck(p.x, p.z, p.y) ?? 0), low = p.y < y + HIGH && v.y < 0
    if (low && (e.bounced || y <= 0) || blockAt(p.x, p.y, p.z)) { flung.splice(i, 1); e.done({ ...e.d, x: p.x, y: p.y, z: p.z }, y <= 0); continue }
    if (low) { e.bounced = true; p.y = y + HIGH; v.y *= -.4; v.x *= .7; v.z *= .7; e.w *= .7; sfx.impact(p) }
    if (Math.random() < .3) smoke(p.x, p.y, p.z, 2.6, 1.1, 0x5a5070, 2)
    const o = copies.get(e.d.body); at.set(0, -HIGH, 0).applyQuaternion(e.q).add(p); m.compose(at, e.q, one).toArray(o.instanceMatrix.array, o.count * 16); (e.d.tint ?? white).toArray(o.instanceColor.array, o.count++ * 3)
  }
  for (const o of copies.values()) if (o.visible = o.count > 0) o.instanceMatrix.needsUpdate = o.instanceColor.needsUpdate = true
}
