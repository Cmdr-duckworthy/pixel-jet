// Things that happen around the jet because of how it is flown. Nobody explains them and none of them pays: the sea that opens, cars blown over, a wall of dust,
// fuel trucks that go up one after the other, pilots who get out, dirt on the paint, and the quiet when it is nearly over.
import * as THREE from 'three'
import { scene, clock } from './render.js'
import { detail, ground, surface, blockAt } from './world.js'
import { burn, HIGH } from './flight.js'
import { MACH } from './sonic.js'
import { cityAt, CITY } from './height.js'
import { life, takeCars } from './life.js'
import { fling } from './fling.js'
import { gustSigns } from './nightlife.js'
import { gun, hooks, player, explode, spray, puff, fire, litter, stir, scraps, jolt, buzz } from './fx.js'
import { under } from './wash.js'
import { pilotModel } from './eject.js'
import { Build, makeMat } from './jet.js'
import { box } from './life.js'
import { saved, save } from './touch.js'
import { worn } from './looks.js'
import { stepAlarms } from './alarms.js'
import * as sfx from './audio.js'

const R = a => (Math.random() - .5) * 2 * a, { clamp } = THREE.MathUtils, v = new THREE.Vector3(), w = new THREE.Vector3()
export const details = { sea: 0, slams: 0, thrown: 0, waves: [], fuses: [], men: [], hush: false, filth: { soot: 0, salt: 0, dust: 0 } }

// Faster than sound just over the water: it is driven apart into two walls and stays open for a moment. Then it falls shut
const LONG = 56, HOLD = 1.7, SHUT = .45, trail = [], ACROSS = [-2.3, -1.25, -.85, .85, 1.25, 2.3], SHADE = [0xa1c0c6, 0xf9f4f3, 0x0a2230, 0x0a2230, 0xf9f4f3, 0xa1c0c6].map(c => new THREE.Color(c))
const sea = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, emissive: 0x24303c })); {
  const n = ACROSS.length, idx = [], c = new Float32Array(LONG * n * 3)
  for (let i = 0; i < LONG; i++) for (let k = 0; k < n; k++) { SHADE[k].toArray(c, (i * n + k) * 3); if (i && k) { const a = i * n + k; idx.push(a, a - 1, a - n, a - 1, a - n - 1, a - n) } }
  sea.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LONG * n * 3), 3)); sea.geometry.setAttribute('color', new THREE.BufferAttribute(c, 3)); sea.geometry.setIndex(idx); sea.frustumCulled = false; sea.visible = false; scene.add(sea) }
let gap = 0, crash = 0
function stepSea(dt, f, on) {
  const l = f.vel.length(), low = on && l > MACH && f.pos.y < 20 && f.pos.y > 0 && ground(f.pos.x, f.pos.z) < -1
  if (low && (gap += l * dt) > 13) { gap = 0; trail.push({ x: f.pos.x, z: f.pos.z, dx: f.vel.x / l, dz: f.vel.z / l, t: 0, k: 1 - f.pos.y / 26, cut: details.sea <= 0 }); if (trail.length > LONG) trail.shift() }
  details.sea = low ? .2 : details.sea - dt; crash -= dt; if (!(sea.visible = trail.length > 1)) { if (trail[0] && (trail[0].t += dt) > HOLD) trail.shift(); return }
  const a = sea.geometry.attributes.position, n = ACROSS.length
  for (let i = trail.length; i--;) { const p = trail[i], was = p.t; p.t += dt
    if (was < HOLD && p.t >= HOLD) { // both walls meet
      if (i % (detail.saver ? 5 : 2) === 0) for (let q = 0; q < (detail.saver ? 1 : 3); q++) spray(p.x + R(3), 1, p.z + R(3), p.dx * 12 + R(5), 34 + Math.random() * 26, p.dz * 12 + R(5), { size: 2.6, end: 8, life: 1.5, color: q ? 0xf9f4f3 : 0xcfe0e4, g: 42, drag: .3, spin: 0 })
      if (crash <= 0) { crash = .4; details.slams++; sfx.slam(w.set(p.x, 1, p.z)) } }
    if (p.t > HOLD + SHUT) trail.splice(i, 1) }
  for (let i = 0; i < LONG; i++) { const p = trail[Math.min(i, trail.length - 1)]; if (!p) break
    const next = trail[Math.min(i, trail.length - 1) + 1], open = Math.min(1, p.t * 4) * (1 - clamp((p.t - HOLD) / SHUT, 0, 1) ** 2), wide = (3 + 7.5 * open) * (p.cut || next?.cut || i >= trail.length ? .001 : 1) * p.k, h = 11 * open * p.k * (1 + .22 * Math.sin(i * 2.1 + p.t * 5))
    for (let k = 0; k < n; k++) { const s = ACROSS[k] * wide; a.setXYZ(i * n + k, p.x - p.dz * s, k === 1 || k === 4 ? h : k === 0 || k === 5 ? -.6 : .35, p.z + p.dx * s) } }
  a.needsUpdate = true
}

