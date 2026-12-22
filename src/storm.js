// Storms: when they come, the rain, the lightning and the rough air. All of it follows from the shared time, so a room needs no messages.
import * as THREE from 'three'
import { scene, camera, clock } from './render.js'
import { sky } from './clouds.js'
import { hash, height } from './height.js'
import * as sfx from './audio.js'

const EVERY = 420, LASTS = 130, BOLTS = 7, CELL = 3600 // seconds, and how much land gets a strike of its own
const ease = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x) }
export function stormAt(now) { // 0 to 1: one storm in every seven minutes, never at the same point
  const n = Math.floor(now / EVERY), t = now - n * EVERY - 130 - hash(n % 9973, 7) * 130
  return ease(t / 28) * ease((LASTS - t) / 28)
}
export function strikeNear(now, p, out = {}) { // the closest strike of the last few seconds; never more often than every 3.5
  const n = Math.floor(now / BOLTS), k = n % 9973, age = now - n * BOLTS - hash(k, 3) * BOLTS / 2; out.age = 99
  let best = 1e9
  for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) {
    const a = Math.floor(p.x / CELL) + i, b = Math.floor(p.z / CELL) + j, x = (a + hash(a, b, k)) * CELL, z = (b + hash(a, b, k + 5000)) * CELL, d = Math.hypot(x - p.x, z - p.z)
    if (age >= 0 && d < best) { best = d; Object.assign(out, { n, x, z, d, age }) }
  }
  return out
}

const DROPS = 900, BOX = 90, seeds = new Float32Array(DROPS * 6), ends = new Float32Array(DROPS * 2)
for (let i = 0; i < DROPS; i++) { for (let k = 0; k < 3; k++) seeds[i * 6 + k] = seeds[i * 6 + 3 + k] = Math.random() * BOX; ends[i * 2 + 1] = 1 }
const rain = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, uniforms: { shift: { value: new THREE.Vector3() }, tail: { value: new THREE.Vector3() }, k: { value: 0 }, tint: { value: new THREE.Color() } },
  vertexShader: `attribute float end;uniform vec3 shift,tail;varying float a;void main(){vec3 p=mod(position+shift,${BOX}.)-${BOX / 2}.;a=smoothstep(6.,14.,length(p))*(1.-end*.6);gl_Position=projectionMatrix*viewMatrix*vec4(cameraPosition+p-tail*end,1.);}`,
  fragmentShader: 'uniform float k;uniform vec3 tint;varying float a;void main(){if(a<.01)discard;gl_FragColor=vec4(tint,a*k);}',
}))
rain.geometry.setAttribute('position', new THREE.BufferAttribute(seeds, 3)); rain.geometry.setAttribute('end', new THREE.BufferAttribute(ends, 1))
rain.frustumCulled = rain.visible = false; rain.renderOrder = 3; scene.add(rain)

const JAGS = 14, bolt = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xf4f6ff, transparent: true, fog: false }))
bolt.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(JAGS * 3 * 6), 3)); bolt.frustumCulled = bolt.visible = false; scene.add(bolt)
function drawBolt(s) { // three strands close together, so it still shows from far away
  const a = bolt.geometry.attributes.position, y0 = Math.max(0, height(s.x, s.z)), k = s.n % 997; let o = 0
  const at = (i, w) => a.setXYZ(o++, s.x + (hash(i, k, 1) - .5) * 90 * (i < JAGS) + w, 560 + (y0 - 560) * i / JAGS, s.z + (hash(i, k, 2) - .5) * 90 * (i < JAGS) + w)
  for (const w of [-1.5, 0, 1.5]) for (let i = 0; i < JAGS; i++) { at(i, w); at(i + 1, w) }
  a.needsUpdate = true
}

export const weather = { hold: null, strike: { age: 99 } } // hold: a fixed strength, for the tests
let drawn = -1, heard = -1, was = 0
const cam = new THREE.Vector3(), roll = new THREE.Quaternion(), AXIS = new THREE.Vector3(0, 0, 1)
export function calm() { clock.storm = 0; rain.visible = bolt.visible = false; sky.flash.w = 0; weather.strike.age = 99 }
export function stepStorm(now, dt, f, level) {
  const s = clock.storm = weather.hold ?? stormAt(now), jump = Math.abs(now - was) > 2; was = now
  sky.drift = now * 7
  if (s < .02) return calm()
  const l = strikeNear(now, f.pos, weather.strike)
  if (jump) heard = l.n // no thunder left over from before joining
  const on = s > .5 && l.age < 2, glow = on ? Math.min(1, l.age / .09) * Math.exp(-Math.max(0, l.age - .09) * 3.5) : 0 // one swell that fades, never a flicker
  sky.flash.set(l.x ?? 0, 640, l.z ?? 0, glow * 1.3)
  if (on && drawn !== l.n) { drawn = l.n; drawBolt(l) }
  bolt.visible = on && l.age < .45; bolt.material.opacity = Math.min(1, glow * 1.4)
  if (s > .5 && l.n !== heard && l.age < BOLTS) { heard = l.n; sfx.thunder(cam.set(l.x, 400, l.z)) } // the sound takes its time to arrive by itself
  const u = rain.material.uniforms, wet = s * (1 - ease((camera.position.y - 480) / 260)) // it falls out of the clouds, so above them it is dry
  rain.visible = wet > .03; rain.geometry.setDrawRange(0, level > 1 ? DROPS : DROPS * 2)
  const m = v => (v % BOX + BOX) % BOX, c = camera.position
  u.shift.value.set(m(now * 9 % BOX - c.x), m(-now * 62 % BOX - c.y), m(-c.z))
  u.tail.value.set(9, -62, 0).addScaledVector(f.vel, -1).multiplyScalar(.022); u.k.value = wet * .5
  u.tint.value.setRGB(.5, .56, .68).multiplyScalar(1 - clock.dark * .6)
}
export function rough(f, t, dt, up) { // bumps and a slight rock that average out to nothing, and never near the ground. Returns how hard this moment is
  const k = clock.storm * ease((up - 90) / 160); if (k < .02) return 0
  const a = Math.sin(t * 1.9) * Math.sin(t * .67 + 1) + .5 * Math.sin(t * 4.3)
  f.pos.y += a * k * 3.5 * dt; f.q.multiply(roll.setFromAxisAngle(AXIS, Math.cos(t * 1.37) * Math.sin(t * .53) * k * .05 * dt))
  return k * Math.max(0, a - .8)
}
