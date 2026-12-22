import assert from 'node:assert'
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
console.log('ok')
