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
    const { max, accel, turn, slew, len, wide } = this.spec, s = Math.sin(this.yaw), c = Math.cos(this.yaw)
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
    const was = this.tYaw, lim = slew * DT
    this.tYaw = wrap(this.tYaw + clamp(wrap(this.aimYaw - this.tYaw), -lim, lim)); this.gPitch += clamp(this.aimPitch - this.gPitch, -lim * .8, lim * .8)
    this.slew += (Math.min(1, Math.abs(wrap(this.tYaw - was)) / lim) - this.slew) * .15
    this.point()
  }
  point() {
    this.mount.q.setFromEuler(e.set(this.gPitch + this.tilt, -this.tYaw, 0))
    this.mount.pos.set(0, this.spec.high, 0).applyQuaternion(this.q).add(this.pos)
  }
}
