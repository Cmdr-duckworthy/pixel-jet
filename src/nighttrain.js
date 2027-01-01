// The first boss of the Xtreme's quest (xtreme.js): a train of sixty wagons on two lines of fire round a mountain, so long that it nearly catches its own tail.
// Break any wagon at the back and whatever hangs behind it comes off the rails too. Every loss makes it faster. In the end the engine is alone, leaves the rails and comes for whoever did that.
import * as THREE from 'three'
import { scene, NOISE, lamp, flare, clock } from './render.js'
import { Build } from './jet.js'
import { box, many, paint } from './life.js'
import { hash } from './height.js'
import { surface, treeAt, fellTree } from './world.js'
import { foes, player, bang, puff, fire, spark, spray, chunksPool, hold, jolt, hurt, say, foeShoot } from './fx.js'
import { thud, ram, heal, few } from './heavy.js'
import * as sfx from './audio.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = a => (Math.random() - .5) * 2 * a, { sin, cos, min, max, abs, hypot, PI, exp } = Math, TAU = PI * 2
export const RING = { x: -4950, z: -7700, r: 540 }
const N = 60, STEP = 46, HEAD = 64, SECTION = 6, LONG = TAU * RING.r, IRON = 0x5c5a72, RUST = 0xa0604a, PLATE = 0x7a7690, INK = 0x35324a, EMBER = 0xff9a3c, SNOW = 0xe6e2ea // wagons, from one to the next, the engine's own length, wagons between two loads of powder
const glowing = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), once = make => { let o; return () => o ??= make() }

// Two burning lines along a path of [x, y, z]: flames that stand up from the ground, in the same hard bands as every other fire
const flames = new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { time: { value: 0 } },
  vertexShader: 'attribute vec2 at;varying vec2 p;varying float d;void main(){p=at;vec4 v=modelViewMatrix*vec4(position,1.);d=-v.z;gl_Position=projectionMatrix*v;}',
  fragmentShader: `uniform float time;varying vec2 p;varying float d;${NOISE}\nvoid main(){vec2 g=vec2(floor(p.x*1.4)/1.4,p.y);float h=.3+.7*vn(vec2(g.x*.55,time*3.2))*(.65+.35*sin(g.x*1.7+time*9.));if(p.y>h||bayer(gl_FragCoord.xy)<smoothstep(1500.,3600.,d))discard;float k=p.y/h;gl_FragColor=vec4(k<.28?hex(0xffe9a0):k<.62?hex(0xf08a3c):hex(0xb83a2e),1.);}` })
export const burn = t => { flames.uniforms.time.value = t }
export function burning(path, wide, tall) {
  const pos = [], at = []; let s = 0
  for (let i = 1; i < path.length; i++) {
    const [x, y, z] = path[i - 1], [X, Y, Z] = path[i], l = hypot(X - x, Z - z) || 1, a = (Z - z) / l * wide, b = -(X - x) / l * wide
    for (const e of [-1, 1]) for (const [q, h] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { pos.push((q ? X : x) + a * e, (q ? Y : y) - .8 + h * tall, (q ? Z : z) + b * e); at.push((s + q * l) / 2, h) }
    s += l
  }
  const o = new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)).setAttribute('at', new THREE.Float32BufferAttribute(at, 2)), flames); o.visible = false; scene.add(o); return o
}

