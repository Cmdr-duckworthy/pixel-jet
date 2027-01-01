// The third boss of the Xtreme's quest (xtreme.js): the sea has gone out and not come back, and every ship that ever sank here gets up as one thing on ten crane legs and walks to the city.
// Chains hold it together, with sixteen locks at a time. Whatever is broken gets welded again after a few seconds, so all sixteen have to go at once. Then a hull falls out of it. Three hulls.
import * as THREE from 'three'
import { scene, flare, clock } from './render.js'
import { Build } from './jet.js'
import { box, many, paint } from './life.js'
import { hash, CITY } from './height.js'
import { surface, treeAt, fellTree } from './world.js'
import { foes, player, bang, explode, puff, fire, spark, spray, chunksPool, hold, jolt, hurt, say } from './fx.js'
import { thud, ram, heal, few, once, list, target, glowing, guns, lob, stepLobs, clearLobs, drawLobs } from './heavy.js'
import * as sfx from './audio.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = a => (Math.random() - .5) * 2 * a, { sin, cos, min, max, abs, hypot, PI, exp, sqrt } = Math
const RUST = 0xa0563e, DARK = 0x6b4038, PLATE = 0x8a7f86, INK = 0x35324a, WEED = 0x5a6a4a, SAND = 0xcfada1, LOCKS = 16, LEGS = 10, TALL = 176 // TALL: from the sea floor to the keel
// x, y, z: where a hull sits in the whole, w, h, l: half its width, its height, half its length. They fall in this order
const HULLS = [{ x: 92, y: -14, z: -30, w: 38, h: 58, l: 210, lean: -.12 }, { x: -96, y: 6, z: 40, w: 42, h: 52, l: 190, lean: .1 }, { x: 0, y: 14, z: 0, w: 54, h: 84, l: 285, lean: 0 }]

