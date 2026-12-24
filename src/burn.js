// The long burn: with nothing near, point a space plane at a world, hold the throttle all the way open for three seconds, and it keeps getting faster. No button. Let go and it is over.
// The moon and home really lie that far apart. To another world it is dark in between, as with the hyperdrive. main.js calls stepBurn() after the plane has moved, showBurn() and drawBurn() once per picture
import * as THREE from 'three'
import { scene, camera, W, H } from './render.js'
import { MOON, aloft } from './lunar.js'
import { world, WORLDS } from './worlds.js'
import { planet, stuff } from './planet.js'
import { sky } from './stars.js'
import { career } from './career.js'
import { nameOf, known } from './scan.js'
import { warp, clear } from './warp.js'
import { Build } from './jet.js'
import { hudParts, text, px, toScreen } from './hud.js'
import { say, jolt, buzz } from './fx.js'
import * as sfx from './audio.js'

const HOLD = 3, LEAD = 5, OUT = 14, NEAR = Math.cos(.16), { clamp } = THREE.MathUtils // HOLD: seconds before it catches. LEAD: how long the world behind is still there. OUT: seconds of a trip that are not in the dark
export const haste = { on: false, t: 0, lead: 0, u: 0, from: null, to: null, aim: null, dot: -1 } // t: how long it has been held. from, to: worlds, 0 for home. u: how much of the dark is done. aim: what the nose is nearest to
const nose = new THREE.Vector3(), a = new THREE.Vector3(), far = i => Math.sqrt(i ? WORLDS[i].far : 1)
export const lasts = (i, j) => 30 + 15 * Math.max(1, Math.abs(far(i) - far(j))) // seconds from one to the other
// What there is to steer by. The other worlds hang where the star map has them; home and the moon are overhead for each other
export function worlds(f, alone) {
  const l = [], up = aloft(f.pos.y), { dark } = planet, own = i => !career.on || sky.at || known(i).beacon // in career the first trip is by railgun, and the light left there shows the way back
  if (!dark && !world.i && !sky.at) l.push({ i: up ? 'home' : 'moon', d: [0, 1, 0], col: up ? 0x4f8cb8 : 0xc5cad6, name: up ? 'HOME' : 'THE MOON' })
  if (!alone) for (let i = 0; i < WORLDS.length; i++) if ((i ? own(i) : !sky.at) && (dark || i !== world.i)) l.push({ i, d: [Math.sin(i * 1.7), .3, -Math.cos(i * 1.7)], col: i ? WORLDS[i].high : 0x4f8cb8, name: i ? nameOf(i) : 'HOME' })
  for (const o of l) o.d = new THREE.Vector3(...o.d).normalize(); return l
}
// go: { dark(), arrive(to) } from warp's jump in main.js. alone: a room, where only the moon is shared
let hum = 0
export function stepBurn(dt, f, alive, alone, go) {
  const b = haste, may = alive && !!f.spec.orbit && !warp.stage && clear(f) && f.throttle >= .95 && !(warp.to && warp.ready && warp.off > .9); b.aim = null; b.dot = -1
  if (alive && f.spec.orbit && f.space) { nose.set(0, 0, -1).applyQuaternion(f.q); for (const o of worlds(f, alone)) { const k = o.d.dot(nose); if (k > b.dot) { b.dot = k; b.aim = o } } }
  if (!b.on) {
    b.t = may && b.dot > NEAR ? b.t + dt : 0; f.burn = Math.max(0, f.burn - dt * 1.2)
    if (b.t > .6) { jolt(b.t / HOLD * .25); if ((hum -= dt) <= 0) { hum = .24; sfx.beep(70 * 2 ** (b.t / HOLD * 1.6), .28, .04 + b.t / HOLD * .05) } }
    if (b.t < HOLD) return
    Object.assign(b, { on: true, t: 0, lead: 0 }); f.kick = .9; sfx.ignite(); sfx.whoosh(); jolt(1); buzz(140, 1); say('LONG BURN')
  }
  if (!may || f.limit < 5000) { b.on = false; if (f.limit >= 5000) { sfx.drain(); buzz(40) } return } // let go, or there already
  f.burn = Math.min(1, f.burn + dt / 4); jolt(.1); if (b.dot < .9 || typeof b.aim.i !== 'number') return
  if (!planet.dark) { if ((b.lead += dt) < LEAD && f.pos.y - (aloft(f.pos.y) ? MOON : 0) < 240000) return; b.from = world.i; b.to = b.aim.i; b.u = 0; go.dark(); return }
  if (b.to !== b.aim.i) { b.u = b.aim.i === b.from ? 1 - b.u : 0; if (b.aim.i === b.from) b.from = b.to; b.to = b.aim.i } // turned round, or thought better of it
  b.u += dt * f.burn / (lasts(b.from ?? 0, b.to) - OUT); if (b.u < 1) return
  go.arrive({ id: sky.at, i: b.to }); nose.set(0, 0, -1).applyQuaternion(f.q); f.pos.addScaledVector(nose, -45000); f.vel.copy(nose).multiplyScalar(f.speed = 30000); f.throttle = 1; b.on = false; b.from = null; say(b.aim.name); sfx.fanfare(); buzz(60, 1) // far out, so it grows from a ball while pace() slows them down
}

