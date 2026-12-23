// The police helicopter: slower than any jet, but it hangs around, turns on the spot and looks into every corner.
import * as THREE from 'three'
import { scene } from './render.js'
import { Build, makeMat } from './jet.js'
import { box } from './life.js'
import { surface, solid } from './world.js'

const WHITE = 0xe6e9f2, NAVY = 0x2b3a68, DARK = 0x303048, GLASS = 0x4d7792
export function chopperModel() {
  const material = makeMat(0xffffff), o = new THREE.Group(), blade = new Build(), tail = new Build()
  const body = new Build().loft([[-4.4, .3, .1, -.7], [-3.4, 1.05, .8, -1.1], [-1, 1.4, 1.5, -1.3], [1.6, 1.3, 1.5, -1.1], [3.2, .45, 1.2, .2], [8.4, .22, 1.1, .6]], WHITE, NAVY)
    .loft([[-4.1, .4, .5, 0], [-3.1, 1, 1.15, .1], [-1.5, 1.2, 1.6, .2]], GLASS)
    .slab([[1.1, 7.4], [2.9, 8.2], [2.9, 9.2], [1, 8.9]], 0, .16, NAVY, NAVY, ([x, y, z]) => [y, x, z])
  box(body, 0, 1.4, .2, .5, .9, .7, DARK); box(body, 0, 1.45, .9, 1.5, .6, 2.6, NAVY)
  for (const s of [-1, 1]) { box(body, s * 1.35, -2.1, -.4, .18, .18, 5.6, DARK); for (const z of [-1.8, 1]) box(body, s * 1.2, -2, z, .16, 1.1, .16, DARK) }
  box(blade, 0, 0, 0, 13, .1, .55, DARK); box(blade, 0, 0, 0, .55, .1, 13, DARK); box(tail, 0, -1.2, 0, .1, 2.4, .3, DARK)
  const rotor = blade.mesh(material), fan = tail.mesh(material); rotor.position.y = 2.35; fan.position.set(.35, 1.4, 8.5)
  o.add(rotor, body.mesh(material), fan); o.visible = false; o.renderOrder = 2; scene.add(o) // the rotor comes first: it is what breaks off
  return { o, material, spin(a) { rotor.rotation.y = a; fan.rotation.x = a * 1.7 } }
}

const to = new THREE.Vector3(), e3 = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion(), { clamp } = THREE.MathUtils
export function flyChopper(e, dt, f) { // circles whoever it is after, nose towards them
  const { p, v } = e, a = e.t * .22 * e.turn, away = e.away > 0
  if (away) to.copy(e.out).multiplyScalar(400); else to.set(f.pos.x + Math.sin(a) * 170, 0, f.pos.z + Math.cos(a) * 170).sub(p).setY(0)
  const far = to.length(); to.multiplyScalar(Math.min(95, far * .7) / (far || 1))
  let floor = 0; for (const s of [0, 1, 2.2]) floor = Math.max(floor, surface(p.x + v.x * s, p.z + v.z * s))
  const wall = [.6, 1.3, 2.2].some(s => solid(p.x + v.x * s, p.y - 6, p.z + v.z * s))
  to.y = wall ? 42 : clamp((Math.max(floor + 45, Math.min(f.pos.y + 25, floor + 420)) - p.y) * .8, -22, 32); if (wall) { to.x *= .25; to.z *= .25 }
  if (e.cut > 0 && !wall) to.set(v.x, p.y > floor + 35 ? -16 : 0, v.z) // no power: it sinks on its spinning rotor
  v.lerp(to, Math.min(1, (wall ? 2.6 : 1.1) * dt)); p.addScaledVector(v, dt)
  if (solid(p.x, p.y - 2, p.z)) { p.y += 30 * dt; v.x *= .8; v.z *= .8 }
  const want = away ? Math.atan2(v.x, -v.z) : Math.atan2(f.pos.x - p.x, p.z - f.pos.z), turn = Math.atan2(Math.sin(want - e.yaw), Math.cos(want - e.yaw)); e.yaw += clamp(turn, -1.6 * dt, 1.6 * dt)
  const c = Math.cos(e.yaw), s = Math.sin(e.yaw), ahead = v.x * s - v.z * c, side = v.x * c + v.z * s
  e.o.position.copy(p); e.o.quaternion.slerp(q.setFromEuler(e3.set(-ahead * .0042, -e.yaw, -side * .005)), .12)
  return Math.abs(turn)
}
