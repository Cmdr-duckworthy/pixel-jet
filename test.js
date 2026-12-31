import { SEASONS, isSouth, seasonCode, seasonOf } from './src/season.js'
import assert from 'node:assert'
import { Vector3 } from 'three'
import { JETS, Flight, vapour, DT } from './src/flight.js'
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
// Home from space at full speed: the air slows it, not the height. Hardly at all above 20,000, all of it before the ground, and higher up the longer the way through it is
for (const kind of [14, 34, 32]) { const top = 6700 * (JETS[kind].agile ?? 1), right = new Vector3(1, 0, 0)
  const home = (dive, speed) => { j = new Flight(JETS[kind]); j.reset(new Vector3(0, 60000, 0), 0); j.q.setFromAxisAngle(right, dive); j.vel.set(0, 0, -speed).applyQuaternion(j.q); const at = {}
    for (const y of [20000, 10000, 2000]) { while (j.pos.y > y) { j.throttle = 1; j.q.setFromAxisAngle(right, dive); j.flat.copy(j.q); j.was.copy(j.q); j.step(idle) } at[y] = j.vel.length() } return at }
  const steep = home(-1.5, top), flat = home(-.4, top); console.log('home', kind, steep, flat)
  assert(steep[20000] > top * .96 && steep[2000] < top / 5 && flat[2000] < top / 5, 'the air slows it on the way home'); assert(flat[10000] < steep[10000] * .85, 'a longer way through the air slows it more') }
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

// Landing on the wheels, rolling to a stop and leaving again
const field = { ground: () => 10 }, fly = (j, sec, input, g = field.ground) => { for (let i = 0; i < sec * 60; i++) { const n = { ...idle, ...typeof input === 'function' ? input(j) : input }; if (j.landed) j.taxi(n, g); else { j.step(n); j.touch(g) } } }
const glide = j => ({ throttle: j.speed > 85 ? -1 : j.throttle < .3 ? 1 : 0, pitch: Math.max(-.5, Math.min(.5, (-12 - j.vel.y) * .05)) })
for (const spec of [{}, { thrust: 1.3, roll: 1.25, pitch: .8 }]) {
  const at = (y, throttle, v = 140) => { const j = new Flight(spec); j.pos.y = y; j.throttle = throttle; j.vel.setLength(v); return j }
  j = at(90, .3); let n = 0; while (!j.landed && n++ < 1500) fly(j, 1 / 60, glide)
  log('landing', j); assert(j.landed && j.gear === 1, 'lands'); const z = j.pos.z
  fly(j, 8, { throttle: -1 }); assert(j.v === 0 && Math.abs(j.pos.y - 10 - j.spec.stand) < .01 && z - j.pos.z < 450, `stops in ${z - j.pos.z}`)
  const nose = () => heading({ vel: new Vector3(0, 0, -1).applyQuaternion(j.q) }), at0 = nose()
  fly(j, 2, { roll: 1 }); assert(Math.abs(nose() - at0) < .01, 'cannot turn while stopped')
  j.throttle = .16; const side = j.pos.clone(); let wide = 0; fly(j, 14, j => { wide = Math.max(wide, j.pos.distanceTo(side)); if (j.v > 12) j.throttle = .1; return { roll: 1 } }); log('taxi', j); assert(wide < 45, `turns round within the runway ${wide}`)
  const p = j.pos.clone(); fly(j, 6, { throttle: 1, pitch: .5 }); log('takeoff', j); assert(!j.landed && j.pos.y > 40 && !j.wheels, 'takes off and folds the wheels')
  j = at(90, .3); while (!j.landed) fly(j, 1 / 60, glide); fly(j, 12, { throttle: 1 }); assert(!j.landed && j.pos.y > 25, 'leaves without pulling back')
  j = at(40, 1, 230); fly(j, 3, {}); assert(!j.wheels, 'no wheels in a fast low pass')
  j = at(40, .2, 100); fly(j, 3, {}, () => -5); assert(!j.wheels && !j.landed, 'no landing on the sea')
}