const hullOf = (n, { w, h, l }) => { // a wreck: torn plates, ribs that show, weed, and what was on its deck
  const b = new Build(); b.loft([[-l, 1.5, h, h * .72], [-l * .8, w * .55, h * .98, h * .2], [-l * .5, w, h * .94, 0], [l * .82, w, h * .94, 0], [l, w * .7, h * .96, h * .3]], RUST, DARK)
  for (const s of [-1, 1]) for (let i = 0; i < 26; i++) { const z = (hash(i, n, 410) * 1.5 - .68) * l, y = h * (.12 + hash(i, n + 4, 411) * .62), t = 6 + hash(i, n, 412) * 15; box(b, s * (w * (.86 + y / h * .12) + 1), y, z, 3, t * .7, t * 1.5, [INK, DARK, PLATE, WEED, 0xb87a52][hash(i, n, 413) * 5 | 0]) }
  for (let i = 0; i < 9; i++) { const z = (i / 8 * 1.25 - .5) * l; for (const s of [-1, 1]) box(b, s * w * .98, h * .1, z, 4, h * .86, 3.4, INK) } // ribs
  box(b, 0, h * .93, l * .1, w * 1.7, 3, l * 1.5, PLATE, INK)
  if (n === 2) { for (const [z, a, t] of [[60, 62, 46], [66, 42, 78], [72, 22, 104]]) box(b, 0, h * .95, z, a, t, a * .9, z > 65 ? PLATE : RUST, z > 70 ? INK : DARK); for (const z of [116, 150]) b.loft([[z - 13, 11, h + 74, h], [z + 13, 11, h + 70, h]], INK, DARK); for (const z of [-170, -110, 200]) { box(b, 0, h * .95, z, 44, 16, 48, RUST, INK); for (const s of [-1, 0, 1]) box(b, s * 12, h + 8, z - 46, 5, 5, 60, INK) } }
  else { for (let i = 0; i < 18; i++) box(b, (i % 3 - 1) * w * .56, h * .95 + (i % 5 === 0 ? 13 : 0), (i / 17 * 1.3 - .75) * l, w * .5, 13, 34, [0x9c4a3a, 0x4d6a80, 0xb08a55, WEED, PLATE][hash(i, n, 414) * 5 | 0]); box(b, 0, h * .94, l * .72, w * 1.5, 42, 36, PLATE, DARK); box(b, 0, h + 38, l * .72, 14, 26, 14, RUST, INK) }
  return b
}
const built = once(() => {
  const o = new THREE.Group(), hulls = HULLS.map((h, n) => { const g = new THREE.Group(), lit = new Build(); for (let i = 0; i < 20; i++) if (hash(i, n, 415) < .7) for (const s of [-1, 1]) box(lit, s * (h.w + 2.2), h.h * .8, (i / 19 * 1.3 - .55) * h.l, 1.4, 2.6, 5, 0xffa040); if (n === 2) for (let i = -2; i < 3; i++) box(lit, i * 7, h.h + 58, 50, 4.4, 5, 1, 0xffd070); g.add(hullOf(n, h).mesh(paint), new THREE.Mesh(lit.mesh().geometry, glowing)); o.add(g); return g })
  // A leg is one box girder that gets stretched: thigh, shin and a foot like a dropped anchor
  const g = new Build(); for (const [x, z] of [[-.5, -.5], [.5, -.5], [.5, .5], [-.5, .5]]) box(g, x, 0, z, .34, 1, .34, RUST, DARK); for (let i = 0; i < 7; i++) { const y = i / 7, Y = (i + 1) / 7; for (const s of [-1, 1]) { g.poly([[-.6 * s, y, .52 * s], [-.4 * s, y, .52 * s], [.6 * s, Y, .52 * s], [.4 * s, Y, .52 * s]], INK); g.poly([[.52 * s, y, -.6 * s], [.52 * s, y, -.4 * s], [.52 * s, Y, .6 * s], [.52 * s, Y, .4 * s]], INK) } }
  const foot = new Build(); foot.loft([[-17, 5, 7, 0], [0, 12, 17, 0], [17, 9, 8, 0]], PLATE, INK); for (const s of [-1, 1]) foot.poly([[s * 6, 9, -8], [s * 27, 0, -15], [s * 8, 0, 10]], RUST).poly([[s * 6, 9, 6], [s * 24, 0, 18], [s * 6, 0, -3]], DARK)
  const lock = new Build(); for (let i = 0; i < 10; i++) { const u = i * .6283, w = u + .6283; lock.poly([[0, 0, 0], [0, sin(u), cos(u)], [0, sin(w), cos(w)]], 0xf0e953); for (const s of [-1, 1]) lock.poly([[s * .3, sin(u) * 1.3, cos(u) * 1.3], [s * .3, sin(w) * 1.3, cos(w) * 1.3], [s * .3, sin(w), cos(w)], [s * .3, sin(u), cos(u)]], 0xf08a3c) }
  o.visible = false; scene.add(o); return { o, hulls, girders: many(g, LEGS * 2), feet: many(foot, LEGS), locks: many(lock, LOCKS, glowing), rest: many(hullOf(0, HULLS[0]), 9), links: many(box(new Build(), 0, 0, 0, 1, 1, 1, INK), 60) }
})

