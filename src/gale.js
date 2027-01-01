// Storms off the sun. First the picture starts to snow, because the fast particles hit the camera before anything else arrives. Then the front comes through, and a wind of fire blows away from the sun.
// The way through is the one real crews use: put the engine between you and the sun. Nose to it, it burns the hull and knocks the power out; tail to it, it only pushes. Nobody can hold a lock in it, so it is also a place to hide.
// main.js calls stepGale() once per step and drawGale() once per picture
import * as THREE from 'three'
import { scene, camera, skyUniform, grit } from './render.js'
import { MOON, aloft } from './lunar.js'
import { world } from './worlds.js'
import { station } from './station.js'
import { yard } from './yard.js'
import { detail } from './world.js'
import { hurt, jolt, buzz, spark, say, flying, foes } from './fx.js'
import { speak } from './radio.js'
import * as sfx from './audio.js'

const V = () => new THREE.Vector3(), R = n => (Math.random() - .5) * 2 * n, { min, max, random, sin, cos } = Math, ease = x => THREE.MathUtils.smoothstep(x, 0, 1)
const WARN = 9, BLOW = 46, FADE = 7
// k: how hard it blows, 0 to 1. t: seconds since the first snow, or -1. bare: how much of it gets at the player, 0 with the tail to the sun. hold: a fixed strength, for the tests. sun: where it comes from
export const gale = { k: 0, t: -1, wait: 170 + random() * 160, bare: 0, hold: null, sun: V(), begin() { gale.t = 0; speak('SPACE WEATHER', "BIG FLARE COMING OFF THE SUN. GET YOUR TAIL TO IT OR YOU'LL COOK"); sfx.quake(undefined, .5) } }
const nose = V(), a = V(), b = V(); let arc = 3, tick = 0
function findSun(y) { // the same turn as away() in space.js, the other way round: on the moon's side the whole sky leans over
  const s = gale.sun.fromArray(skyUniform.value, 30); if (!aloft(y)) return s
  const n = 1.326 * (1 - THREE.MathUtils.smoothstep(y - MOON, 3000, 90000)), C = cos(n), S = sin(n), { y: u, z: w } = s; s.y = -C * u - S * w; s.z = S * u - C * w; return s
}
const lee = p => [station.built && station.p, yard.near && yard.dock?.p].some(s => s && s.distanceTo(p) < 900) // behind something that big
export const calmGale = () => { gale.t = -1; gale.k = gale.bare = grit.value.y = grit.value.z = 0; streaks.visible = false; if (gale.wait < 60) gale.wait = 60 + random() * 120 }
export function stepGale(dt, f, alive, on) { // on: a storm may come. One that is blowing goes on until they leave space
  const g = gale; if (!f.space || world.i && world.card.air > .05 && aloft(f.pos.y) && f.pos.y - MOON < 9000) { if (g.t >= 0 || g.k) calmGale(); return }
  if (g.hold === null) {
    if (g.t < 0) { if (!alive || !on || (g.wait -= dt) > 0) return; g.begin() }
    const was = g.t; g.t += dt; g.k = ease((g.t - WARN) / 2) * (1 - ease((g.t - WARN - BLOW) / FADE)); grit.value.y = max(g.k * .55, min(1, g.t / WARN) * .35 * +(g.t < WARN + 2))
    if (was < WARN && g.t >= WARN) { say('SOLAR STORM'); sfx.sonic(); sfx.thunder(); jolt(1.3); buzz(160, 1) }
    if (g.t > WARN + BLOW + FADE) { g.wait = 260 + random() * 260; return calmGale() }
  } else { g.k = g.hold; grit.value.y = g.k * .55 }
  grit.value.z = g.k * (detail.saver || detail.calm ? .3 : .75); findSun(f.pos.y); if (!g.k) return
  nose.set(0, 0, -1).applyQuaternion(f.q); const face = nose.dot(g.sun), safe = lee(f.pos) || f.landed
  g.bare = safe ? 0 : g.k * ease((face + .55) / 1.2)
  if (!alive) return
  if (!safe) { f.pos.addScaledVector(g.sun, -g.k * 90 * dt); if (tick % 5 === 0) jolt(.1 * g.k + .3 * g.bare) } // it carries everything along
  if (++tick % 6 === 0) for (const m of flying) if (m.life > 0 && m.foe && m.lock && g.k > .5) { m.lock = null; m.fooled = true } // their missiles lose you
  if (g.bare > .3) {
    if (tick % 30 === 0) hurt(1.7 * g.bare, null, f.pos)
    if (random() < g.bare * .5) { a.set(random() < .5 ? -5 : 5, 0, 2).applyQuaternion(f.q).add(f.pos); spark(a.x, a.y, a.z, f.vel.x + R(30), f.vel.y + R(30), f.vel.z + R(30), { size: .5 + random() * .7, life: .14, g: 0, color: random() < .5 ? 0xfffdf5 : 0x9fb8ff }) } // it crawls along the wing tips
    if ((arc -= dt * g.bare) < 0) { arc = 7 + random() * 6; if (!(f.cut > 0)) { f.strike(1.6); a.copy(f.pos); sfx.snap(a) } }
  }
  if (tick % 60 === 0) for (const e of foes) if (e.hp > 0 && !e.boss && random() < .12 * g.k) e.cut = 2
}

// What there is to see of it: threads of burning gas, drawn out along the way they go, and much too fast for anything else
const N = 170, BOX = 900, seed = Array.from({ length: N }, () => ({ p: V().set(R(BOX), R(BOX), R(BOX)), l: 90 + random() ** 2 * 520, w: 1 + random() ** 3 * 7, v: 1500 + random() * 1700 }))
const streaks = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({ fog: false }), N); streaks.frustumCulled = false; streaks.visible = false; streaks.renderOrder = 1; scene.add(streaks)
const HUES = [0xfffdf5, 0xffe9a0, 0xf08a50, 0xd9542f, 0x8f2a30].map(h => new THREE.Color(h)); seed.forEach((s, i) => streaks.setColorAt(i, HUES[s.w > 3 ? 3 + i % 2 : i % 4]))
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Z = V().set(0, 0, 1), S = V()
let then = 0
export function drawGale(now) {
  const dt = min(.1, max(0, now - then)), { k, sun } = gale; then = now; streaks.visible = k > .02; if (!k) return
  Q.setFromUnitVectors(Z, sun); const n = streaks.count = Math.ceil(N * k * (detail.saver ? .35 : detail.level > 1 ? .6 : 1)), eye = camera.position
  for (let i = 0; i < n; i++) {
    const { p, l, w, v } = seed[i]; p.addScaledVector(sun, -v * dt); for (const c of ['x', 'y', 'z']) p[c] = ((p[c] + BOX) % (BOX * 2) + BOX * 2) % (BOX * 2) - BOX
    b.copy(p); const side = b.addScaledVector(sun, -b.dot(sun)).length(); if (side < 45) p.addScaledVector(side > 1 ? b.divideScalar(side) : b.set(0, 1, 0), 60) // never right through the camera
    streaks.setMatrixAt(i, M.compose(a.copy(p).add(eye), Q, S.set(w, w, l * k)))
  }
  streaks.instanceMatrix.needsUpdate = true
}