// Every airstrip has a clear way in from both ends, and nothing about home moved
import { height, strip, baseDist } from './src/height.js'
assert(height(0, -500) === 16 && Math.abs(height(1800, 900) - height(1800.01, 900)) < 1)
for (let i = -6; i <= 6; i++) for (let k = -6; k <= 6; k++) {
  const x = i * 6000, z = -500 + k * 6000, h = height(x, z), s = strip(x + 2900, z - 2900)
  assert(s.x === x && s.z === z && h > 15.9 && baseDist(x, z) === 0)
  for (let d = 0; d <= 2000; d += 40) for (const e of [-1, 1]) if (d < 540 || i || k) assert(height(x, z + e * d) <= h + Math.max(0, d - 540) * .3 + 1, `strip ${i},${k} blocked at ${d}`)
  for (let e = -2900; e <= 2900; e += 200) for (const [a, b, c, d] of [[x + 2999, z + e, x + 3001, z + e], [x + e, z + 2999, x + e, z + 3001]]) assert(Math.abs(height(a, b) - height(c, d)) < 40, `step in the ground at ${a},${b}: ${height(a, b)} ${height(c, d)}`)
}
console.log('landing ok')

// Turning: tightest at a medium speed, wider when fast, mushy near a stall, and the delta always a little wider than the twin
{
  const turn = (spec, v) => { const f = new Flight(spec); f.pos.y = 900; f.vel.set(0, 0, -v); let a = 0; const was = f.vel.clone(); for (let i = 0; i < 90; i++) { was.copy(f.vel); f.step({ pitch: i > 30 ? 1 : 0, roll: Math.max(-1, Math.min(1, (1.4 - f.bank) * 3)), yaw: 0, throttle: 0 }); if (i > 45) a += was.angleTo(f.vel) } return a / 44 * 60 }
  const [slow, best, fast] = [80, 145, 240].map(v => turn({}, v)), wide = turn({ thrust: 1.3, roll: 1.25, pitch: .8 }, 145)
  if (!(best > fast * 1.6 && best > slow * 1.6 && wide < best * .95)) throw Error(`turning ${[slow, best, fast, wide].map(x => x.toFixed(2))}`)
  if (!(turn(JETS[4], 80) > slow * 1.3 && turn(JETS[4], 145) <= best * 1.01)) throw Error(`raptor turning ${turn(JETS[4], 80)} ${turn(JETS[4], 145)} against ${slow} ${best}`)
  console.log('turning ok')
}

// The hypersonic one is far faster than the rest, and the F-35B hovers, lands and lifts off on the spot
{
  const top = i => { const f = new Flight(JETS[i]); f.pos.y = 900; for (let t = 0; t < 7200; t++) f.step({ pitch: 0, roll: 0, yaw: 0, throttle: 1 }); return f.speed * 3 }
  const [twin, delta, raptor, lightning, comet] = [0, 1, 4, 5, 6].map(top); console.log('knots', [twin, delta, raptor, lightning, comet].map(Math.round).join(' '))
  if (!(comet > 2300 && comet > delta * 2.5 && lightning < delta)) throw Error('top speeds')
  const f = new Flight(JETS[5]), still = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }, go = (n, k) => { for (let i = 0; i < n * 60; i++) { if (f.landed) f.taxi({ ...still, ...k }, () => 10); else { f.step({ ...still, ...k }); f.touch(() => 10) } } }
  if (new Flight(JETS[4]).toggleHover()) throw Error('only the F-35B hovers')
  f.pos.y = 200; f.toggleHover(); go(12); const y = f.pos.y; go(3); if (!(f.speed < 1 && Math.abs(f.pos.y - y) < 1 && y > 150)) throw Error(`hover ${f.speed} ${y}`)
  go(2, { pitch: -1 }); if (f.speed < 30) throw Error('forwards'); go(4); go(3, { roll: 1 }); go(15, { throttle: -1 }); if (!(f.landed && f.speed < 1)) throw Error(`hover landing ${f.pos.y} ${f.speed}`)
  f.toggleHover(); go(4); if (!(f.pos.y > 25 && f.speed < 3)) throw Error(`lift off ${f.pos.y}`)
  f.toggleHover(); go(5); if (!(f.speed > 110 && !f.hovering && f.pos.y > 25)) throw Error(`away ${f.speed} ${f.pos.y}`)
  console.log('new jets ok')
}

