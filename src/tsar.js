// The Tsar Bomba, the one bomb of the Tu-95V: it comes down slowly under a parachute, so that the plane can get away, and goes off above the ground.
// Its cloud is worked out from its age alone, 280 discs in one draw call. The shockwave travels: houses fall as it reaches them (blast() in world.js), and the plane feels it when it gets there
import { Vector3, Color, MathUtils } from 'three'
import { scene, camera } from './render.js'
import { surface, solid, SHOCK } from './world.js'
import { HIGH } from './flight.js'
import { sky, holdHole } from './clouds.js'
import { makeMat } from './jet.js'
import { bombMesh } from './tupolev.js'
import { canopy } from './eject.js'
import { CHUTE, chuted } from './bombs.js'
import { hooks, Puffs, explode, hurt, jolt, buzz, glare, spark, say } from './fx.js'
import * as sfx from './audio.js'

const V = () => new Vector3(), { clamp, lerp, smoothstep } = MathUtils
const FUSE = 6.5, UP = 140, LASTS = 58 // seconds before it can go off, how high above the ground it does, seconds until the cloud is gone
const bombs = [], v = V(), look = V()
hooks.tsar = (f, A, ghost) => {
  let b = bombs.find(b => !b.on); if (!b) { b = { p: V(), v: V(), o: bombMesh(makeMat(0xffffff)), cloth: canopy() }; b.cloth.rotation.x = Math.PI / 2; b.cloth.position.z = 1.6; b.o.add(b.cloth); b.o.renderOrder = 2; scene.add(b.o); bombs.push(b) }
  Object.assign(b, { on: true, ghost, A, age: 0, open: 0 }); b.p.set(0, -.9, -.5).applyQuaternion(f.q).add(f.pos); b.v.copy(f.vel); b.o.quaternion.copy(f.q); b.o.visible = true
  if (!ghost) { sfx.clunk(); jolt(.5); buzz(60, 1); f.vel.y += 9; say('BOMB AWAY') } // 27 tonnes lighter all at once
}
export const clearTsar = () => { for (const b of bombs) b.on = b.o.visible = false; front.on = false; cloud.on = false; glare.k = 0 }
hooks.settle = () => { cloud.on = false; glare.k = 0 }
export const falling = () => bombs.filter(b => b.on)
export function stepTsar(dt, f, alive) {
  for (const b of bombs) {
    if (!b.on) continue
    b.age += dt; chuted(b.v, b.age, dt); if (b.age > CHUTE.free && !b.open) { b.open = .01; if (!b.ghost) sfx.whoosh() }
    b.p.addScaledVector(b.v, dt); const y = surface(b.p.x, b.p.z, b.p.y)
    if (b.p.y < y + 1 || solid(b.p.x, b.p.y, b.p.z)) { b.p.addScaledVector(b.v, -dt); b.v.set(0, 0, 0) } // dropped too low: it lies there until its time is up
    b.open += b.open ? (1 - b.open) * Math.min(1, 3 * dt) : 0; b.cloth.visible = b.open > 0; b.cloth.scale.set(b.open, .35 + .65 * b.open, b.open).multiplyScalar(1.7)
    b.o.position.copy(b.p); if (b.v.lengthSq() > 1) b.o.quaternion.slerp(turn.setFromUnitVectors(BACK, v.copy(b.v).normalize().negate()), Math.min(1, 2.5 * dt))
    if (b.age > FUSE && b.p.y < y + UP) { b.on = b.o.visible = false; if (!b.ghost) explode(b.p.clone(), b.A.r) }
  }
  if (!front.on) return
  const was = front.d; front.d += SHOCK * dt; v.subVectors(f.pos, front.p); const d = v.length(); if (front.d > 9000) front.on = false
  if (was < d && front.d >= d && f.pos.y < HIGH) { // it is here
    const k = clamp(1.25 - d / 3600, .12, 1); jolt(2 * k); buzz(200, 1); sfx.quake(undefined, k * 1.5); sfx.thunder(); sfx.boom(undefined, 130 * k)
    if (alive) { if (!f.landed && !f.tank) f.vel.addScaledVector(v.divideScalar(d || 1), 34 * k).y -= 22 * k; const n = 330 * (1 - d / (front.r * 1.35)); if (n > 0) hurt(n, f, front.p) }
  }
}
const front = { on: false, p: V(), d: 0, r: 0 }, BACK = new Vector3(0, 0, 1), turn = camera.quaternion.clone()
hooks.front = (p, r) => { front.on = true; front.p.copy(p); front.d = 0; front.r = r }

