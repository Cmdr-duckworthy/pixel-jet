// The second boss of the Xtreme's quest (xtreme.js): every plane this player ever shot down gets up again. Four hundred wrecks fly as one bird, then as a fist, then as a wall with one hole in it.
// One of them carries a light. Hit that, and the wrecks round it go limp and come down, and the light jumps to another. Five times.
import * as THREE from 'three'
import { flare } from './render.js'
import { Build } from './jet.js'
import { many } from './life.js'
import { surface, detail } from './world.js'
import { CITY, height, hash } from './height.js'
import { foes, player, bang, explode, puff, fire, spark, hold, jolt, say } from './fx.js'
import { thud, ram, heal, few } from './heavy.js'
import * as sfx from './audio.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = a => (Math.random() - .5) * 2 * a, { sin, cos, min, max, abs, hypot, PI, exp, sqrt } = Math, TAU = PI * 2
let fires
const BIG = 2.5, WIDE = 20, GAP = 38, N = 420, COLOURS = [0x8a2f30, 0xd9542f, 0x4d7792, 0x6f6b84, 0x5a7a40, 0xd8d2c0, 0xe0a85c, 0x474a68], once = make => { let o; return () => o ??= make() }

// What is left of a plane: a bent wing, half of the other one, a torn tail
const wrecks = once(() => {
  const b = new Build().loft([[-7, .5, .5, -.5], [-4, 1.5, 1.5, -1.3], [2, 1.5, 1.7, -1.3], [7.5, .7, .9, -.4]], 0xffffff, 0x8a8794).loft([[-3.4, .8, 2.5, 1.2], [.6, .8, 2.3, 1.2]], 0x2a2636, 0x2a2636)
  b.poly([[1.2, 0, -2], [9, 1.8, 1.6], [9, 1.8, 3.4], [1.2, 0, 3]], 0xe6e2ea).poly([[-1.2, 0, -2], [-5.2, -.7, 0], [-6.1, -.2, 1.5], [-4.4, -.6, 2.4], [-1.2, 0, 3]], 0xe6e2ea).poly([[0, .8, 4.6], [0, 4.4, 7.4], [0, 3.2, 8.4], [0, .8, 7.4]], 0xffffff).poly([[.4, .5, 5], [4, .9, 7], [4, .9, 8], [.4, .5, 7.4]], 0xc9c4d0).poly([[-1.52, .6, -3], [-1.54, 1, 1], [-1.54, -.7, .4], [-1.52, -.5, -2]], 0x2a2230).poly([[1.52, .2, -1], [1.54, 1.1, .6], [1.54, -.8, 1.4]], 0x2a2230)
  const o = many(b, N), c = new THREE.Color(); for (let i = 0; i < N; i++) o.setColorAt(i, c.set(COLOURS[i % 8]).multiplyScalar(.85 + hash(i, 3, 401) * .5)); o.instanceColor.needsUpdate = true; o.renderOrder = 1
  const e = new Build(); for (const s of [1, -1]) e.poly([[-1.1, -.7, 7.6 + s * .3], [1.1, -.7, 7.6 + s * .3], [.8, .9, 7.7 + s * .3], [-.8, .9, 7.7 + s * .3]], 0xff8a3c); e.poly([[-.7, 1.45, -3.6], [.7, 1.45, -3.6], [.5, 1.75, -.9], [-.5, 1.75, -.9]], 0xff5a2c) // what still burns in it: the engine and the seat
  fires = many(e, N, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide })); fires.instanceMatrix = o.instanceMatrix; return o
})

