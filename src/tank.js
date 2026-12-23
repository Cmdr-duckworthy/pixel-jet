import { Vector3, Quaternion, Euler, Matrix4 } from 'three'
import { DT } from './flight.js'
// Pure tank model: the ground comes in as functions, so test.js can run it in Node.
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
const e = new Euler(0, 0, 0, 'YXZ'), n = new Vector3(), fw = new Vector3(), O = new Vector3(), m = new Matrix4(), q = new Quaternion()

export class Tank {
  tank = true; pos = new Vector3(); vel = new Vector3(); q = new Quaternion()
  mount = { pos: new Vector3(), q: new Quaternion(), vel: this.vel } // where the gun is and which way it points
  g = 1; aoa = 0; bank = 0; barrel = 0; stalled = false
  constructor(spec) { this.spec = spec; this.mount.rails = Array(6).fill(new Vector3(0, 0, -spec.gun)); this.mount.spec = spec; this.reset(new Vector3(), 0) }
  reset(pos, heading) {
    this.pos.copy(pos); this.vel.set(0, 0, 0)
    Object.assign(this, { yaw: heading, aimYaw: heading, aimPitch: 0, tYaw: heading, gPitch: 0, v: 0, turn: 0, throttle: 0, speed: 0, slew: 0, tilt: 0, left: 0, right: 0, fresh: true, stuck: false })
    this.q.setFromAxisAngle(n.set(0, 1, 0), -heading); this.point()
  }
  // drive +1 = forward, steer +1 = right. w: ground(x, z), blocked(x, y, z), ram(x, y, z) -> true when it gives way
  step({ drive, steer }, w) {
    const { max, accel, turn, len, wide } = this.spec, s = Math.sin(this.yaw), c = Math.cos(this.yaw)
    const at = (a, b) => w.ground(this.pos.x + s * a + c * b, this.pos.z - c * a + s * b) // a ahead, b to the right
    const hf = at(len, 0), hb = at(-len, 0), hr = at(0, wide), hl = at(0, -wide), grade = (hf - hb) / (2 * len)
    const want = drive * max * (drive < 0 ? .5 : 1) * clamp(1.15 - grade * Math.sign(drive) * 1.6, 0, 1.25)
    this.v += clamp(want - this.v, -accel * 1.8 * DT, accel * DT * (Math.abs(want) < Math.abs(this.v) ? 1.8 : 1))
    this.turn += (steer * turn * (1 - .35 * Math.abs(this.v) / max) - this.turn) * .12; this.yaw = wrap(this.yaw + this.turn * DT)
    // A move is refused only where a corner enters something it is not already in, so nothing can trap the tank
    const dx = s * this.v * DT, dz = -c * this.v * DT; this.stuck = false
    if (dx || dz) {
      const end = Math.sign(this.v) * len
      for (const b of [-wide, 0, wide]) {
        const x = this.pos.x + s * end + c * b, z = this.pos.z - c * end + s * b, X = x + dx, Z = z + dz, g = w.ground(X, Z)
        if (g < 1.5 && g < w.ground(x, z)) this.stuck = true // no swimming
        else if (w.blocked(X, g + 3, Z) && !w.blocked(x, w.ground(x, z) + 3, z)) { if (w.ram?.(X, g + 3, Z)) this.v *= .55; else this.stuck = true }
      }
      if (this.stuck) this.v = 0; else { this.pos.x += dx; this.pos.z += dz }
    }
    const y = Math.max((hf + hb + hl + hr) / 4, at(0, 0) - .4)
    this.pos.y = this.fresh ? y : Math.max(y - .3, this.pos.y > y ? Math.max(y, this.pos.y - 26 * DT) : this.pos.y + (y - this.pos.y) * .35)
    n.set(-(hf - hb) / (2 * len) * s - (hr - hl) / (2 * wide) * c, 1, (hf - hb) / (2 * len) * c - (hr - hl) / (2 * wide) * s).normalize()
    fw.set(s, 0, -c).addScaledVector(n, -(s * n.x - c * n.z)).normalize()
    this.q.slerp(q.setFromRotationMatrix(m.lookAt(O, fw, n)), this.fresh ? 1 : .2); this.fresh = false
    this.vel.copy(fw).multiplyScalar(this.v); this.speed = Math.abs(this.v); this.throttle += (Math.max(Math.abs(drive), Math.abs(steer) * .6) - this.throttle) * .06
    this.left += (this.v + this.turn * wide) * DT; this.right += (this.v - this.turn * wide) * DT
    if (this.follow) { // the player's sight follows the lie of the land, so level always means along the slope
      const a = Math.sin(this.aimYaw) * 14, b = Math.cos(this.aimYaw) * 14, up = (w.ground(this.pos.x + a, this.pos.z - b) - w.ground(this.pos.x - a, this.pos.z + b)) / 28
      this.tilt += (Math.atan(clamp(up, -.8, .8)) * .8 - this.tilt) * .06
    }
    this.swing()
  }
  swing() { // the turret goes after the sight
    const { slew } = this.spec, was = this.tYaw, lim = slew * DT
    this.tYaw = wrap(this.tYaw + clamp(wrap(this.aimYaw - this.tYaw), -lim, lim)); this.gPitch += clamp(this.aimPitch - this.gPitch, -lim * .8, lim * .8)
    this.slew += (Math.min(1, Math.abs(wrap(this.tYaw - was)) / lim) - this.slew) * .15
    this.point()
  }
  point() {
    this.mount.q.setFromEuler(e.set(this.gPitch + this.tilt, -this.tYaw, 0))
    this.mount.pos.set(0, this.spec.high, 0).applyQuaternion(this.q).add(this.pos)
  }
}

