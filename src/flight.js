import { Vector3, Quaternion } from 'three'
// Pure flight model: no rendering, so test.js can run it in Node.
export const DT = 1 / 60, G = 20
const LIFT = 0.0085, A_STALL = 0.31, A0 = 0.04, V_STALL = 58, ROLL_T = 1.1
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const f = new Vector3(), u = new Vector3(), r = new Vector3(), lv = new Vector3(), acc = new Vector3()
const iq = new Quaternion(), dq = new Quaternion(), axis = new Vector3()

export class Flight {
  pos = new Vector3(); vel = new Vector3(); q = new Quaternion()
  mount = this // guns and missiles fire along the airframe
  constructor(spec) { this.spec = { thrust: 1, roll: 1, pitch: 1, ...spec }; this.reset(new Vector3(0, 230, 1000), 0) }
  reset(pos, heading) {
    this.pos.copy(pos)
    this.q.setFromAxisAngle(axis.set(0, 1, 0), -heading)
    this.vel.set(0, 0, -140).applyQuaternion(this.q)
    Object.assign(this, { throttle: 0.55, pr: 0, rr: 0, yr: 0, g: 1, aoa: 0, bank: 0, stalled: false, barrel: 0, barrelDir: 1, speed: 140 })
  }
  startBarrel(dir) { if (this.barrel <= 0) { this.barrel = ROLL_T; this.barrelDir = dir } }
  // pitch +1 = nose up, roll +1 = right, yaw +1 = right
  step({ pitch, roll, yaw, throttle }) {
    this.throttle = clamp(this.throttle + throttle * 0.6 * DT, 0, 1)
    f.set(0, 0, -1).applyQuaternion(this.q); u.set(0, 1, 0).applyQuaternion(this.q); r.set(1, 0, 0).applyQuaternion(this.q)
    const v = Math.max(this.vel.length(), 1)
    lv.copy(this.vel).applyQuaternion(iq.copy(this.q).invert())
    const aoa = Math.atan2(-lv.y, -lv.z), slip = Math.atan2(lv.x, -lv.z)
    const air = clamp(1.6 - this.pos.y / 2000, 0.15, 1)
    const x = (aoa + A0) / A_STALL
    const cl = x > 1 ? Math.max(0.3, 1 - (x - 1) * 1.5) : Math.max(x, -0.6)
    const k = LIFT * v * v * air
    let lift = clamp(k * cl, -5 * G, 9 * G)
    this.bank = Math.atan2(-r.y, u.y)
    this.stalled = v < V_STALL || x > 1.15
    const auth = clamp(v / 95, 0.2, 1), handsOff = !pitch && !roll && !yaw

    const path = (lift - G * u.y) / v // how fast the flight path itself is pitching
    let pr
    if (pitch) {
      pr = pitch * (pitch > 0 ? 1.5 : 1.1) * auth * this.spec.pitch
      pr = clamp(pr, path - 6 * (aoa + 0.14), path + 6 * (0.27 * this.spec.pitch - aoa))
    } else {
      // Hold altitude through a bank, then ease the flight path level.
      let n = u.y > 0.3 ? 1 / u.y : u.y
      if (handsOff && u.y > -0.4) n += clamp(-this.vel.y / v * 4, -1.5, 3)
      pr = path + 4 * (clamp(n * G / k * A_STALL - A0, -0.1, 0.24) - aoa)
    }
    if (v < V_STALL) pr -= (1 - v / V_STALL) * 2.5
    let rr = roll ? roll * 3.3 * auth * this.spec.roll : handsOff ? clamp(-this.bank * 0.7, -0.8, 0.8) : 0
    const yr = yaw * 0.5 * auth + clamp(slip, -0.5, 0.5) * 2.5
    const s = 1 - Math.exp(-8 * DT)
    this.pr += (pr - this.pr) * s; this.rr += (rr - this.rr) * s; this.yr += (yr - this.yr) * s

    // A hard pull with power on lights the burner and halves the climb's cost, so loops carry their speed over the top
    const pull = pitch > .6 && this.throttle > .3
    let grav = pull && f.y > 0 ? G * .5 : G
    if (this.barrel > 0) { // constant body-up pull while rolling traces a corkscrew and returns to the original path
      this.rr = this.barrelDir * 2 * Math.PI / ROLL_T; this.pr = 0
      lift = 9 * G; grav = 0
      this.barrel -= DT
      if (this.barrel <= 1e-6) { this.barrel = 0; this.rr = 0 }
    }
    this.g = lift / G; this.aoa = aoa; this.speed = v

    const load = this.barrel > 0 ? 2 : this.g
    const drag = 0.00078 * v * v * air + 0.42 * load * load + (x > 1 ? (x - 1) * 25 : 0)
    acc.set(0, -grav, 0).addScaledVector(f, 45 * this.spec.thrust * Math.pow(pull ? 1 : this.throttle, 1.4) * Math.min(1, air + 0.2))
      .addScaledVector(u, lift).addScaledVector(this.vel, -drag / v).addScaledVector(r, this.barrel > 0 ? 0 : -lv.x * 1.5)
    this.vel.addScaledVector(acc, DT)
    this.pos.addScaledVector(this.vel, DT)
    axis.set(this.pr, -this.yr, -this.rr)
    const w = axis.length()
    if (w > 1e-6) this.q.multiply(dq.setFromAxisAngle(axis.divideScalar(w), w * DT)).normalize()
  }
}
