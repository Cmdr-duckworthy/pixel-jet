// Realistic damage: what a hit does to the way a plane flies, and what hard turns do to whoever is in it. One switch in the settings turns all of it off.
// harm is handed to the flight model (flight.js), which works out the rest. main.js calls stepHarm() once per step while a plane is flown, hud.js veil() once per picture
import { Vector3, Quaternion } from 'three'
import { player, puff, fire, spark, say, jolt, buzz } from './fx.js'
import { tear } from './wear.js'
import { ground, blockAt } from './world.js'
import { aloft } from './lunar.js'
import * as sfx from './audio.js'

const { max, min, abs, random, sign, hypot, floor, exp } = Math, clamp = (x, a, b) => min(b, max(a, x)), v = new Vector3(), q = new Quaternion(), R = n => (random() - .5) * 2 * n
export const real = { on: true }
// 0 whole to 1 gone: wing left and right, engine, tail, tank. pull: which way a dying engine drags the nose. stuck: the wheels do not come out. burning: seconds of fire left. dry: seconds until the leak has emptied it
export const harm = { wing: [0, 0], engine: 0, tail: 0, tank: 0, pull: 0, stuck: false, burning: 0, dry: 0, rest: 0 }
export const eyes = { black: 0, red: 0, suit: 0 } // how much of the view is gone, and how hard a space plane is working against that
let was = 100, whose = null, told = {}, creak = 0, tick = 0
const once = (k, s) => { if (!told[k]) { told[k] = true; say(s) } }
export function mendHarm() { harm.wing[0] = harm.wing[1] = harm.engine = harm.tail = harm.tank = harm.pull = harm.burning = harm.dry = harm.rest = 0; harm.stuck = false; told = {}; eyes.black = eyes.red = eyes.suit = 0; if (whose) whose.belly = false }
const plane = f => !f.tank && !f.spec.rocket && !f.spec.foot && !f.spec.ship

export function hitPart(n, f, from) { // n: what it cost the hull
  if (!real.on || !plane(f)) return; n *= f.spec.guard ? .3 : f.spec.steady ? .7 : 1; v.set(0, 0, 1); if (from) { v.subVectors(from, f.pos); if (v.lengthSq() < .01) v.set(R(1), R(1), 1); v.applyQuaternion(q.copy(f.q).invert()).normalize() }
  const k = random(), i = +(v.x > 0)
  if (abs(v.x) > .5 && k < .75) { harm.wing[i] = min(1, harm.wing[i] + n / 45); if (harm.wing[i] > .35) once('w' + i, `${i ? 'RIGHT' : 'LEFT'} WING HIT`); if (random() < n / 60) harm.tank = min(1, harm.tank + .5) }
  else if (v.z > .1 && k < .5) { harm.tail = min(1, harm.tail + n / 45); if (harm.tail > .3) once('tail', 'TAIL HIT') }
  else { harm.engine = min(.9, harm.engine + n / 55); harm.pull ||= v.x < 0 ? -1 : 1; if (harm.engine > .3) once('engine', 'ENGINE HIT') }
  if (v.y < -.4 && !f.spec.fixed && random() < n / 40) harm.stuck = true
  if (harm.tank > 0) { if (!harm.dry) harm.dry = 100; once('tank', 'TANK IS LEAKING'); if (!harm.burning && random() < n / 50 * harm.tank) { harm.burning = 9; say('FIRE'); sfx.alarm() } }
}