// The burner lit between houses: cars go over, bins and paper fly, signs swing
let blow = 0
function stepBlast(dt, f, on, alone) {
  if ((blow -= dt) > 0 || !on || f.tank || f.spec.prop || f.spec.dry || burn(f) < .86) return
  blow = .09; const y = surface(f.pos.x, f.pos.z, f.pos.y); if (f.pos.y - y > 26 || y <= 0) return
  const c = cityAt(f.pos.x, f.pos.z), town = Math.hypot(f.pos.x - c.x, f.pos.z - c.z) < CITY.r, l = f.vel.length() || 1
  w.set(0, 0, 14).applyQuaternion(f.q).add(f.pos).setY(y + 1)
  if (alone) { const out = takeCars(w, 26); life.roads.strike(w, 26, out)
    for (const d of out) { if (d.fuel) { hooks.fuel(d); continue } details.thrown++; fling(d, v.copy(w).addScaledVector(f.vel, -9 / l), 26, d => { scraps(v.set(d.x, d.y + 1, d.z), w.set(0, 4, 0)); puff(d.x, d.y + 1, d.z, 5, 1.6, 0x8b8396); sfx.impact(v) }); hooks.crime?.(3, d) } }
  if (!town) return
  gustSigns(w); if (detail.saver) return
  for (let i = 0; i < 4; i++) { const s = i % 2 ? 1 : -1, x = w.x - f.vel.z / l * s * (5 + Math.random() * 6), z = w.z + f.vel.x / l * s * (5 + Math.random() * 6); if (!blockAt(x, y + 2, z)) litter(x, y + 1.5, z, v.set(-f.vel.x / l * 22 + R(16), 14 + Math.random() * 16, -f.vel.z / l * 22 + R(16)), i === 0 && Math.random() < .5) }
}

// A tower that comes down pushes a wall of dust along the streets
hooks.tower = (x, z, n) => { if (details.waves.length < 2) details.waves.push({ x, y: Math.max(0, ground(x, z)), z, t: -1.7, far: Math.min(210, 90 + n * .7), tick: 0 }) }
let hanging = 0
function stepWaves(dt, f, on) {
  for (let i = details.waves.length; i--;) { const o = details.waves[i]; o.t += dt; if (o.t < 0) continue; hanging = 7
    const r = o.far * (1 - Math.exp(-o.t * .95)); if (o.t > 3.2) { details.waves.splice(i, 1); continue }
    if (o.tick++ % (detail.saver ? 5 : 2)) continue
    for (let k = 0; k < 15; k++) { const a = Math.random() * 6.2832, q = r * (.88 + Math.random() * .14), x = o.x + Math.cos(a) * q, z = o.z + Math.sin(a) * q; if (blockAt(x, o.y + 4, z)) continue // it only goes where the streets are
      const s = 15 * Math.exp(-o.t * .8); spray(x, o.y + 3 + Math.random() ** 2 * 30, z, Math.cos(a) * s, 2 + Math.random() * 3, Math.sin(a) * s, { size: 13, end: 24 + Math.random() * 12, life: 3.4 + Math.random() * 2.6, color: [0xcfb8a4, 0xb8a090, 0xdcc9b2][k % 3], drag: .5, spin: 0 }) } }
  if ((hanging -= dt) > 0 && on && f.speed > 40) stir(f.pos, v.copy(f.vel).normalize(), 17, 34)
}