// The three shapes: where each wreck belongs, seen from the middle of it, with -z ahead. The bird has its wings moved every step
const h = (i, s) => hash(i, s, 402), BIRD = [], FIST = []
for (let i = 0; i < N; i++) {
  if (i < 90) { const u = i / 90 * 2 - 1, r = 46 * sqrt(max(.05, 1 - u * u)) * (.55 + h(i, 1) * .45), t = h(i, 2) * TAU; BIRD.push([cos(t) * r, sin(t) * r * .7, u * 150, 0]) } // the body
  else if (i < 112) { const k = i - 90, t = k * 2.4; BIRD.push(k > 16 ? [0, 14 - (k - 16) * 5, -235 - (k - 16) * 11, 0] : [cos(t) * 20, 20 + sin(t) * 18, -192 + (k % 4) * 11, 0]) } // head and beak
  else if (i < 150) { const u = (i - 112) / 38, w = R_(i) * (18 + u * 92); BIRD.push([w, -4 + h(i, 3) * 8, 150 + u * 115, 0]) } // tail
  else { const s = i % 2 ? 1 : -1, k = (i - 150) / 270, u = sqrt(k), c = h(i, 4); BIRD.push([s * (34 + u * 420), 0, -70 + u * u * 175 + (c - .35) * (165 * (1 - u * .72)), s * u]) } // wings, feathered out towards the tips
  if (i < 240) { const g = i % 4, k = Math.floor(i / 4) / 60, a = k * 3.5, r = 46; FIST.push([(g - 1.5) * 47 + R_(i) * 15, -58 + sin(a) * r * -1 + h(i, 5) * 13, -36 - cos(a) * r - (g === 1 ? 14 : g === 2 ? 9 : 0) - h(i, 6) * 13]) } // four fingers, rolled in
  else if (i < 280) { const k = (i - 240) / 40; FIST.push([-78 + k * 126, -92 + h(i, 5) * 22 + abs(k - .5) * 34, -72 + h(i, 6) * 24]) } // thumb
  else if (i < 340) FIST.push([R_(i) * 88, -26 + h(i, 5) * 62, h(i, 6) * 82]) // the back of the hand
  else { const k = (i - 340) / 80, a = i * 2.4; FIST.push([cos(a) * (54 + k * 20), 40 + k * 250, 44 + sin(a) * (44 + k * 18) + k * 90]) } // and the arm it hangs from
}
function R_(i) { return h(i, 8) * 2 - 1 }
const HOLE = 92, all = Array.from({ length: N }, (_, i) => ({ i, p: V(), v: V(), q: new THREE.Quaternion(), down: 0, hot: 0, s: 0, tossed: false, lag: .6 + h(i, 9) * .8, wait: 0 })) // down: limp, 1 falling, 2 on the ground. hot: thrown at the player

const light = { p: V(), v: V(), hp: 0, full: 170, size: 5, side: 1, z: 1, foe: true, boss: true, name: 'THE LIGHT', o: null }, list = on => { const i = foes.indexOf(light); if (on && i < 0) foes.push(light); else if (!on && i >= 0) foes.splice(i, 1) }
const body = { p: V(), v: V(), a: 0, bank: 0 }, hole = { x: 0, y: 0 }, STAGE = ['bird', 'bird', 'fist', 'fist', 'wall']
let who = 0, leap = 0, jumps = 0, t0 = 0, tick = 0, stroke = 0, phase = 0, wait = 0, over = 0, side = 1, landed = 0, said = null
const gap = V(), from = V(), a = V(), b = V(), c = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), UP = V(0, 1, 0), BELLY = new THREE.Quaternion().setFromAxisAngle(V(1, 0, 0), PI / 2), // the wall stands on its tails, so it is all wing
  O = V(), ONE = V(BIG, BIG, BIG)
const shape = () => STAGE[min(4, jumps)], floor = p => max(0, surface(p.x, p.z)), alive_ = () => all.filter(e => !e.down)
const rank = () => { const l = alive_(); rows = Math.ceil(l.length / WIDE); l.forEach((e, k) => { e.s = shape() === 'wall' ? k : k * N / l.length | 0 }) } // whoever is left closes up, so it is thinner but still whole
let rows = 1
const pickNext = () => { const s = shape(), good = all.filter(e => !e.down && !e.hot && (s === 'bird' ? e.s < 112 : s === 'fist' ? e.s < 240 : true)); return (good[Math.random() * good.length | 0] ?? all.find(e => !e.down) ?? all[0]).i }