export function stepHarm(dt, f, input, alive, model) { // before the plane moves
  const on = real.on && plane(f); f.real = on; f.harm = on ? harm : undefined; if (whose !== f) { if (whose) whose.belly = false; whose = f; mendHarm(); was = player.hp }
  if (!on) { eyes.black = eyes.red = eyes.suit = 0; return } const h = harm, { hp } = player; tick++
  if (hp >= 100) { if (was < 100) { const { black, red } = eyes; mendHarm(); eyes.black = black; eyes.red = red } } else if (hp > was) { const k = (hp - was) / 60; for (const p of ['engine', 'tail', 'tank']) h[p] = max(0, h[p] - k); h.wing = h.wing.map(w => max(0, w - k)); if (!h.tank) h.dry = h.burning = 0 }
  if (hp < 50 && was >= 50 && alive) h.wing[+(player.side > 0)] = max(h.wing[+(player.side > 0)], .85) // wear.js has just taken the tip of that one off
  was = hp; if (!alive) { eyes.black *= .97; eyes.red *= .97; return }
  if (model && !f.landed) for (const i of [0, 1]) if (h.wing[i] > .8 && !model.torn) { player.side = i ? 1 : -1; tear(model, player.side, 3.5, f.vel); jolt(.6) }
  if (h.dry > 0) { if (!f.landed || f.throttle > .1) h.dry = max(.01, h.dry - dt * (.4 + f.throttle)); if (h.dry < 25) once('dry', 'NEARLY OUT OF FUEL'); if (h.dry <= .02) { h.engine = 1; once('out', 'NO FUEL. GLIDE') } else if (tick % 2 === 0) puff(f.pos.x - f.vel.x * .04, f.pos.y - .5, f.pos.z - f.vel.z * .04, 1.1, 1.8, 0xc9d3d8, 0) }
  if (h.burning > 0) { h.burning -= dt * (f.speed > 190 * f.spec.slow ? 3 : 1); if (tick % 2) fire(f.pos.x + R(1), f.pos.y, f.pos.z + R(1), 1.6, 2.6, .4); if (tick % 20 === 0 && player.hp > 6) player.hp = was = max(5, player.hp - .8); if (h.burning <= 0) say('FIRE IS OUT') } // a dive blows it out
  if (h.engine > .3 && h.engine < 1 && f.throttle > .2 && random() < dt * 2.5 * h.engine) { v.set(R(.5), 0, 5).applyQuaternion(f.q).add(f.pos); fire(v.x, v.y, v.z, 1, 2.2, .3); puff(v.x, v.y, v.z, 2.6, 1.6, 0x3a3042); jolt(.12); sfx.impact(v) } // it coughs
  if (h.stuck && !f.landed && f.speed < 130 * f.spec.slow && f.pos.y - ground(f.pos.x, f.pos.z) < 90 && f.vel.y < 0) once('gear', 'WHEELS ARE STUCK')
  belly(dt, f); feel(dt, f, input)
}

// How many g it is, and what that does to the pilot. Space planes have a suit, a seat and a computer that see to it that they never notice
function feel(dt, f, input) {
  const g = f.landed ? 1 : f.space ? f.pulling : f.barrel > 0 ? 2 : f.g, tough = f.spec.orbit ? 1 : f.spec.hyper ? .5 : f.spec.vector ? .2 : 0, to = (k, goal, up, down) => { eyes[k] += (goal - eyes[k]) * (1 - exp(-dt / (goal > eyes[k] ? up : down))) }
  to('black', clamp((g - 6.2) / 6, 0, 1) * (1 - tough), 1.7, .7); to('red', clamp((-g - 1.4) / 2.6, 0, 1) * (1 - tough), 1.1, .6); to('suit', tough === 1 ? clamp((g - 7) / 8, 0, 1) : 0, .15, .5)
  if (tough === 1 && eyes.suit > .6) once('suit', 'G SYSTEM HOLDING')
  if (eyes.black > .85) { const k = 1 - (eyes.black - .85) * 4; input.pitch *= k; input.roll *= k } // hands go heavy
  const load = clamp((abs(g) - 7) / 5, 0, 1); if (f.space || !load) return; if (random() < load * dt * 14) jolt(.07 + .1 * load); if ((creak -= dt) < 0) { creak = .5 + random() * .9; sfx.creak(load) }
}
const shade = (r, g, b, inner) => { // six steps, closing in from the edges, dithered like everything else. Each is drawn the first time it is needed
  const made = []; return n => made[n] ??= (() => { const c = document.createElement('canvas'), W = c.width = 160, H = c.height = 90, x = c.getContext('2d'), d = x.createImageData(W, H), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]; for (let i = 0; i < W * H; i++) { const u = (i % W - W / 2 + .5) / (W / 2), w = (floor(i / W) - H / 2 + .5) / (H / 2), a = clamp((hypot(u, w * .8) - (inner - n * .19)) / .5, 0, 1); d.data.set([r, g, b, floor(a * 4 + (B[i % W % 4 + floor(i / W) % 4 * 4] + .5) / 16) / 4 * 245], i * 4) } x.putImageData(d, 0, 0); return c })()
}
const art = [shade(12, 10, 20, 1.15), shade(150, 24, 30, 1.2), shade(110, 220, 255, 1.36)]
export function veil(g, W, H) {
  if (eyes.black < .06 && eyes.red < .06 && eyes.suit < .1) return; g.imageSmoothingEnabled = false
  if (eyes.suit >= .1) { g.globalAlpha = .3 * eyes.suit; g.drawImage(art[2](0), 0, 0, W, H) }
  for (const [k, l] of [['black', art[0]], ['red', art[1]]]) if (eyes[k] > .06) { g.globalAlpha = min(k === 'red' ? .7 : 1, eyes[k] * 3); g.drawImage(l(min(5, floor(eyes[k] * 6))), 0, 0, W, H) } g.globalAlpha = 1
}

