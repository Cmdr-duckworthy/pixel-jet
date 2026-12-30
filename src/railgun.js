// The railguns: one down the middle of the station's strip, one up a ramp at the moon base. Each throws the space plane at the other, or at a world further out: the further, the faster.
// main.js calls stepRail() instead of flying while gun.on, and showRail() once per picture
import * as THREE from 'three'
import { scene, camera, NOISE, far, warmDeep } from './render.js'
import { MOON, aloft } from './lunar.js'
import { world, WORLDS } from './worlds.js'
import { dress } from './planet.js'
import { station, place, onStrip, model as halo } from './station.js'
import * as luna from './moonbase.js'
import { topAt } from './flight.js'
import * as sfx from './audio.js'
import { say, jolt, buzz } from './fx.js'

const LOAD = 3, MACH = 222, MOVE = 66600, PUSH = 3600, { smoothstep, clamp } = THREE.MathUtils // seconds to load it, how fast it really moves at most (Mach 300; the worlds share one place, so the rest is streaks and waiting), and how hard it shoves on the rail
export const mach = i => Math.round(300 * (WORLDS[Math.max(0, i)]?.far ?? 1) ** .75 / 50) * 50 // to the moon or home 300
export const gun = { dock: null, free: true, on: false, stage: 0, t: 0, s: 0, v: 0, moon: false, to: 0, far: false, wait: 0, u: 0 } // stage 0: loading, 1: on the rail, 2: on the way. to: the world it aims at, 0 is the moon or home, whichever is at the other end. far: it may aim past those. dock: it is the one on a station of their own, see yard.js, or beside a colony, see ramp.js. wait: seconds left in the middle. u: how much of the way is done. near: where that way ends, see convoy.js
const start = new THREE.Vector3(), turn = new THREE.Quaternion(), dir = new THREE.Vector3(), aim = new THREE.Vector3(), a = new THREE.Vector3(), c = new THREE.Vector3(), up = new THREE.Vector3(), look = new THREE.Matrix4(), q = new THREE.Quaternion(), O = new THREE.Vector3()
let hum = 0
export const canRail = f => gun.free && !gun.on && !!f.spec.orbit && !!f.landed && f.speed < 4 && (onStrip(f.pos) || luna.onStrip(f.pos) || !!gun.dock)
const long = () => gun.dock ? gun.dock.long ?? 1130 : gun.moon ? luna.railLong : 1300
const track = (s, out) => gun.dock?.rail ? gun.dock.rail(s, out) : gun.dock ? out.copy(gun.dock.p).add(a.set(0, 0, 400 - s)) : gun.moon ? luna.rail(s, out).setY(out.y + MOON) : out.copy(place(0, 0, 620 - s)) // where the rail is, s units along
function along(s, out) { track(s, c); return track(s + 2, out).sub(c).normalize() }
const face = (f, d, k) => { up.set(0, 1, 0).applyQuaternion(f.q); if (Math.abs(d.y) < .97) up.lerp(a.set(0, 1, 0), .04 + (gun.stage < 2 ? .9 : 0)); look.lookAt(O, d, up); f.flat.copy(f.q.slerp(q.setFromRotationMatrix(look), k)) } // flat: what the chase camera follows in space
const target = () => { if (gun.to) { dress(gun.to); warmDeep() } say('AIMED AT ' + (gun.to ? gun.name?.(gun.to) ?? 'A NEW WORLD' : gun.moon ? 'HOME' : 'THE MOON')) }
export function fireRail(f, to = 0) { gun.moon = aloft(f.pos.y); Object.assign(gun, { on: true, stage: 0, t: 0, s: 0, v: 0 }); track(0, c); start.subVectors(f.pos, c); turn.copy(f.q); hum = 0; f.landed = false; f.wheels = true; f.throttle = 0; gun.u = 0; gun.to = gun.far ? to : 0; target(); sfx.clunk(); buzz(30) }
export function stopRail() { gun.on = false }
export function stepRail(dt, f, { punch }) {
  const g = gun; g.t += dt; f.space = true; f.retro = 0; f.sink = 0
  if (g.stage === 0) { // it slides over to the start of the rail while the coils charge
    const k = smoothstep(g.t, 0, LOAD * .6), old = c.copy(f.pos).clone(); track(0, c); f.pos.copy(c).addScaledVector(start, 1 - k); f.pos.y += f.spec.stand * k; along(0, dir); face(f, dir, k * .12)
    f.vel.subVectors(f.pos, old).divideScalar(dt).sub(g.moon || g.dock ? O : station.v); f.speed = 0; f.throttle = g.t / LOAD * .5; jolt(g.t / LOAD * .22)
    if ((hum -= dt) <= 0) { hum = .22; sfx.beep(110 * 2 ** (g.t / LOAD * 2.4), .26, .05 + g.t / LOAD * .05) }
    if (g.t < LOAD) return
    g.stage = 1; f.throttle = 1; f.kick = .9; sfx.ignite(); sfx.cannon(); punch(16); jolt(1); buzz(160, 1); return
  }
  f.throttle = 1; f.wheels = false; f.gear = Math.max(0, f.gear - dt * 3); f.kick = Math.max(0, f.kick - dt)
  if (g.stage === 1) {
    g.v += PUSH * dt; g.s += g.v * dt; jolt(.5); along(Math.min(g.s, long()), dir); track(g.s, f.pos).y += f.spec.stand; face(f, dir, 1); f.vel.copy(dir).multiplyScalar(f.speed = g.v)
    if (g.s >= long()) { g.stage = 2; g.t = 0; g.wait = g.to ? 1.6 * Math.sqrt(WORLDS[g.to].far) : 0; g.y = f.pos.y }
    return
  }
  // On the way. Past the middle it slows down for the other end, where it is let go lined up with the strip
  const there = g.to ? world.i === g.to : aloft(f.pos.y) !== g.moon, TOP = mach(g.to) * MACH; let d = Infinity, soft = false
  if (g.to) { if (there) { g.near(aim); d = aim.distanceTo(f.pos); soft = aim.y < MOON + 26000 } else aim.set(f.pos.x * .98, 1e6, f.pos.z * .98) } // let go high up: there is a planet to look at first. soft: or close to the ground, and slowly
  else if (g.moon) { if (there) { aim.copy(place(0, 170, 1700)); d = aim.distanceTo(f.pos); aim.copy(place(0, 170 + d * .06, 1700 + d * .4)) } else aim.set(f.pos.x * .98, 1e6, f.pos.z * .98) }
  else if (there) { aim.set(0, MOON + 1500, 4200); d = aim.distanceTo(f.pos); aim.y += d * .15; aim.z += d * .32 } else aim.set(f.pos.x * .98, 1e6, f.pos.z * .98)
  const most = Math.max(soft ? 320 : g.to ? 2200 : g.moon ? 220 : 420, d * 1.7), fast = g.v >= TOP, mid = g.moon ? 550000 : 250000 // most: how fast it may still go this close to the end
  g.v = most < g.v ? g.v + (most - g.v) * (1 - Math.exp(-dt * 9)) : Math.min(g.v + TOP / 1.4 * dt, TOP); if (!fast && g.v >= TOP) say('MACH ' + mach(g.to))
  let move = Math.min(g.v, most, MOVE); if (!there && g.wait > 0 && f.pos.y > mid) { g.wait -= dt; move = 0 }
  if (there) { g.d ??= d; g.u = Math.max(g.u, 1 - (g.to ? .3 : .5) * Math.min(1, d / g.d)) } else { g.d = null; g.u = (g.to ? .3 : .5) * clamp((f.pos.y - g.y) / (mid - g.y), 0, 1) + (g.to ? .4 * (1 - g.wait / (1.6 * Math.sqrt(WORLDS[g.to].far))) : 0) }
  f.throttle = g.v < TOP && d < 1e6 ? .25 : 1; f.retro = d < 22000 ? .8 : 0
  dir.copy(f.vel).normalize().lerp(a.subVectors(aim, f.pos).normalize(), 1 - Math.exp(-dt * Math.min(3, g.t * 2))).normalize(); if (g.v > 9000) jolt(.12)
  f.vel.copy(dir).multiplyScalar(Math.max(move, 1)); f.speed = g.v; f.pos.addScaledVector(f.vel, dt); face(f, dir, .3) // the number shows what the world is worth, not what it moves
  if (d < (g.to && !soft ? 2500 : 350) || g.t > 60) { g.on = false; f.speed = move; f.throttle = Math.sqrt(move / topAt(f.pos.y)); f.kick = 0; f.retro = 0; say(g.to ? gun.name?.(g.to) ?? 'A NEW WORLD' : g.moon ? 'BACK AT HALO' : 'THE MOON'); sfx.fanfare(); buzz(40) }
}

