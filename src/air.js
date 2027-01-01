// The air and the ground's mood: cloud shadows, mist in the valleys, sun shafts, hot air that shimmers, wet streets, and what drifts about in the air. Shaders read `mood`, `heat` and `shaft` in render.js; this file only sets them
import * as THREE from 'three'
import { HIGH, burn } from './flight.js'
import { camera, clock, heat, mood, passes, shaft, skyUniform, W, H } from './render.js'
import { sky, cloudy } from './clouds.js'
import { aloft } from './lunar.js'
import { detail, ground, gust } from './world.js'
import { cityDist, CITY } from './height.js'
import { under } from './wash.js'
import { season } from './season.js'
import { embers, spark, spray } from './fx.js'
import { stepShine } from './shine.js'
import { streak, showRubber } from './rubber.js'
import * as sfx from './audio.js'

const tone = new THREE.Color(), v = new THREE.Vector3(), w = new THREE.Vector3(), R = (a = 1) => (Math.random() - .5) * 2 * a, { smoothstep: ss, clamp } = THREE.MathUtils
export const wet = { k: 0 } // how wet the ground is: a storm soaks it in half a minute, and it takes two to dry
let was = 0, me = null, seat = false, fresh = 0
const onScreen = p => { v.copy(p).applyMatrix4(camera.matrixWorldInverse); const deep = -v.z; v.applyMatrix4(camera.projectionMatrix); return deep > 1 ? deep : 0 } // leaves it in v, -1 to 1
function warmAir(h, p, wide, bend) { // p: a hot place in the world
  h.w = 0; const deep = onScreen(p); if (!deep || Math.abs(v.x) > 1.3 || Math.abs(v.y) > 1.3) return
  h.set((v.x * .5 + .5) * W, (v.y * .5 + .5) * H, clamp(wide * camera.projectionMatrix.elements[5] * H / 2 / deep, 4, 90), bend * Math.min(1, 700 / deep))
}
passes.push(level => {
  const s = skyUniform.value, low = camera.position.y < HIGH && !aloft(camera.position.y), rich = low && !detail.saver, fine = rich && level < 2, dt = clamp(clock.t - was, 0, 1); was = clock.t; camera.updateMatrixWorld() // fine: what goes first when pictures run late
  wet.k = season.snow ? 0 : clamp(wet.k + (clock.storm > .45 ? dt / 30 : -dt / 120), 0, 1)
  // no shadows by night, when nobody would see them
  mood[0] = sky.drift % 8192; mood[1] = rich ? .5 * (1 - clock.storm) * Math.max(0, 1 - clock.dark * 1.6) : 0; mood[2] = .44; mood[3] = .54
  const dawn = ss(clock.t, 455, 505) * (1 - ss(clock.t, 545, 610))
  mood[4] = rich ? .013 * Math.max(dawn, wet.k * .45) * (1 - clock.storm) : 0; mood[5] = rich ? wet.k : 0; mood[6] = fine ? 1 : 0
  const g = gust.value; mood[11] = 0; if (fresh > 0 && me && me.pos.y - Math.max(0, ground(me.pos.x, me.pos.z)) < 90) { mood.set([...me.pos, 560], 8); mood.set([g[1].x, g[1].y, g[1].z], 12) }
  shaft.z = 0
  if (fine && s[31] > -.02 && s[31] < .3 && clock.dark < .7 && onScreen(w.set(s[30], s[31], s[32]).multiplyScalar(2000).add(camera.position)) && Math.abs(v.x) < 1.5 && Math.abs(v.y) < 1.5)
    shaft.set((v.x * .5 + .5) * W, (v.y * .5 + .5) * H, .25 * (1 - clock.storm) * (1 - ss(s[31], .2, .3)) * (1 - ss(Math.max(Math.abs(v.x), Math.abs(v.y)), 1, 1.5)), shaft.w)
  heat[0].w = heat[1].w = 0
  if (fine && !detail.calm) {
    if (fresh > 0 && me && !seat && !me.spec.prop && !me.tank && !me.spec.foot && !(me.cut > 0)) warmAir(heat[0], w.set(0, .4, 11).applyQuaternion(me.q).add(me.pos), 4.5, .5 + burn(me) * .9)
    let best = null, near = 700; for (const e of embers) { const d = e.p.distanceTo(camera.position); if (d < near) { near = d; best = e } }
    if (best) warmAir(heat[1], w.copy(best.p).setY(best.p.y + 16), 17, 1.3)
  }
  fresh--
})