// The wagons: 42 long, 17 high, all plate. 0 closed, 1 with a gun on top, 2 full of powder
const built = once(() => {
  const plain = new Build(), gun = new Build(), load = new Build(), slit = new Build(), hot = new Build()
  for (const b of [plain, gun, load]) {
    box(b, 0, 2.6, 0, 12.6, 1.6, 42, INK); for (const z of [-14, 14]) { box(b, 0, 0, z, 11, 3.2, 9, INK); for (const e of [-1, 1]) for (const k of [-2.8, 2.8]) box(b, e * 5.6, 0, z + k, 1, 4, 4, RUST) }
    for (const z of [-22, 22]) box(b, 0, 2.6, z, 2.4, 1.6, 4, IRON)
  }
  for (const b of [plain, gun]) {
    b.loft([[-20.4, 6.6, 14.4, 4], [20.4, 6.6, 14.4, 4]], PLATE, IRON); box(b, 0, 13.6, 0, 8, 1.6, 39, INK)
    for (const e of [-1, 1]) { for (let k = -3; k < 4; k++) box(b, e * 6.4, 4.6, k * 6, .9, 9, 1.1, RUST); box(b, e * 6.7, 6, 9, .7, 6, 8, IRON) }
  }
  box(gun, 0, 14, 0, 7, 3.4, 9, RUST, IRON); for (const e of [-1, 1]) box(gun, e * 1.6, 15.4, -9, .9, .9, 12, INK)
  for (const e of [-1, 1]) for (let k = -2; k < 3; k++) if (k) box(slit, e * 6.9, 9.4, k * 6.6, .5, 1.1, 3.2, 0xd9442f)
  box(load, 0, 4, 0, 12.4, 3.4, 40, RUST, IRON); for (let k = -2; k < 3; k++) { const z = k * 7.8; load.loft([[z - 3.5, 5.6, 16.4, 6], [z + 3.5, 5.6, 16.4, 6]], 0x8a4a34, 0x5a2f2c); box(load, 0, 5.6, z + 3.9, 12.6, 10.6, .7, INK); hot.loft([[z - .8, 5.8, 16.7, 5.8], [z + .8, 5.8, 16.7, 5.8]], EMBER, 0xd9542f) }
  const cars = [plain, gun, load].map(b => many(b, N)), lit = [many(slit, N, glowing), many(hot, N, glowing)]
  // The engine: a boiler as wide as a house, one lamp, and a jaw of torn rails
  const e = new Build(), l = new Build()
  e.loft([[-36, 8, 24, 5], [-33, 10.4, 27, 4], [10, 10.8, 28, 4]], IRON, INK).loft([[10, 13, 34, 4], [30, 13, 33, 4]], PLATE, IRON); box(e, 0, 32.6, 20, 28, 2, 23, INK); box(e, 0, 2.4, -2, 17, 3, 64, INK)
  for (const z of [-24, -13, -2]) e.loft([[z - .9, 11.2, 28.8, 4], [z + .9, 11.2, 28.8, 4]], RUST, RUST)
  e.loft([[-29, 3.6, 40, 25], [-21, 3.6, 40, 25]], INK).loft([[-30.4, 5.4, 44, 39], [-19.6, 5.4, 44, 39]], RUST, INK); box(e, 0, 26, -8, 7, 7, 7, RUST, INK)
  for (const s of [-1, 1]) { for (const z of [-19, -5, 9]) for (let i = 0; i < 8; i++) { const a = i * .785, b = a + .785; e.poly([[s * 12.6, 7.4, z], [s * 12.6, 7.4 + cos(a) * 7.2, z + sin(a) * 7.2], [s * 12.6, 7.4 + cos(b) * 7.2, z + sin(b) * 7.2]], i % 2 ? RUST : 0x54343a) } box(e, s * 13.6, 6, -5, 1, 1.8, 34, 0x8b8396); box(e, s * 9.6, 9, -34, 3, 4.6, 3, INK) }
  for (let i = -4; i < 5; i++) { const x = i * 2.9, z = -36 - (4.6 - abs(i)) * 3.4; e.poly([[x - 1.1, 12 - abs(i) * .5, -34], [x + 1.1, 12 - abs(i) * .5, -34], [x * .8 + .5, .6, z], [x * .8 - .5, .6, z]], i % 2 ? 0x8b8396 : RUST).poly([[x - 1.1, 1, -34], [x + 1.1, 1, -34], [x * .8 + .5, .6, z], [x * .8 - .5, .6, z]], INK) }
  for (let i = 0; i < 10; i++) { const a = i * .6283, b = a + .6283; l.poly([[0, 21, -37.2], [cos(a) * 4, 21 + sin(a) * 4, -36.4], [cos(b) * 4, 21 + sin(b) * 4, -36.4]], 0xfffdf5) } for (let i = -2; i < 3; i++) box(l, i * 3, 8.4, -36.3, 1.5, 3.8, .8, EMBER); for (const s of [-1, 1]) box(l, s * 13.2, 22, 20, .5, 6, 9, EMBER); box(l, 0, 8, 30.2, 13, 11, .6, EMBER); box(l, 0, 43.6, -25, 7, .8, 7, 0xe0603c)
  const o = new THREE.Group(); o.add(e.mesh(paint), new THREE.Mesh(l.mesh().geometry, glowing)); o.visible = false; scene.add(o)
  return { cars, lit, o }
})