const body = { p: V(), v: V(), a: -PI / 2, q: new THREE.Quaternion(), roll: 0, pitch: 0, drop: 0 }
const legs = Array.from({ length: LEGS }, (_, i) => ({ i, s: i % 2 ? 1 : -1, z: ((i >> 1) - 2) * 108, foot: V(), from: V(), to: V(), up: 0, hip: V(), knee: V() }))
const locks = Array.from({ length: LOCKS }, (_, i) => ({ ...target(i ? '' : 'LOCKS', 16, 1.5, { small: true, boss: false }), i, at: V(), side: 1, out: 0 }))
const loose = [] // hulls on their way down
let pick = null, round = 0, t0 = 0, tick = 0, over = 0, turn = 0, blow = 0, said = null, broken = 0, told = 0; const gun = { cool: 0, shots: 0 }, heave = { t: 0 }
const M = new THREE.Matrix4(), T = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), a = V(), b = V(), c = V(), UP = V(0, 1, 0), HIDE = new THREE.Matrix4().makeScale(0, 0, 0), S = V()
const out = (v, x, y, z) => v.set(x, y, z).applyQuaternion(body.q).add(body.p), floor = (x, z) => max(0, surface(x, z)), WELD = 7
const tough = k => k.i < round * 3 ? 40 : 16 // the bigger ones take a FLOCK and the gun
const seat = (k, hard) => { const i = k.i, h = HULLS[round], u = (i >> 1) / 7 * 2 - 1, both = round === 2, s = both ? i % 2 ? 1 : -1 : round ? -1 : 1, row = both ? (i >> 1) % 2 : i % 2; k.side = s; k.at.set(h.x + s * (h.w + 5), h.y + h.h * (row ? .16 : .56), h.z + u * h.l * .74); if (hard) { k.hp = tough(k); k.out = 0; k.o = { quaternion: body.q, visible: true } } }