// Struck by lightning: no thrust for a moment, still flying and steering, then back to where the lever was, landed on or hovering too
for (const i of [0, 1, 4, 5, 6]) {
  const f = new Flight(JETS[i]), still = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }; let slow = 999, low = 999; f.throttle = .7; f.strike(2.8)
  for (let n = 0; n < 160; n++) { f.step({ ...still, roll: n > 60 && n < 80 ? 1 : 0 }); assert(f.throttle === 0, 'no thrust'); slow = Math.min(slow, f.speed); low = Math.min(low, f.pos.y) }
  assert(Math.abs(f.bank) > .1, 'still steers'); for (let n = 0; n < 600; n++) { f.step(still); slow = Math.min(slow, f.speed); low = Math.min(low, f.pos.y) }
  console.log('struck', i, 'slowest', slow.toFixed(0), 'lowest', low.toFixed(0)); assert(f.throttle === .7 && slow > 65 && low > 230 - 60 && !f.stalled, `power back ${f.throttle} ${slow} ${low}`)
}
{
  const f = new Flight(JETS[5]), still = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }; f.pos.y = 200; f.toggleHover(); for (let n = 0; n < 900; n++) f.step(still)
  const y = f.pos.y; f.strike(2.8); for (let n = 0; n < 400; n++) f.step(still); assert(y - f.pos.y > 20 && y - f.pos.y < 60 && Math.abs(f.vel.y) < 1, `hover drop ${y - f.pos.y}`); console.log('lightning ok')
}

// The season goes by the date and by which half of the world the player is in, and one that was picked stays put
{
  const day = (m, d = 23) => new Date(Date.UTC(2026, m - 1, d)), name = (zone, m) => SEASONS[seasonOf(seasonCode(undefined, zone), day(m))]
  for (const [m, north, south] of [[1, 'winter', 'summer'], [3, 'spring', 'autumn'], [6, 'summer', 'winter'], [9, 'autumn', 'spring'], [12, 'winter', 'summer']]) assert(name('Europe/London', m) === north && name('Australia/Sydney', m) === south, `season in month ${m}`)
  assert(['Pacific/Auckland', 'America/Sao_Paulo', 'Africa/Johannesburg', 'America/Argentina/Salta'].every(isSouth) && !['America/New_York', 'Asia/Tokyo', 'Pacific/Honolulu', ''].some(isSouth), 'halves')
  SEASONS.forEach((s, i) => assert(seasonOf(seasonCode(s, 'Australia/Sydney'), day(12)) === i, s)); console.log('seasons ok')
}