const kindOf = i => i % SECTION === 0 ? 2 : i % 3 === 1 ? 1 : 0
const wagons = Array.from({ length: N }, (_, i) => ({ i, kind: kindOf(i), p: V(), v: V(), q: new THREE.Quaternion(), spin: V(), off: false, wait: 0, rest: 0, hits: 0, foe: { p: V(), v: V(), hp: 0, full: 1, size: 1.75, side: 1, z: 1, foe: true, boss: true, ground: true, small: kindOf(i) < 2, name: kindOf(i) < 2 ? '' : 'POWDER', o: null } }))
const engine = { p: V(), v: V(), a: 0, hp: 0, full: 330, size: 3.4, side: 1, z: 1, foe: true, boss: true, ground: true, name: 'THE NIGHT TRAIN', o: null }
const list = (e, on) => { const i = foes.indexOf(e); if (on && i < 0) foes.push(e); else if (!on && i >= 0) foes.splice(i, 1) }
const coals = Array.from({ length: 6 }, () => ({ p: V(), v: V(), on: false }))
let S = 0, speed = 0, left = N, land = null, rails = null, wild = 0, over = 0, tick = 0, clack = 0, beat = 0, shots = 0, cool = 0, blow = 0, told = 0, said = null
const M = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), a = V(), b = V(), ONE = V(1, 1, 1), HIDE = new THREE.Matrix4().makeScale(0, 0, 0)

const PROFILE = 512, lay = () => { // how high the rails lie: the ground, without its smallest bumps
  const raw = Array.from({ length: PROFILE }, (_, i) => { const u = i / PROFILE * TAU; return max(...[-6, 0, 6].map(d => surface(RING.x + sin(u) * (RING.r + d), RING.z - cos(u) * (RING.r + d)))) })
  land = raw.map((_, i) => { let s = 0; for (let k = -2; k <= 2; k++) s += raw[(i + k + PROFILE) % PROFILE]; return max(raw[i] - .4, s / 5) })
  if (rails) { scene.remove(rails); rails.geometry.dispose() }
  rails = burning(Array.from({ length: PROFILE + 1 }, (_, i) => { const u = i / PROFILE * TAU; return [RING.x + sin(u) * RING.r, land[i % PROFILE], RING.z - cos(u) * RING.r] }), 5, 5)
}
const level = u => { const k = ((u / TAU % 1) + 1) % 1 * PROFILE, i = k | 0; return land[i] + (land[(i + 1) % PROFILE] - land[i]) * (k - i) }
function onRails(s, p, q, half) { // the middle of a wagon, s along the ring
  const u = s / RING.r, g = half / RING.r, y = level(u + g), y2 = level(u - g); p.set(RING.x + sin(u) * RING.r, (y + y2) / 2, RING.z - cos(u) * RING.r)
  q.setFromEuler(E.set(Math.atan2(y - y2, half * 2), -(u + PI / 2), 0))
}
const along = s => { const u = s / RING.r; return [cos(u), sin(u)] }
const spot = i => S - HEAD - i * STEP

