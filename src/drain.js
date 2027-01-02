// The fourth boss of the Xtreme's quest (xtreme.js): a hole in the middle of the city that eats it, street by street, house by house. Whatever is shot at it only feeds it.
// Every so often it opens its mouth, down at the bottom, to breathe in. A whole STORM down there chokes it. Three times. It throws back what it doesn't like.
import * as THREE from 'three'
import { scene, flare } from './render.js'
import { Build } from './jet.js'
import { box, many, paint, life } from './life.js'
import { hash, CITY } from './height.js'
import { sink, deep, swallow, chunks, killBlock, fellTree } from './world.js'
import { player, bang, explode, puff, spray, chunksPool, hold, jolt, hurt, say, ghostFall } from './fx.js'
import { armed, thud, ram, heal, few, once, list, target, glowing, lob, stepLobs, clearLobs, drawLobs } from './heavy.js'
import * as sfx from './audio.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = a => (Math.random() - .5) * 2 * a, { sin, cos, min, max, hypot, PI, sqrt } = Math, TAU = PI * 2
const DUST = 0xb9a3a8, INK = 0x35324a, FIRST = 200, FULL = CITY.r - 20, SHUT = 12, OPEN = 8, MOUTH = .15, FALLS = 46, SLABS = 34, ALOFT = 22, TEETH = 14
const C = V(CITY.x, CITY.h, CITY.z), low = s => 1.04 - sqrt(s) // how deep at s, 1 is the edge

const built = once(() => {
  const o = new THREE.Group(), HUES = [[0x4e4a66, 0x5d5882, 0x8b8396, 0x6f4c38], [0x4a3230, 0x33283f, 0x5a4650, 0x3a3042], [0x1c1730, 0x241d30, 0x2c2540, 0x16122a]]
  const rings = [[1, .56], [.6, .3], [.33, MOUTH * .9]].map(([from, to], k) => { // three rings of broken street, each turning faster than the one above it
    const b = new Build(), n = 44, m = 6; for (let j = 0; j < m; j++) for (let i = 0; i < n; i++) {
      const s = from + (to - from) * j / m, e = from + (to - from) * (j + 1) / m, w = i / n * TAU, u = (i + 1) / n * TAU, twist = j * .09, h = hash(i >> 1, j, 430 + k), lip = .02 + h * .03, P = (r, t, y) => [cos(t + twist) * r, y, sin(t + twist) * r], y0 = -low(s) + (j ? 0 : lip * !k), y1 = -low(e) + lip
      b.poly([P(s, w, y0), P(s, u, y0), P(e, u + .09, y0 - .01), P(e, w + .09, y0 - .01)], HUES[k][h * 4 | 0]).poly([P(e, w + .09, y0 - .01), P(e, u + .09, y0 - .01), P(e, u + .09, y1 - lip), P(e, w + .09, y1 - lip)], [0x6f4c38, 0x4a3230, 0x33283f][k]); if (k < 2 && hash(i, j, 440) < .14) b.poly([P(s + (e - s) * .45, w, y0 + .002), P(s + (e - s) * .45, u, y0 + .002), P(s + (e - s) * .55, u, y0 + .002), P(s + (e - s) * .55, w, y0 + .002)], 0xf3e4cf) }
    const g = b.mesh(paint); g.material = g.material.clone(); g.material.side = THREE.DoubleSide; o.add(g); return g })
  const eye = new Build(); for (const [r, c, y] of [[1, 0x7a2f4a, 0], [.86, 0xe07060, .02], [.66, 0xffc860, .04], [.44, 0xfffdf5, .06]]) for (let i = 0; i < 20; i++) eye.poly([[0, y, 0], [sin(i / 20 * TAU) * r, y, cos(i / 20 * TAU) * r], [sin((i + 1) / 20 * TAU) * r, y, cos((i + 1) / 20 * TAU) * r]], c)
  const light = new THREE.Mesh(eye.mesh().geometry, glowing), dark = new THREE.Mesh(new THREE.CircleGeometry(1, 20).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: 0x0b0a16, fog: false })); o.add(light, dark)
  const tower = (w, h, c) => { const b = box(new Build(), 0, 0, 0, w, h, w, c, c); box(b, 0, h, 0, w * .6, 3, w * .6, INK); for (let y = 4; y < h - 4; y += 7) for (let i = -1; i < 2; i++) for (const s of [-1, 1]) { const lit = hash(i + y, s, 431) < .4 ? 0xffd070 : 0x3a3a58; box(b, i * w * .29, y, s * w * .5, w * .17, 3.6, .7, lit); box(b, s * w * .5, y, i * w * .29, .7, 3.6, w * .17, lit) } return b }
  const slab = box(box(new Build(), 0, 0, 0, 13, 2, 30, 0x4e4a66, 0x6f4c38), 0, 2, 0, 1, .2, 16, 0xf3e4cf)
  o.visible = false; o.position.copy(C); scene.add(o)
  return { o, rings, light, dark, falls: [many(tower(24, 58, 0xe9c49b), FALLS / 2), many(tower(28, 36, 0xb39ca5), FALLS / 2)], slabs: many(slab, SLABS), high: many(tower(22, 40, 0xcf8f78), ALOFT), teeth: many(tower(26, 120, 0x8f86a8), TEETH) }
})