// A convoy of fuel trucks is a fuse
hooks.fuel = d => { details.fuses.push({ p: new THREE.Vector3(d.x, d.y + 1, d.z), t: 0, ...d.fuel }) }
function stepFuse(dt) {
  for (let i = details.fuses.length; i--;) { const o = details.fuses[i]; o.t -= dt
    if (o.from) { const c = life.roads.carAt(o.l, o.i); o.p.set(c.x, c.y + 1, c.z); const k = 1 - Math.max(0, o.t) / .42; v.lerpVectors(o.from, o.p, k); fire(v.x, v.y, v.z, 2, 4, .5) } // it runs along the road
    if (o.t > 0) continue
    details.fuses.splice(i, 1); const p = o.p.clone()
    for (const n of [o.i - 1, o.i + 1]) if (life.roads.full(o.l, n)) { const c = life.roads.carAt(o.l, n), q = new THREE.Vector3(c.x, c.y + 1, c.z); if (q.distanceTo(p) < 110 && !details.fuses.some(e => e.l === o.l && e.i === n)) details.fuses.push({ p: q, l: o.l, i: n, t: .42, from: p }) }
    life.roads.spend(o.l, o.i); explode(p, 30) } // its own truck is gone by then, or it would go up twice
}

// Somebody was in there: about half of them get out, and have something to say to whoever flies past
const fist = new Build(); box(fist, 0, .75, 0, .4, 1.5, .4, 0xa8a060); box(fist, 0, 1.6, 0, .55, .5, .55, 0xf3e4cf)
hooks.bailed = e => {
  if (e.p.y > HIGH || e.p.y < 45 || Math.random() < .5) return
  let m = details.men.find(m => !m.on); if (!m) { if (details.men.length > 2) return; m = { model: pilotModel(), p: new THREE.Vector3(), v: new THREE.Vector3() }; m.arm = fist.mesh(makeMat(0xffffff)); m.arm.position.set(.95, .5, 0); m.arm.scale.setScalar(1.5); m.model.o.add(m.arm); details.men.push(m) }
  Object.assign(m, { on: true, t: 0, cross: 0, down: 0 }); m.p.copy(e.p); m.v.copy(e.v).multiplyScalar(.3).setY(34)
}
function stepMen(dt, t, f, on) {
  for (const m of details.men) { if (!m.on) continue
    m.t += dt; m.cross -= dt; const { p } = m, y = surface(p.x, p.z), flat = m.down > 0
    if (!flat) { m.v.y += ((m.t > 1.2 ? -9 : -60) - m.v.y) * Math.min(1, dt * (m.t > 1.2 ? 2.5 : .7)); m.v.x *= 1 - dt * .7; m.v.z *= 1 - dt * .7; p.addScaledVector(m.v, dt); if (p.y < y) { p.y = y; m.down = dt } } else if ((m.down += dt) > 9) { m.on = m.model.o.visible = false; continue }
    const d = on ? p.distanceTo(f.pos) : 999; if (d < 55 && m.cross <= 0) { m.cross = 4; m.v.x += f.vel.x * .06; m.v.z += f.vel.z * .06 } // the wind of it as well
    const mad = m.cross > 0; m.model.pose(p, flat ? v.set(m.v.x, 0, m.v.z) : m.v, t, dt, m.t > 1.2, false); if (flat) m.model.o.children[0].visible = false
    if (mad) m.model.o.rotation.y = Math.atan2(p.x - f.pos.x, p.z - f.pos.z)
    m.arm.visible = mad; m.arm.rotation.set(-.35 + Math.sin(t * 17) * .4, 0, -.25) }
}

