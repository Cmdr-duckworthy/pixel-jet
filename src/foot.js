// On foot. The pilot is a very small, very slow vehicle: steered like a tank is, with the sight as the way you look. Pure walking here; what there is to stand on comes in from main.js.
import * as THREE from 'three'
import { scene } from './render.js'
import { Build, makeMat, primed } from './jet.js'
import { box } from './life.js'
import { Tank, wrap } from './tank.js'
import { DT } from './flight.js'

const { clamp } = THREE.MathUtils, STEP = 1.3
export const FOOT = { foot: true, max: 19, accel: 60, turn: 9, slew: 20, len: .5, wide: .4, high: 2.7, gun: 0, eye: 2.7, blast: 0 }
export class Foot extends Tank {
  air = false; swim = false; stride = 0; hit = 0
  constructor() { super(FOOT) }
  reset(pos, heading) { super.reset(pos, heading); Object.assign(this, { air: false, swim: false, hit: 0 }) }
  // x to the right, y ahead, as seen by the camera. w: g, floor(x, y, z) the highest place to stand that is not more than a step up, free(x, y, z), wet(x, z) the water's top or undefined
  step({ x, y, jump }, w) {
    const { pos: p, vel: v, spec } = this, m = Math.min(1, Math.hypot(x, y)), a = this.aimYaw + Math.atan2(x, y), go = m > .08 ? m * (.4 + .6 * m) * spec.max * (this.swim ? .45 : 1) : 0, k = this.air ? .04 : .22
    v.x += (Math.sin(a) * go - v.x) * k; v.z += (-Math.cos(a) * go - v.z) * k; if (go) this.yaw = wrap(this.yaw + clamp(wrap(a - this.yaw), -spec.turn * DT, spec.turn * DT))
    const X = p.x + v.x * DT, Z = p.z + v.z * DT // each way by itself, so a wall is something to slide along
    if (w.free(X + Math.sign(v.x) * .7, p.y, p.z)) p.x = X; else v.x = 0
    if (w.free(p.x, p.y, Z + Math.sign(v.z) * .7)) p.z = Z; else v.z = 0
    const sea = w.wet(p.x, p.z), floor = Math.max(w.floor(p.x, p.y, p.z), sea === undefined ? -1e6 : sea - 1.9); this.hit = 0
    if (jump && !this.air) { v.y = Math.min(13, 8 + w.g * .28); this.air = true; this.fresh = false } else if (!this.air && p.y - floor > STEP) this.air = true
    if (this.air) { v.y -= w.g * DT; p.y += v.y * DT; if (p.y <= floor && v.y <= 0) { this.hit = -v.y; this.air = false } else if (v.y > 0 && !w.free(p.x, p.y + .5, p.z)) v.y = 0 }
    if (!this.air) { p.y = floor; v.y = 0 }
    this.swim = !this.air && sea !== undefined && p.y < sea - 1; this.speed = Math.hypot(v.x, v.z); this.v = this.speed; this.throttle = 0; this.stride += this.speed * DT * .62; if (this.speed < .4) this.stride *= .8
    this.q.setFromAxisAngle(UP, -this.yaw); this.tYaw = this.aimYaw; this.gPitch = this.aimPitch; this.point()
  }
}
const UP = new THREE.Vector3(0, 1, 0)

