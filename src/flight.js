const MACH = 222 // as in sonic.js, which needs a page to load
import { Vector3, Quaternion, Matrix4, Euler } from 'three'
import { CARRIER, deck, deckNear } from './height.js'
import { MOON, aloft } from './lunar.js'
import { world } from './worlds.js'
import { ROSTER } from './roster.js'
// Pure flight model: no rendering, so test.js can run it in Node.
export const TICK = 1 / 60, G = 20, FALL = 450 // FALL: how fast the car drops at most
export const HIGH = 4700 // from here up the ground is only part of the sky (render.js), so the world below can stand still
export const NEAR = .09 // about 5 degrees: this close to level it settles by itself, further off it stays as it was left. With auto levelling on it always comes back
export const levelling = { on: true } // the switch, set by touch.js. On for whoever only imports this
export let DT = TICK // shorter in slow motion, so it stays smooth
export const setStep = d => { DT = d }
export const EDGE = 20000 // and from here up the space plane's thruster takes over from its engines
const WARP = 6700 // Mach 30
// How much air a space plane flies through: none at all on the moon and on worlds that hardly have any
const airAt = y => aloft(y) ? world.card?.air > .05 ? world.card.air : 0 : 1
// And what it does. thin: 1 at the ground, less with every bit of height and never quite nothing, over a small world sooner than at home.
// drag: the share of its speed that every unit of the way costs, so twice as fast is four times the brake. 7.5 is how many times over the whole depth of it could stop a plane
const airOf = y => { const air = airAt(y), up = aloft(y) ? y - MOON : y, deep = aloft(y) ? 700 + 1300 * Math.min(air, 1.2) : 5000, thin = Math.exp(-Math.max(0, up) / deep); return { air, thin, drag: air && 7.5 * Math.sqrt(air) / deep * thin } }
// Where there is no air a full throttle eases off by itself as the ground comes near, or nobody would ever land there
export const topAt = y => WARP * (aloft(y) && !airAt(y) ? Math.exp(clamp((y - MOON) / 1600 - 2, -2, 0)) : 1)
const LIFT = 0.0085, A_STALL = 0.31, A0 = 0.04, V_STALL = 58, V_LIFT = 68, ROLL_T = 1.1
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const ease = x => { x = clamp(x, 0, 1); return x * x * (3 - 2 * x) }
// Best turning speed: 0 to 1, full between about 105 and 145. Slower is mushy, faster swings wide
export const sweet = v => ease((v - 88) / 20) * ease((185 - v) / 40)
const f = new Vector3(), u = new Vector3(), r = new Vector3(), lv = new Vector3(), acc = new Vector3()
const iq = new Quaternion(), dq = new Quaternion(), axis = new Vector3(), look = new Matrix4()

// The jets by vehicle number (2 and 3 are the tanks). vector: how much its nozzles help when slow. They tilt, so it still turns when slow, and can swing its nose right past the way it is flying; stealth: hard to lock on to;
// slow: how fast its air is compared to a jet's, so a propeller plane stalls, turns and lands at that share of a jet's speeds, in as much smaller circles. fixed: its wheels stay out; sit: how far back it leans on its tail wheel
// steady: a big plane that flies itself level. The stick sets how far it banks and climbs, no rolls or loops, and it never pulls more g than this
// float: on floats, so the sea is as good as a field. scoop: fills its tanks by skimming water, see missions.js
// tip: where the right wingtip is, for its trail
// dry: jet engines without an afterburner. power: how many ordinary gun rounds one of its rounds is worth. gatling: one big gun in the nose, half as fast again
// heli: held up by a rotor, so it hovers whenever it is off the ground and never flies on wings
// hyper: engines that go on breathing at the edge of space, and about how fast they get it there
// orbit: a thruster for space, see coast(). nimble: how fast it can swing its flight path round (radians a second) however fast it is going. Its engines ease off in a hard turn, or it would run wide
// corner: low down its engines settle at about this speed instead of hyper's, and that is where it turns best, see dogfight
// agile: how much quicker than the others it turns out there, and how much faster it goes. warp: jumps to other stars; 'short': a cruder engine with no rings, see warp.js
// drift: can go on the way it was going while its nose looks somewhere else, see drifting in coast()
// skim: its mouths take in fuel under the cloud tops of a gas giant, and its hull stands twice the depth, see strange.js
// tug: carries things on two arms, see tow.js
// glide: how much of the usual drag its long wings have
// stovl: can hover; slick: how little of the drag is left once it is really fast; cruise: the speed it holds in photo mode in a room, when nobody flies it; stand: how high it sits on its wheels
// car: on the ground it drives, see drive(). Its wheels only come out to land
// gyro: the spinning engine's push: rolls that much quicker to the right and slower to the left. whip: pull hard while the wings feel less than this speed and it lets go and spins, for spin seconds
export const JETS = {
  0: { stand: 1.6, tip: [4.75, -.05, 3.6] }, 1: { stand: 1.7, thrust: 1.3, roll: 1.25, pitch: .8, tip: [4.5, 0, 4.2] },
  4: { stand: 1.4, thrust: 1.25, roll: 1.1, vector: 1, stealth: true, tip: [4.8, 0, 2.7] },
  5: { stand: 1.55, thrust: 1.05, pitch: .95, vector: .6, stovl: true, tip: [4.7, .2, 3.2] },
  6: { stand: 1.35, thrust: 1.8, roll: .8, pitch: .7, slick: .17, hyper: 2330, cruise: 420, tip: [3.7, 0, 2.7] },
  7: { stand: 1.75, thrust: .66, roll: .75, slow: .45, prop: true, fixed: true, sit: .16, tip: [4.75, 1.5, -.8] }, // Ag Cat
  8: { stand: 1.7, thrust: .85, slow: .75, prop: true, sit: .15, tip: [4.7, -.1, -1] }, // P-51D
  9: { stand: 2, thrust: .85, slow: .65, prop: true, steady: 2.2, power: 2, tip: [6.4, .3, -.8] }, // B-25
  10: { stand: 1.41, thrust: .85, roll: 1.05, slow: .75, dry: true, power: 4, gatling: true, tip: [5.4, .3, .7] }, // A-10
  13: { stand: 1.35, thrust: .9, slow: .7, prop: true, steady: 1.9, tip: [8.4, .95, -.7] }, // C-130
  12: { stand: 1.45, thrust: .6, slow: .5, prop: true, heli: true, fixed: true, tip: [1.4, .3, 5.7] }, // MH-60T Jayhawk
  16: { stand: 2.65, thrust: .8, roll: .8, slow: .5, prop: true, fixed: true, float: true, tip: [6.7, 1.55, .9] }, // DHC-2 Beaver
  17: { stand: 1.95, thrust: .9, roll: .85, slow: .6, prop: true, float: true, scoop: true, steady: 1.7, tip: [7.95, 1.5, -.9] }, // CL-415
  15: { stand: 23, rocket: true, thrust: 1, tip: [2.4, 0, 18] }, // rocket.js flies it
  14: { stand: 1.75, thrust: 2.7, roll: 1.45, pitch: 1.25, vector: 1, slick: .1, hyper: 960, orbit: true, nimble: .95, cruise: 300, warp: true, tip: [4.75, .75, 3.6] }, // Starling
  19: { stand: 1.25, thrust: .55, roll: .6, slow: .4, prop: true, steady: 1.5, glide: .4, tip: [10.2, 1.8, -.5] }, // Albatross
  18: { stand: 2.6, thrust: 2, roll: .8, pitch: .8, slick: .2, hyper: 700, orbit: true, nimble: .6, cruise: 260, tug: true, tip: [5, 0, 3.5] }, // Mule
  20: { stand: 1.5, thrust: 2.9, roll: 1.8, pitch: 1.4, vector: 1, slick: .15, hyper: 800, orbit: true, drift: true, nimble: 1.2, cruise: 280, tip: [4, .95, -1] }, // Wren
  21: { stand: 2.5, thrust: 2.2, roll: .9, pitch: .85, slick: .16, hyper: 700, orbit: true, skim: true, nimble: .7, cruise: 280, wide: 3, len: 2.6, tip: [14.6, 2, 8] }, // Heron
  22: { stand: 1.5, thrust: 3.6, roll: 2, pitch: 1.6, vector: 1, slick: .08, hyper: 1200, corner: 296, orbit: true, drift: true, nimble: 1.6, agile: 1.5, cruise: 340, warp: 'short', tip: [6, .9, 5.3] }, // Peregrine
  23: { stand: 1.55, thrust: .7, roll: 1.05, pitch: 1.25, slow: .43, prop: true, fixed: true, gyro: .5, sit: .2, tip: [4.7, 1.55, -1] }, // Sopwith Camel
  24: { stand: 1.75, thrust: 1.35, roll: 1.35, slow: .85, prop: true, fixed: true, whip: 112, spin: .9, sit: .2, tip: [4.7, -.02, -.8] }, // Gee Bee R-1
  25: { stand: 1.55, thrust: .88, pitch: 1.15, slow: .72, prop: true, glide: .85, sit: .16, tip: [4.7, .05, -.1] }, // Spitfire
  26: { stand: 1.6, thrust: 1, roll: .8, pitch: 1.05, slow: .78, prop: true, nose: true, power: 2, tip: [6.1, .36, -.4] }, // P-38
  27: { stand: 1.25, thrust: .95, roll: 1.5, slow: .85, dry: true, nose: true, tip: [4.75, .22, .4] }, // Vampire
  28: { stand: 1.3, thrust: 1, roll: .85, pitch: 1.2, slow: .85, dry: true, glide: .75, stealth: true, whip: 92, spin: 2.2, tip: [6.2, .2, 2.2] }, // Ho 229
  // hop: four legs, see spring() and squat(). They take any fall, and stand on water too. swim: goes under a sea that is not lava. warm: takes in heat over lava, see knacks.js
  29: { stand: 3.5, thrust: 2.4, roll: 1, pitch: 1, slick: .3, hyper: 420, orbit: true, hop: true, float: true, fixed: true, nimble: .9, cruise: 220, tip: [1.8, .2, 1] }, // Cricket
  30: { stand: 1.6, thrust: 2.2, roll: 1.2, pitch: 1.1, slick: .2, hyper: 620, orbit: true, swim: true, nimble: .9, cruise: 260, tip: [5.2, -.7, 3.2] }, // Lantern
  31: { stand: 2, thrust: 2.5, roll: .9, pitch: .95, slick: .2, hyper: 700, orbit: true, warm: true, nimble: .8, cruise: 280, tip: [5, -.1, 2.6] }, // Salamander
  // any: flies in air as it does in space, any way up and any way round, and can stop dead
  32: { stand: 1.1, thrust: 2.6, roll: 1.8, pitch: 1.4, slick: .1, hyper: 700, corner: 340, orbit: true, drift: true, any: true, agile: 1.25, nimble: 1.4, cruise: 260, tip: [4.6, .6, 1] }, // the Guest
  33: { stand: 1.7, thrust: 2, slick: .2, hyper: 600, orbit: true, nimble: 1, cruise: 260, drift: false, vector: 0, tip: [4.7, 0, 2] }, // a Stray: strays.js fills this in
  // plum: burns purple. guard: hull points its shield holds, instead of 60
  34: { stand: 1.7, thrust: 5.5, roll: 2.5, pitch: 2, vector: 1, slick: .05, hyper: 2600, corner: 380, orbit: true, drift: true, nimble: 2.6, agile: 2.4, cruise: 380, warp: true, power: 5, gatling: true, plum: true, guard: 400, tip: [5.75, .1, 4.3] }, // Shrike
  35: { stand: 1.75, thrust: 1.15, roll: .8, slow: .8, prop: true, steady: 2, power: 2, tip: [10.4, .1, 2.8] }, // Tu-95V
  ...Object.fromEntries(ROSTER.map(p => [p.ride, p.spec])),
}
export const BANK = 1, CLIMB = .42 // how far a steady plane leans, and how steeply it climbs or dives, at full stick
// What the engine is really giving: the burner lights at once for a kick, wherever the lever is by then
export const burn = f => f.kick > 0 ? 1 : f.throttle
// 0 to 1, how hard the pull is for the air around it to turn to mist: a tight turn, or the nose swung off the flight path
// Every jet draws wisps in a firm turn and a thick cloud in a hard one
export const vapour = f => f.barrel > 0 || f.landed || !f.spec || f.spec.prop || f.spec.rocket || f.spec.ship || f.spec.foot ? 0 : clamp(Math.max((f.g - (f.spec.vector ? 5 : 4)) / 4, f.flip ?? 0, f.loose ?? 0), 0, 1) * clamp(((f.vel?.length() ?? 0) - 20) / 40, 0, 1)
const angles = new Euler(0, 0, 0, 'YXZ')