// Propeller planes do everything a jet does, slower and in smaller circles
for (const i of [7, 8]) {
  const { slow } = JETS[i], at = () => { const j = new Flight(JETS[i]); j.throttle = .75; return j }, circle = j => { run(j, { roll: 1 }, .55); let r = 0; for (let n = 0; n < 120; n++) { const h = heading(j); j.step({ ...idle, pitch: 1 }); r += Math.abs((heading(j) - h + 540) % 360 - 180) } return j.speed / (r / 57.3 / 2) }
  let j = at(); run(j, {}, 20); log('prop level', j); const cruise = j.speed; assert(Math.abs(j.pos.y - 230) < 40 && !j.stalled, 'flies level hands off')
  j = at(); run(j, { throttle: 1 }, 30); log('prop flat out', j); const top = j.speed; assert(top < 260 * slow && top > cruise, 'slower than a jet')
  const r = circle(at()), jet = circle(new Flight(JETS[0])); console.log('circle', r.toFixed(0), 'jet', jet.toFixed(0)); assert(r < jet * (slow + .15), 'turns in a smaller circle')
  j = at(); run(j, { throttle: 1 }, 4); let over = false, up = 0, low = 999; for (let n = 0; n < 600; n++) { j.step({ ...idle, pitch: 1 }); low = Math.min(low, j.speed); const y = new Vector3(0, 1, 0).applyQuaternion(j.q).y; over ||= y < -.9; if (over && y > .95) { up = n; break } } console.log('loop', up / 60, 'slowest', low.toFixed(0)); assert(up, 'loops')
  j = at(); j.pos.y = 60; j.settle(0); j.pos.y = 10 + j.spec.stand; let n = 0; while (j.landed && n++ < 900) j.taxi({ ...idle, throttle: 1, pitch: j.v > 60 * slow ? .5 : 0 }, () => 10); console.log('takes off after', (n / 60).toFixed(1), 's in', Math.abs(j.pos.z - 1000).toFixed(0)); assert(!j.landed && n < 600, 'takes off'); run(j, { throttle: 1 }, 5); assert(j.pos.y > 25 && !j.stalled, `climbs away ${j.pos.y}`)
  j = at(); j.pos.y = 45; n = 0; while (!j.landed && n++ < 2400) { j.step({ ...idle, throttle: j.speed > 88 * slow ? -1 : j.throttle < .4 ? 1 : 0, pitch: Math.max(-.5, Math.min(.5, (-7 - j.vel.y) * .06)) }); j.touch(() => 10) } log('prop lands', j); assert(j.landed, 'lands')
}
console.log('propellers ok')

// The B-25: whatever the stick does it stays the right way up, never pulls hard, and comes back to level by itself
{
  const at = () => { const j = new Flight(JETS[9]); j.throttle = .6; return j }
  let j = at(), most = 0, lean = 0; run(j, {}, 20); log('gunner level', j); assert(Math.abs(j.pos.y - 230) < 25 && !j.stalled && j.speed > 70, 'flies level hands off')
  for (const k of [{ roll: 1 }, { pitch: 1 }, { roll: -1, pitch: -1 }, { roll: 1, pitch: 1 }]) { j = at(); j.pos.y = 900; for (let i = 0; i < 720; i++) { j.step({ ...idle, ...k, throttle: 1 }); most = Math.max(most, j.g); lean = Math.max(lean, Math.abs(j.bank)) } assert(!j.stalled, 'no stall'); run(j, {}, 8); log('gunner after ' + JSON.stringify(k), j); assert(Math.abs(j.bank) < .05 && Math.abs(j.vel.y) < 6, 'level again') }
  console.log('gunner most g', most.toFixed(2), 'lean', lean.toFixed(2)); assert(most < 2.8 && lean < 1.15, 'gentle')
  j = at(); run(j, { roll: 1 }, 2); const y = j.pos.y, h = heading(j); run(j, { roll: 1 }, 4); const rate = ((heading(j) - h + 360) % 360) / 4; console.log('gunner turns', rate.toFixed(1), 'deg/s, height', (j.pos.y - y).toFixed(1)); assert(rate > 8 && rate < 25 && Math.abs(j.pos.y - y) < 12, 'slow turns that hold their height')
  j.startBarrel(1); assert(!j.barrel, 'no barrel rolls')
  j = at(); j.settle(0); j.pos.y = 10 + j.spec.stand; let n = 0; while (j.landed && n++ < 1200) j.taxi({ ...idle, throttle: 1, pitch: j.v > 45 ? .5 : 0 }, () => 10); run(j, { throttle: 1 }, 5); console.log('gunner takes off after', n / 60); assert(!j.landed && j.pos.y > 20, 'takes off')
  j = at(); j.pos.y = 45; n = 0; while (!j.landed && n++ < 2400) { j.step({ ...idle, throttle: j.speed > 57 ? -1 : j.throttle < .4 ? 1 : 0, pitch: Math.max(-.5, Math.min(.5, (-7 - j.vel.y) * .06)) }); j.touch(() => 10) } log('gunner lands', j); assert(j.landed, 'lands')
}