export const train = {
  get mark() { return engine }, get left() { return left }, get engine() { return engine }, get wild() { return wild }, get over() { return over }, wagons, clock: 340, season: 5, far: 2600, at: RING, bare: (x, z) => { const d = abs(hypot(x - RING.x, z - RING.z) - RING.r); return d < 170 || d < 700 && hash(x | 0, z | 0, 403) < .72 }, // it has burnt down most of the wood
  start(f, on) { // on: once more, from the wagons that were left
    built(); const keep = on ? max(SECTION, Math.ceil(left / SECTION) * SECTION) : N; Object.assign(engine, { hp: engine.full, o: built().o }); S = 0; speed = 46; left = keep; land = null; wild = over = tick = clack = beat = shots = blow = told = 0; cool = 3; said = null
    for (const w of wagons) { Object.assign(w, { off: false, wait: 0, rest: 0, hits: 0 }); w.foe.hp = w.foe.full = w.kind === 2 ? 45 : 24; if (w.i >= keep) Object.assign(w, { off: true, rest: 20 }), w.p.set(RING.x, -400, RING.z); w.foe.o = { quaternion: w.q, visible: true } } for (const c of coals) c.on = false
    const s = spot(keep - 1) - 120, u = s / RING.r; return { p: V(RING.x + sin(u) * (RING.r + 9), 0, RING.z - cos(u) * (RING.r + 9)), a: u + PI / 2, v: 62, ground: true }
  },
  step(dt, t, f, alive) {
    if (!land) lay(); tick++; heal(dt); said = null; burn(t)
    const me = f.pos, lost = N - left
    if (!wild) {
      speed += (46 + lost * .5 - speed) * dt * .35; S += speed * dt
      onRails(S - 30, engine.p, Q, 30); engine.o.position.copy(engine.p); engine.o.quaternion.copy(Q); const [x, z] = along(S - 30); engine.v.set(x * speed, 0, z * speed); engine.a = (S - 30) / RING.r + PI / 2
      if (!left && !over) { wild = .01; said = "IT'S SEEN YOU. LET IT COME AT YOU, THEN TURN"; sfx.horn(engine.p); say("IT'S COMING OFF THE RAILS!") }
    } else if (!over) this.hunt(dt, f, alive)
    let close = 1e9
    for (const w of wagons) {
      if (w.off) { this.fall(w, dt, t, f, alive); continue }
      onRails(spot(w.i), w.p, w.q, 20); const [x, z] = along(spot(w.i)); w.v.set(x * speed, 0, z * speed); w.foe.p.copy(w.p).y += 9; w.foe.v.copy(w.v); close = min(close, w.p.distanceTo(me)); if (alive) this.bump(w, f, x, z)
    }
    if (alive && !over) this.bite(f)
    // The last wagons can be broken. The ones before them are shut tight until it is their turn
    const from = left ? Math.floor((left - 1) / SECTION) * SECTION : N
    for (const w of wagons) { const open = !w.off && w.i >= from; list(w.foe, open); if (open && w.foe.hp <= 0) { this.snap(w.i, f); break } if (open && w.foe.hp < w.foe.full * .6 && tick % 5 === 0) fire(w.p.x + R(5), w.p.y + 12, w.p.z + R(5), 4, 6, .5) }
    if (alive && !over) this.guns(dt, f)
    // It is felt long before it is near: the ground hums, and every wheel is heard on the joints
    close = min(close, engine.p.distanceTo(me)); if (!over) { const k = exp(-close / 130) * min(1.5, speed / 60); if (k > .06) jolt(.1 + k * .42); if ((clack -= dt * speed / 46) <= 0) { clack = .5; const n = this.nearest(me); sfx.wheels(n, min(1.4, .5 + speed / 90)) } if ((beat -= dt) <= 0) { beat = max(.24, 26 / speed); sfx.chuff(engine.p, min(1, speed / 100)); a.set(0, 45, -25).applyQuaternion(engine.o.quaternion).add(engine.p); for (let i = 0; i < few(2); i++) puff(a.x + R(2), a.y, a.z + R(2), 15, 4.5, i ? 0x3a3042 : 0x6f6488, 26); for (let i = 0; i < 3; i++) spark(a.x, a.y, a.z, R(12), 26 + Math.random() * 20, R(12), { size: 1.2, life: 1.5, color: EMBER, g: 14 }) } }
    if ((blow -= dt) <= 0 && !over) { blow = wild ? 7 : 15; sfx.horn(engine.p) }
    if (!over && tick % 3 === 0) { a.set((tick % 2 ? 1 : -1) * 13, 4, 0).applyQuaternion(engine.o.quaternion).add(engine.p); spray(a.x, a.y, a.z, R(8), 6, R(8), { size: 3, end: 11, life: 1.6, color: SNOW, drag: 1.2, spin: 0 }) }
    for (const c of coals) if (c.on) this.coal(c, dt, f, alive)
    if (engine.hp <= 0 && !over) this.burst(f)
    if (over) return this.end(dt, t, f, alive)
    return said && { say: said }
  },
  now() { // the step that is on, for the HUD: see xtreme.task
    const w = wagons[Math.floor((left - 1) / SECTION) * SECTION], e = left ? w.foe : engine; return { n: 10 - Math.ceil(left / SECTION), of: 11, goal: left ? 'SHOOT THE POWDER WAGON' : 'SHOOT THE ENGINE', p: e.p, tag: left ? 'POWDER' : 'ENGINE', bar: e.hp / e.full }
  },
  nearest(p) { let best = 1e9, n = engine.p; for (const w of wagons) if (!w.off) { const d = w.p.distanceToSquared(p); if (d < best) { best = d; n = w.p } } return n },
  bump(w, f, x, z) { // the car against something that weighs eighty tonnes. Close by, the air alone pushes it about
    const dx = f.pos.x - w.p.x, dz = f.pos.z - w.p.z; if (abs(dx) > 60 || abs(dz) > 60) return
    const on = dx * x + dz * z, side = dx * -z + dz * x, up = f.pos.y - w.p.y, e = side < 0 ? -1 : 1; if (abs(on) > 24 || up > 19 || up < -8) return
    if (abs(side) < 8.4) { const n = (9.4 - abs(side)) * e; f.pos.x += -z * n; f.pos.z += x * n; ram(f, w.p, 16, -z * e * 60, x * e * 60, 12) } else if (abs(side) < 26) { const k = (1 - abs(side) / 26) * speed / 60 * .16 * (tick % 40 < 20 ? 1 : -.7); f.pos.x += -z * e * k; f.pos.z += x * e * k }
  },
  bite(f) { // in front of the engine
    a.copy(f.pos).sub(engine.p).applyQuaternion(Q.copy(engine.o.quaternion).invert()); if (abs(a.x) > 14.5 || a.z < -54 || a.z > 33 || a.y > 36 || a.y < -9) return
    const e = a.x < 0 ? -1 : 1; b.set(e * 90, 0, -40).applyQuaternion(engine.o.quaternion); f.pos.addScaledVector(b, .1); if (ram(f, engine.p, 55, b.x, b.z, 40)) { hold(.09); sfx.slam(f.pos) }
  },
  snap(i, f) { // the coupling goes, and everything behind it with it
    const last = left, w = wagons[i], big = w.kind === 2; for (let k = i; k < last; k++) { const o = wagons[k]; list(o.foe, false); Object.assign(o, { off: true, wait: (k - i) * .13, rest: 0, hits: 0 }) } left = i
    a.copy(w.p).y += 8; bang(a.clone(), big ? 48 : 24, false); if (big) { hold(.12); bang(a.clone().setY(a.y + 16), 30, false) } sfx.horn(engine.p); player.hp = min(100, player.hp + 6 * (last - i))
    say(left ? `${left} WAGONS LEFT` : 'ONLY THE ENGINE'); if (!told++) said = 'IT SPEEDS UP NOW. IT DID THAT TO ME TOO'; else if (left <= 30 && told < 90) { told = 90; said = "STAY OFF THE RAILS! THE FRONT'S COMING ROUND!" }
  },
  fling(w, k = 1) { // off it goes: not high, because it is far too heavy, but it does not stop either
    const [x, z] = [w.v.x, w.v.z], l = hypot(x, z) || 1, e = w.i % 2 ? 1 : -1, out = (9 + Math.random() * 15) * e; w.v.set(x - z / l * out, 11 + Math.random() * 9 * k, z + x / l * out); w.spin.set(R(.25), e * (.3 + Math.random() * .5), -e * (.7 + Math.random() * .8)); w.rest = 0; w.hits = 0
  },
  fall(w, dt, t, f, alive) {
    if (w.wait > 0) { w.p.addScaledVector(w.v, dt); if ((w.wait -= dt) <= 0) { this.fling(w); thud(w.p, 1, f.pos, SNOW); if (w.kind === 2 && w.i % 12) bang(a.copy(w.p).setY(w.p.y + 8).clone(), 40, false) } return }
    if (w.rest) { if ((w.rest += dt) < 14 && w.p.distanceTo(f.pos) < 1500 && Math.random() < .16) { fire(w.p.x + R(10), w.p.y + 9, w.p.z + R(10), 3, 8, .9); if (Math.random() < .5) puff(w.p.x, w.p.y + 14, w.p.z, 13, 5, 0x3a3042, 14) } }
    else {
      w.v.y -= 34 * dt; w.p.addScaledVector(w.v, dt); const go = hypot(w.v.x, w.v.z), floor = surface(w.p.x, w.p.z) + 3
      a.copy(w.spin).multiplyScalar(dt); const l = a.length(); if (l > 1e-5) w.q.premultiply(T_.setFromAxisAngle(a.divideScalar(l), l))
      if (w.p.y < floor) {
        const hit = -w.v.y; w.p.y = floor; if (hit > 7) { thud(w.p, .8 + hit / 14, f.pos, SNOW); w.v.y = hit * .22; if (++w.hits === 1 && w.i % 3 === 0) bang(a.copy(w.p).clone(), 26, false) } else w.v.y = 0
        const k = max(0, 1 - 19 * dt / max(1, go)); w.v.x *= k; w.v.z *= k; w.spin.multiplyScalar(1 - dt * (.5 + 9 / max(6, go))) // it ploughs on through the ground
        if (go > 5 && tick % 2 === w.i % 2) { for (const e of [-1, 1]) spray(w.p.x + R(6), floor, w.p.z + R(6), w.v.x * .4 - w.v.z / go * e * 16, 13 + go * .16, w.v.z * .4 + w.v.x / go * e * 16, { size: 3, end: 9, life: 1.3, color: Math.random() < .5 ? SNOW : 0x5a4a4c, drag: 1, spin: 0 }); if (Math.random() < .4) chunksPool.add(w.p.x, floor + 1, w.p.z, R(16) + w.v.x * .3, 12 + Math.random() * 14, R(16) + w.v.z * .3, { size: 1 + Math.random() * 2.4, life: 5, color: 0x4a3230, g: 38 }); if (Math.random() < .12) sfx.rubble(w.p); const h = treeAt(w.p.x, w.p.y + 3, w.p.z, 13); if (h) fellTree(h, w.v.x, w.v.z) }
        if (go < 2.5) { w.rest = .01; w.v.set(0, 0, 0); sfx.creak(1) }
      }
    }
    if (!alive) return; a.subVectors(f.pos, w.p); const d = hypot(a.x, a.z), go = hypot(w.v.x, w.v.z); if (d < 15 && abs(a.y) < 16) { const n = (15.5 - d) / (d || 1); f.pos.x += a.x * n; f.pos.z += a.z * n; if (go > 9 || abs(f.v ?? 0) > 24) ram(f, w.p, go > 9 ? 26 : 7, a.x / (d || 1) * 50, a.z / (d || 1) * 50, 15); else if (f.landed) f.v *= .8 }
  },
  guns(dt, f) { // from the roofs. What drives is hard to hit, what flies is not
    if ((cool -= dt) > 0) return; const high = !f.landed && f.pos.y - surface(f.pos.x, f.pos.z) > 45, near = wagons.filter(w => !w.off && w.kind === 1 && w.p.distanceTo(f.pos) < (high ? 800 : 480)).sort((a, b) => a.p.distanceToSquared(f.pos) - b.p.distanceToSquared(f.pos)).slice(0, 2)
    if (!near.length) { cool = .4; return } const w = near[shots % near.length], n = 5; cool = ++shots % n ? .12 : high ? 3 : 2.6
    a.copy(w.p).y += 17; const d = a.distanceTo(f.pos), miss = high ? .055 : .065; b.copy(f.pos).addScaledVector(f.vel, d / 620).sub(a).normalize(); b.x += R(miss); b.y += R(miss * .5); b.z += R(miss); foeShoot({ p: a.clone(), d: b.normalize().clone() })
  },
  hunt(dt, f, alive) { // off the rails, straight at the player. It cannot turn quickly, and it goes through everything
    wild += dt; const dx = f.pos.x - engine.p.x, dz = f.pos.z - engine.p.z, d = hypot(dx, dz), want = Math.atan2(dx, -dz); let turn = Math.atan2(sin(want - engine.a), cos(want - engine.a)); const past = abs(turn) > 1.5
    speed += ((past ? 54 : 94) - speed) * dt * (past ? .8 : .45); engine.a += max(-1, min(1, turn * 2)) * (past ? .5 : .27) * dt * min(1, wild / 2); const x = sin(engine.a), z = -cos(engine.a); engine.v.set(x * speed, 0, z * speed); engine.p.x += engine.v.x * dt; engine.p.z += engine.v.z * dt
    const h = n => surface(engine.p.x + x * n, engine.p.z + z * n), y = h(26), y2 = h(-26), sit = max((y + y2) / 2, h(0)) - 1; engine.p.y += (sit - engine.p.y) * min(1, dt * 7)
    Q.setFromEuler(E.set(Math.atan2(y - y2, 52) + sin(wild * 13) * .012, -engine.a, -max(-1, min(1, turn)) * .07)); engine.o.quaternion.slerp(Q, min(1, dt * 5)); engine.o.position.copy(engine.p)
    if (tick % 2 === 0) for (const e of [-1, 1]) { const px = engine.p.x + x * 34 - z * e * 13, pz = engine.p.z + z * 34 + x * e * 13; spray(px, engine.p.y + 2, pz, -z * e * 26 + x * 20, 20, x * e * 26 + z * 20, { size: 3, end: 12, life: 1.4, color: Math.random() < .6 ? SNOW : 0x5a4a4c, drag: 1.1, spin: 0 }); if (Math.random() < .3) chunksPool.add(px, engine.p.y + 2, pz, -z * e * 24, 18 + Math.random() * 16, x * e * 24, { size: 1 + Math.random() * 3, life: 5, color: 0x4a3230, g: 38 }) }
    for (const e of [-9, 0, 9]) { const t = treeAt(engine.p.x + x * 34 - z * e, engine.p.y + 6, engine.p.z + z * 34 + x * e, 9); if (t) { fellTree(t, x, z); sfx.snap(engine.p) } }
    for (const w of wagons) if (w.off && w.rest && hypot(w.p.x - engine.p.x - x * 26, w.p.z - engine.p.z - z * 26) < 24) { w.v.copy(engine.v).multiplyScalar(.9); this.fling(w, 1.6); thud(w.p, 1.6, f.pos, SNOW); bang(w.p.clone().setY(w.p.y + 6), 30, false) } // its own wagons are in the way
    list(engine, true); if (engine.hp < engine.full * .5 && tick % 6 === 0) fire(engine.p.x + R(8), engine.p.y + 24, engine.p.z + R(8), 5, 11, .7)
    if (alive && d > 120 && d < 900 && (cool -= dt) <= 0) { const c = coals.find(c => !c.on); cool = engine.hp < engine.full * .5 ? 1.9 : 2.8; if (c) { c.on = true; c.p.set(0, 44, -25).applyQuaternion(engine.o.quaternion).add(engine.p); const T = 1.7 + d / 900; c.v.set((dx + f.vel.x * T * .9 + R(22)) / T, 20 * T + (f.pos.y - c.p.y) / T, (dz + f.vel.z * T * .9 + R(22)) / T); sfx.cannon(c.p); jolt(.2) } }
  },
  coal(c, dt, f, alive) { // a lump of burning coal the size of a car
    c.v.y -= 40 * dt; c.p.addScaledVector(c.v, dt); spark(c.p.x, c.p.y, c.p.z, 0, 0, 0, { size: 6, life: .12, color: 0xffd070, spin: 6 }); if (tick % 2) { fire(c.p.x, c.p.y, c.p.z, 2, 6, .5); puff(c.p.x, c.p.y, c.p.z, 5, 1.4, 0x3a3042, 2) }
    if (c.p.y > surface(c.p.x, c.p.z) + 1 && !(alive && c.p.distanceTo(f.pos) < 9)) return; c.on = false; bang(c.p.clone(), 24, false); thud(c.p, 1, f.pos, SNOW); const d = c.p.distanceTo(f.pos); if (alive && d < 30) hurt(30 * (1 - d / 34), f, c.p.clone())
  },
  burst(f) { // the boiler
    over = .01; list(engine, false); engine.hp = 0; for (const c of coals) c.on = false; hold(.16); sfx.horn(engine.p); bang(engine.p.clone().setY(engine.p.y + 18), 60, false); engine.v.y = 15; said = null; engine.roll = 0
  },
  end(dt, t, f, alive) { // it goes over on its side, slides, lies still, and then the fire reaches the water
    const was = over; over += dt; const e = engine, go = hypot(e.v.x, e.v.z), floor = surface(e.p.x, e.p.z) + min(1, over / 2.2) * 7
    if (over < 4.6) {
      e.v.y -= 30 * dt; e.p.addScaledVector(e.v, dt); if (e.p.y < floor) { if (e.v.y < -7) { thud(e.p, 3.4, f.pos, SNOW); e.v.y *= -.2 } else e.v.y = 0; e.p.y = floor } const k = max(0, 1 - 25 * dt / max(1, go)); e.v.x *= k; e.v.z *= k
      e.roll = min(1.5, e.roll + dt * (.25 + e.roll) * 1.3); Q.setFromEuler(E.set(-.05, -e.a - e.roll * .35, e.roll)); e.o.quaternion.slerp(Q, min(1, dt * 6)); e.o.position.copy(e.p); if (go > 4) { jolt(.35 * exp(-e.p.distanceTo(f.pos) / 260)); for (const s of [-1, 1]) spray(e.p.x + R(14), floor, e.p.z + R(14), e.v.x * .5 + R(20) * s, 26, e.v.z * .5 + R(20), { size: 4, end: 16, life: 1.7, color: Math.random() < .5 ? SNOW : 0x5a4a4c, drag: 1, spin: 0 }); if (tick % 9 === 0) sfx.rubble(e.p) }
      if (tick % 2) fire(e.p.x + R(16), e.p.y + 14, e.p.z + R(16), 6, 13, .8); if (over > 3 && tick % 14 === 0) sfx.creak(1)
    } else if (was < 4.6) { hold(.2); const p = e.p.clone(); p.y += 10; bang(p, 150, true); thud(p, 5, f.pos, SNOW); sfx.thunder(p); e.o.visible = false; for (let i = 0; i < few(26); i++) chunksPool.add(p.x, p.y, p.z, R(90), 40 + Math.random() * 70, R(90), { size: 3 + Math.random() * 5, life: 9, color: [IRON, RUST, PLATE][i % 3], g: 40, trail: i % 3 === 0 }); const d = p.distanceTo(f.pos); if (alive && d < 60) ram(f, p, 20, (f.pos.x - p.x) / d * 80, (f.pos.z - p.z) / d * 80, 20) }
    return over > 7.5 && alive ? { won: true } : null
  },
  draw() {
    const { cars, lit } = built(); if (!land) return; for (const o of [...cars, ...lit]) o.visible = true; rails.visible = true
    for (const w of wagons) { M.compose(w.p, w.q, ONE); cars.forEach((c, k) => c.setMatrixAt(w.i, w.kind === k ? M : HIDE)); const dead = w.off && !(w.wait > 0); lit[0].setMatrixAt(w.i, w.kind < 2 && !dead ? M : HIDE); lit[1].setMatrixAt(w.i, w.kind === 2 && !dead ? M : HIDE) }
    for (const o of [...cars, ...lit]) o.instanceMatrix.needsUpdate = true; if (over < 4.6) engine.o.visible = true
  },
  shine(f) { // one lamp: the engine's when it is about, or else the car's own
    const d = engine.p.distanceTo(f.pos), it = d < 900 && !over; a.set(0, it ? 21 : .2, it ? -38 : -4).applyQuaternion(it ? engine.o.quaternion : f.q).add(it ? engine.p : f.pos); b.set(0, it ? -.05 : -.09, -1).normalize().applyQuaternion(it ? engine.o.quaternion : f.q); lamp.set([a.x, a.y, a.z, it ? 620 : 260, b.x, b.y, b.z, clock.dark * (it ? .8 : .6)])
    if (!over || over < 4.6) { a.set(0, 14, over ? 0 : 44).applyQuaternion(engine.o.quaternion).add(engine.p); flare.set([a.x, a.y, a.z, 130 + Math.random() * 12], 8) }
  },
  stop() { for (const w of wagons) list(w.foe, false); list(engine, false); const { cars, lit, o } = built(); for (const m of [...cars, ...lit, o]) m.visible = false; if (rails) rails.visible = false },
}
const T_ = new THREE.Quaternion()