const throat = target('MOUTH', 520, 40, { small: false }), sinks = Array.from({ length: FALLS + SLABS }, (_, i) => ({ i, s: hash(i, 1, 432) ** .7, a: hash(i, 2, 432) * TAU, spin: 1 + hash(i, 3, 432), tip: hash(i, 4, 432) * 6 })), high = Array.from({ length: ALOFT }, (_, i) => ({ i, a: i / ALOFT * TAU * 3.3, h: 60 + hash(i, 5, 432) * 230, r: .55 + hash(i, 6, 432) * .6, wait: 0 }))
let r = 0, t0 = 0, tick = 0, over = 0, round = 0, beat = 0, jaw = 0, shot = 0, warned = 0, grew = 0, said = null, turn = 0
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), S = V(), a = V(), b = V(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0)
const set = () => { sink.value.set(C.x, C.z, r, r * 1.02); life.hole = r ? { x: C.x, z: C.z, r } : null }, place = (h, v) => v.set(C.x + cos(h.a) * h.r * r, C.y + h.h + sin(t0 * .7 + h.i) * 14, C.z + sin(h.a) * h.r * r)
function eat(quiet) { let n = 0; for (const c of chunks.values()) { if (hypot(c.x + 240 - C.x, c.z + 240 - C.z) > r + 360) continue; for (let i = 0; i < c.trees.length; i++) { const t = c.trees[i]; if (!c.edit?.trees.has(i) && hypot(t.x - C.x, t.z - C.z) < r + 8) fellTree({ c, i }, C.x - t.x, C.z - t.z) } for (const b of c.buildings) if (b.alive > 0 && hypot((b.x + b.x1) / 2 - C.x, (b.z + b.z1) / 2 - C.z) < r + 12) { if (quiet) killBlock({ c, b, n: 0 }, () => {}, true); else { killBlock({ c, b, n: 0 }, ghostFall, true); for (let i = 0; i < few(5); i++) puff(b.x + R(20), b.y + R(20), b.z + R(20), 14, 2.6, DUST, 6); if (++n > 1) return } } } }

