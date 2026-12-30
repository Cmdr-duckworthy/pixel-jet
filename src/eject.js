import * as THREE from 'three'
import { scene } from './render.js'
import { Build, makeMat } from './jet.js'
import { box, lifeAt, onDeck } from './life.js'
import { surface, ground, solid, blockAt } from './world.js'
import { deck } from './height.js'
import { fling } from './wear.js'
import { player, explode, trail, shards, puff, fire, hooks, buzz } from './fx.js'
import * as sfx from './audio.js'
// Going down: once the hull runs out a jet burns and falls, with a little control left, until it hits something.
// Its pilot can leave at any time, float down under a parachute and starts again at the nearest airstrip.
const paint = makeMat(0xffffff), CLOTH = [0xf3e4cf, 0xd9542f], N = 10, UP = new THREE.Vector3(0, 1, 0), O = new THREE.Vector3(), { clamp } = THREE.MathUtils
export function canopy() {
  const c = new Build(), at = (i, r, y) => [Math.cos(i / N * Math.PI * 2) * r, y, Math.sin(i / N * Math.PI * 2) * r]
  for (let i = 0; i < N; i++) {
    const col = CLOTH[i % 2], P = [[0, 9.6], [2.4, 9], [4.1, 7.6], [4.8, 5.8]]
    for (let k = 0; k < 3; k++) c.poly([at(i, ...P[k]), at(i + 1, ...P[k]), at(i + 1, ...P[k + 1]), at(i, ...P[k + 1])], col)
    if (i % 2) { const e = at(i, 4.8, 5.8); c.poly([[0, 0, 0], [.1, 0, .1], [e[0] + .12, e[1], e[2] + .12], e], 0xdbd2d0) }
  }
  const cloth = c.mesh(paint); cloth.renderOrder = 2; return cloth
}
export function pilotModel() { // the canopy is a child, so it can open and collapse by itself
  const b = new Build(); box(b, 0, -1, 0, 1.3, 1.5, .8, 0xa8a060, 0x7d7a48); box(b, 0, .5, 0, .9, .9, .9, 0xf3e4cf, 0x303048); for (const s of [-1, 1]) { box(b, s * .35, -2.4, 0, .5, 1.5, .6, 0x7d7a48); box(b, s * .85, .1, 0, .35, 1.5, .4, 0xa8a060) }
  const o = b.mesh(paint), cloth = canopy(); o.add(cloth); o.renderOrder = 2; o.visible = false; scene.add(o); let open = 0
  return { o, pose(p, vel, t, dt, up = vel.y < 0, flat = false) { // flat: down, with the canopy sinking beside
    open += ((up && !flat ? 1 : .02) - open) * Math.min(1, dt * (flat ? 2.5 : 5)); o.visible = true; o.position.copy(p); o.position.y += 2.4
    o.rotation.set(flat ? 0 : Math.sin(t * 1.7) * .14, Math.atan2(-vel.x, -vel.z), flat ? 0 : Math.cos(t * 1.3) * .12); cloth.scale.set(open, .35 + .65 * open, open); cloth.visible = open > .05
  } }
}