export const flock = {
  get mark() { return light }, get over() { return over }, get jumps() { return jumps }, get shape() { return shape() }, body, light, all, hole, clock: 212, season: 4, far: 5200, at: CITY,
  start(f, on) { // on: once more, with the jumps it had already made
    wrecks(); jumps = on ? min(4, jumps) : 0; tick = stroke = phase = over = leap = landed = 0; t0 = 0; wait = jumps > 3 ? 9 : 5; side = 1; said = null
    for (const e of all) { const u = e.i * 2.4, r = 180 + sqrt(e.i / N) * 900; e.p.set(CITY.x + cos(u) * r, 0, CITY.z + sin(u) * r); e.p.y = max(0, height(e.p.x, e.p.z)) + 1.5; e.v.set(0, 0, 0); e.q.setFromEuler(new THREE.Euler(R(.5), h(e.i, 11) * TAU, R(1.2))); e.down = e.hot = 0; e.tossed = false; e.wait = .8 + h(e.i, 12) * 3.6; if (e.i >= N - jumps * 44) e.down = 2 }
    rank(); body.p.set(CITY.x, 330, CITY.z); body.v.set(0, 0, 0); body.a = PI; Object.assign(light, { hp: light.full, o: { quaternion: all[0].q, visible: true } }); who = pickNext(); light.p.copy(all[who].p)
    return { p: V(CITY.x, 420, CITY.z + 1500), a: 0, v: 130 }
  },
  step(dt, t, f, alive) {
    tick++; t0 += dt; heal(dt); said = null
    if (over) return this.end(dt, f, alive)
    if (t0 > 3.5) this[shape()](dt, f, alive)
    this.fly(dt, f, alive)
    // The light rides on one of them, or is on its way to the next
    const e = all[who]; if (leap > 0) { leap = max(0, leap - dt / 1.3); const k = 1 - leap; light.p.lerpVectors(from, e.p, k * k * (3 - 2 * k)); light.p.y += sin(k * PI) * 120; for (let i = 0; i < 3; i++) spark(light.p.x + R(3), light.p.y + R(3), light.p.z + R(3), R(16), R(16), R(16), { size: 1.6, life: .9, color: 0xfff2b0 }) } else { light.p.copy(e.p); light.v.copy(e.v) }
    const open = t0 > 5 && !leap && this.open(f); list(open)
    if (light.hp <= 0) this.jump(f)
    return said && { say: said }
  },
  now(f) { // the step that is on, for the HUD: see xtreme.task
    const o = { n: jumps, of: 5, p: light.p, tag: 'LIGHT', bar: light.hp / light.full, goal: 'SHOOT THE LIGHT' }; if (t0 < 5) return { ...o, goal: 'FIND THE LIGHT' }
    if (shape() === 'fist' && (phase === 1 || phase === 2) && hypot(f.pos.x - body.p.x, f.pos.z - body.p.z) < 320) return { ...o, goal: 'GET OUT FROM UNDER IT', hot: true }
    if (leap) return { ...o, goal: 'FOLLOW THE LIGHT' }
    return this.open(f) ? o : { ...o, goal: 'FLY THROUGH THE HOLE', tag: 'HOLE', p: gap.set(body.p.x + hole.x * cos(body.a), body.p.y + hole.y, body.p.z + hole.x * sin(body.a)) }
  },
  open(f) { if (shape() !== 'wall' || phase !== 1) return true; a.subVectors(f.pos, body.p); const s = sin(body.a), k = -cos(body.a), ahead = a.x * s + a.z * k, off = hypot(a.x * -k + a.z * s - hole.x, a.y - hole.y); return ahead < 0 || off < HOLE * 1.6 }, // behind the wall it can only be hit through the hole
  jump(f) {
    const p = light.p.clone(); hold(.12); bang(p, 54, false); sfx.thunder(p); jumps++; light.hp = light.full
    for (const e of alive_().sort((x, y) => x.p.distanceToSquared(p) - y.p.distanceToSquared(p)).slice(0, jumps > 4 ? N : 44)) this.limp(e, p)
    player.hp = min(100, player.hp + 30)
    if (jumps > 4) { over = .01; list(false); say('LIGHTS OUT'); return }
    for (const e of all) if (e.tossed && e.down === 2) { e.down = 0; e.tossed = false; e.wait = 0; e.p.y = max(floor(e.p) + 2, 2) } // the ones it threw get up again
    rank(); from.copy(p); who = pickNext(); leap = 1; list(false); phase = 0; wait = shape() === 'wall' ? 3.4 : 2.4; if (shape() === 'fist') body.v.set(0, 0, 0)
    say(`${5 - jumps} TO GO`); said = [null, "YEAH, IT TELEPORTS. YOU'LL GET USED TO IT", "IF IT STOPS ABOVE YOU, JUST GO. DON'T LOOK UP", "HERE WE GO AGAIN. IT'S ONLY GOT THE ONE TRICK", "SEE THE HOLE? YOU'LL FIT. IT'S TIGHT, BUT YOU'LL FIT"][jumps]
  },
  limp(e, p, k = 1) { e.down = 1; e.hot = 0; e.spin = V(R(3), R(1.4), R(4)); a.subVectors(e.p, p); const d = a.length() || 1; e.v.multiplyScalar(.5).addScaledVector(a, k * 40 / d); if (e.i % 4 === 0) fire(e.p.x, e.p.y, e.p.z, 3, 7, .7) },
  // The bird: a slow heavy circle over the city. Each stroke of its wings is a wall of air, and it throws pieces of itself
  bird(dt, f, alive) {
    const far = hypot(f.pos.x - CITY.x, f.pos.z - CITY.z); a.set(f.pos.x, 0, f.pos.z); if (far > 1500) a.set(CITY.x, 0, CITY.z); a.sub(body.p); const want = Math.atan2(a.x, -a.z) + side * .75, d = hypot(a.x, a.z), turn = Math.atan2(sin(want - body.a), cos(want - body.a)); if (Math.random() < dt * .06) side = -side
    body.a += max(-1, min(1, turn * 1.4)) * .27 * dt; body.bank = body.bank + (max(-1, min(1, turn)) * .4 - body.bank) * dt * .8; const v = 128 + (d > 900 ? 90 : 0), y = max(floor(body.p) + 210, min(720, f.pos.y + (jumps ? 40 : 90))); body.v.set(sin(body.a) * v, max(-34, min(26, (y - body.p.y) * .35)), -cos(body.a) * v)
    const was = sin(stroke); stroke += dt * 1.75; if (was > .2 && sin(stroke) <= .2 && cos(stroke) < 0) { // down come the wings
      sfx.slam(body.p); const g = body.p.distanceTo(f.pos), k = exp(-g / 520), low = body.p.y - floor(body.p); if (k > .1) { jolt(k * 1.1); if (alive && !f.landed && f.pos.y < body.p.y + 60) { a.subVectors(f.pos, body.p).setY(0).normalize(); f.vel.addScaledVector(a, 15 * k); f.vel.y -= 13 * k } }
      if (low < 420) for (let i = 0; i < few(26); i++) { const s = i % 2 ? 1 : -1, r = 60 + Math.random() * 380, x = body.p.x + cos(body.a) * r * s, z = body.p.z + sin(body.a) * r * s; puff(x, max(0, surface(x, z)) + 3, z, 26, 2.6, 0xcfada1, 7) } }
    if ((wait -= dt) <= 0 && alive && d < 1300) { wait = jumps ? 1.5 : 2.2; const near = all.filter(e => !e.down && !e.hot && e.i !== who && e.s > 149); const e = near[Math.random() * near.length | 0]; if (e) { e.hot = 5; e.tossed = true; sfx.graze(e.p, 2) } }
  },
  // The fist: follows from above, stops, and comes down. Everything under it is flat
  fist(dt, f, alive) {
    const low = floor(body.p); if (!phase) { a.copy(f.pos).addScaledVector(f.vel, .9); b.set(a.x - body.p.x, max(low, f.pos.y) + 400 - body.p.y, a.z - body.p.z); b.clampLength(0, 220 + f.vel.length() * .25); body.v.lerp(b, dt * 1.5); { const w = Math.atan2(f.vel.x, -f.vel.z) - body.a; body.a += Math.atan2(sin(w), cos(w)) * dt * .5 }
      if ((wait -= dt) <= 0 && hypot(a.x - body.p.x, a.z - body.p.z) < 240 || wait < -5) { phase = 1; wait = 1.5; body.v.multiplyScalar(.12); sfx.creak(1); sfx.horn(body.p); jolt(.3) } }
    else if (phase === 1) { body.v.multiplyScalar(1 - dt * 5); body.v.y = 34; if ((wait -= dt) <= 0) { phase = 2; body.v.set(0, -160, 0); sfx.whoosh() } } // drawn back
    else if (phase === 2) { body.v.y -= 620 * dt; if (body.p.y + body.v.y * dt < low + 118) { body.p.y = low + 118; body.v.set(0, 0, 0); phase = 3; wait = 3.1; hold(.13); a.copy(body.p).setY(low + 3); explode(a.clone(), 118, true, true); thud(a, 6, f.pos); sfx.thunder(a); const d = hypot(f.pos.x - a.x, f.pos.z - a.z); if (alive && d < 420) { const k = 1 - d / 420; if (!f.landed) { f.vel.x += (f.pos.x - a.x) / (d || 1) * 80 * k; f.vel.z += (f.pos.z - a.z) / (d || 1) * 80 * k; f.vel.y += 30 * k } } for (const e of all) if (!e.down) e.v.y -= 40 * Math.random() } }
    else if (phase === 3) { if ((wait -= dt) <= 0) { phase = 4; wait = 3.2; sfx.creak(1) } } // it has to be pulled out again, and that takes a while
    else { body.v.y += (130 - body.v.y) * dt * .7; if (tick % 4 === 0) puff(body.p.x + R(90), low + 6, body.p.z + R(90), 22, 3, 0x8b8396, 9); if ((wait -= dt) <= 0) { phase = 0; wait = 1.6 } }
  },
  // The wall: it comes on, and there is one way through
  wall(dt, f, alive) {
    if (!phase) { // forms up ahead
      if (wait > 3.3) { a.set(f.vel.x, 0, f.vel.z).normalize(); if (hypot(f.pos.x + a.x * 1500 - CITY.x, f.pos.z + a.z * 1500 - CITY.z) > 3200) a.set(CITY.x - f.pos.x, 0, CITY.z - f.pos.z).normalize(); c.copy(f.pos).addScaledVector(a, 1650); c.y = max(floor(c) + 235, min(700, f.pos.y)); body.a = Math.atan2(-a.x, a.z) }
      body.v.subVectors(c, body.p).multiplyScalar(1.1).clampLength(0, 700); if ((wait -= dt) <= 0) { phase = 1; sfx.horn(body.p) } }
    else { a.subVectors(f.pos, body.p); const s = sin(body.a), k = -cos(body.a), ahead = a.x * s + a.z * k; if (ahead < -900 || ahead > 2600) { phase = 0; wait = 3.4; return } body.v.set(s * 80, max(-22, min(22, (max(floor(body.p) + 235, min(700, f.pos.y)) - body.p.y) * .2)), k * 80); if (tick % 50 === 0) { sfx.quake(body.p, 1); jolt(.35 * exp(-abs(ahead) / 500)) } }
    hole.x = sin(t0 * .4) * 210; hole.y = sin(t0 * .31 + 1) * 45
  },
  slot(e, out) { // where this one belongs right now
    const s = shape(), n = sin(body.a), k = cos(body.a); let x, y, z
    if (s === 'bird') { let w; [x, y, z, w] = BIRD[e.s]; const u = abs(w); if (u) { const l = sin(stroke - u * 1.15) * 1.05 * u; y += l * 215; x *= 1 - abs(l) * .16 } y += x * -sin(body.bank) } else if (s === 'fist') { [x, y, z] = FIST[e.s]; x *= 1.3; y *= 1.1; z *= 1.3; if (phase === 1) y += 26 } else { x = (e.s % WIDE - (WIDE - 1) / 2 + (e.s / WIDE & 1) * .5 - .25) * GAP; y = (Math.floor(e.s / WIDE) - (rows - 1) / 2) * GAP; z = h(e.i, 7) * 20; if (e.i === who) { x = hole.x; y = hole.y; z = 170 } else { const dx = x - hole.x, dy = y - hole.y; if (hypot(dx, dy) < HOLE) { y = hole.y + (dy < 0 ? -1.12 : 1.12) * sqrt(HOLE * HOLE - dx * dx) } } }
    return out.set(body.p.x + x * k - z * n, body.p.y + y, body.p.z + x * n + z * k) // body.a: 0 is north, so ahead is (sin, -cos)
  },
  fly(dt, f, alive) {
    body.p.addScaledVector(body.v, dt); const me = f.pos, s = shape(), stiff = s === 'fist' ? phase === 2 ? 60 : 26 : s === 'wall' ? 13 : 11, hard = 2 * sqrt(stiff) * .8, calm = t0 < 3.5; let hits = 0
    for (const e of all) {
      if (e.down) { this.drop(e, dt, f, alive); continue }
      if (calm || e.wait > 0) { if ((e.wait -= dt) > 0) { if (e.wait < .7) { e.p.y += dt * 1.5; if (tick % 9 === e.i % 9) puff(e.p.x, e.p.y, e.p.z, 7, 1.6, 0xcfada1, 3) } continue } e.v.y += (95 - e.v.y) * dt * .9; e.v.x *= 1 - dt; e.v.z *= 1 - dt; e.p.addScaledVector(e.v, dt); this.point(e, dt * 1.2); continue }
      if (e.hot > 0) { // thrown: straight at where the player will be
        e.hot -= dt; a.copy(me).addScaledVector(f.vel, e.p.distanceTo(me) / 270).sub(e.p).normalize().multiplyScalar(270).sub(e.v); a.clampLength(0, 120 * dt); e.v.add(a); if (tick % 3 === 0) puff(e.p.x, e.p.y, e.p.z, 6, 1.3, 0x3a3042, 2); if (e.p.y < floor(e.p) + 4) { this.limp(e, e.p, 0); bang(e.p.clone(), 22, false); continue } if (e.hot <= 0) this.limp(e, e.p, 0)
      } else { this.slot(e, a).sub(e.p); const w = stiff * e.lag, l = a.length(); a.multiplyScalar(w); if (l > 260) a.multiplyScalar(260 / l); b.copy(e.v).sub(body.v).multiplyScalar(-hard * sqrt(e.lag)); e.v.addScaledVector(a.add(b), dt); e.v.clampLength(0, 620) }
      e.p.addScaledVector(e.v, dt); this.point(e, dt * 6)
      if (alive && hits < 3 && !(s === 'wall' && e.i === who) && abs(e.p.x - me.x) < 20 && abs(e.p.y - me.y) < (s === 'wall' ? 21 : 11) && abs(e.p.z - me.z) < 20) { hits++; if (e.i !== who) { this.limp(e, me, 1.5); bang(e.p.clone(), 16, false) } a.copy(e.v).clampLength(0, 60); ram(f, e.p, s === 'fist' && phase === 2 ? 45 : s === 'wall' ? 30 : 15, a.x, a.z, a.y * .5) }
    }
  },
  point(e, k) { if (shape() === 'wall' && !(e.hot > 0) && !(e.wait > 0)) Q.setFromAxisAngle(UP, -body.a).multiply(BELLY); else { if (e.v.lengthSq() < 9) return; M.lookAt(O, a.copy(e.v), UP); Q.setFromRotationMatrix(M) } e.q.slerp(Q, 1 - exp(-k)) },
  drop(e, dt, f, alive) { // nobody flies it any more
    if (e.down === 2) return
    e.v.y -= 52 * dt; e.v.multiplyScalar(1 - .12 * dt); e.p.addScaledVector(e.v, dt); a.copy(e.spin).multiplyScalar(dt); const l = a.length(); e.q.premultiply(Q.setFromAxisAngle(a.divideScalar(l || 1), l)); if (e.i % 5 === 0 && tick % 4 === 0) puff(e.p.x, e.p.y, e.p.z, 6, 1.6, 0x3a3042, 3)
    const y = floor(e.p); if (e.p.y > y + 1) return
    e.p.y = y + 2; e.down = 2; landed++; const wet = y <= 0; if (wet) { e.p.y = -60; for (let i = 0; i < 4; i++) puff(e.p.x + R(4), 2, e.p.z + R(4), 9, 1.8, 0xf3f8f8, 18) }
    if (landed % (detail.saver ? 12 : 5) === 0) { bang(e.p.clone(), 30, false); thud(e.p, 1.5, f.pos) } else { if (landed % 2) sfx.rubble(e.p); else sfx.impact(e.p); puff(e.p.x, y + 2, e.p.z, 14, 2.4, 0xcfada1, 6); const d = e.p.distanceTo(f.pos); if (d < 400) jolt(.5 * (1 - d / 400)) }
  },
  end(dt, f, alive) { over += dt; for (const e of all) if (e.down) this.drop(e, dt, f, alive); else this.limp(e, e.p, 0); return over > 8.5 && alive ? { won: true } : null },
  draw() { const o = wrecks(); o.visible = true; for (const e of all) o.setMatrixAt(e.i, M.compose(e.p, e.q, ONE)); o.instanceMatrix.needsUpdate = fires.visible = true },
  shine(f) { if (over) return; flare.set([light.p.x, light.p.y, light.p.z, 260], 8); const n = detail.saver ? 1 : 3; for (let i = 0; i < n; i++) spark(light.p.x + R(5), light.p.y + R(5), light.p.z + R(5), light.v.x + R(5), light.v.y + 6, light.v.z + R(5), { size: 3 + Math.random() * 5, life: .3, color: i ? 0xffd070 : 0xfffdf5, spin: 6 }) },
  stop() { list(false); wrecks().visible = fires.visible = false },
  lone: { // one wreck on its own, for the sign in free flight: draws it as number 0
    show(p, q) { const o = wrecks(); o.visible = true; M.makeScale(0, 0, 0); for (let i = 1; i < N; i++) o.setMatrixAt(i, M); o.setMatrixAt(0, M.compose(p, q, ONE)); o.instanceMatrix.needsUpdate = fires.visible = true }, hide() { wrecks().visible = fires.visible = false },
  },
}