// Nearly dead: the engine, the guns and the radio go quiet, and there is only the wind and a heartbeat. The next kill brings everything back
let spent = false
export function heard(k) { if (k === 'kill' && details.hush) { details.hush = false; spent = true; sfx.hush(0); sfx.ignite(); jolt(.8); buzz(120, 1) } }
function stepHush(f, on) {
  if (player.hp > 40) { if (nearly && player.hp > 95) { nearly = false; saved.patch = worn()[0] + 1; save() } spent = false }
  const low = on && !f.tank && player.hp > 0 && player.hp <= 20; if (low) nearly = true; if (!on) nearly = false
  const now = low && !spent; if (now !== details.hush) sfx.hush(+(details.hush = now))
}
let nearly = false

// Dirt. It comes from where the jet has been, and rain, the sea or the ground crew take it off again
function stepFilth(dt, f, on, model, wet, parked) {
  const d = details.filth, u = model.material?.coat?.filth?.value; if (!u) return
  if (on && !f.tank && f.pos.y < HIGH) { const s = under(f), up = f.pos.y - s.h, go = f.speed > 60
    d.soot = Math.min(1, d.soot + (gun.hot > .3 ? gun.hot * dt / 22 : 0)); if (go && up < 26 && s.wet) d.salt = Math.min(1, d.salt + dt / 22); if (up < (f.landed ? 6 : 22) && !s.wet && f.speed > 25 && !parked) d.dust = Math.min(1, d.dust + dt / (f.landed ? 30 : 38)) }
  const wash = parked ? dt / 5 : wet > .35 ? dt * wet / 9 : 0; if (wash) for (const k in d) d[k] = Math.max(0, d[k] - wash)
  if (saved.patch && saved.patch !== worn()[0] + 1) { saved.patch = 0; save() } // painted over
  u.set(d.soot, d.salt, d.dust, saved.patch ? 1 : 0)
}
export function clearDetails() { trail.length = details.waves.length = details.fuses.length = 0; sea.visible = false; for (const m of details.men) m.on = m.model.o.visible = false }
// Parked: the engine winds down (audio.js), its glow fades (jet.js) and the hot metal ticks, slower and slower. f.rest: seconds since it came to a stop, f.warm: 0 to 1, how hot it still is
let tock = 0
function stepCool(dt, f, on) {
  const s = f.spec, still = on && !f.tank && !s.foot && !s.heli && !s.rocket && f.landed && f.speed < 1 && f.throttle < .05
  f.rest = still ? (f.rest ?? 9) + dt : 0; f.warm = (f.warm ?? 0) + (still ? -f.warm / 9 : Math.max(((f.cut > 0 ? 0 : burn(f)) - (f.warm ?? 0)) / 6, -f.warm / 30 || 0)) * dt
  if (f.rest > .8 && f.warm > .05 && (tock -= dt) <= 0) { tock = (.07 + Math.random() * .22) / (f.warm + .12); sfx.cooling(.5 + f.warm) }
}
// on: this player is in the air or on the ground, and alive. alone: not in a room
export function stepDetails(dt, t, f, on, alone, model, parked) {
  const air = on && !f.landed && !f.tank && f.pos.y < HIGH
  stepSea(dt, f, air); stepBlast(dt, f, on && !f.tank && f.pos.y < HIGH, alone); stepWaves(dt, f, air); stepFuse(dt); stepMen(dt, t, f, on); stepHush(f, on); stepFilth(dt, f, on, model, clock.storm, parked); stepCool(dt, f, on); stepAlarms(f.pos)
}