export const drain = {
  get mark() { return throat }, get over() { return over }, get round() { return round }, get r() { return r }, get open() { return jaw > .5 }, throat, clock: 318, season: 1, far: 3600, at: { x: C.x, z: C.z },
  start(f, on) { built(); round = on ? min(2, round) : 0; r = on ? max(FIRST, min(r, 400) * .8) : FIRST; t0 = tick = over = jaw = shot = warned = grew = 0; beat = 3; said = null; clearLobs(); set(); swallow(); this.fresh = 40; Object.assign(throat, { hp: throat.full }); return { p: V(126, 0, C.z + 596), a: 0, v: 42, ground: true } },
  step(dt, t, f, alive) {
    tick++; t0 += dt; heal(dt); said = null; stepLobs(dt, tick, f, alive, DUST)
    if (this.fresh > 0) { this.fresh--; swallow(); eat(true) } else if (tick % 9 === 0) eat() // the land is laid out during the first steps
    if (tick % 60 === 0) swallow()
    const dx = C.x - f.pos.x, dz = C.z - f.pos.z, d = hypot(dx, dz) || 1, up = f.pos.y - C.y
    if (!over) {
      r += dt * 1.4; beat += dt; const cycle = SHUT + OPEN, u = beat % cycle, want = u > SHUT ? 1 : 0; jaw += (want - jaw) * min(1, dt * 3)
      if (u > SHUT - 2.4 && u - dt <= SHUT - 2.4) { sfx.thunder(throat.p); sfx.creak(1); jolt(.7); if (!warned++) said = "IT'S BREATHING IN! NOW, SHOOT DOWN ITS THROAT!"; else say('IT OPENS') }
      if (u > SHUT && u - dt <= SHUT) { throat.hp = throat.full; jolt(1); sfx.quake(throat.p, 1.4) }
      const hot = jaw > .5; if (throat.hp < throat.full) { if (!hot) { const k = min(10, (throat.full - throat.hp) * .12); r += k; grew += k; throat.hp = throat.full; if (grew > 24) { grew = -60; said = "STOP, YOU'RE FEEDING IT! WAIT FOR THE MOUTH" } } else if (throat.hp <= 0) this.choke(f); else throat.hp = min(throat.full, throat.hp + 45 * dt) }
      if ((shot -= dt) <= 0 && alive && d < r + 800 && !hot) { shot = 2.4 - round * .3; const near = high.filter(h => h.wait <= 0).sort((x, y) => place(x, V()).distanceTo(f.pos) - place(y, V()).distanceTo(f.pos))[Math.random() * 6 | 0]; if (near) { place(near, a); lob(a, f, { size: 24, hit: 34, slow: 0 }); lob(a, f, { size: 15, hit: 26, slow: .5, wide: 60 }); near.wait = 6; for (let i = 0; i < few(6); i++) puff(a.x + R(12), a.y + R(12), a.z + R(12), 9, 1.4, DUST, 4) } }
      if (alive && r > 480 && warned < 90) { warned = 90; said = "HALF THE CITY'S GONE, HURRY UP!" }
      if (r > FULL && alive) { say('THE CITY IS GONE'); r = 400; hurt(1e6, f, throat.p) }
    } else this.close(dt, f)
    if (alive && !over) for (const h of high) if (h.wait < 0 && place(h, a).distanceTo(f.pos) < 22) { b.subVectors(f.pos, a).normalize(); ram(f, a.clone(), 22, b.x * 60, b.z * 60, 10) }
    for (const h of high) { h.a += dt * (.32 + .2 / h.r); h.wait -= dt } turn += dt
    for (const e of sinks) { const v = (.035 + .05 * (1 - e.s)) * (1 + jaw * 1.6); e.s -= v * dt * (1 + over * 2); e.a += dt * .34 / max(.2, e.s); e.tip += dt * e.spin * .5; if (e.s < MOUTH * .8) { e.s = 1; e.a = Math.random() * TAU } }
    set(); throat.p.set(C.x, C.y - r * 1.02 * low(MOUTH) + 6, C.z); throat.size = max(26, r * MOUTH); list(throat, !over)
    if (tick % 2 === 0) for (let i = 0; i < few(2); i++) { const w = Math.random() * TAU, x = C.x + cos(w) * r, z = C.z + sin(w) * r; puff(x, C.y + 3, z, 10 + R(4), 2, DUST, 2); if (jaw > .3) spray(C.x + cos(w) * r * 1.5, C.y + 10 + Math.random() * 60, C.z + sin(w) * r * 1.5, -cos(w) * 120 - sin(w) * 50, -20, -sin(w) * 120 + cos(w) * 50, { size: 1.6, end: .5, life: 1.6, color: 0xf3e4cf, spin: 0, drag: 0 }) }
    if (tick % 8 === 0) chunksPool.add(C.x + cos(t0 * 7) * r, C.y + 4, C.z + sin(t0 * 7) * r, -cos(t0 * 7) * 20, 14, -sin(t0 * 7) * 20, { size: 2.4, life: 5, color: tick % 16 ? 0x6f4c38 : 0xa89aa8, g: 40 })
    if (alive && !over) { // it pulls at whatever is near
      const k = max(0, 1 - max(0, d - r) / 260) * max(0, 1 - up / 520) * (9 + 19 * jaw); if (f.landed) { if (d < r + 170) { f.pos.x += dx / d * k * dt * 1.6; f.pos.z += dz / d * k * dt * 1.6 } } else { f.vel.x += dx / d * k * dt; f.vel.z += dz / d * k * dt; f.vel.y -= k * .45 * dt }
      const y = deep(f.pos.x, f.pos.z); if (y !== undefined && (d < r * MOUTH * 1.15 && up < -r * .45 || f.pos.y < y + 5)) { say('SWALLOWED'); hurt(1e6, f, throat.p) }
    }
    if (over > 9 && alive) return { won: true }
    return said && { say: said }
  },
  now() { // the step that is on, for the HUD: see xtreme.task
    const u = beat % (SHUT + OPEN), open = u > SHUT; return { n: round, of: 3, goal: armed('STORM', open ? 'FIRE INTO THE MOUTH' : `WAIT. IT OPENS IN ${Math.ceil(SHUT - u)}`), p: throat.p, tag: 'MOUTH', bar: open ? 1 - (u - SHUT) / OPEN : u / SHUT, hot: open }
  },
  choke(f) {
    round++; hold(.18); jolt(1.6); sfx.thunder(throat.p); sfx.horn(throat.p); r = max(FIRST, r - 70); player.hp = min(100, player.hp + 40); beat = 0; throat.hp = throat.full; explode(throat.p.clone(), 110, true, true)
    for (let i = 0; i < 7; i++) bang(V(C.x + R(r * .3), C.y - r * .7 + i * 45, C.z + R(r * .3)), 40 + i * 7, false) // up out of the throat
    for (let i = 0; i < few(60); i++) { const w = Math.random() * TAU, v = 40 + Math.random() * 90; chunksPool.add(C.x + cos(w) * 30, C.y - 20, C.z + sin(w) * 30, cos(w) * v, 90 + Math.random() * 110, sin(w) * v, { size: 3 + Math.random() * 6, life: 8, color: [0xe9c49b, 0x4e4a66, 0xb39ca5, 0x6f4c38][i % 4], g: 40 }) }
    if (round > 2) { over = .01; list(throat, false); say("IT'S CHOKING ON IT!"); return }
    say(round > 1 ? 'ONCE MORE' : 'IT CHOKES'); said = round > 1 ? "IT'S THROWING THE CITY BACK AT YOU! ONE MORE" : "IT DIDN'T LIKE THAT. TWO MORE LIKE THAT ONE"; for (let i = 0; i < 3 + round; i++) { place(high[i * 3], a); lob(a, f, { size: 26, hit: 30, slow: .5 + i * .5, wide: 90 }) }
  },
  close(dt, f) { // it eats itself
    const was = over; over += dt; jaw += (1 - jaw) * dt * 3; if (over < 3) { if (tick % 10 === 0) { jolt(.5); bang(V(C.x + R(r * .6), C.y - r * .4, C.z + R(r * .6)), 34, false) } } else if (r > 1) r = max(0, r - dt * (30 + (over - 3) * 190))
    if (r <= 1 && this.shut !== true) { this.shut = true; r = 0; swallow(); hold(.24); jolt(1.7); sfx.sonic(); explode(V(C.x, C.y + 12, C.z), 118, true, true); for (let i = 0; i < 10; i++) thud(a.set(C.x + cos(i / 10 * TAU) * 130, 0, C.z + sin(i / 10 * TAU) * 130), 5, f.pos, DUST) } if (was < .02) this.shut = false
  },
  draw() {
    const { o, rings, light, dark, falls, slabs, high: H, teeth } = built(); drawLobs(); o.visible = r > 0; for (const m of [...falls, slabs, H, teeth]) m.visible = r > 0; if (!r) return; const D = r * 1.02
    rings.forEach((g, i) => { g.scale.set(r * 1.005, D, r * 1.005); g.rotation.y = -turn * [.05, .13, .34][i] }); const y = -D * low(MOUTH); dark.position.y = y - 14; dark.scale.setScalar(r * MOUTH * 1.3); light.position.y = y - 8; light.scale.setScalar(max(.01, r * MOUTH * jaw * (1 + sin(t0 * 20) * .04))); light.rotation.y = -t0 * 2
    for (const e of sinks) { const slabby = e.i >= FALLS, k = slabby ? 1 : min(1, (1.02 - e.s) * 9) * min(1, r / 260 + .35); M.compose(a.set(C.x + cos(e.a) * e.s * r, C.y - D * low(e.s) + 3, C.z + sin(e.a) * e.s * r), Q.setFromEuler(E.set(sin(e.tip) * .5 + .35, -e.a, cos(e.tip * .8) * .6)), S.setScalar(k * (e.s < .3 ? e.s / .3 : 1))); slabby ? slabs.setMatrixAt(e.i - FALLS, M) : falls[e.i % 2].setMatrixAt(e.i >> 1, M) }
    for (const h of high) H.setMatrixAt(h.i, h.wait > 0 ? HIDE : M.compose(place(h, a), Q.setFromEuler(E.set(t0 * .5 + h.i, h.i, t0 * .37)), S.setScalar((over ? max(0, 1 - over / 4) : min(1, -h.wait)) * .8)))
    for (let i = 0; i < TEETH; i++) { const w = i / TEETH * TAU - turn * .34, k = r * MOUTH; teeth.setMatrixAt(i, M.compose(a.set(C.x + cos(w) * k * 1.25, C.y + y - 4, C.z + sin(w) * k * 1.25), Q.setFromEuler(E.set(0, -w, PI / 2 * (1 - jaw * .92))), S.set(k / 60, k / 105, k / 60))) }
    for (const m of [...falls, slabs, H, teeth]) m.instanceMatrix.needsUpdate = true
  },
  shine() { if (!over || r > 0) flare.set([C.x, throat.p.y + 30, C.z, 60 + r * 1.5 * jaw], 8) },
  stop() { list(throat, false); clearLobs(); const { o, falls, slabs, high: H, teeth } = built(); o.visible = false; for (const m of [...falls, slabs, H, teeth]) m.visible = false; const k = r; r = 0; set(); swallow(); r = k },
}