// What drifts about out there: stones, now and then a wreck, and once in a while something that blinks. shortcut: nothing to hit, it all keeps its distance
const N = 34, BOX = 1500, R = () => Math.random() - .5, seed = Array.from({ length: N }, () => ({ p: new THREE.Vector3(R(), R(), R()).multiplyScalar(BOX * 2), s: 2 + Math.random() ** 3 * 22, a: Math.random() * 6 }))
const shape = new THREE.IcosahedronGeometry(1, 0); shape.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: shape.attributes.position.count }, (_, i) => [[.33, .3, .38], [.5, .46, .5], [.2, .18, .28]][Math.floor(i / 3) % 3]).flat(), 3))
const rocks = new THREE.InstancedMesh(shape, stuff, N); rocks.frustumCulled = false; rocks.visible = false
const hulk = new Build().loft([[-16, 3, 3, -3], [-6, 4.4, 4, -4], [5, 4, 4, -3.6], [9, 2.2, 1, -3.4]], 0x8d9aa0, 0x55646c).slab([[4, -4], [22, 3], [20, 7], [4, 5]], 0, .7, 0x6f7f86, 0x474a68).slab([[-4, -2], [-11, 0], [-9, 5], [-4, 4]], .4, .6, 0x6f7f86, 0x474a68).mesh(stuff), buoy = new Build().loft([[-2.4, .4, .4, -.4], [0, 1.6, 1.6, -1.6], [2.4, .4, .4, -.4]], 0xe6e9f2, 0xa4abc2).slab([[-6, -.3], [6, -.3], [6, .3], [-6, .3]], 0, .3, 0x4f8cff).mesh(stuff), lamp = new THREE.Mesh(new THREE.SphereGeometry(1.2, 6, 4), new THREE.MeshBasicMaterial({ color: 0xff5a4a, fog: false }))
lamp.position.y = 2.6; buoy.add(lamp); hulk.scale.setScalar(2); buoy.scale.setScalar(2.4); for (const o of [hulk, buoy]) { o.visible = false; o.frustumCulled = false } scene.add(rocks, hulk, buoy)
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = new THREE.Vector3(.6, .7, .4).normalize(), S = new THREE.Vector3(), rare = [{ o: hulk, wait: 14, p: new THREE.Vector3() }, { o: buoy, wait: 32, p: new THREE.Vector3() }]
export function showBurn(f, dt, now, on) {
  on &&= f.space && planet.dark && !warp.stage; rocks.visible = on; if (!on) { hulk.visible = buoy.visible = false; return }
  const v = f.speed, k = (v > 1 ? Math.min(v, 900 + f.burn * 1500) / v : 0) * dt, eye = camera.position // as fast as an eye can follow
  seed.forEach(({ p, s, a: turn }, i) => { p.addScaledVector(f.vel, -k); for (const c of ['x', 'y', 'z']) p[c] = ((p[c] + BOX) % (BOX * 2) + BOX * 2) % (BOX * 2) - BOX; const d = Math.max(1, p.length()), out = d < 160 ? 160 / d : 1; a.copy(p).multiplyScalar(out).add(eye); rocks.setMatrixAt(i, M.compose(a, Q.setFromAxisAngle(X, turn + now * .3), S.setScalar(s * Math.min(1, (BOX - Math.min(BOX, d)) / 300)))) }); rocks.instanceMatrix.needsUpdate = true
  for (const r of rare) {
    if (!r.o.visible) { if ((r.wait -= dt) > 0 || v < 400) continue; r.o.visible = true; r.p.copy(f.vel).normalize(); a.set(-r.p.z, .3, r.p.x).normalize(); r.p.multiplyScalar(1900).addScaledVector(a, (Math.random() < .5 ? -1 : 1) * (150 + Math.random() * 120)); r.beep = 0 }
    r.p.addScaledVector(f.vel, -k); r.o.position.copy(eye).add(r.p); r.o.quaternion.setFromAxisAngle(X, now * .2); if (r.o === buoy) { lamp.visible = now % 1 < .4; if ((r.beep -= dt) < 0 && r.p.length() < 1400) { r.beep = 1; sfx.beep(1250, .09, .04) } }
    if (r.p.length() > 2600) { r.o.visible = false; r.wait = 40 + Math.random() * 60 }
  }
}

// The worlds as points of light, in their own colours. The name shows near the nose, and a ring fills while it is held
export function drawBurn(f, touch, shown, alone) {
  if (!shown || !f.spec.orbit || !f.space || f.landed || warp.stage || !clear(f)) return
  const k = touch ? 2 : 1, g = hudParts.g, b = haste; nose.set(0, 0, -1).applyQuaternion(f.q)
  for (const o of worlds(f, alone)) {
    if (warp.to && warp.to.id === sky.at && warp.to.i === o.i) continue; a.copy(camera.position).addScaledVector(o.d, 900); const v = toScreen(a); a.applyMatrix4(camera.matrixWorldInverse); if (a.z > 0 || v.x < 4 || v.x > W - 4 || v.y < 4 || v.y > H - 4) continue
    const x = Math.round(v.x), y = Math.round(v.y), c = '#' + o.col.toString(16).padStart(6, '0'), on = b.aim?.i === o.i && b.dot > .9; px(x - k, y - k, 2 * k + 1, 2 * k + 1, '#fffdf5'); px(x - k, y, 2 * k + 1, k + 1, c); if (!on) continue
    const r = 7 * k, part = b.on ? planet.dark ? b.u : 0 : b.t / HOLD; for (let i = 0; i < 24; i++) { const e = i / 24 * Math.PI * 2, lit = i / 24 < part; if (lit || b.dot > NEAR && i % 2) px(Math.round(x + Math.sin(e) * r), Math.round(y - Math.cos(e) * r), k, k, lit ? '#fffdf5' : '#e8b050') }
    g.save(); g.translate(clamp(x, o.name.length * 2 * k + 3, W - o.name.length * 2 * k - 3), y + r + 4 * k); g.scale(k, k); text(o.name, 0, 0, '#e8b050', 1, true); g.restore()
  }
}