// Down without wheels: flat, dry and not too fast. Anything else is a crash
export function soft(f, p) {
  if (!f.real || f.spec.heli || f.spec.any || f.spec.hop || f.wheels || f.space || aloft(f.pos.y)) return false; const y = ground(p.x, p.z), n = max(f.speed, 1), rise = ground(f.pos.x + f.vel.x / n * 12, f.pos.z + f.vel.z / n * 12) - ground(f.pos.x, f.pos.z)
  v.set(0, 0, -1).applyQuaternion(f.q); return y > 1 && y - p.y < 5 && !blockAt(p.x, y + 2, p.z) && f.speed < 150 * f.spec.slow && abs(f.bank) < .6 && v.y > -.4 && rise / 12 * f.speed - f.vel.y < 17 && rise < 4
}
export function bellyDown(f, model) {
  v.set(0, 0, -1).applyQuaternion(f.q); const hard = -f.vel.y, side = sign(f.bank) || 1, snap = abs(f.bank) > .3 || hard > 11 || max(...harm.wing) > .6; f.settle(Math.atan2(v.x, -v.z), hypot(f.vel.x, f.vel.z)); Object.assign(f, { belly: true, wheels: false, gear: 0 }); harm.rest = 0
  say('BELLY LANDING'); sfx.impact(f.pos); sfx.clunk(); jolt(1); buzz(200, 1); player.hp = was = max(8, player.hp - 12 - hard)
  if (snap && model && !model.torn) { player.side = -side; harm.wing[+(side < 0)] = 1; tear(model, player.side, 2.6, f.vel); f.swing = -side } else f.swing = 0
}
function belly(dt, f) {
  if (!f.belly) return; if (!f.landed) { f.belly = false; return }
  if (f.v > 3) { for (let i = 0; i < 3; i++) spark(f.pos.x + R(2), f.pos.y - .5, f.pos.z + R(3), -f.vel.x * .3 + R(14), 6 + random() * 14, -f.vel.z * .3 + R(14), { size: .7, life: .8, color: 0xffd070, g: 30 }); puff(f.pos.x - f.vel.x * .05, f.pos.y, f.pos.z - f.vel.z * .05, 4, 1.1, 0xc4aa80, 3); if (tick % 5 === 0) { jolt(.3); sfx.creak(.8) } return }
  h: { if (player.hp >= 60 && !harm.stuck) break h; harm.rest += dt; if (harm.rest < 4) return; once('crew', 'A CREW IS ON ITS WAY'); if (harm.rest < 9) return; if (tick % 24 === 0) sfx.ratchet(); player.hp = min(60, player.hp + 12 * dt); if (player.hp < 60) return; harm.stuck = false }
  Object.assign(f, { belly: false, wheels: true, gear: 1 }); harm.engine = min(harm.engine, .25); harm.tail = min(harm.tail, .3); harm.wing = harm.wing.map(w => min(w, .3)); harm.dry = harm.tank = harm.burning = 0; told = {}; say('PATCHED UP. IT WILL FLY'); sfx.clunk()
}
