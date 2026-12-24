// What the space planes carry: a load for the moon, in the Starling's belly or on the Mule's two arms. The Mule can put its box down anywhere and fetch it again.
// main.js calls stepTow() once per step. company.js says when a load for the moon may go
import * as THREE from 'three'
import { scene } from './render.js'
import { podMesh } from './raise.js'
import { surface } from './world.js'
import { aloft } from './lunar.js'
import { puff, buzz } from './fx.js'
import * as sfx from './audio.js'

const box = podMesh(), NEAR = 55; box.visible = false; scene.add(box)
// held: it is on board. ready: this is where the load goes. drop: what company.js does with it then. p, v: where the box is and goes, once let go
export const tow = { held: false, ready: false, drop: null, p: box.position, v: new THREE.Vector3() }
const at = new THREE.Vector3()
export const stow = f => { tow.held = !!f.spec.tug; tow.ready = false; box.visible = tow.held } // a fresh start: the arms are full
export const canTow = f => !!f.spec.tug && !f.landed && (tow.held || box.visible && tow.p.distanceTo(f.pos) < NEAR)
export function toggleTow(f) {
  tow.held = !tow.held; sfx.clunk(); buzz(30); if (tow.held) sfx.ratchet(); else tow.v.copy(f.vel).multiplyScalar(.9)
}
export const heavy = f => f.spec.tug && tow.held ? .5 : 1 // turns like a truck until it lets go
export function stepTow(dt, f, alive) {
  if (!f.spec.tug) { box.visible = false; return } if (!alive) return
  if (tow.held) { box.visible = true; box.quaternion.copy(f.q); box.scale.setScalar(.42); tow.p.copy(at.set(0, -2.9, -11.4).applyQuaternion(f.q)).add(f.pos); return }
  if (!box.visible) return
  const { p, v } = tow, floor = surface(p.x, p.z, p.y), air = p.y < 60000, moon = aloft(p.y); if (p.distanceTo(f.pos) > 9000) { box.visible = false; return }
  v.y -= (air ? 30 : moon && p.y - floor < 3000 ? 5 : 0) * dt; v.multiplyScalar(1 - (air ? .5 : .35) * dt); p.addScaledVector(v, dt)
  if (p.y < floor) { if (v.y < -8) for (let i = 0; i < 6; i++) puff(p.x, floor + 1, p.z, 5, 1, moon ? 0x8b8396 : 0xc4aa80); p.y = floor; v.set(0, 0, 0) }
}
