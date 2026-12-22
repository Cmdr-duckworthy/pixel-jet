import assert from 'node:assert'
import { Vector3 } from 'three'
import { Flight } from './src/flight.js'
const idle = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }
const run = (j, input, sec) => { for (let i = 0; i < sec * 60; i++) j.step({ ...idle, ...input }) }
const log = (n, j) => console.log(n, 'v', j.speed.toFixed(0), 'alt', j.pos.y.toFixed(0), 'bank', (j.bank * 57.3).toFixed(0), 'g', j.g.toFixed(1), 'aoa', (j.aoa * 57.3).toFixed(1))
const heading = j => Math.atan2(j.vel.x, -j.vel.z) * 57.3

let j = new Flight(); run(j, {}, 20); log('level', j)
assert(Math.abs(j.pos.y - 230) < 40 && Math.abs(j.bank) < 0.05, 'flies level hands off')

j = new Flight(); run(j, { roll: 1 }, 0.42); log('banked', j)
assert(j.bank > 0.7 && j.bank < 1.5, 'rolls right'); const v0 = j.speed
run(j, { pitch: 1 }, 1.5); log('hard turn', j)
assert(heading(j) > 40 && j.speed < v0 - 15, 'hard right turn turns right and bleeds speed')
run(j, {}, 10); log('recovered', j); assert(Math.abs(j.bank) < 0.15, 'auto-levels')

j = new Flight(); run(j, { throttle: -1 }, 2); let stalled = false
for (let i = 0; i < 1200 && !stalled; i++) { j.step({ ...idle, pitch: 0.4 }); stalled = j.stalled }
log('stall', j); assert(stalled, 'low speed stalls')
j.throttle = 1; run(j, {}, 10); log('stall recovery', j); assert(!j.stalled && Math.abs(j.bank) < 0.3, 'recovers')

j = new Flight(); j.startBarrel(1); run(j, {}, 1.12); log('barrel', j)
assert(Math.abs(j.bank) < 0.2 && Math.abs(j.pos.y - 230) < 40, 'barrel roll ends upright')
j = new Flight(); run(j, { throttle: 1 }, 30); log('max speed', j); assert(j.speed > 200 && j.speed < 280)
j = new Flight(); run(j, { pitch: 1, throttle: 1 }, 6); log('loop', j)
j = new Flight(); run(j, { pitch: -1 }, 3); run(j, {}, 8); log('dive recovery', j); assert(Math.abs(j.vel.y) < 30, 'pulls out of a dive')
console.log('jets ok')

// Pulling back all the way goes over the top and round again without running out of speed
for (const spec of [{}, { thrust: 1.3, roll: 1.25, pitch: .8 }]) {
  const j = new Flight(spec); let over = false, n = 0, slow = 999
  for (; n < 600; n++) { j.step({ pitch: 1, roll: 0, yaw: 0, throttle: 0 }); slow = Math.min(slow, j.speed); const y = new Vector3(0, 1, 0).applyQuaternion(j.q).y; over ||= y < -.9; if (over && y > .95) break }
  assert(over && n < 360 && slow > 85, `loop ${n / 60}s slowest ${slow}`)
}

// Tanks on made-up ground
import { Tank } from './src/tank.js'
const spec = { max: 40, accel: 20, turn: .95, slew: 1.15, len: 4.4, wide: 2.6, high: 3.1, gun: 9 }
const flat = { ground: () => 10, blocked: () => false }, go = (t, input, sec, w = flat) => { for (let i = 0; i < sec * 60; i++) t.step({ drive: 0, steer: 0, ...input }, w) }
let k = new Tank(spec); go(k, { drive: 1 }, 5); assert(k.pos.z < -100 && Math.abs(k.v) <= 46, 'drives north at a sane speed'); go(k, {}, 3); assert(k.v === 0 || Math.abs(k.v) < .01, 'stops')
k = new Tank(spec); go(k, { drive: 1 }, 8, { ...flat, blocked: (x, y, z) => z < -50 }); assert(k.pos.z > -50 && k.stuck, 'stops at a wall'); const z1 = k.pos.z; go(k, { drive: -1 }, 2, { ...flat, blocked: (x, y, z) => z < -50 }); assert(k.pos.z > z1 + 5, 'backs away from it')
k = new Tank(spec); go(k, { drive: 1 }, 10, { ...flat, ground: (x, z) => -z * 1.2 }); assert(k.pos.z > -25, 'cannot climb a cliff')
k = new Tank(spec); go(k, { drive: 1 }, 20, { ...flat, ground: (x, z) => 10 + z * .1 }); assert(k.pos.y > 1, 'does not drive into the sea')
k = new Tank(spec); k.aimYaw = 3; go(k, {}, 1); assert(Math.abs(k.tYaw - 1.15) < .1, 'turret takes time to turn'); go(k, {}, 3); assert(Math.abs(k.tYaw - 3) < .01)
console.log('tanks ok')