export const rustfleet = {
  get mark() { return body }, get over() { return over }, get round() { return round }, body, locks, legs, clock: 30, season: 4, far: 5200, dry: true, at: { x: 2400, z: CITY.z },
  start(f, on) { // on: once more, without the hulls that already fell
    built(); round = on ? min(2, round) : 0; t0 = over = tick = turn = broken = told = 0; blow = 9; said = null; gun.cool = 8; gun.shots = 0; heave.t = 9; loose.length = 0; clearLobs()
    built().rest.count = 9; for (let i = 0; i < 9; i++) { const x = 1500 + i * 290 + hash(i, 1, 420) * 130, z = CITY.z + (i % 2 ? 1 : -1) * (330 + hash(i, 2, 420) * 420), s = .22 + hash(i, 3, 420) * .3; built().rest.setMatrixAt(i, M.compose(a.set(x, floor(x, z) - 6 * s, z), Q.setFromEuler(E.set(R(.12), hash(i, 4, 420) * 6, (i % 2 ? 1 : -1) * (.3 + hash(i, 5, 420) * .5))), S.setScalar(s))) } built().rest.instanceMatrix.needsUpdate = true // others that stay where they lie
    body.p.set(3150, 0, CITY.z + 40); body.v.set(0, 0, 0); body.a = -PI / 2; body.roll = .1; body.pitch = 0; body.drop = 0; this.pose(0); for (const l of legs) { l.up = 0; this.want(l, l.foot); l.from.copy(l.foot); l.to.copy(l.foot) } for (const k of locks) seat(k, true)
    return { p: V(1180, 0, CITY.z + 10), a: PI / 2, v: 45, ground: true }
  },
  pose() { const rise = min(1, max(0, t0 - 1.5) / 5.5), e = rise * rise * (3 - 2 * rise); body.p.y = floor(body.p.x, body.p.z) - 34 + (TALL + 34) * e - body.drop; body.q.setFromEuler(E.set(body.pitch, -body.a, body.roll + (1 - e) * .34)) },
  want(l, v) { const n = sin(body.a), k = cos(body.a), x = l.s * 128, z = l.z; v.set(body.p.x + x * k - z * n, 0, body.p.z + x * n + z * k); v.y = floor(v.x, v.z); return v },
  step(dt, t, f, alive) {
    tick++; t0 += dt; heal(dt); said = null; stepLobs(dt, tick, f, alive, SAND); const up = t0 > 7
    if (!over) {
      const go = up ? 8.5 + round * 2 : 0; body.v.lerp(a.set(sin(body.a) * go, 0, -cos(body.a) * go), dt); body.p.x += body.v.x * dt; body.p.z += body.v.z * dt
      body.drop += (0 - body.drop) * dt * .9; body.pitch *= 1 - dt * .8; body.roll += (sin(t0 * .55) * .025 - body.roll) * dt * .9; this.pose()
      if (!up) { if (tick % 26 === 0) { sfx.creak(1); jolt(.35); thud(a.set(body.p.x + R(260), 0, body.p.z + R(90)), 2, f.pos, SAND) } if (tick % 2 === 0) for (let i = 0; i < few(3); i++) { const x = body.p.x + R(290), z = body.p.z + R(130); puff(x, floor(x, z) + 4, z, 20, 3, SAND, 12) } if (tick === 60 || tick === 330) sfx.horn(body.p) }
      if (tick % 3 === 0) { out(a, R(110), 0, R(260)); spray(a.x, a.y, a.z, 0, -20, 0, { size: 2, end: 3, life: 2.4, color: 0x8fa3b0, g: 30, spin: 0 }) } // the sea still runs out of it
    } else this.fall(dt, f, alive)
    this.walk(dt, f, alive, up); this.chains(dt, f, up)
    for (const h of loose) this.crash(h, dt, f, alive)
    if (alive && !over && up) {
      guns(gun, dt, f, [-250, -140, 30, 170].map(z => out(V(), z % 4 ? 30 : -30, 104, z)), 4)
      if ((heave.t -= dt) <= 0 && f.pos.distanceTo(body.p) < 1500) { heave.t = 5 - round * .6; out(a, R(40), 150, R(200)); lob(a, f, { slow: .8 }); if (round) lob(out(a, R(40), 150, R(200)), f, { slow: 1.2, wide: 60 }) }
      this.bump(f)
      if ((blow -= dt) <= 0) { blow = 16; sfx.horn(body.p) }
      const left = body.p.x - 290 - (CITY.x + CITY.r); if (left < 700 && !told) { told = 1; said = 'IT CAN SEE THE CITY NOW! ALL SIXTEEN, GO, GO!' }
      if (left < 0) { say('IT REACHED THE CITY'); hold(.15); thud(a.copy(body.p).setY(0), 7, f.pos, SAND); hurt(1e6, f, body.p) }
    }
    if (over > 9 && alive) return { won: true }
    return said && { say: said }
  },
  now(f) { // the step that is on, for the HUD: see xtreme.task. One lock at a time, and one that can be hit from here
    if (t0 < 7) return { n: round, of: 3, goal: "IT'S GETTING BACK UP!", p: body.p, tag: 'FLEET' }
    const far = k => k.p.distanceTo(f.pos) + (foes.includes(k) ? 0 : 1e4); if (!pick || pick.out || !foes.includes(pick)) pick = locks.filter(k => !k.out).reduce((o, k) => !o || far(k) < far(o) ? k : o, null)
    const next = min(...locks.filter(k => k.out).map(k => k.out)); return { n: round, of: 3, goal: broken ? `${LOCKS - broken} LEFT. HURRY` : 'BREAK ALL 16 LOCKS AT ONCE', p: pick?.p, tag: 'LOCK', bar: broken ? next / (WELD + round) : undefined, hot: broken > 0 }
  },
  // Every foot stays where it stands until it is too far behind, and only one of each pair of groups is off the ground
  walk(dt, f, alive, up) {
    const n = sin(body.a), k = cos(body.a), busy = [0, 0]; for (const l of legs) if (l.up) busy[(l.i + (l.i >> 1)) % 2]++
    for (const l of legs) {
      const g = (l.i + (l.i >> 1)) % 2; this.want(l, a)
      if (!l.up && !over && up && !busy[1 - g] && hypot(a.x - l.foot.x, a.z - l.foot.z) > 34) { l.up = .001; l.from.copy(l.foot); a.addScaledVector(body.v, 6.5); l.to.set(a.x, floor(a.x, a.z), a.z); busy[g]++; if (l.i % 3 === 0) sfx.creak(.8) }
      if (l.up) {
        l.up = min(1, l.up + dt / 1.7); const u = l.up, e = u < .75 ? u / .75 : 1; l.foot.lerpVectors(l.from, l.to, e * e * (3 - 2 * e)); l.foot.y += u < .75 ? sin(u / .75 * PI * .5) * 62 : 62 * (1 - ((u - .75) / .25) ** 2) // up slowly, down like a hammer
        if (u < .5 && tick % 3 === 0) spray(l.foot.x + R(12), l.foot.y, l.foot.z + R(12), R(4), -14, R(4), { size: 2.4, end: 5, life: 1.6, color: 0x8a6a5a, g: 30, spin: 0 })
        if (l.up >= 1) { l.up = 0; l.foot.copy(l.to); thud(l.foot, 3.6, f.pos, SAND); sfx.slam(l.foot); body.drop += 3; body.roll += l.s * .006; const d = hypot(f.pos.x - l.foot.x, f.pos.z - l.foot.z), h = f.pos.y - l.foot.y; if (alive && h < 26 && d < 30) ram(f, l.foot, 60, (f.pos.x - l.foot.x) / (d || 1) * 70, (f.pos.z - l.foot.z) / (d || 1) * 70, 30); else if (alive && f.landed && d < 150) { f.v *= .75; f.pos.x += (f.pos.x - l.foot.x) / d * 3; f.pos.z += (f.pos.z - l.foot.z) / d * 3 } for (let i = 0; i < 4; i++) { const h = treeAt(l.foot.x + R(20), l.foot.y + 4, l.foot.z + R(20), 14); if (h) fellTree(h, R(1), R(1)) } }
      }
      out(l.hip, l.s * 62, 16, l.z * .92); b.subVectors(l.foot, l.hip); const d = b.length(), one = 118, h = sqrt(max(100, one * one - d * d / 4)); c.set(l.s * k, .25, l.s * n).normalize(); l.knee.copy(l.hip).addScaledVector(b, .5).addScaledVector(c, h)
      if (alive && !over && t0 > 7) for (const [p, q] of [[l.hip, l.knee], [l.knee, l.foot]]) { a.subVectors(q, p); const u = max(0, min(1, b.subVectors(f.pos, p).dot(a) / a.lengthSq())); a.multiplyScalar(u).add(p); const far = a.distanceTo(f.pos); if (far < 12) { b.subVectors(f.pos, a).setY(0).normalize(); f.pos.addScaledVector(b, 13 - far); ram(f, a.clone(), 18, b.x * 50, b.z * 50, 6) } }
    }
  },
  chains(dt, f, up) {
    broken = 0
    for (const k of locks) {
      seat(k); out(k.p, k.at.x, k.at.y, k.at.z); k.v.copy(body.v)
      if (k.hp <= 0 && !k.out && !over) { k.out = WELD + round; bang(k.p.clone(), 13, false); for (let i = 0; i < few(8); i++) chunksPool.add(k.p.x, k.p.y, k.p.z, R(26) + k.side * 14, 8 + Math.random() * 20, R(26), { size: 1.6, life: 3, color: i % 2 ? INK : 0xf0e953, g: 40 }) }
      if (k.out) { broken++; k.out = max(0, k.out - dt); if (k.out < 2.5 && !detail_(k)) for (let i = 0; i < 2; i++) spark(k.p.x, k.p.y, k.p.z, R(22), R(22), R(22), { size: 1.1, life: .4, color: i ? 0xcbe8ff : 0xffd070, g: 20 }); if (!k.out) { k.hp = tough(k); sfx.clunk() } }
      a.subVectors(f.pos, k.p); list(k, up && !over && !k.out && (a.x * cos(body.a) + a.z * sin(body.a)) * k.side > -4) // not through the hull
    }
    if (broken !== told_ && broken > told_ && broken < LOCKS && broken % 4 === 0) say(`${LOCKS - broken} LOCKS LEFT`); told_ = broken
    if (broken === LOCKS && !over) this.lose(f)
  },
  lose(f) { // sixteen at once: a hull comes out of it
    const h = HULLS[round], g = built().hulls[round]; hold(.18); sfx.horn(body.p); sfx.thunder(body.p); out(a, h.x, h.y + 20, h.z); bang(a.clone(), 70, false); jolt(1.4); player.hp = min(100, player.hp + 40); body.drop += 26; body.roll += h.x ? h.x / 90 * -.2 : .1; body.pitch += .07; round++
    if (round > 2) { over = .01; round = 2; for (const k of locks) list(k, false); say("IT'S GOING DOWN!"); return }
    loose.push({ g, p: out(V(), h.x, h.y, h.z), v: V(-cos(body.a) * 0 + (h.x > 0 ? 1 : -1) * cos(body.a) * 13, 6, (h.x > 0 ? 1 : -1) * sin(body.a) * 13), q: body.q.clone(), s: h.x > 0 ? 1 : -1, t: 0, hit: 0, l: h.l }); for (const k of locks) seat(k, true); say(round > 1 ? 'ONE SHIP LEFT' : 'TWO SHIPS LEFT'); said = round > 1 ? 'OKAY, THIS IS THE BIG ONE. ONE SIDE, THEN THE OTHER, BEFORE IT CAN WELD ITSELF SHUT' : "THESE ALL SANK ONCE ALREADY. LET'S DO IT AGAIN"
  },
  crash(h, dt, f, alive) { // six thousand tonnes: slow to start, and nothing stops it
    h.t += dt; if (h.t > 40 && h.hit) return; h.v.y -= 36 * dt; h.p.addScaledVector(h.v, dt); Q.setFromAxisAngle(a.set(sin(body.a), 0, -cos(body.a)), h.s * dt * (h.hit ? 0 : .22)); h.q.premultiply(Q); const y = floor(h.p.x, h.p.z) - 4
    if (h.p.y < y) { const v = -h.v.y; h.p.y = y; if (v > 12) { hold(.12); h.v.y = v * .1; for (let i = -2; i < 3; i++) thud(a.set(h.p.x + sin(body.a) * i * h.l * .4, 0, h.p.z - cos(body.a) * i * h.l * .4), 5, f.pos, SAND); sfx.thunder(h.p); for (let i = -1; i < 2; i++) bang(a.set(h.p.x + sin(body.a) * i * h.l * .5, y + 20, h.p.z - cos(body.a) * i * h.l * .5).clone(), 50, false); const d = hypot(f.pos.x - h.p.x, f.pos.z - h.p.z); if (alive && d < 130 && f.pos.y < y + 60) ram(f, h.p, 45, (f.pos.x - h.p.x) / d * 90, (f.pos.z - h.p.z) / d * 90, 30); h.hit++ } else h.v.y = 0; h.v.x *= 1 - dt * 2; h.v.z *= 1 - dt * 2 }
    else if (tick % 2) puff(h.p.x + R(h.l), h.p.y + R(20), h.p.z + R(40), 12, 2.4, 0x8a6a5a, 4)
    if (h.hit && h.t < 30 && tick % 5 === 0) { const u = R(h.l); fire(h.p.x + u, h.p.y + 40, h.p.z + R(20), 6, 14, 1); puff(h.p.x + u, h.p.y + 60, h.p.z, 16, 6, 0x3a3042, 18) }
  },
  bump(f) { // the hulls themselves
    for (let i = round; i < 3; i++) { const h = HULLS[i]; a.subVectors(f.pos, body.p).applyQuaternion(Q.copy(body.q).invert()); a.x -= h.x; a.y -= h.y; a.z -= h.z; if (abs(a.x) > h.w + 3 || abs(a.z) > h.l || a.y < -4 || a.y > h.h + (i === 2 && a.z > 20 && a.z < 100 && abs(a.x) < 30 ? 100 : 12)) continue; const s = a.x < 0 ? -1 : 1; b.set(s, 0, 0).applyQuaternion(body.q); f.pos.addScaledVector(b, h.w + 4 - abs(a.x)); ram(f, f.pos.clone().addScaledVector(b, -8), 16, b.x * 60, b.z * 60, 0) }
  },
  fall(dt, f, alive) { // the knees go, one side first, then all of it comes down
    const was = over; over += dt; const y = floor(body.p.x, body.p.z); if (over < 2.4) { body.roll += dt * .05 * over; body.pitch += dt * .03; body.p.y -= dt * 8 * over; if (tick % 12 === 0) { sfx.creak(1); jolt(.4) } } else if (body.p.y > y - 6) { body.v.y -= 40 * dt; body.p.y += body.v.y * dt; body.p.x += body.v.x * dt * 2; body.roll += dt * .16 } else if (body.v.y < 0) { body.v.y = 0; hold(.24); const p = V(body.p.x, y + 12, body.p.z); explode(p.clone(), 118, true, true); for (let i = -3; i < 4; i++) { thud(a.set(p.x + i * 85, 0, p.z + R(40)), 7, f.pos, SAND); bang(a.clone().setY(y + 24), 70, false) } sfx.thunder(p); jolt(1.7); const d = hypot(f.pos.x - p.x, f.pos.z - p.z); if (alive && d < 300 && f.pos.y < y + 120) ram(f, p, 20, (f.pos.x - p.x) / d * 100, (f.pos.z - p.z) / d * 100, 30) }
    body.q.setFromEuler(E.set(body.pitch, -body.a, body.roll)); if (tick % 2) { const u = R(280); fire(body.p.x + u, body.p.y + 60, body.p.z + R(40), 7, 18, 1); puff(body.p.x + u, body.p.y + 80, body.p.z, 20, 6, 0x3a3042, 20) } if (was < 3 && over >= 3) sfx.horn(body.p)
  },
  draw() {
    const { o, hulls, girders, feet, locks: L, links, rest } = built(); o.visible = rest.visible = girders.visible = feet.visible = L.visible = links.visible = true; drawLobs()
    hulls.forEach((g, i) => { const h = HULLS[i], l = loose.find(l => l.g === g); if (l) { g.visible = l.t < 60; g.position.copy(l.p); g.quaternion.copy(l.q) } else { g.visible = i >= round; out(g.position, h.x, h.y, h.z); g.quaternion.copy(body.q).multiply(Q.setFromAxisAngle(a.set(0, 0, 1), h.lean)) } })
    const beam = (n, p, q, w) => { a.subVectors(q, p); const l = a.length(); Q.setFromUnitVectors(UP, a.divideScalar(l)); girders.setMatrixAt(n, M.compose(p, Q, S.set(w, l, w))) }
    for (const l of legs) { beam(l.i * 2, l.hip, l.knee, 19); beam(l.i * 2 + 1, l.knee, l.foot, 14); feet.setMatrixAt(l.i, M.compose(l.foot, Q.setFromEuler(E.set(l.up && l.up < .75 ? .35 : 0, -body.a, 0)), S.setScalar(1.35))) }
    let n = 0; for (const k of locks) { const lit = !k.out && !over; L.setMatrixAt(k.i, lit ? M.compose(k.p, body.q, S.setScalar((k.i < round * 3 ? 10 : 7) + sin(t0 * 5 + k.i) * .7)) : HIDE); const next = locks[k.i + (round === 2 ? 2 : 1)]; if (next && lit && !next.out) for (let i = 1; i < 4 && n < 60; i++) { a.lerpVectors(k.p, next.p, i / 4); a.y -= sin(i / 4 * PI) * 9; b.subVectors(next.p, k.p); const l = b.length(); Q.setFromUnitVectors(UP, b.divideScalar(l)); links.setMatrixAt(n++, M.compose(a, Q, S.set(3.4, l * .2, 3.4))) } } while (n < 60) links.setMatrixAt(n++, HIDE)
    for (const m of [girders, feet, L, links]) m.instanceMatrix.needsUpdate = true
  },
  shine() { if (!over) { out(a, 0, 150, 50); flare.set([a.x, a.y, a.z, 300 * clock.dark], 8) } },
  stop() { for (const k of locks) list(k, false); clearLobs(); const { o, girders, feet, locks: L, links, rest } = built(); o.visible = rest.visible = girders.visible = feet.visible = L.visible = links.visible = false },
}
let told_ = 0; const detail_ = k => (tick + k.i) % 4 > 0