// Flight suit and helmet, or the white one where there is nothing to breathe
export function figure(m, { top = 0xa8a060, low = 0x7d7a48, hat = 0xe9e4ea, skin = 0xe0a987, pack = 0x5f5c3a, stripe = 0xd9542f, visor = 0x303048, bulk = 1 } = {}) {
  const o = new THREE.Group(), b = new Build(), limb = (w, h, d, c, e = c) => { const l = new Build(); box(l, 0, -h, 0, w, h, d, c, low); box(l, 0, -h - .22, -.08, w * 1.1, .3, d * 1.35, e); return l.mesh(m) }
  box(b, 0, 1.2, 0, 1.05 * bulk, 1.15, .62 * bulk, top, low); box(b, 0, 1.2, 0, 1.1 * bulk, .16, .68 * bulk, 0x3b3950); box(b, 0, 1.45, .42 * bulk, .72, .8, .32 * bulk, pack); box(b, -.28, 1.95, -.33 * bulk, .28, .2, .06, stripe)
  box(b, 0, 2.38, 0, .62, .6, .6, skin); box(b, 0, 2.66, .03, .78 * bulk, .46, .8 * bulk, hat); if (visor) box(b, 0, 2.52, -.34, .6, .24, .12, visor)
  o.add(b.mesh(m)); const arms = [-1, 1].map(s => { const a = limb(.3 * bulk, .82, .36 * bulk, top, skin); a.position.set(s * (.52 * bulk + .17), 2.28, 0); o.add(a); return a }), legs = [-1, 1].map(s => { const l = limb(.42 * bulk, 1, .48 * bulk, low, 0x3b3950); l.position.set(s * .28, 1.24, 0); o.add(l); return l })
  return { o, arms, legs }
}
// How the arms and legs go. wave: 0 to 1
export function gait({ arms, legs }, stride, v, air, swim, t, wave = 0) {
  const s = Math.sin(stride) * Math.min(1, v / 7), k = air ? .7 : 1
  legs.forEach((l, i) => { l.rotation.x = swim ? Math.sin(t * 5 + i * Math.PI) * .5 : air ? (i ? .5 : -.35) : (i ? s : -s) * .85 })
  arms.forEach((a, i) => { a.rotation.set(swim ? 1.5 + Math.sin(t * 2.5 + i * Math.PI) * .9 : air ? .5 : (i ? -s : s) * .8, 0, (i ? 1 : -1) * (.06 + (air ? .7 : 0))); if (i && wave) a.rotation.set(0, 0, 2.6 + Math.sin(t * 9) * .4) })
}
export function footModel(m = makeMat(0xffffff)) {
  const o = new THREE.Group(), kits = [figure(m), figure(m, { top: 0xf3f1ee, low: 0xc9ccd6, hat: 0xf3f1ee, skin: 0xf3f1ee, pack: 0xc9ccd6, visor: 0xe8b050, bulk: 1.25 })]; o.add(kits[0].o, kits[1].o); o.visible = false; o.renderOrder = 2; scene.add(o); let was = null, stride = 0
  return primed({ o, stand: 0, park() {}, fire() {}, material: m, pose(f, input, no, t) { // friends only send where they are and how fast
    const out = f.pos.y > 20000, k = kits[+out]; kits[1].o.visible = out; kits[0].o.visible = !out; o.position.copy(f.pos); o.quaternion.copy(f.q)
    const air = f.air ?? Math.abs(f.vel.y) > 2, v = Math.hypot(f.vel.x, f.vel.z); stride = f.stride ?? stride + v * DT * .62; gait(k, stride, v, air, f.swim, t, f.wave > 0 ? 1 : 0); was = f.pos
  } }, [0xa8a060, 0x7d7a48], [0xd9542f])
}

// Prints in the dust of a moon or a planet. They stay until you go to another one: there is no wind
const N = 500, prints = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .1, .85), new THREE.MeshBasicMaterial({ color: 0x2c2940, transparent: true, opacity: .4 }), N), at = new THREE.Object3D(); prints.count = 0; prints.frustumCulled = false; prints.renderOrder = 1; scene.add(prints)
let made = 0, side = 1, place = null
export function print(f, where) { // where: which ground this is
  if (where !== place) { place = where; made = 0; prints.count = 0 } side = -side
  at.position.set(Math.cos(f.yaw) * .3 * side, .04, Math.sin(f.yaw) * .3 * side).add(f.pos); at.rotation.y = -f.yaw; at.updateMatrix(); prints.setMatrixAt(made++ % N, at.matrix); prints.count = Math.min(made, N); prints.instanceMatrix.needsUpdate = true
}
export const showPrints = where => { prints.visible = place !== null && where === place }

// Places with an inside, by the key of the thing in life.js. w, d: half its size, door: half the opening in front (+z), a: how it is turned, up: its floor. open: no side walls
export const ROOMS = { porch: { w: 10, d: 4.8, door: 10, a: -Math.PI / 2, up: .8, open: true }, shed: { w: 15.4, d: 15, door: 15, a: -Math.PI / 2, up: .4 } }
export function inside(h, x, z) { // 'wall', 'room', or null for outside
  const r = ROOMS[h.k], dx = x - h.x, dz = z - h.z, s = Math.sin(r.a), c = Math.cos(r.a), X = Math.abs(dx * c - dz * s), Z = dx * s + dz * c, out = Math.abs(Z)
  if (X > r.w + .6 || out > r.d + .6) return null
  if (X < r.w - .6 && out < r.d - .6 || r.open && Z > .6 - r.d || Z > 0 && X < r.door - .6) return 'room'
  return 'wall'
}