// The nozzles of the F-22 and F-35B: throttle shut and a full pull swing the nose past the flight path, nobody else can, and it always flies again
{
  const start = (n, v = 140) => { const f = new Flight(JETS[n]); f.pos.y = 700; f.vel.set(0, 0, -v); f.throttle = 0; return f }, nose = f => new Vector3(0, 0, -1).applyQuaternion(f.q), off = f => nose(f).angleTo(f.vel) * 180 / Math.PI, STILL = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }
  const pull = (f, s, i = {}) => { let most = 0; for (let k = 0; k < s * 60; k++) { f.step({ ...STILL, pitch: 1, throttle: -1, ...i }); most = Math.max(most, off(f)) } return most }
  for (const n of [0, 1, 6]) { const most = pull(start(n), 2); if (most > 35) throw Error(`plane ${n} flips ${most}`) }
  for (const n of [4, 5]) {
  const tap = pull(start(n), .25); if (tap > 30) throw Error(`a short pull flips it ${tap}`)
  const powered = start(n); powered.throttle = .6; const normal = pull(powered, 2, { throttle: 0 }); if (normal > 35) throw Error(`flips with power on ${normal}`)
  for (const v of [90, 140, 190]) for (const end of ['power', 'none', 'hold']) {
    const f = start(n, v); let t = 0; while (nose(f).z < .8 && t++ < 240) f.step({ ...STILL, pitch: 1, throttle: -1 }); const at = off(f), left = f.speed, y0 = f.pos.y; let low = y0, back = 0
    for (let k = 1; k < 900; k++) { f.step({ ...STILL, throttle: end === 'power' || k > 180 ? 1 : 0, pitch: end === 'hold' && k < 180 ? 1 : 0 }); low = Math.min(low, f.pos.y); if (!Number.isFinite(f.pos.y)) throw Error('lost'); if (!back && off(f) < 15 && f.speed > 90) back = k / 60 }
    console.log(n, 'flip from', v, end.padEnd(5), 'pointing back after', (t / 60).toFixed(2), 's, off the path', at | 0, 'speed left', left | 0, 'flies again after', back.toFixed(1), 's, drops', (y0 - low) | 0, 'heads', (f.vel.z > 0 ? 'back' : 'on'))
    if (v > 100 && (t > 130 || at < 90) || !back || back > 9) throw Error('flip')
  }
  }
  // The F-35B can go from the middle of a flip straight into a hover
  const f = start(5); pull(f, 1); if (!f.flip) throw Error('no flip'); f.toggleHover(); for (let k = 0; k < 720; k++) f.step(STILL); if (f.flip || f.speed > 1 || Math.abs(f.bank) > .1 || new Vector3(0, 1, 0).applyQuaternion(f.q).y < .95) throw Error(`hover out of a flip ${f.speed}`)
}
console.log('nozzles ok')

// Throttle up from shut in the air: a short shove from the burner, to about 300 knots from a standstill. Never on a takeoff, a lightning strike or a propeller plane
{
  const slow = n => { const f = new Flight(JETS[n]); f.pos.y = 700; f.vel.set(0, 0, -5); f.throttle = 0; run(f, {}, 1 / 60); return f }
  for (const n of [0, 1, 4, 5, 6]) {
    const f = slow(n); run(f, { throttle: 1 }, 1.1); const kt = f.speed * 3; run(f, { throttle: 1 }, 3); console.log('kick', n, 'knots', kt | 0, 'then', f.speed * 3 | 0, 'alt', f.pos.y | 0)
    assert(kt > 260 && kt < 400 && !f.kick && !f.stalled, `kick ${n} ${kt}`)
    const g = new Flight(JETS[n]); g.throttle = .3; run(g, { throttle: 1 }, .5); assert(!g.kick, 'only from shut')
    const s = slow(n); s.strike(1); run(s, { throttle: 1 }, 1.3); assert(!s.kick, 'not after lightning')
    const t = new Flight(JETS[n]); t.pos.y = 10 + t.spec.stand; t.settle(0); let k = 0; while (k++ < 1200) { if (t.landed) t.taxi({ ...idle, throttle: 1, pitch: t.v > 60 ? .5 : 0 }, () => 10); else t.step({ ...idle, throttle: 1 }); assert(!t.kick, 'not on takeoff') } assert(!t.landed)
    const c = slow(n); c.vel.setLength(90); c.speed = 90; run(c, { throttle: 1 }, .6); assert(!c.kick, 'nor on the way in'); run(c, { throttle: 1 }, .4); assert(c.kick, 'but a real push does it')
    const w = slow(n); w.wheels = true; run(w, { throttle: 1 }, .6); assert(!w.kick, 'not for a touch of power while landing')
  }
  const p = slow(8); run(p, { throttle: 1 }, .5); assert(!p.kick, 'propellers')
}
console.log('kick ok')