const few = () => (1 - detail.level * .2) * (detail.saver ? .4 : 1) * (detail.calm ? .5 : 1)
export function stepAir(dt, f, alive, inside) {
  me = alive ? f : null; seat = inside; fresh = 3; stepShine(f, alive, inside); showRubber(f.pos)
  const cam = camera.position; if (!alive || cam.y > HIGH) return
  const speed = f.vel.length(), k = few() * dt, up = cam.y - Math.max(0, ground(cam.x, cam.z)); v.copy(f.vel).divideScalar(speed || 1)
  const ahead = (near, far, wide) => { const d = near + Math.random() * far; return w.set(cam.x + v.x * d + R(wide), cam.y + v.y * d + R(wide * .6), cam.z + v.z * d + R(wide)) }
  if (speed > 110 && cloudy(cam) && Math.random() < k * 40) { const p = ahead(speed * .35, speed * .5, 34); spark(p.x, p.y, p.z, -v.x * 40, -v.y * 40, -v.z * 40, { size: .2 + Math.random() * .35, long: .3 + Math.random() * .3, life: .5, color: tone.set(clock.storm > .5 ? 0x9d8887 : 0xf9f4f3).multiplyScalar(clock.dim) }) } // torn off the cloud
  if (f.landed) wetRun(f)
  if (up > 130) return
  if (speed > 130 && Math.random() < k * 22 * Math.min(1, speed / 220)) { const p = ahead(speed * .3, speed * .5, 26); if (p.y > ground(p.x, p.z) + 1) spark(p.x, p.y, p.z, -v.x * 60, -v.y * 60, -v.z * 60, { size: .07, long: .13, life: .45, color: tone.set(0xf3e4cf).multiplyScalar(clock.dim) }) } // the air itself, rushing past
  if (clock.storm < .4 && Math.random() < k * 26) { // what the season has in the air: petals, seeds, leaves, snow
    const p = ahead(18 + speed * .35, 40 + speed * .6, 44), h = ground(p.x, p.z); if (h <= 0 || cityDist(p.x, p.z) < CITY.r && !season.snow) return
    const cold = season.snow || h > 420, leaf = !cold && season.now !== 1 && under({ pos: p }).leaves; p.y = Math.max(p.y, h + 1.5)
    spray(p.x, p.y, p.z, 3 + R(3), cold ? -4 : leaf ? -2.5 : R(1), R(3), { size: leaf ? .2 : .13, end: leaf ? .2 : .13, life: 2.6, color: cold ? 0xf9f4f3 : leaf ? season.bits[Math.random() * 4 | 0] : season.now === 0 ? 0xffe9a0 : 0xfffdf5, spin: 3 })
  }
}
const wheels = (f, n, look, vy, wide) => { for (const s of [-1, 1]) for (let i = 0; i < n; i++) { w.set(s * 1.5, 0, 1.5).applyQuaternion(f.q).add(f.pos); spray(w.x + R(.6), w.y - f.spec.stand + .4, w.z + R(.6), f.vel.x * .25 + R(wide), Math.random() * vy, f.vel.z * .25 + R(wide), { drag: 1.4, spin: 0, ...look() }) } }
export function touchdown(f) { // the wheels meet the runway
  if (f.wet || f.spec.heli || f.spec.hop || f.spec.foot || f.speed < 45 || aloft(f.pos.y)) return
  streak(f); sfx.chirp(); wheels(f, detail.saver ? 3 : 7, () => ({ size: .5, end: 2.4 + Math.random() * 1.6, life: .9 + Math.random() * .7, color: 0xdbd2d0 }), 3, 3)
  if (wet.k > .3) wheels(f, 8, splash, 13, 9)
}
const splash = () => ({ size: .4, end: 2.2, life: .6 + Math.random() * .4, color: Math.random() < .5 ? 0xf3f8f8 : 0xcfe0e4, g: 24 })
function wetRun(f) { if (wet.k > .3 && f.speed > 25 && !f.tank && !f.wet && !f.spec.hop && Math.random() < few()) wheels(f, 1, splash, 9 * Math.min(1, f.speed / 90), 7) }