export class Flight {
  pos = new Vector3(); vel = new Vector3(); q = new Quaternion()
  mount = this // guns and missiles fire along the airframe
  constructor(spec) { this.spec = { thrust: 1, roll: 1, pitch: 1, slow: 1, stand: 1.6, wide: 1.5, len: 1.4, ...spec }; this.reset(new Vector3(0, 230, 1000), 0) }
  reset(pos, heading) {
    this.poise = this.hold = null; this.leap = this.falls = this.fall = this.sunk = this.push = this.belly = false; this.pulling = 1; this.charge = this.crouch = this.burst = 0
    this.pos.copy(pos); this.burn = 0 // how far the long burn is up, see burn.js
    this.q.setFromAxisAngle(axis.set(0, 1, 0), -heading)
    this.vel.set(0, 0, -140 * this.spec.slow).applyQuaternion(this.q)
    this.flat = this.q.clone(); this.was = this.q.clone() // coast(): the way it points, without the lean, and how it was left
    Object.assign(this, { throttle: 0.55, pr: 0, rr: 0, yr: 0, g: 1, aoa: 0, bank: 0, edge: 0, stalled: false, barrel: 0, barrelDir: 1, speed: 140 * this.spec.slow, whirl: 0, sr: 0, gear: 0, wheels: false, landed: false, away: 0, hover: !!this.spec.heli, sit: false, catching: false, face: undefined, smash: 0, slowly: false, fan: +!!this.spec.heli, rise: 0, cut: 0, lever: 0, od: 0, rush: 0, rest: 9, warm: 0, gate: false, held: 0, armed: 0, flip: 0, loose: 0, strain: 0, spun: 0, shut: false, kick: 0, space: false, retro: 0, sink: 0, sx: 0, sy: 0, limit: Infinity, fold: undefined, wings: this.spec.fold ? 0 : undefined })
  }
  // Struck by lightning: the engine is dead for a few seconds, then picks up from wherever the lever is by then
  strike(seconds) { this.lever = this.throttle; this.cut = seconds; this.throttle = 0 }
  power(throttle) {
    const { fold } = this.spec; if (fold) {
      this.wings += ((this.fold ?? fold.to(this)) - this.wings) * (1 - Math.exp(-3.5 * DT))
    }
    if (!(this.cut > 0)) return this.throttle = clamp(this.throttle + throttle * 0.6 * DT, 0, 1)
    this.lever = clamp(this.lever + throttle * 0.6 * DT, 0, 1); this.cut = Math.max(0, this.cut - DT); this.throttle = this.cut ? 0 : this.lever
  }
  startBarrel(dir) { if (!this.spec.steady && this.barrel <= 0 && !this.landed && !this.hovering && !this.slowly) { this.barrel = ROLL_T; this.barrelDir = dir } }
  // Hovering: held up by the lift fan instead of the wings, from the switch until there is enough speed to fly again
  get hovering() { return !this.landed && (this.hover || !this.spec.car && this.fan > 0 && this.speed < 95) } // never the car, see hang
  get spaced() { return !!this.spec.orbit && this.pos.y > EDGE } // nothing to fall towards
  get driving() { return this.landed && !!this.spec.car }
  toggleHover() {
    if (!this.spec.stovl) return false
    if (this.spec.car) { this.throttle = 0; if (this.landed) this.lift(3, .15); else if (this.sit) this.wake(); else if (!this.spaced) { this.catching = false; this.drop() } return true } // one switch: on it hovers and flies, off it falls
    this.hover = this.landed || !this.hover
    if (this.landed) { this.landed = false; this.fan = 1; this.rise = 2; this.pos.y += .5; this.vel.y = 4 } // straight up
    else if (!this.hover) this.throttle = 1
    this.barrel = 0; return true
  }
  // Wings or a tail that fold: moved by hand it stays there. Moved back to where it would be by itself, it goes by itself again
  toggleFold() {
    if (!this.spec.fold) return false
    const by = Math.round(this.spec.fold.to(this)), to = 1 - Math.round(this.fold ?? by); this.fold = to === by ? undefined : to; return true
  }
  // pitch -1 = forwards, roll = turn, yaw = slide sideways, throttle = up and down; hands off holds it still
  float({ pitch, roll, yaw, throttle }) {
    const dead = this.cut > 0; if (dead) this.power(0)
    f.set(0, 0, -1).applyQuaternion(this.q); const heading = Math.atan2(f.x, -f.z) + roll * 1.2 * DT, sin = Math.sin(heading), cos = Math.cos(heading), { vel } = this
    if (this.harm) { roll += this.harm.tail * .5 * Math.sin(this.pos.x * .02 + this.pos.z * .02 + 1) + this.harm.tail * .25; throttle = Math.min(throttle, 1 - this.harm.engine * 1.15) } // a hit tail rotor turns it, a tired engine lets it sink
    const { heli } = this.spec, go = this.hover ? -pitch * (pitch < 0 ? heli ? 85 : 55 : 28) : 140, slide = this.hover ? yaw * 28 : 0, climb = dead ? -14 : this.hover ? this.rise > 0 ? 14 : throttle * 24 : 5
    this.rise -= DT
    this.fan = clamp(this.fan + (heli || this.hover && this.speed < 125 ? 1 : this.hover ? 0 : -.4) * DT, this.hover ? 0 : .05, 1)
    const ahead = vel.x * sin - vel.z * cos, across = vel.x * cos + vel.z * sin, most = (this.hover ? ahead > 70 ? 42 : 26 : 45 * this.spec.thrust) * DT
    const a = clamp(go - ahead, -most, most), b = clamp(slide - across, -30 * DT, 30 * DT)
    vel.x += sin * a + cos * b; vel.z += -cos * a + sin * b; vel.y += clamp(climb - vel.y, -30 * DT, 24 * DT)
    this.pos.addScaledVector(vel, DT); this.speed = vel.length()
    const nose = heli ? clamp((ahead - go) / 200 - ahead / 420, -.34, .22) : this.hover ? clamp(pitch * .24, -.24, .14) + clamp((ahead - 60) / 400, 0, .2) : .05
    this.q.slerp(iq.setFromEuler(angles.set(nose, -heading, -(roll * (heli ? .12 + clamp(ahead / 180, 0, .4) : .22) + yaw * .28), 'YXZ')), 1 - Math.exp(-4 * DT))
    const want = this.hover ? .5 + throttle * .5 : 1; this.throttle = dead ? 0 : this.throttle + (want - this.throttle) * .2
    this.bank = 0; Object.assign(this, { g: 1, aoa: 0, stalled: false, pr: 0, rr: 0, yr: 0, away: 0, edge: 0, shut: false, kick: 0, armed: 0, flip: 0, loose: 0 })
  }
  // The car on its wings, too slow for them: it flies on as slowly as the throttle says, and with that shut it hangs where it is. The stick still works like a plane's, back is up
  // turn / 4: aimed ahead by as much as the easing below lags behind
  hang({ pitch, roll, yaw, throttle }) {
    this.power(throttle); this.rise -= DT; const { vel } = this, dead = this.cut > 0; f.set(0, 0, -1).applyQuaternion(this.q); const turn = clamp(roll + yaw, -1, 1) * 2, heading = Math.atan2(f.x, -f.z) + turn * DT, go = dead || this.throttle < .05 ? 0 : this.throttle * 140, k = 1 - Math.exp(-2.5 * DT)
    const ahead = vel.x * Math.sin(heading) - vel.z * Math.cos(heading), on = ahead + clamp(go - ahead, -26 * DT, 45 * this.spec.thrust * DT), side = (vel.x * Math.cos(heading) + vel.z * Math.sin(heading)) * (1 - k)
    vel.set(Math.sin(heading) * on + Math.cos(heading) * side, vel.y + ((dead ? -14 : this.rise > 0 ? 6 : pitch * (16 + Math.max(on, 0) * .3) * (pitch < 0 ? 2.5 : 1)) - vel.y) * k, Math.sin(heading) * side - Math.cos(heading) * on)
    this.pos.addScaledVector(vel, DT); this.speed = vel.length(); this.fan = Math.min(1, this.fan + DT)
    this.q.slerp(iq.setFromEuler(angles.set(pitch * (pitch < 0 ? 1.3 : .3) + .03, -heading - turn / 4, -(roll * .4 + yaw * .15), 'YXZ')), 1 - Math.exp(-4 * DT)); this.bank = 0
    Object.assign(this, { g: 1, aoa: 0, stalled: false, pr: 0, rr: 0, yr: 0, away: 0, edge: 0, shut: false, kick: 0, armed: 0, flip: 0, loose: 0, barrel: 0, spun: 0 })
  }
  // The car switched off: nothing holds it up or steers it, and it tumbles more the longer it falls
  drop() {
    f.set(0, 0, -1).applyQuaternion(this.q); const any = (a, b) => (a + Math.random() * b) * (Math.random() < .5 ? -1 : 1)
    Object.assign(this, { landed: false, sit: true, slowly: true, throttle: 0, face: this.face ?? Math.atan2(f.x, -f.z), spin: [any(1.3, .8), any(0, .5), any(.4, .8)] })
  }
  plummet() {
    const { vel } = this, k = Math.exp(-.4 * DT), e = 1 - Math.exp(-.9 * DT); this.power(0); this.throttle = 0
    vel.set(vel.x * k, Math.max(vel.y - 6 * G * DT, -FALL), vel.z * k); this.pos.addScaledVector(vel, DT); this.speed = vel.length(); this.fan = Math.max(0, this.fan - 3 * DT)
    this.pr += (this.spin[0] - this.pr) * e; this.yr += (this.spin[1] - this.yr) * e; this.rr += (this.spin[2] - this.rr) * e
    axis.set(this.pr, -this.yr, -this.rr); const w = axis.length(); if (w > 1e-6) this.q.multiply(dq.setFromAxisAngle(axis.divideScalar(w), w * DT)).normalize()
    this.calm()
  }
  // On again: it levels out, and only the right way up can the fans stop the fall. That takes height
  recover({ roll, yaw, throttle }) {
    const { vel } = this, k = Math.exp(-.8 * DT); this.power(throttle); this.fan = Math.min(1, this.fan + 3 * DT); this.face += clamp(roll + yaw, -1, 1) * 2 * DT
    u.set(0, 1, 0).applyQuaternion(this.q); vel.set(vel.x * k, Math.min(vel.y + (Math.max(u.y, 0) * (120 - vel.y * 1.6) - 1.5 * G) * DT, Math.max(vel.y, 0)), vel.z * k); this.pos.addScaledVector(vel, DT); this.speed = vel.length()
    iq.setFromEuler(angles.set(0, -this.face, 0, 'YXZ')); this.q.rotateTowards(iq, Math.min(5, .1 + 6 * this.q.angleTo(iq)) * DT); this.pr = this.yr = this.rr = 0; this.calm()
    if (vel.y > -8 && u.y > .95) this.caught()
  }
  caught() { this.catching = false; this.face = undefined; this.slowly = true; this.vel.clampLength(0, 60) }
  calm() { Object.assign(this, { slowly: true, g: 0, aoa: 0, bank: 0, stalled: false, away: 0, edge: 0, shut: false, kick: 0, armed: 0, flip: 0, loose: 0, barrel: 0, spun: 0 }) }
  wake() { Object.assign(this, { sit: false, catching: true, wheels: false }) }
  lift(up, rise) { Object.assign(this, { landed: false, wheels: false, sit: false, catching: false, face: undefined, slowly: true, fan: 1, rise }); this.pos.y += up / 8; this.vel.y = up } // off its wheels and into the air
  // The car on its wings never touches the ground. low(t): the lowest it may be in t seconds
  skim(low) {
    const { vel, pos } = this, v = Math.max(vel.length(), 1); f.set(0, 0, -1).applyQuaternion(this.q); const nose = Math.max(0, -f.y) * 3.5; let up = vel.y
    for (const t of [.1, .25, .5]) up = Math.max(up, Math.min((low(t) + nose - pos.y) / t, Math.max(v, 30) * .8)); const y = low(0) + nose, near = up > vel.y || pos.y < y; if (pos.y < y) { pos.y = y; up = Math.max(up, 0) }
    if (!near) return
    const flat = Math.hypot(vel.x, vel.z), k = !this.slowly && flat > 1 && up < v ? Math.sqrt(v * v - up * up) / flat : 1; vel.x *= k; vel.z *= k; vel.y = up // as fast as before, only along the ground
    if (f.y < up / v) this.q.slerp(iq.setFromEuler(angles.set(Math.asin(clamp(up / v, -.8, .8)), -Math.atan2(f.x, -f.z), 0, 'YXZ')), 1 - Math.exp(-10 * DT))
  }
  // sink: how fast the moon pulls it down. Little enough that any speed holds it up, and slow it settles like a feather
  // Out in space: no air and no weight. It goes where the nose points, the lever sets how fast, and to slow down it fires forwards out of the nose.
  // steer: seen from behind, left, right, up and down turn the nose that way across the screen, the right way up all the time. free: not the right way up all the time, but any way it likes, and roll turns it about its nose. limit: how fast it is sensible to go here, which is what a full throttle gives
  coast({ pitch, roll, yaw, throttle, steer }) {
    if (!this.space) { this.space = true; if (this.throttle > .3) this.kick = .9 }
    this.kick = Math.max(0, this.kick - DT); this.power(throttle)
    f.set(0, 0, -1).applyQuaternion(this.q); u.set(0, 1, 0).applyQuaternion(this.q); r.set(1, 0, 0).applyQuaternion(this.q); this.bank = Math.atan2(-r.y, u.y)
    this.away -= DT; if (this.away > 0 && !pitch && f.y < .3) { pitch = .5; if (steer) steer.y = Math.max(steer.y, .5) } // up and away by itself after a take-off
    const s = 1 - Math.exp(-7 * DT), { agile = 1 } = this.spec, extra = this.burst > 0 ? 900 : 0, top = topAt(this.pos.y) * agile; this.sx += ((steer?.x ?? 0) - this.sx) * (1 - Math.exp(-11 * DT)); this.sy += ((steer?.y ?? 0) - this.sy) * (1 - Math.exp(-11 * DT)); this.sr += ((steer?.roll ?? 0) - this.sr) * (1 - Math.exp(-11 * DT)); const want = Math.min((top + (WARP * 5 - top) * this.burn) * this.throttle ** 2 + extra, this.limit) * (this.speed > 600 ? 1 - .45 * Math.min(1, Math.hypot(this.sx, this.sy)) : 1) // slower in a turn, so it is a tighter one
    if (this.barrel > 0) { this.barrel -= DT; if (this.barrel <= 1e-6) { this.barrel = 0; this.whirl = this.barrelDir } }
    if (!steer?.free || (steer.roll || steer.x) * this.whirl < .4) this.whirl = 0
    if (steer && (steer.free || !this.barrel)) {
      this.pr = this.rr = this.yr = 0; const { flat } = this, lean = -this.sx * (this.wheels ? .3 : .75)
      if (steer.free) { // any way up: it turns about its own axes, and a barrel roll with the thumb left down keeps rolling until it lifts
        if (!this.q.equals(this.was) && !flat.equals(this.q)) flat.premultiply(iq.copy(this.q).multiply(dq.copy(this.was).invert())) // something else has turned it since
        flat.multiply(iq.setFromEuler(angles.set(this.sy * 1.15 * agile * DT, this.barrel || this.whirl ? 0 : -this.sx * 1.3 * agile * DT, -(this.whirl || this.barrel ? this.whirl : this.sr) * 3 * DT, 'YXZ'))).normalize()
        this.q.slerp(iq.copy(flat).multiply(dq.setFromAxisAngle(axis.set(0, 0, 1), this.barrel ? this.barrelDir * 2 * Math.PI * (this.barrel / ROLL_T - 1) : this.whirl ? 0 : lean)), 1 - Math.exp(-15 * DT))
      } else {
      const k = u.y < .3 && Math.abs(f.y) < .9 ? 4 : 15, lag = DT / (1 - Math.exp(-k * DT)), up = clamp(Math.asin(clamp(f.y, -1, 1)) + this.sy * 1.15 * agile * lag, -1.45, 1.45), side = Math.atan2(f.x, -f.z) + this.sx * 1.3 * agile * lag
      this.q.slerp(iq.setFromEuler(angles.set(up, -side, lean, 'YXZ')), 1 - Math.exp(-k * DT)); flat.setFromEuler(angles.set(Math.asin(clamp(f.y, -1, 1)), Math.atan2(-f.x, -f.z), 0, 'YXZ'))
      }
    } else {
      this.pr += (pitch * 1.3 * agile - this.pr) * s; this.yr += (yaw * .9 * agile - this.yr) * s
      this.rr += ((this.barrel ? this.barrelDir * 2 * Math.PI / ROLL_T : roll ? roll * 3 : pitch || yaw || this.spec.any || !levelling.on && Math.abs(this.bank) > NEAR ? 0 : clamp(-this.bank * .7, -.8, .8) * (1 - f.y * f.y)) - this.rr) * (this.barrel ? 1 : s)
      axis.set(this.pr, -this.yr, -this.rr); const w = axis.length(); if (w > 1e-6) this.q.multiply(dq.setFromAxisAngle(axis.divideScalar(w), w * DT)).normalize(); this.flat.copy(this.q)
    }
    this.was.copy(this.q)
    this.vel.y += this.sink; let v = this.vel.length(); if (this.drifting && v > .5) { this.pos.addScaledVector(this.vel, DT); this.vel.y -= this.sink; this.retro *= .8; return Object.assign(this, { speed: v, g: 1, aoa: 0, stalled: false, edge: 0, armed: 0, flip: 0, loose: 0, shut: false }) } // engines off the path: it keeps going, whatever the nose looks at
    if (v > .5) lv.copy(this.vel).divideScalar(v).lerp(f, 1 - Math.exp(-5 * agile ** 2 * DT)).normalize(); else lv.copy(f); if (lv.lengthSq() < .5) lv.copy(f)
    const { air, thin, drag } = airOf(this.pos.y), { hyper = 300, corner = hyper * .8 } = this.spec, thick = air || !aloft(this.pos.y) ? Infinity : Math.min(this.air ?? Infinity, top < WARP * agile ? top : Infinity), over = Math.max(0, v - thick)
    this.retro += ((over > 40 ? 0 : clamp((v - want - 4) / 60, 0, 1)) - this.retro) * .2
    // Deep in the air it has only what its engines breathe, which is enough for the speed it flies at home, and the thruster comes on as that thins out
    const rocket = 1500 * agile + 9000 * this.burn, push = air ? drag * Math.min(900 * agile * this.throttle ** 2, corner / air ** .35) ** 2 + rocket * (this.burst > 0 ? 1 : (1 - thin) ** 3) : rocket
    v += clamp(want - v, -((1900 + Math.max(0, v - top) * 2) * agile + over * 8) * DT, push * DT); v /= 1 + drag * v * DT
    const weight = aloft(this.pos.y) && !this.sunk ? 1 - ease((this.pos.y - MOON - 500) / 3000) : 0; this.sink += clamp(24 * weight * (1 - ease((v - 20) / 90)) - this.sink, -20 * DT, G * (world.card?.g ?? 1 / 6) * DT)
    const turned = axis.copy(this.vel).normalize().angleTo(lv); this.pulling += (Math.min(60, 1 + turned / DT * v / G) - this.pulling) * .1; this.vel.copy(lv).multiplyScalar(v); this.vel.y -= this.sink; this.pos.addScaledVector(this.vel, DT)
    Object.assign(this, { speed: v, g: 1, aoa: 0, stalled: false, edge: 0, armed: 0, flip: 0, loose: 0, shut: false })
  }
  // pitch +1 = nose up, roll +1 = right, yaw +1 = right. load: with no pitch, how many g to pull along the jet's own up
  step(input) { this.fly(input); if (this.spec.wild) this.boost(input.throttle) }
  // Overdrive: past the top of the throttle, and hard to do by accident. At full, let go, then push all the way again and hold. od: which clunk it is in, 1 to 4: Mach 2, 4, 6 and 8 at any height
  boost(throttle) {
    // easing back takes it down a step at once, then one every half second, and only after the last does the throttle itself close
    if (throttle < -.2 && (this.od > 0 || this.easing) && !this.landed && !(this.cut > 0)) {
      this.throttle = 1; this.gate = false
      if (!this.easing || (this.eased += DT) > .5) { this.easing = this.od > 0; this.od = Math.max(0, this.od - 1); this.eased = 0 }
    } else this.easing = false
    if (this.throttle < .999 || this.landed || this.cut > 0) { this.gate = false; this.held = 0; this.od = 0 }
    else if (throttle <= .05) { this.gate = true; this.held = 0 }
    else if (throttle > .9 && this.gate && this.od < (this.spec.over ?? 4) && (this.held += DT) > .5) { this.od++; this.held = -.25 }
    const want = this.od > 0 ? Math.min(2 * MACH * this.od, this.space ? this.limit ?? Infinity : Infinity) : 0
    this.rush = Math.max(0, (this.rush ?? 0) + clamp(want - (this.rush || this.speed), -700 * DT, 700 * DT)); if (!want && this.rush < 300 || this.landed) this.rush = 0
    if (!this.rush) return
    const v = Math.max(this.vel.length(), this.rush); f.set(0, 0, -1).applyQuaternion(this.q); this.vel.normalize().lerp(f, 1 - Math.exp(-4 * DT)).setLength(v); this.speed = v // it goes where the nose points
  }
  fly({ pitch, roll, yaw, throttle, load: want, steer }) {
    const { poise: before, hold: kept } = this; this.poise = this.hold = null
    if (this.spec.hop && !this.leap && this.throttle < .05 && throttle <= 0 && !(this.away > 0) && (this.pos.y < EDGE || aloft(this.pos.y) && this.pos.y < MOON + 3500)) this.leap = this.falls = true // no wings: with the engine shut there is nothing to hold it up
    if (this.leap) return this.spring({ roll, yaw, throttle, steer }); this.crouch *= .9
    if (this.hovering) return this.float({ pitch, roll, yaw, throttle })
    if (this.sit && !this.spaced) return this.plummet()
    if (this.catching && !this.spaced) return this.recover({ roll, yaw, throttle })
    if (this.spec.car && this.speed < (this.slowly ? 75 : 60) && !this.spaced) { this.slowly = true; return this.hang({ pitch, roll, yaw, throttle }) } this.slowly = false
    if (this.spec.orbit && (this.pos.y > EDGE || this.spec.any)) return this.coast({ pitch, roll, yaw, throttle, steer })
    this.space = false; this.retro = 0
    this.fan = Math.max(0, this.fan - DT); this.power(throttle)
    f.set(0, 0, -1).applyQuaternion(this.q); u.set(0, 1, 0).applyQuaternion(this.q); r.set(1, 0, 0).applyQuaternion(this.q)
    // Throttle up from shut in the air: a second of full burner, which from a standstill is a shove to about 300 knots.
    // Unless it has all but stopped it takes half throttle, so small corrections on the way in to land don't set it off
    if (this.spec.prop || this.spec.dry || this.cut > 0) { this.shut = false; this.kick = 0 }
    else if (this.throttle < .04) { this.shut = true; this.kick = 0 }
    else if (this.shut && this.throttle > (this.wheels || this.speed > 75 ? .5 : .12)) { this.shut = false; this.kick = .9 }
    else this.kick = Math.max(0, this.kick - DT)
    const { slow, fold } = this.spec, bent = fold ? this.wings : 0, v = Math.max(this.vel.length(), 1), a = v / slow // a: the speed the wings feel, see slow above
    const there = aloft(this.pos.y) && world.card, W = G * (there ? there.g : 1), high = this.pos.y - (there ? MOON : 0) // on another world things weigh less and the air holds up less
    lv.copy(this.vel).applyQuaternion(iq.copy(this.q).invert())
    const aoa = Math.atan2(-lv.y, -lv.z), slip = Math.atan2(lv.x, -lv.z)
    // Thinner with height without end. An ordinary jet runs out of air to fly on and to burn at about 60,000 feet, the SR-72's engines go out between 120,000 and 180,000, and past that it is a stone somebody threw
    const thin = high > 2900 ? Math.exp((2900 - high) / 9000) : 1, air = (thin < 1 ? .15 * thin : clamp(1.6 - high / 2000, 0.15, 1)) * (there ? there.air : 1)
    const { hyper } = this.spec, power = 45 * this.spec.thrust * this.spec.slow * (thin < 1 ? hyper ? (.35 + .3 * ease((high - 2900) / 8000)) * ease((60000 - high) / 20000) : .35 * thin : Math.min(1, air + 0.2)) * (this.harm ? 1 - this.harm.engine ** 1.5 * .8 - (this.harm.engine === 1) * .2 : 1)
    const { corner = 0 } = this.spec, dogfight = corner && 1 - ease((high - 3500) / 5000), brisk = (dogfight ? hyper + (corner - hyper) * dogfight : hyper) * (this.spec.top ?? 1) // top: the variable editor's, times the usual top speed. up where nobody fights it is let loose, or it would take minutes to get to space
    const a0 = this.rush ? 0 : A0 // in overdrive the path is held to the nose (boost), so wings that lift when level would push the nose up without end
    const x = (aoa + a0) / A_STALL
    const push = (this.spec.agile ?? 1) > 1.4 ? 2 : 1 // the best fighters push nearly as hard as they pull
    const cl = x > 1 ? Math.max(0.3, 1 - (x - 1) * 1.5) : Math.max(x, -.6 * push)
    const { vector = 0, slick = 1, nimble = 0, glide = 1, top = 1 } = this.spec, edge = this.edge = Math.max(sweet(a), vector * .97 * ease((a - 50) / 25) * ease((185 - a) / 40), dogfight * ease((a - 50) / 25) * ease((corner + 70 - a) / 40)), k = LIFT * a * a * slow * air * (1 + edge * .7 * ease((x - .35) / .45)) // only a real pull feels it
    let lift = clamp(k * cl * (nimble ? 1.35 : 1), push > 1 ? -Math.max(9 * G, a * nimble * .8) : -5 * G, Math.max((9 + 3 * edge - 2.6 * ease((a - 175) / 60)) * G * slow * (nimble ? 1.25 : 1), a * nimble))
    this.bank = Math.atan2(-r.y, u.y)
    // Throttle shut and the stick all the way back for a moment: the nozzles take over from the wings and the nose keeps coming round.
    // flip: how far they have. loose: how far the nose is away from the flight path. Let go with power on and it flies off where it points, without power the nose sinks back
    this.armed = vector && pitch > .9 && this.throttle < .1 && !this.wheels && a < 200 ? this.armed + DT : 0
    this.flip = clamp(this.flip + (this.armed > .25 ? 4 : -3) * DT, 0, 1)
    const round = aoa < -1.5 ? aoa + 2 * Math.PI : aoa, loose = this.loose = vector && this.barrel <= 0 ? ease((round - .4) / .4) : 0, nozzles = Math.max(this.flip, loose)
    if (this.spec.hop) lift *= .25 + .75 * ease((this.throttle - .1) / .3)
    if (bent) lift *= 1 + fold.lift * bent
    const h = this.harm; if (h) lift *= 1 - .15 * Math.max(...h.wing)
    lift *= 1 - loose // sideways or backwards through the air the wings carry nothing
    // whip: any plane lets go if it is pulled hard enough while slow, unless its nozzles or its size prevent that. real: with realistic damage on
    const { whip = this.real && !this.spec.steady && !vector && !this.spec.orbit && !this.spec.stovl ? 82 : 0, gyro = 0 } = this.spec; this.strain = x > .85 && a < whip && !this.wheels && this.spun <= 0 && this.away <= 0 ? this.strain + DT : 0; if (this.strain > .4) { this.spun = this.spec.spin ?? 1.3; this.spunDir = (h ? h.wing[1] - h.wing[0] : 0) || (roll < 0 ? -1 : 1); this.spunDir = Math.sign(this.spunDir) }
    if (this.spun > 0) { this.spun = this.real && pitch > .5 ? Math.max(this.spun - DT, .25) : this.spun - DT; lift *= .3 } // and goes on for as long as the stick is held back
    this.stalled = (a < V_STALL || x > 1.15) && nozzles < .5
    const { steady } = this.spec, auth = clamp(a / (95 - 25 * vector), 0.2, 1), handsOff = !pitch && !roll && !yaw, left = this.poise = !levelling.on && !steady && handsOff && want === undefined && !(this.away > 0 || this.barrel > 0) ? before ?? { nose: f.y, bank: this.bank } : null // left: how it was when the stick was let go
    // Hands off and level it keeps its height: whatever lifts or sinks it all the same is trimmed out, and it goes back to where it was
    const slope = this.vel.y / v, keep = this.hold = handsOff && want === undefined && !(this.away > 0 || this.barrel > 0 || this.wheels || glide < 1 && a < 88) ? kept ?? { trim: 0 } : null
    if (keep) keep.flat ||= !!left && Math.abs(f.y) < NEAR // the nose decides: the flight path trails behind it, and may still be climbing
    const flat = !left || Math.abs(slope) <= NEAR * .8 || keep?.flat && u.y > .3
    let aim = 0, trim = 0, firm = left && !steady ? Math.max(10, v / 12) : 4 // firm: how hard it is held to its path
    if (keep && flat && u.y > .3) {
      if (keep.y === undefined && Math.abs(slope) < .01) keep.y = this.pos.y
      if (keep.near ||= Math.abs(slope) < NEAR) {
        if (!steady) firm = Math.max(10, v / 12); const quick = firm * W / v // how fast the path answers. Asking for more would make it swing
        if (keep.y !== undefined) aim = clamp((keep.y - this.pos.y) / v * Math.min(.5, quick * .25), -.04, .04)
        trim = keep.trim = clamp(keep.trim + (aim - slope) * firm * quick * .06 * DT, -.6, .6)
      }
    }

    const path = (lift - W * u.y + (keep && flat ? power * burn(this) ** 1.4 * Math.sin(aoa) : 0)) / (this.kick > 0 ? Math.max(v, 95) : v) // how fast the flight path itself is pitching. Held level, the push of the engine off that path counts as well: on the fastest it is more than their weight
    let pr
    if (pitch && !steady) {
      pr = pitch * (pitch > 0 || push > 1 ? 1.5 + edge * .7 : 1.1) * auth * this.spec.pitch
      pr = clamp(pr, path - 6 * (aoa + .14 * push), path + 6 * (0.27 * this.spec.pitch - aoa))
    } else {
      // Hold altitude through a bank, then ease the flight path level.
      let n = u.y > 0.3 ? 1 / u.y : u.y
      if (steady) n = clamp(1 + (n - 1) * .4 + clamp(((this.away > 0 ? .22 : pitch ? pitch * CLIMB : glide < 1 ? -.07 * ease((88 - a) / 18) : aim) - slope) * firm + trim, -1.5, 3), -.5, steady) // the side of the hull holds up part of it in a bank
      else if (want !== undefined) n = want
      else if (handsOff && u.y > -0.4) n += clamp(((this.away > 0 ? .22 : aim) - slope) * firm + trim, -1.5, 3) // climbs out by itself after a takeoff
      pr = path + 4 * (clamp((n - (nimble && want === undefined ? .26 : 0)) * W / k * A_STALL - a0, want === undefined ? -0.1 : -.17 * push, 0.24) - aoa)
      if (!levelling.on && !steady && want === undefined && !(this.away > 0) && !flat) pr = u.y > .3 ? W * ((1 - f.y * f.y) / u.y - u.y) / v + (left ? (left.nose - f.y) * 1.5 : 0) : 0 // the nose stays where it was put, through a turn as well
    }
    if (a < V_STALL && !this.kick) pr -= (1 - a / V_STALL) * 2.5
    if (nozzles) pr += ((pitch > .1 ? pitch * 2.7 * ease((2.8 - round) / .4) : pitch < -.1 ? pitch * 2 : ease((this.throttle - .2) / .3) * 1.1 - 1.1) - pr) * nozzles
    let rr = roll ? roll * 3.3 * auth * this.spec.roll * (1 + gyro * Math.sign(roll)) : handsOff && (levelling.on || Math.abs(this.bank) < NEAR) ? clamp(-this.bank * 0.7, -0.8, 0.8) * (1 - loose) : left && Math.abs(left.bank) < 1.3 ? clamp(left.bank - this.bank, -.5, .5) * (1 - loose) : 0
    if (steady) rr = clamp((roll * BANK - this.bank) * 1.5, -.8, .8) * auth * (this.real ? .75 : 1)
    let yr = yaw * 0.5 * auth + clamp(slip, -0.5, 0.5) * 2.5 * (1 - loose)
    if (h) { // with the wheels out it steadies, so it can be brought home
      rr = rr * (1 - .4 * h.tail) + (h.wing[1] - h.wing[0]) * .4 * (1 - .85 * this.gear) * auth; pr = pr * (pitch ? 1 - .4 * h.tail : 1) + h.tail * .16 * Math.sin(this.pos.x * .05 + this.pos.z * .05); yr += h.pull * h.engine * .16 * this.throttle }
    if (this.spun > 0) { rr = this.spunDir * 5.5; pr = -.5 }
    const s = 1 - Math.exp(-8 * (h ? 1 - .6 * h.tail : 1) / (steady && this.real ? 1.8 : 1) * DT) // a heavy one takes its time
    this.pr += (pr - this.pr) * s; this.rr += (rr - this.rr) * s; this.yr += (yr - this.yr) * s

    // Pulling up hard with power on lights the burner and halves the climb's cost, so loops carry their speed over the top
    const pull = !steady && pitch > .6 && this.throttle > .3 && f.y > .15 && u.y > -.95 && Math.abs(r.y) < .6 // not in a flat turn: there the throttle decides
    let grav = pull ? W * .5 : W
    if (this.barrel > 0) { // constant body-up pull while rolling traces a corkscrew and returns to the original path
      this.rr = this.barrelDir * 2 * Math.PI / ROLL_T; this.pr = 0
      lift = 9 * G; grav = 0
      this.barrel -= DT
      if (this.barrel <= 1e-6) { this.barrel = 0; this.rr = 0 }
    }
    this.away -= DT
    this.g = lift / G; this.aoa = aoa; this.speed = v

    const load = this.barrel > 0 ? 2 : this.g, hold = ease((a - 66) / 26) // turning costs less speed than it should, so a fight does not end in a stall
    const wide = Math.max(x, loose * (round + A0) / A_STALL) // counts past straight backwards too
    const drag = glide * (bent ? 1 + fold.drag * bent : 1) * ((0.00078 + 0.0006 * this.gear) * (1 + (slick - 1) * ease((a - 180) / 250)) * a * a / (top * top) * air + 0.42 * load * load * (1 - .5 * hold) * (1 - .96 * dogfight) + (wide > 1 ? Math.min((wide - 1) * 25, 55) * (1 - nozzles * (1 - Math.min(1, (a / 100) ** 2))) : 0)) * slow + (hyper ? power * Math.min(this.spec.orbit ? 2 : 27, (a / brisk) ** 3) : 0) // broadside on, the air only holds a jet up once it is falling
    acc.set(0, -grav, 0).addScaledVector(f, power * Math.pow(pull ? 1 : burn(this), 1.4) * (nimble && !this.kick && !dogfight ? 1 - .85 * ease((this.g - 4) / 6) * ease((a - 110) / 40) : 1) + (this.kick > 0 ? clamp((95 - this.vel.dot(f)) * 4, 0, 110) : 0))
      .addScaledVector(u, lift).addScaledVector(this.vel, (Math.max(lift, 0) * Math.sin(Math.max(aoa, 0)) * .75 * hold - drag) / v).addScaledVector(r, this.barrel > 0 ? 0 : -lv.x * 1.5)
    this.vel.addScaledVector(acc, DT)
    if (this.spec.orbit && v > brisk) this.vel.multiplyScalar(1 / (1 + airOf(this.pos.y).drag * (v - brisk ** 2 / v) * DT)) // in from space, faster than the engines hold: the same air as in coast()
    this.pos.addScaledVector(this.vel, DT)
    axis.set(this.pr, -this.yr, -this.rr)
    const w = axis.length()
    if (w > 1e-6) this.q.multiply(dq.setFromAxisAngle(axis.divideScalar(w), w * DT)).normalize()
  }
  // A helicopter comes down on anything flat, roofs included. floor: how high that is here. 0 while nothing happens, 1 on touching down and -1 when that was a crash
  perch(floor, throttle) {
    const { pos, vel } = this, up = pos.y - this.spec.stand - floor; this.gear = 1
    if (this.landed) {
      this.power(0); f.set(0, 0, -1).applyQuaternion(this.q); this.q.slerp(iq.setFromAxisAngle(axis.set(0, 1, 0), -Math.atan2(f.x, -f.z)), .1)
      if (!(this.cut > 0) && throttle > .1 || up > 1.5) { Object.assign(this, { landed: false, wheels: false, hover: true, fan: 1 }); vel.set(0, up > 1.5 ? 0 : 4, 0) } // away, or the roof went from under it
      else { pos.y -= up; this.speed = 0; this.throttle = Math.max(0, this.throttle - DT) }
      return 0
    }
    if (up < 16 && !(this.cut > 0)) vel.y = Math.max(vel.y, -4 - Math.max(up, 0) * .9) // the air under the rotor cushions the last few metres
    if (up > 0 || vel.y > 1) return 0
    const v = Math.hypot(vel.x, vel.z); pos.y -= up; if (v > 26 || vel.y < -17) return -1
    f.set(0, 0, -1).applyQuaternion(this.q); this.settle(Math.atan2(f.x, -f.z)); return 1
  }
  // Wheels drop near dry ground when the jet is slow or throttled right back. True once they are taking the weight.
  // ground(x, z) is the bare terrain, below 0 at sea
  touch(ground) {
    if (this.spec.hop) return this.light(ground)
    if (this.sunk || this.harm?.stuck) { this.wheels = false; this.gear = 0; return false }
    const { pos, vel } = this, bed = ground(pos.x, pos.z); this.wet = bed < 0 && !!this.spec.float; const y = this.spec.float ? Math.max(bed, 0) : bed, up = pos.y - this.spec.stand - y, v = this.speed / this.spec.slow, dry = y > 1 || this.spec.float, sea = !dry && deckNear(pos.x, pos.z), high = sea ? up + y - CARRIER.y : up // over water they come down for the carrier
    if ((this.sit || this.catching) && !this.spaced) { // whichever part of it is lowest. Any fall is fine on its wheels, on its side or roof only a short one, unless its shield takes it (tough)
      this.wheels = this.sit; this.gear = clamp(this.gear + (this.sit ? 4 : -4) * DT, 0, 1); f.set(0, 0, -1).applyQuaternion(this.q); u.set(0, 1, 0).applyQuaternion(this.q); r.set(1, 0, 0).applyQuaternion(this.q)
      const deep = pos.y - y - 3.2 * Math.abs(f.y) - 1.5 * Math.abs(r.y) - (u.y > 0 ? this.spec.stand : -.9) * u.y; if (deep > 0) return false
      this.hit = -vel.y; if (u.y < .7 && !this.tough) { this.smash = this.hit; if (this.hit > 25) return false }
      pos.y = y + this.spec.stand; if (this.sit && (dry || sea)) { this.settle(Math.atan2(f.x, -f.z), vel.x * f.x + vel.z * f.z); return true }
      pos.y += 1.5; vel.y = 0; this.sit = this.wheels = false; this.caught(); return false // switched on, or over water: it hangs there
    }
    if (this.spec.car) this.wheels = aloft(pos.y) && vel.y < (this.wheels ? 2 : -2) // it stays off the ground until switched off
    else if (this.wheels ? high > 85 || (!dry && !sea) || (v > 140 && this.throttle > .3) : high < 60 && (dry || sea) && vel.y < 5 && (v < 125 || (this.throttle < .25 && v < 175))) this.wheels = !this.wheels
    this.gear = clamp(this.gear + (this.wheels ? 2 : -2) * DT, 0, 1)
    if (this.gear < 1) return false
    const there = ground(pos.x + vel.x * .1, pos.z + vel.z * .1), climb = ((this.spec.float ? Math.max(there, 0) : there) - y) * 10, sink = climb - vel.y // how fast the ground is coming up
    if (up < 22 && sink > 6) vel.y += (sink - 6) * 5 * DT // ground effect softens the last few metres
    f.set(0, 0, -1).applyQuaternion(this.q)
    if (up > 0 || sink > 26 || (Math.abs(this.bank) > .6 || f.y < -.3) && !(this.spec.any && this.speed < 70) || Math.abs(climb) > this.speed * (this.space ? .55 : .35)) return false
    this.settle(Math.atan2(f.x, -f.z), Math.hypot(vel.x, vel.z)); if (pos.y < 1000 && deck(pos.x, pos.z)) { this.wire = true; this.throttle = 0 }
    return true
  }
  settle(heading, v = 0) { // on the wheels, at rest unless told otherwise
    if (this.hover) this.throttle = 0
    Object.assign(this, { landed: true, wheels: true, gear: 1, barrel: 0, hover: false, sit: false, catching: false, face: undefined, slowly: false, heading, v, wire: false, shut: false, kick: 0, sink: 0 })
    if (!v) { this.throttle = this.speed = 0; this.vel.set(0, 0, 0) }
  }
  // Four long legs. Thrown by them it only falls, upright, until the throttle opens
  spring({ roll, yaw, throttle, steer }) {
    this.power(throttle); this.crouch *= .9; this.space = this.pos.y > EDGE; f.set(0, 0, -1).applyQuaternion(this.q); const a = Math.atan2(f.x, -f.z) + clamp((steer?.x ?? roll) + yaw, -1, 1) * 1.3 * DT
    this.vel.y -= G * Math.max(aloft(this.pos.y) ? world.card?.g ?? 1 / 6 : 1, this.falls ? .5 : 0) * DT; if (this.falls) { const k = Math.exp(-.7 * DT); this.vel.x *= k; this.vel.z *= k }
    this.pos.addScaledVector(this.vel, DT); this.q.slerp(iq.setFromEuler(angles.set(clamp(this.vel.y / 160, -.25, .3), -a, 0, 'YXZ')), 1 - Math.exp(-5 * DT)); this.flat.copy(this.q)
    Object.assign(this, { speed: this.vel.length(), g: 0, aoa: 0, bank: 0, stalled: false, pr: 0, rr: 0, yr: 0, retro: 0, sink: 0, edge: 0, armed: 0, flip: 0, loose: 0, shut: false }); if (this.throttle > .12) { this.leap = this.falls = false; this.kick = .9; this.away = 1.5 }
  }
  light(ground) { // the legs find their own footing, so any slope will do
    const { pos, vel } = this, bed = ground(pos.x, pos.z), low = !aloft(pos.y), y = low ? Math.max(bed, 0) : bed, up = pos.y - this.spec.stand - y, flat = Math.hypot(vel.x, vel.z); this.wet = low && bed < 0
    if (low && !bed) { this.fall = this.wheels = false; this.gear = 0; return false } // exactly 0: in a tunnel
    this.fall = this.leap ? this.fall || vel.y < 0 : -vel.y > flat // more down than along is a fall, engine or not
    this.wheels = up < 90 && (this.leap || this.speed < 140 || this.throttle < .25) && !(this.away > 0); this.gear = clamp(this.gear + (this.wheels ? 2 : -2) * DT, 0, 1); if (up < 25 && vel.y < -12 && !this.leap) vel.y += 60 * DT
    if (up > 0 || !this.fall && !this.leap && (!this.wheels || flat > 90)) return false; this.hit = -vel.y
    f.set(0, 0, -1).applyQuaternion(this.q); const hit = clamp(-vel.y / 40, .3, 1); this.settle(Math.atan2(f.x, -f.z)); pos.y = y + this.spec.stand; this.leap = this.falls = false; this.crouch = hit; return true
  }
  squat({ roll, yaw, throttle }, ground) { // push: crouching for a leap. Let go and it jumps, further the longer it was held
    const { pos, vel, spec } = this, a = this.heading += clamp(roll + yaw, -1, 1) * 1.5 * DT, sin = Math.sin(a), cos = Math.cos(a), at = (r, n) => ground(pos.x + cos * r + sin * n, pos.z + sin * r - cos * n); this.power(throttle); this.v = 0
    f.set(sin, (at(0, 4) - at(0, -4)) / 8, -cos).normalize(); r.set(cos, (at(4, 0) - at(-4, 0)) / 8, sin).normalize(); u.crossVectors(r, f).normalize(); r.crossVectors(f, u); this.q.slerp(iq.setFromRotationMatrix(look.makeBasis(r, u, f.negate())), 1 - Math.exp(-9 * DT))
    pos.y = ground(pos.x, pos.z) + spec.stand; vel.set(0, 0, 0); Object.assign(this, { speed: 0, g: 1, aoa: 0, bank: 0, stalled: false, pr: 0, rr: 0, yr: 0 })
    if (this.push) { this.charge = Math.min(1, this.charge + DT / 1.3); this.crouch += (this.charge - this.crouch) * .2; return }
    const go = this.throttle > .4, k = this.charge; this.charge = 0; if (!go && k < .08) { this.crouch *= .9; return }
    const v = go ? 24 : (14 + 60 * k) * (aloft(pos.y) ? 1 : 1.3); Object.assign(this, { landed: false, fall: false, leap: !go, sprung: true, crouch: 0, away: go ? 3 : 0, kick: go ? .9 : 0 }); vel.set(sin * .62, .78, -cos * .62).multiplyScalar(v); pos.y += .4; this.speed = v; if (go) this.q.setFromEuler(angles.set(.8, -a, 0, 'YXZ'))
  }
  slide(roll, ground) { // without wheels: it goes where it was going until it stops. swing: a wing is off, so it comes round
    const { pos, vel } = this; this.throttle = 0; this.v = Math.max(0, this.v - 24 * DT); const a = this.heading += (roll * .15 + (this.swing ?? 0) * .7) * Math.min(1, this.v / 40) * DT, w = this.v > 0 ? Math.atan2(vel.x, -vel.z) + (roll * .1) * DT : a, sin = Math.sin(a), cos = Math.cos(a)
    vel.set(Math.sin(w) * this.v, 0, -Math.cos(w) * this.v); pos.addScaledVector(vel, DT); const at = (r, n) => ground(pos.x + cos * r + sin * n, pos.z + sin * r - cos * n); pos.y += (ground(pos.x, pos.z) + .9 - pos.y) * .5
    f.set(sin, (at(0, 5) - at(0, -5)) / 10, -cos).normalize(); r.set(cos, (at(3, 0) - at(-3, 0)) / 6 - (this.swing ?? 0) * .08, sin).normalize(); u.crossVectors(r, f).normalize(); r.crossVectors(f, u); this.q.slerp(iq.setFromRotationMatrix(look.makeBasis(r, u, f.negate())), 1 - Math.exp(-10 * DT))
    Object.assign(this, { speed: this.v, g: 1, aoa: 0, bank: 0, stalled: false, pr: 0, rr: 0, yr: 0, wheels: false, gear: 0 })
  }
  // A car: forwards and back with the stick or the throttle. Off an edge it falls, off a shore it takes itself up and hangs there
  drive({ pitch, roll, yaw, throttle }, ground) {
    const { pos, vel } = this, dead = this.cut > 0; if (dead) this.power(0)
    const was = this.v, gas = dead ? 0 : clamp((was > .5 ? throttle : Math.max(throttle, 0)) - pitch, -1, 1), way = Math.sign(was); this.wheel = (this.wheel ?? 0) + (clamp(roll + yaw, -1, 1) - (this.wheel ?? 0)) * (1 - Math.exp(-9 * DT))
    this.brake = gas * was < 0; if (gas && gas * was >= 0) this.v += gas * (gas > 0 ? 30 * (1 - was / (80 * (this.spec.top ?? 1))) : 18 * (1 + was / 16)) * DT
    else { this.v -= way * (gas ? 60 : 9) * DT; if (this.v * way < 0) this.v = 0 }
    if (!dead) this.throttle += (Math.max(gas, 0) * .7 - this.throttle) * .15
    const a = this.heading += this.wheel * way * Math.min(Math.abs(this.v) / 8, 1.9 / (1 + Math.abs(this.v) / 45)) * DT, sin = Math.sin(a), cos = Math.cos(a), low = pos.y - this.spec.stand
    pos.x += sin * this.v * DT; pos.z -= cos * this.v * DT; vel.set(sin * this.v, 0, -cos * this.v); this.fan = Math.max(0, this.fan - DT); this.gear = Math.min(1, this.gear + 2 * DT)
    const here = ground(pos.x, pos.z); Object.assign(this, { speed: Math.abs(this.v), g: 1, aoa: 0, bank: 0, stalled: false, pr: 0, rr: 0, yr: 0 })
    if (here < .5) { this.throttle = 0; return this.lift(0, .3) }
    if (low - here > 3) return this.drop()
    const at = (r, n) => here + clamp(ground(pos.x + cos * r + sin * n, pos.z + sin * r - cos * n) - here, -1.6, 1.6) // a wall next to it is no slope
    f.set(sin, (at(0, 2) - at(0, -2)) / 4, -cos).normalize(); r.set(cos, (at(1.3, 0) - at(-1.3, 0)) / 2.6, sin).normalize(); u.crossVectors(r, f).normalize(); r.crossVectors(f, u); this.q.slerp(iq.setFromRotationMatrix(look.makeBasis(r, u, f.negate())), 1 - Math.exp(-12 * DT))
    const y = here + this.spec.stand; pos.y += (y - pos.y) * (y > pos.y ? 1 : .6)
  }
  // Rolling on the wheels: throttle up to go, right down to brake, pull back to lift off
  taxi({ pitch, roll, yaw, throttle }, bare) {
    if (this.belly) return this.slide(roll, bare)
    if (this.spec.car) return this.drive({ pitch, roll, yaw, throttle }, bare)
    if (this.spec.float) this.wet = bare(this.pos.x, this.pos.z) < 0
    const ground = this.spec.float ? (x, z) => Math.max(bare(x, z), 0) : bare
    if (this.spec.hop) return this.squat({ roll, yaw, throttle }, ground)
    const { pos, vel, spec } = this, { slow } = spec; this.fan = Math.max(0, this.fan - DT); this.power(throttle)
    const a = this.heading += clamp(roll + yaw, -1, 1) * Math.min(Math.abs(this.v) / 9, .9 / (1 + Math.abs(this.v) / 40)) * DT // the nose wheel only steers while it rolls
    const sin = Math.sin(a), cos = Math.cos(a)
    const at = (r, n) => ground(pos.x + cos * r + sin * n, pos.z + sin * r - cos * n)
    if (this.wire) { this.v = Math.max(0, this.v - 75 * DT); this.wire = this.v > 0 } // caught by a wire on the carrier
    else if (this.v < 0) this.v = Math.min(0, this.v + 4 * DT) // rolling back from a wall
    else this.v = Math.max(0, this.v + (45 * spec.thrust * slow * this.throttle ** 1.4 - 0.00078 * this.v * this.v / slow - (this.throttle < .1 ? 28 : 1)) * DT)
    const lift = clamp((this.v / slow - 40) / 40, 0, 1) * Math.max(pitch, 0) * (this.throttle > .4 ? .2 : .1) + (spec.sit ?? 0) * clamp(1 - this.v / slow / 50, 0, 1) // the tail comes up as it gathers speed
    f.set(sin, (at(0, 5) - at(0, -5)) / 10 + lift, -cos).normalize(); r.set(cos, (at(3, 0) - at(-3, 0)) / 6, sin).normalize()
    u.crossVectors(r, f).normalize(); r.crossVectors(f, u); this.q.slerp(iq.setFromRotationMatrix(look.makeBasis(r, u, f.negate())), 1 - Math.exp(-10 * DT)); f.negate()
    const y0 = pos.y; pos.x += sin * this.v * DT; pos.z -= cos * this.v * DT
    const y = ground(pos.x, pos.z) + spec.stand, fall = y0 - y
    vel.set(sin * this.v, 0, -cos * this.v)
    Object.assign(this, { speed: Math.abs(this.v), g: 1, aoa: 0, bank: 0, stalled: false, pr: 0, rr: 0, yr: 0 })
    if (this.throttle > .4 && this.v / slow > (pitch > .3 ? V_LIFT : 90) || (fall > .8 && this.v / slow > V_STALL)) { // away, or off the edge of a cliff
      this.landed = false; pos.y = Math.max(y0, y); vel.y = fall > .8 ? 0 : this.v * .14; this.away = 5; return
    }
    pos.y += (y - pos.y) * (y > pos.y ? 1 : .4)
  }
}