// A battleship: aimed like a tank, but it needs way on to turn and its hull must stay in deep water. w: sea(x, z) -> false where there is none
export function offHull(p, f) { // how far a point is from a ship: the long hull, and the tower in the middle of it
  n.subVectors(p, f.pos).applyQuaternion(q.copy(f.q).invert()); const z = Math.abs(n.z), { wide, len, high } = f.spec
  return Math.hypot(Math.max(0, Math.abs(n.x) - wide), Math.max(0, n.y - (z < len * .3 ? high : 14), -4 - n.y), Math.max(0, z - len))
}
export class Ship extends Tank {
  t = 0; down = 0
  constructor(spec) { super(spec); this.mount.muzzles = () => this.muzzles(); this.mount.rails = [-1, 1].flatMap(s => [0, 6, 12].map(z => new Vector3(s * 4, -10, z))) }
  reset(pos, heading) { super.reset(pos, heading); this.down = 0 }
  step({ drive, steer }, w) {
    const { max, accel, turn, len, wide } = this.spec, v = Math.abs(this.v)
    this.v += clamp(drive * max * (drive < 0 ? .4 : 1) - this.v, -accel * 1.3 * DT, accel * DT)
    this.turn += (steer * turn * clamp(v / 16, .3, 1) - this.turn) * .03
    const yaw = wrap(this.yaw + this.turn * DT), x = this.pos.x + Math.sin(yaw) * this.v * DT, z = this.pos.z - Math.cos(yaw) * this.v * DT
    // Refused only where a part of the hull would leave the water it is in, so nothing can trap the ship
    const dry = (a, b, yaw, x, z) => { const s = Math.sin(yaw), c = Math.cos(yaw); return !w.sea(x + s * a + c * b, z - c * a + s * b) }
    const hits = (yaw, x, z) => [-1, -.5, 0, .5, 1].some(k => [-1, 1].some(s => { const a = k * len, b = s * wide * (Math.abs(k) === 1 ? .4 : 1); return dry(a, b, yaw, x, z) && !dry(a, b, this.yaw, this.pos.x, this.pos.z) }))
    this.stuck = false; const go = (yaw, x, z) => { this.yaw = yaw; this.pos.x = x; this.pos.z = z }
    if (!hits(yaw, x, z)) go(yaw, x, z); else if (!hits(this.yaw, x, z)) { this.turn = 0; go(this.yaw, x, z) } else { this.stuck = true; this.v = 0; if (!hits(yaw, this.pos.x, this.pos.z)) this.yaw = yaw; else this.turn = 0 }
    this.t += DT; this.float(this.turn * this.v / max * .35)
    this.vel.set(Math.sin(this.yaw) * this.v, 0, -Math.cos(this.yaw) * this.v); this.speed = Math.abs(this.v); this.throttle += (Math.abs(drive) - this.throttle) * .03
    this.swing()
  }
  float(heel) { this.pos.y = Math.sin(this.t * .7) * .3 - .2 - this.down ** 2 * .9; this.q.setFromEuler(e.set(Math.sin(this.t * .55) * .006 + this.down * .05, -this.yaw, heel + this.down * .07)) } // heels outwards in a turn
  founder(dt) { this.down += dt; this.float(0) }
  muzzles() { // the main turrets that can turn far enough: three to the side, two ahead, one astern
    const a = wrap(this.tYaw - this.yaw)
    return this.spec.turrets.filter(([, , faces, blind]) => Math.abs(wrap(a - faces)) < blind).map(([y, z]) => new Vector3(0, y, z).applyQuaternion(this.q).add(this.pos))
  }
  off(p) { return offHull(p, this) }
}