// jet: whether the plane is still in the air. out: seconds since the pilot left it, or null. flat: seconds since landing
export const down = { left: 0, on: false, jet: false, out: null, flat: null, spot: null, t: 0 } // spot: the name of a landing place that scores
const p = new THREE.Vector3(), v = new THREE.Vector3(), q = new THREE.Quaternion(), aim = new THREE.Quaternion(), roll = new THREE.Quaternion(), look = new THREE.Matrix4()
let me = null, spin = 0, turned = 0, side = 1, burning = false, beat = 0
export function goDown(f, hit = true) {
  Object.assign(down, { on: true, jet: true, out: null, flat: null, spot: null, t: 0 }); p.copy(f.pos); v.copy(f.vel); q.copy(f.q); burning = hit; side = f.bank < 0 || !f.bank && player.side < 0 ? -1 : 1; spin = 0; turned = -f.bank; beat = 0
  if (hit) { if (f.pos.y - surface(f.pos.x, f.pos.z) < 90) v.y = Math.max(v.y, 15); explode(p.clone(), 20, false) } // low down it is thrown up a little, so there is always a moment to get out
  if (Math.hypot(v.x, v.z) < 25) v.add(O.set(0, 0, -30).applyQuaternion(f.q).setY(0)); O.set(0, 0, 0)
}
export function eject(f) {
  if (!down.on || down.out !== null) return false
  down.out = 0; down.left = down.t; shards({ x: p.x - 1, x1: p.x + 1, z: p.z - 1, z1: p.z + 1, y: p.y - 2, ny: .3 }, v); sfx.launch(); sfx.clunk()
  f.pos.copy(p).y += 3; f.vel.copy(v).multiplyScalar(.4).add(O.set(0, 52, 0)); O.set(0, 0, 0); return true
}
export const parachute = () => me?.o
export function stopDown() { down.on = down.jet = false; down.out = down.flat = null; if (me) me.o.visible = false }
const heading = (q, d, up) => q.setFromRotationMatrix(look.lookAt(O, d, up))
// x: right, y: nose up, -1 to 1. Returns 'jet' when the plane hits something, 'home' once the pilot has been on the ground for a moment
export function stepDown(dt, t, f, body, x, y) {
  let end = null; down.t += dt
  if (down.jet) {
    const flown = down.out === null, sx = flown ? x : 0, sy = flown ? y : 0
    v.y -= (burning ? 17 - sy * 8 : 9) * dt; v.applyAxisAngle(UP, -sx * .45 * dt); v.x *= 1 - .06 * dt; v.z *= 1 - .06 * dt; p.addScaledVector(v, dt)
    spin += ((burning ? side * Math.min(4.5, .5 + down.t * 1.1) + sx * 2.6 : 0) - spin) * 2 * dt; turned += spin * dt
    q.slerp(heading(aim, v, UP).multiply(roll.setFromAxisAngle(O.set(0, 0, 1), -turned)), Math.min(1, dt * 5)); O.set(0, 0, 0)
    if (flown) { f.pos.copy(p); f.vel.copy(v); f.q.copy(q); f.speed = v.length(); f.bank = turned; f.throttle = .2 }
    body.position.copy(p); body.quaternion.copy(q); body.updateMatrixWorld(); if (burning) { if (!flown) trail(p, true); else if (Math.random() < .6) { fire(p.x, p.y, p.z, 2, 2.4, .3); puff(p.x, p.y + 1, p.z, 3, 1.5, 0x5a5070, 12) } } // thin while the camera is right behind it
    if (flown && (beat -= dt) <= 0) { beat = .34; sfx.beep(down.t % .68 < .34 ? 740 : 560, .12, .07) }
    if (solid(p.x, p.y, p.z) || p.y < surface(p.x, p.z, p.y) + 1 || down.t > 16) { down.jet = false; explode(p.clone(), down.out === null ? 80 : 55 + 95 * clamp(1 - (down.t - down.left - .3) / 3, 0, 1) ** 1.5); end = 'jet' /* the later the pilot jumped, the more fuel is still with it when it hits */ }
  }
  if (down.out !== null) {
    me ??= pilotModel(); down.out += dt; const { pos, vel } = f, drop = clamp((pos.y - 900) * .06, 0, 420) // from high up the pilot falls free, and the canopy waits for thicker air
    if (down.flat === null) {
      if (down.out < .45) puff(pos.x, pos.y, pos.z, 2.4, .9, 0xf3e4cf)
      if (vel.y > -4 && down.out < 3) { vel.y -= 42 * dt; vel.x *= 1 - .8 * dt; vel.z *= 1 - .8 * dt; if (vel.y <= -4) sfx.whoosh() }
      else { // canopy open: glides slowly the way it faces. Nose down sinks faster
        const a = Math.atan2(vel.x, -vel.z) + x * 1.1 * dt, go = Math.hypot(vel.x, vel.z), l = go + ((y < 0 ? 24 : 15) - go) * dt
        vel.set(Math.sin(a) * l, vel.y + ((y < 0 ? -13 + y * 17 : -13 + y * 4) - drop - vel.y) * 2.5 * dt, -Math.cos(a) * l)
      }
      pos.addScaledVector(vel, dt); const floor = surface(pos.x, pos.z)
      if (pos.y < floor || solid(pos.x, pos.y, pos.z)) {
        const on = touching(pos), x = pos.x, z = pos.z; pos.addScaledVector(vel, -dt)
        if (!on && pos.y > floor && !solid(pos.x, pos.y + vel.y * dt, pos.z)) { vel.x *= -.7; vel.z *= -.7; sfx.impact(pos) } // only a wall: bounces off and floats on down beside it
        else { if (on) { pos.x = x; pos.z = z } settle(pos, on); vel.multiplyScalar(.001); sfx.impact(pos); for (let i = 0; i < 5; i++) puff(pos.x, pos.y + 1, pos.z, 4, .8, floor > 0 ? 0xc4aa80 : 0xf3f8f8) }
      }
    } else { ride(pos); if ((down.flat += dt) > (down.spot ? 3.4 : 2.6)) end = 'home' }
    f.speed = vel.length(); f.bank = 0; heading(f.q, aimed.copy(vel).setY(0), UP); me.pose(pos, vel, t, dt, vel.y < 0 && drop < 20, down.flat !== null)
  }
  return end
}
const aimed = new THREE.Vector3()
// Where the parachute came down, and what that is worth: rarer and smaller is better, moving is best. On a train or a ship the pilot rides along
const PRIZE = { train: ['CAUGHT THE TRAIN', 6000], warship: ['BOARDED A WARSHIP', 4500], ship: ['ON A SHIP', 3500] }
let on = null, turnedBy = 0; const off = new THREE.Vector3()
const touching = p => { const h = lifeAt(p.x, p.y, p.z); return PRIZE[h?.kind] ? h : null }
function settle(p, h) {
  down.flat = 0; on = null; p.y = Math.max(p.y, surface(p.x, p.z)); let won = null
  if (h) { on = h.kind === 'warship' ? h.on : h; off.set(p.x - on.x, p.y - (on.y ?? 0), p.z - on.z)
    if (h.y1) { // scrambles in from the edge
      const c = Math.cos(on.a), s = Math.sin(on.a); let u = off.x * c + off.z * s, y = h.y1, w = off.z * c - off.x * s
      if (h.kind === 'ship') [u, y, w] = onDeck(u, w); else { u = clamp(u, -2, 2); w = clamp(w, -11, 11) }
      off.set(u * c - w * s, y, u * s + w * c)
    }
    turnedBy = on.a; ride(p); won = PRIZE[h.kind] }
  else if (deck(p.x, p.z)) won = ['ON THE CARRIER', 3000]
  else if (blockAt(p.x, p.y - 2, p.z)) won = ['ROOFTOP', 1000 + Math.round((p.y - Math.max(0, ground(p.x, p.z))) / 5) * 100]
  down.spot = won?.[0] ?? null; if (won) { hooks.score?.('DIVE', won[1], { name: won[0] }); sfx.fanfare(); buzz(40, .8) }
}
function ride(p) { if (!on) return; const a = on.a - turnedBy, c = Math.cos(a), s = Math.sin(a); p.set(on.x + off.x * c - off.z * s, (on.y ?? 0) + off.y, on.z + off.x * s + off.z * c) }
// A friend who has just left their plane: it carries on without them
export const abandon = (model, vel) => fling(model.o, vel, 0)