// Lights along the rails: a slow pulse, then faster and brighter as it charges. Ahead of the plane they light up as it goes
const t = { value: 0 }, power = { value: 0 }
export const strips = (n, at, coils) => { // two lines of lights along a track, and one up each arm of its coils
  const p = [], s = [], A = new THREE.Vector3(), B = new THREE.Vector3()
  for (let i = 0; i < n * 25 - 1; i += 25) { at(i, A); at(i + 25, B); for (const e of [-1, 1]) for (const [o, x, l] of [[A, 5, 0], [A, 6.6, 0], [B, 6.6, 25], [A, 5, 0], [B, 6.6, 25], [B, 5, 25]]) { p.push(o.x + e * x, o.y + .8, o.z); s.push(i + l) }
    if (coils) { const l = B.distanceTo(A), y = -(B.z - A.z) / l, z = (B.y - A.y) / l, w = i % 50 ? 0 : 5; for (const e of [-1, 1]) for (const [x, h, o] of [[8.2, -3, 0], [11.2, 9, 0], [11.2, 9, 1], [8.2, -3, 0], [11.2, 9, 1], [8.2, -3, 1]]) { const k = (o - .5) * w * 2; p.push(A.x + e * x, A.y + h * y + k * z, A.z + h * z - k * y); s.push(i) } } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('s', new THREE.Float32BufferAttribute(s, 1))
  return new THREE.Mesh(g, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t, k: power }, vertexShader: 'attribute float s;varying float v;void main(){v=s;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t,k;varying float v;${NOISE}\nvoid main(){float w=fract(v/160.-t*(.35+k*3.)),b=max(step(w,.12+k*.5),step(.97,k)),g=step(.5,fract(v/12.5));gl_FragColor=vec4(b>.5?(k>.6?hex(0xfffdf5):hex(0x7fe8ff)):mix(hex(0x1c2850),hex(0x34507a),g),1.);}` }))
}
const line = strips(52, (s, o) => o.set(0, 0, 620 - s)); halo.add(line)
export const glow = strips(Math.floor(luna.railLong / 25), luna.rail, true); luna.model.add(glow)
// That fast there is nothing out there to rush past, so streaks do
const tube = new THREE.CylinderGeometry(26, 26, 900, 40, 1, true).rotateX(Math.PI / 2), fast = { value: 0 }, flow = { value: 0 }; let seen = 0
const streaks = new THREE.Mesh(tube, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, uniforms: { t: flow, k: fast }, vertexShader: 'varying vec2 a;void main(){a=vec2(uv.x,position.z);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float t,k;varying vec2 a;${NOISE}\nvoid main(){float c=floor(a.x*90.),r=hs(vec2(c,3.)),z=fract(a.y/(260.+r*300.)-t*(2.2+r*2.)+r*9.);if(r>k*.6||abs(fract(a.x*90.)-.5)>.16||z>.34)discard;gl_FragColor=vec4(z<.05||r<.1?hex(0xfffdf5):r<.35?hex(0xcbe8ff):hex(0x4f8cff),1.);}` }))
streaks.frustumCulled = false; streaks.visible = false; streaks.renderOrder = 1; scene.add(streaks)
export function showRail(f, now) {
  line.visible = gun.free; glow.visible = gun.free || luna.site.busy === 'power'; t.value = now % 500; power.value = luna.site.busy === 'power' ? 1 : !gun.on ? 0 : gun.stage ? 1 : gun.t / LOAD; fast.value = (gun.on ? 1 : (f.burn ?? 0) * .7) * clamp((f.speed - 3000) / 12000, 0, 1)
  far.trip.value = gun.on && gun.to && !world.i ? smoothstep(f.pos.y - MOON, 400, 26000) : 0 // the planet comes out of the dark over the moon
  flow.value = (flow.value + clamp(now - seen, 0, .1) * Math.sqrt(Math.max(1, f.speed / 22200))) % 500; seen = now; streaks.visible = fast.value > .02; if (streaks.visible) { streaks.position.copy(camera.position); streaks.quaternion.setFromUnitVectors(a.set(0, 0, -1), dir.copy(f.vel).normalize()) }
}