// Vapour shows in a hard pull and a flip, for the two jets with nozzles that tilt, and never in level flight
{
  const most = (n, i, throttle = .55) => { const f = new Flight(JETS[n]); f.pos.y = 700; f.throttle = throttle; let k = 0; for (let t = 0; t < 90; t++) { f.step({ ...idle, ...i }); k = Math.max(k, vapour(f)) } return k }
  for (const n of [4, 5]) assert(most(n, {}) === 0 && most(n, { pitch: .3 }) < .3 && most(n, { pitch: 1 }) > .6 && most(n, { pitch: 1, throttle: -1 }, 0) > .6, `vapour ${n}`)
  assert(most(0, { pitch: .3 }) < .4 && most(0, { pitch: 1 }) > .6 && most(8, { pitch: 1 }) === 0 && vapour({ g: 9, vel: new Vector3(0, 0, -200) }) === 0, 'every jet, and only jets'); console.log('vapour ok')
}

// Throttle shut with the nose held up after a flip: it falls, it does not hang there. Power, or the F-35B's hover, catches it
for (const n of [4, 5]) for (const want of [0, .5, .9, 9]) { // how high the nose is held, 9: the stick stays right back, and power then goes where the nose points
  const f = new Flight(JETS[n]), nose = new Vector3(); f.pos.y = 2500; f.vel.set(0, 0, -100); f.throttle = 0
  for (let t = 0; t < 480; t++) { nose.set(0, 0, -1).applyQuaternion(f.q); f.step({ ...idle, throttle: -1, pitch: t < 50 ? 1 : Math.max(-1, Math.min(1, (want - nose.y) * 3)) }); if (t > 180) assert(f.vel.y < -12, `hangs ${n} ${want} ${f.vel.y}`) }
  assert(f.pos.y < 2400, `falls ${f.pos.y}`); const g = Object.assign(new Flight(JETS[n]), { throttle: 1 }); g.pos.copy(f.pos); g.vel.copy(f.vel); g.q.copy(f.q); g.shut = true
  for (let t = 0; t < 180; t++) g.step(idle); if (want < 2) assert(g.vel.y > -20 && !g.stalled, `power catches it ${n} ${want} ${g.vel.y}`)
  if (n === 5) { f.toggleHover(); for (let t = 0; t < 480; t++) f.step(idle); assert(Math.abs(f.vel.y) < 1, 'hover catches it') }
}
console.log('falls ok')

// The SR-72 cruises at Mach 6 and tops out at Mach 10 where the air is thin; nothing else gets much out of its engine there. Mach 1 is 222
{ const fast = (n, throttle, y = 24000) => { const f = new Flight(JETS[n]); f.pos.y = y; f.vel.set(0, 0, -900); for (let t = 0; t < 7200; t++) { f.pos.y = y; f.throttle = throttle; f.step(idle) } return f.vel.length() / 222 }
  const cruise = fast(6, .43), top = fast(6, 1); console.log('hypersonic', cruise.toFixed(1), top.toFixed(1)); assert(cruise > 5.4 && cruise < 6.6 && top > 9.4 && top < 10.6, 'Mach 6 and Mach 10'); assert(fast(4, 1, 5000) < 5, 'an F-22 stays far behind') }