// The cloud
const CAP = 130, STEM = 60, SKIRT = 90, N = CAP + STEM + SKIRT, gold = 2.39996, rnd = () => Math.random()
const pool = new Puffs(N, 5200, 12000), HOT = [0xffe9a0, 0xf08a50, 0xd0503c, 0x7a4048].map(c => new Color(c)), DUST = [0x8b8396, 0x9c8f98, 0xb8a8b4].map(c => new Color(c)), WET = [0xf3f0f6, 0xdbd2d0, 0xc9c0cc].map(c => new Color(c))
const cloud = { on: false, t: 0, p: V(), y: 0, r: 0, wet: false }, bits = Array.from({ length: N }, (_, i) => ({ i, a: i * gold, u: rnd(), w: rnd(), q: rnd(), p: V(), c: new Color(), ang: rnd() * 6, fire: false, t: 0, z: 0, d: 0 }))
hooks.nuke = (p, r, y, wet) => { Object.assign(cloud, { on: true, t: 0, y: Math.max(0, y), r, wet }); cloud.p.copy(p) }
const near = [...bits]; let gap = null
hooks.cloud = (dt, cam) => {
  const c = cloud; if (!c.on) { pool.flush(0); return }
  const T = c.t += dt, { r, p } = c; if (T > LASTS) { c.on = false; glare.k = 0; pool.flush(0); return }
  camera.getWorldDirection(look); const far = v.subVectors(p, cam).length(), facing = far > r ? .35 + .65 * Math.max(0, v.dot(look) / far) : 1
  glare.k = cam.y < HIGH ? Math.min(1, 1.5 * Math.exp(-T * 1.5)) * facing * clamp(1.35 - far / 9000, .3, 1) : 0
  if (T < 9) sky.flash.set(p.x, Math.max(500, p.y), p.z, 3 * Math.exp(-T / 2.6)) // lights the clouds from inside
  if (T < LASTS - 8) gap = holdHole(gap, v.copy(p).setY(620), Math.min(r * 3.2, 200 + SHOCK * T))
  const rise = 1 - Math.exp(-T / 10), out = 1 - Math.exp(-T / 8), H = lerp(p.y, c.y + r * 1.62, rise), R = r * (.13 + .55 * out), m = R * .58, spin = 7 * (1 - Math.exp(-T / 13)), gone = smoothstep(T, LASTS - 20, LASTS), pop = 1 - Math.exp(-T * 5)
  for (const b of bits) {
    const { i, u, w, q } = b; b.z = 0; let cool = 0
    if (i < CAP) { // rolls: up through the middle, over and down on the outside
      const s = u * 6.283 - spin * (.8 + .4 * w), k = m * (.35 + .65 * Math.sqrt(q)), l = R + k * Math.cos(s)
      b.p.set(p.x + Math.cos(b.a) * l, H + k * .8 * Math.sin(s) + (i % 6 ? 0 : m * .5), p.z + Math.sin(b.a) * l); if (i % 6 === 0) { b.p.x = lerp(p.x, b.p.x, .4); b.p.z = lerp(p.z, b.p.z, .4) }
      b.z = R * (.36 + .18 * w) * pop; cool = 4.5 + 5 * q
    } else if (i < CAP + STEM) {
      const h = (u + T * .035) % 1, l = r * (.09 + .07 * w) * (1 + 1.6 * (1 - h) ** 3), a = b.a + T * .12, top = H - m * .3 - c.y
      b.p.set(p.x + Math.cos(a) * l, c.y + top * h, p.z + Math.sin(a) * l); b.z = r * (.13 + .06 * w + .06 * (1 - h) ** 2) * smoothstep(T, .4, 3) * Math.min(1, (1 - h) * 8, h * 12 + .3); cool = 2 + 5 * q * h
    } else { // dust driven out along the ground
      const l = r * 1.25 * (1 - Math.exp(-T / 5)) * (.35 + .65 * Math.sqrt(u)); b.p.set(p.x + Math.cos(b.a) * l, c.y + r * .01, p.z + Math.sin(b.a) * l); b.z = r * (.08 + .1 * w) * smoothstep(T, .3, 5); cool = .6
    }
    b.fire = T < .7 + .6 * q; b.t = b.fire ? .05 : gone // one white-hot ball, then it cools from yellow through red to dust
    if (!b.fire) { const k = clamp((T - .7) / cool * (.7 + .6 * w), 0, 1), h = k * 3, n = Math.min(2, h | 0), g = Math.min(1, (T - .7) / cool / 2.2); b.c.copy(HOT[n]).lerp(HOT[n + 1], h - n).multiplyScalar(1 + 1.3 * (1 - k)).lerp((c.wet ? WET : DUST)[i % 3], g * g) }
    b.d = b.p.distanceTo(cam); if (b.d < b.z * 1.3 + 8) b.z = 0 // never let one fill the lens
  }
  if (T < 4) for (let i = 0; i < 3; i++) { const a = rnd() * 6.283, l = r * .4 * T ** .5; spark(p.x + Math.cos(a) * l, p.y + rnd() * r * .3, p.z + Math.sin(a) * l, Math.cos(a) * 120, 60 + rnd() * 90, Math.sin(a) * 120, { size: 7, life: 1.6, color: 0xffe9a0, g: 40 }) }
  near.sort((a, b) => a.d - b.d); let n = 0 // the nearest first, so that what they hide costs the graphics chip nothing
  for (const b of near) if (b.z > 1) { const k = Math.min(1, 3600 / b.d); b.p.sub(cam).multiplyScalar(k).add(cam); pool.write(n++, b, b.t, b.z * k) } // beyond what the camera can see it is drawn smaller and nearer
  pool.flush(n)
}