// Wings and a tail that fold: by hand it holds until the next press, and it matters
{ const f = new Flight(JETS[46]), by = (n, hand) => { const f = new Flight(JETS[n]); f.pos.y = 1500; if (hand) f.toggleFold(); f.throttle = n === 46 ? .5 : 0; run(f, {}, 10); return f }
  f.pos.y = 700; f.throttle = 1; f.toggleFold(); let top = 0; for (let t = 0; t < 3600; t++) { f.step(idle); top = Math.max(top, f.speed); assert(t < 120 || f.wings > .85 && f.speed > top - 3, `swept by hand it stays swept and keeps its speed ${t} ${f.wings} ${f.speed}`) }
  f.toggleFold(); run(f, {}, 20); assert(f.fold === 0 && f.wings < .1 && f.speed < top - 20, 'spread by hand while fast, and slower for it'); f.toggleFold(); run(f, {}, 20); assert(f.fold === undefined && f.wings > .9, 'back to sweeping by itself, all the way')
  assert(by(46, true).speed > by(46).speed + 15, 'swept is faster'); { const l = [false, true].map(hand => { const f = new Flight(JETS[62]); f.pos.y = 3000; f.vel.set(0, 0, -200); f.throttle = 0; if (hand) f.toggleFold(); run(f, {}, 4); return f.vel.length() }); assert(l[1] < l[0] - 15, `the tail brakes ${l}`) }; assert(!new Flight(JETS[0]).toggleFold()); f.reset(new Vector3(0, 900, 0), 0); assert(f.fold === undefined && f.wings === 0) }
console.log('folding ok')
// Let go within five degrees of level, every plane flat out levels off and then keeps its height by itself; let go further off it stays as it was left
{ const { levelling } = await import('./src/flight.js'), was = levelling.on; levelling.on = false
  const go = (ride, deg, secs = 40) => { const f = new Flight(JETS[ride]); f.reset(new Vector3(0, 3000, 0), 0); f.throttle = 1; f.q.setFromAxisAngle(new Vector3(1, 0, 0), deg * Math.PI / 180); f.vel.set(0, 0, -160).applyQuaternion(f.q); let y; for (let i = 0; i < secs * 60; i++) { f.step({ pitch: 0, roll: 0, yaw: 0, throttle: 0 }); if (i === (secs - 10) * 60) y = f.pos.y } return Math.abs(f.pos.y - y) / 10 }
  for (const k in JETS) { const s = JETS[k]; if (s.heli || s.rocket || s.ship || s.foot || s.any) continue; for (const deg of [-4, 4]) { const r = go(k, deg); assert(r < 2, `ride ${k} let go at ${deg} degrees keeps its height: ${r}`) } }
  assert(go(0, 12, 20) > 15, 'let go in a climb it goes on climbing'); levelling.on = was }

// overdrive eases down a step at a time, and only then does the throttle close
{ const f = new Flight(); Object.assign(f, { spec: { ...f.spec, wild: true }, throttle: 1, od: 4, landed: false }); const run = (throttle, s) => { for (let i = 0; i < s / DT; i++) { f.pos.y = 2000; f.step({ pitch: 0, roll: 0, yaw: 0, throttle }) } }
  run(-1, .1); assert(f.od === 3 && f.throttle === 1, 'one step at once'); run(-1, .55); assert(f.od === 2, 'the next half a second on'); run(0, 1); assert(f.od === 2, 'letting go holds it'); run(-1, .9); assert(f.od === 0 && f.throttle === 1, 'down to none with the throttle still full'); run(-1, 1); assert(f.throttle < .9, 'then the throttle closes'); console.log('ease ok') }

// in overdrive the car holds its height hands off (it used to pitch up to nearly vertical), and the stick still lifts the nose
{ const { ROSTER } = await import('./src/roster.js'), f = new Flight(ROSTER.find(p => p.name === 'DeLorean Xtreme').spec)
  for (const od of [1, 4]) { f.reset(new Vector3(0, 900, 0), 0); Object.assign(f, { throttle: 1, od }); run(f, {}, 10); assert(f.od === od && Math.abs(f.pos.y - 900) < 60, `overdrive ${od} keeps its height: ${f.pos.y}`) }
  const y = f.pos.y; run(f, { pitch: 1 }, 1); assert(f.pos.y > y + 100, 'and still climbs when pulled'); console.log('overdrive level ok') }
