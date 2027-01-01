// The fifth boss of the Xtreme's quest (xtreme.js): something the size of the moon has come down over the city, and it is hollow. One gun sticks out of it, and it is aimed at the home runway.
// A POTHOLE opened next to a shell swings the shell round and back up. Three of its own shells break it. Three on the runway, and there is no home left.
import * as THREE from 'three'
import { scene, flare } from './render.js'
import { Build } from './jet.js'
import { hash, BASE, noise, clamp } from './height.js'
import { surface, blast } from './world.js'
import { holes } from './spacearms.js'
import { player, bang, explode, puff, fire, spark, hold, jolt, hurt, say, ghostFall } from './fx.js'
import { armed, thud, ram, heal, few, once, guns, lob, stepLobs, clearLobs, drawLobs } from './heavy.js'
import * as sfx from './audio.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = a => (Math.random() - .5) * 2 * a, { sin, cos, min, max, PI } = Math, TAU = PI * 2
const SIZE = 820, SHARDS = 30, DUST = 0xb9b0c4, HOME = V(BASE.x, 16, BASE.z), FROM = V(-160, 900, -3850), LOSE = 3
const CRATERS = Array.from({ length: 34 }, (_, i) => ({ d: V(hash(i, 1, 450) - .5, hash(i, 2, 450) - .5, hash(i, 3, 450) - .5).normalize(), r: .07 + hash(i, 4, 450) ** 3 * .3 }))
const relief = d => { let h = (noise(d.x * 5 + 9, d.y * 5 + d.z * 3, 451) - .5) * .03, c = 0; for (const k of CRATERS) { const u = Math.acos(clamp(d.dot(k.d), -1, 1)) / k.r; if (u < 1.25) { h += u < 1 ? (u * u - .72) * k.r * .13 : (1.25 - u) * k.r * .14; c += u < .85 ? -1 : 1 } } return [1 + h, c] }

const built = once(() => {
  const o = new THREE.Group(), seeds = Array.from({ length: SHARDS }, (_, i) => { const y = 1 - (i + .5) / SHARDS * 2, r = Math.sqrt(1 - y * y), w = i * 2.39996 + hash(i, 1, 452) * .5; return V(cos(w) * r, y, sin(w) * r) }), geo = new THREE.IcosahedronGeometry(1, 17).attributes.position, parts = seeds.map(() => new Build()), edges = seeds.map(() => new Map()), a = V(), b = V(), c = V(), m = V(), IN = .84
  const key = v => `${v.x.toFixed(3)},${v.y.toFixed(3)},${v.z.toFixed(3)}`, at = (v, k = 1) => { const [h] = relief(v); return [v.x * h * k, v.y * h * k, v.z * h * k] }
  for (let i = 0; i < geo.count; i += 3) { // every triangle goes to the nearest seed: that is one shard, with a thickness of its own
    a.fromBufferAttribute(geo, i); b.fromBufferAttribute(geo, i + 1); c.fromBufferAttribute(geo, i + 2); m.copy(a).add(b).add(c).normalize(); let n = 0, best = -2; const j = V(m.x + (noise(m.x * 9, m.y * 9 + m.z * 7, 453) - .5) * .3, m.y, m.z + (noise(m.z * 9, m.y * 9, 454) - .5) * .3); seeds.forEach((s, k) => { const d = s.dot(j); if (d > best) { best = d; n = k } })
    const [, deep] = relief(m), t = noise(m.x * 3 + 4, m.z * 3 + m.y * 4, 455), hue = deep < 0 ? 0x5a5474 : deep > 0 ? 0xfffaf0 : t < .42 ? 0x8d86a8 : t < .6 ? 0xc9c3d2 : 0xe8e2e4, P = [a, b, c].map(v => v.clone()); parts[n].poly(P.map(v => at(v)), hue).poly([P[2], P[1], P[0]].map(v => at(v, IN)), hash(i, 1, 456) < .3 ? 0x8a4a3a : 0x3a3042)
    for (const [p, q] of [[0, 1], [1, 2], [2, 0]]) { const k = key(P[p]) + key(P[q]), r = key(P[q]) + key(P[p]), E = edges[n]; if (E.has(r)) E.delete(r); else E.set(k, [P[p], P[q]]) }
  }
  edges.forEach((E, n) => { for (const [p, q] of E.values()) parts[n].poly([at(p), at(p, IN), at(q, IN), at(q)], hash(p.x * 99 | 0, q.y * 99 | 0, 457) < .5 ? 0x6b5f7c : 0x584c6a) })
  const mat = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: 0x000001 }); mat.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance=diffuseColor.rgb*vec3(.4,.42,.52);') }
  const shards = parts.map((p, i) => { const g = new THREE.Mesh(p.mesh().geometry, mat); g.frustumCulled = false; o.add(g); return g })
  // What is inside: a furnace behind a cage
  const core = new Build(), ball = new THREE.IcosahedronGeometry(1, 5).attributes.position; for (let i = 0; i < ball.count; i += 3) core.poly([0, 1, 2].map(k => [ball.getX(i + k), ball.getY(i + k), ball.getZ(i + k)]), [0xffc860, 0xf08a3c, 0xe05a3c, 0x2c2540, 0x2c2540][hash(i, 2, 458) * 5 | 0]); const inner = new THREE.Mesh(core.mesh().geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); o.add(inner)
  // The gun: rings on a barrel as wide as a street, along +z
  const gun = new Build(), tube = (z, Z, r, q, col, end = col) => { for (let i = 0; i < 18; i++) { const u = i / 18 * TAU, w = (i + 1) / 18 * TAU; gun.poly([[cos(u) * r, sin(u) * r, z], [cos(w) * r, sin(w) * r, z], [cos(w) * q, sin(w) * q, Z], [cos(u) * q, sin(u) * q, Z]], i % 3 ? col : end) } }
  tube(-160, 60, 190, 150, 0x584c6a, 0x35324a); tube(60, 62, 150, 96, 0x35324a); tube(0, 560, 96, 72, 0x6b6580, 0x4e4a66); for (const z of [120, 230, 330, 420, 500]) { tube(z, z + 4, 74, 104, 0x35324a); tube(z + 4, z + 30, 104, 102, 0xd9823c, 0x8a4a3a); tube(z + 30, z + 34, 102, 74, 0x35324a) } tube(552, 560, 72, 98, 0x35324a); tube(560, 590, 98, 98, 0x35324a, 0xd9823c); tube(590, 592, 98, 62, 0x4e4a66); tube(592, 440, 62, 60, 0x1c1730)
  const barrel = gun.mesh(mat); barrel.material = mat.clone(); barrel.material.onBeforeCompile = mat.onBeforeCompile; barrel.material.side = THREE.DoubleSide; barrel.frustumCulled = false; barrel.scale.setScalar(1); o.add(barrel)
  const s = new Build(), sb = new THREE.IcosahedronGeometry(1, 2).attributes.position; for (let i = 0; i < sb.count; i += 3) s.poly([0, 1, 2].map(k => [sb.getX(i + k), sb.getY(i + k), sb.getZ(i + k)]), Math.abs(sb.getZ(i) + sb.getZ(i + 1)) < .7 ? 0xffc860 : 0x35324a); const shell = new THREE.Mesh(s.mesh().geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); shell.visible = false; shell.frustumCulled = false
  o.visible = false; scene.add(o, shell); return { o, shards, seeds, core: inner, barrel, shell }
})

const C = V(), aim = V(), shell = { on: false, back: 0, p: V(), v: V(), o: V(), a: 0, t: 0 }, off = Array.from({ length: SHARDS }, () => ({ out: 0, v: V(), p: V(), gone: 0, q: new THREE.Quaternion(), spin: V() }))
let round = 0, lost = 0, t0 = 0, tick = 0, over = 0, load = 0, kick = 0, said = null, rain = 0, crack = 0; const g = { cool: 0, shots: 0 }, a = V(), b = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), O = V(), UP = V(0, 1, 0), mouth = V()
const muzzle = v => v.copy(C).addScaledVector(aim, SIZE + 560)

export const moon = {
  get mark() { return { p: C } }, get over() { return over }, get round() { return round }, get lost() { return lost }, shell, clock: 352, season: 0, far: 6200, clear: true, at: { x: 0, z: -1700 },
  start(f, on) {
    built(); round = on ? min(2, round) : 0; lost = t0 = tick = over = kick = 0; load = 10; said = null; rain = 9; g.cool = 9; g.shots = 0; crack = round * .02; shell.on = false; clearLobs(); for (const s of off) { s.gone = 0; s.p.set(0, 0, 0); s.q.identity() } this.lose(round * 3); this.pose(0, true)
    return { p: V(BASE.x, 16, BASE.z + 400), a: 0, v: 45, ground: true }
  },
  lose(n) { const { seeds } = built(); seeds.map((s, i) => [s.dot(aim), i]).sort((x, y) => y[0] - x[0]).slice(1, 1 + n).forEach(([, i]) => { off[i].gone = 99 }) }, // after a crash the pieces that fell stay fallen
  pose(dt, now) { const k = min(1, t0 / 7), e = k * k * (3 - 2 * k); a.copy(FROM); a.lerp(b.set(HOME.x, 1000, HOME.z), round * .085); a.y += (1 - e) * 520 + sin(t0 * .23) * 14; now ? C.copy(a) : C.lerp(a, min(1, dt * .5)); aim.subVectors(HOME, C).normalize() },
  step(dt, t, f, alive) {
    tick++; t0 += dt; heal(dt); said = null; stepLobs(dt, tick, f, alive, DUST); if (!over) this.pose(dt); kick *= 1 - dt * 1.4
    if (!over) {
      if (!shell.on && (load -= dt) < 0) this.shoot(); else if (!shell.on && load < 3 && tick % 3 === 0) { muzzle(a); for (let i = 0; i < few(3); i++) { b.set(R(1), R(1), R(1)).normalize().multiplyScalar(170); spark(a.x + b.x, a.y + b.y, a.z + b.z, -b.x * 1.3, -b.y * 1.3, -b.z * 1.3, { size: 5, life: .7, color: i % 2 ? 0xffc860 : 0xfffdf5, spin: 0 }) } if (tick % 30 === 0) sfx.beep?.(90 + (3 - load) * 60, .1, .2) }
      if ((rain -= dt) < 0 && alive && t0 > 9) { rain = 3.6 - round * .5; a.set(f.pos.x + f.vel.x * 2 + R(200), f.pos.y + 420, f.pos.z + f.vel.z * 2 + R(200)); lob(a, f, { size: 13 + Math.random() * 14, hit: 34, wide: 34, slow: .4 }) }
      if (alive) guns(g, dt, f, [0, 1, 2, 3].map(i => a.set(cos(i * PI / 2) * 150, sin(i * PI / 2) * 150, 0).applyQuaternion(Q.setFromRotationMatrix(M.lookAt(aim, O, UP))).add(C).addScaledVector(aim, SIZE).clone()), 3.2, 1.1)
    }
    if (shell.on) this.fly(dt, f, alive)
    if (alive && over < 2) { b.subVectors(f.pos, C); const d = b.length(); if (d < SIZE + 12) { b.divideScalar(d); f.pos.copy(C).addScaledVector(b, SIZE + 14); ram(f, f.pos.clone().addScaledVector(b, -9), 24, b.x * 70, b.z * 70, b.y * 70) } }
    for (const [i, s] of off.entries()) if (s.gone > 0 && s.gone < 60) this.drop(s, i, dt, f)
    if (over) this.burst(dt, f)
    if (over > 11 && alive) return { won: true }
    return said && { say: said }
  },
  now() { // the step that is on, for the HUD: see xtreme.task
    const o = { n: round, of: 3 }; if (!shell.on) return { ...o, goal: armed('POTHOLE', `WAIT. IT FIRES IN ${Math.ceil(max(0, load))}`), p: muzzle(mouth), tag: 'GUN', bar: 1 - load / 10 }
    return { ...o, p: shell.p, tag: 'SHELL', ...shell.back ? { goal: 'RIGHT BACK AT IT' } : { goal: armed('POTHOLE', 'FIRE NEXT TO THE SHELL'), bar: 1 - shell.t / shell.T, hot: true } }
  },
  shoot() { muzzle(shell.p); shell.on = true; shell.back = shell.t = 0; const d = shell.p.distanceTo(HOME); shell.T = 13 - round * 1.8; shell.v.copy(aim).multiplyScalar(d / shell.T); kick = 1; sfx.cannon(shell.p); sfx.thunder(shell.p); jolt(1.2); bang(shell.p.clone(), 90, false); for (let i = 0; i < few(20); i++) { const w = i / 20 * TAU; a.set(cos(w), sin(w), 0).applyQuaternion(Q.setFromRotationMatrix(M.lookAt(aim, O, UP))); puff(shell.p.x + a.x * 60, shell.p.y + a.y * 60, shell.p.z + a.z * 60, 30, 3, DUST, 4) } say('IT FIRED') },
  fly(dt, f, alive) {
    const s = shell; s.t += dt
    if (s.back) { // round the hole once, then home
      s.back += dt; const u = s.back; if (u < .9) { s.a += dt * 7.5; s.p.copy(s.o).addScaledVector(s.x, cos(s.a) * s.r).addScaledVector(s.y, sin(s.a) * s.r) } else { a.subVectors(C, s.p); const d = a.length(); s.p.addScaledVector(a.divideScalar(d), min(d, (300 + u * 330) * dt)); if (d < SIZE * .93) return this.hit(f) }
    } else {
      s.p.addScaledVector(s.v, dt); const h = holes.find(h => h.on && !h.ghost && h.t > .6 && h.p.distanceTo(s.p) < 330)
      if (h) { s.back = .001; s.o.copy(h.p); s.x = s.p.clone().sub(h.p); s.r = max(30, s.x.length()); s.x.normalize(); s.y = s.v.clone().normalize(); s.y.addScaledVector(s.x, -s.y.dot(s.x)).normalize(); s.a = 0; hold(.08); say('RIGHT BACK AT IT'); sfx.whoosh(); sfx.fanfare?.() }
      else if (s.p.y < max(0, surface(s.p.x, s.p.z)) + 14) return this.land(f, alive)
      else if (alive && s.p.distanceTo(f.pos) < 46) { b.subVectors(f.pos, s.p).normalize(); ram(f, s.p, 40, b.x * 90, b.z * 90, 20) }
    }
    for (let i = 0; i < few(3); i++) { fire(s.p.x + R(20), s.p.y + R(20), s.p.z + R(20), 14, 20, .9); puff(s.p.x + R(22), s.p.y + R(22), s.p.z + R(22), 18, 2.6, i ? 0x3a3042 : 0x8b8396, 3) }
  },
  land(f, alive) { // on the runway
    shell.on = false; lost++; load = 8; const p = shell.p.clone(); hold(.1); explode(p, 118, true, true); blast(p, 150, ghostFall); for (let i = 0; i < 6; i++) thud(a.set(p.x + R(90), 0, p.z + R(90)), 6, f.pos); jolt(1.5); if (alive && f.pos.distanceTo(p) < 260) hurt(60, f, p)
    say(lost >= LOSE ? 'THE RUNWAY IS GONE' : `IT HIT THE RUNWAY. ${LOSE - lost} MORE AND IT'S GONE`); if (lost >= LOSE) hurt(1e6, f, p); else said = lost > 1 ? "ONE MORE AND THERE'S NO HOME" : "GET IN CLOSE TO THE SHELL. THE HOLE'S GOT TO OPEN RIGHT NEXT TO IT"
  },
  hit(f) { // its own shell
    shell.on = false; load = 7; round++; hold(.2); jolt(1.7); sfx.thunder(C); sfx.creak(1); explode(shell.p.clone(), 118, true, true); for (let i = 0; i < 6; i++) bang(shell.p.clone().add(a.set(R(200), R(200), R(200))), 90, false); player.hp = min(100, player.hp + 40); crack += .035
    const { seeds } = built(), d = a.subVectors(shell.p, C).normalize().clone(), l = seeds.map((s, i) => [s.dot(d), i]).filter(([, i]) => !off[i].gone).sort((x, y) => y[0] - x[0]).slice(1, 4); for (const [, i] of l) { const s = off[i]; s.gone = .01; s.p.set(0, 0, 0); s.v.copy(seeds[i]).multiplyScalar(60 + Math.random() * 40); s.spin.set(R(.4), R(.4), R(.4)) }
    if (round > 2) { round = 2; over = .01; load = 99; say('IT COMES APART'); said = null; return } say(round > 1 ? 'ONE MORE' : 'IT CRACKED'); said = round > 1 ? "IT'S GETTING CLOSER, SO YOU'LL HAVE LESS TIME BETWEEN SHOTS" : "IT'S HOLLOW! I ALWAYS SAID IT WAS HOLLOW"
  },
  drop(s, i, dt, f) { // a piece of it as big as a village
    s.gone += dt; s.v.y -= 26 * dt; s.p.addScaledVector(s.v, dt); s.q.premultiply(Q.setFromAxisAngle(a.copy(s.spin).normalize(), s.spin.length() * dt)); a.copy(built().seeds[i]).multiplyScalar(SIZE).add(C).add(s.p); if (tick % 3 === 0) puff(a.x + R(120), a.y + R(120), a.z + R(120), 40, 4, i % 2 ? DUST : 0x3a3042, 2); if (tick % 7 === i % 7) fire(a.x + R(100), a.y + R(100), a.z + R(100), 22, 10, 1.2)
    if (a.y < max(0, surface(a.x, a.z)) - 30) { s.gone = 99; hold(.06); for (let k = 0; k < 5; k++) { b.set(a.x + R(150), 0, a.z + R(150)); thud(b, 8, f.pos, DUST); bang(b.setY(30).clone(), 90, false) } blast(V(a.x, max(0, surface(a.x, a.z)), a.z), 180, ghostFall); sfx.thunder(a) }
  },
  burst(dt, f) {
    const was = over; over += dt; if (over < 3.4) { crack += dt * .045; if (tick % 8 === 0) { const { seeds } = built(); a.copy(seeds[Math.random() * SHARDS | 0]).multiplyScalar(SIZE).add(C); bang(a.clone(), 80, false); jolt(.7) } }
    if (over >= 3.4 && was < 3.4) { hold(.3); jolt(1.7); sfx.sonic(); sfx.thunder(C); explode(C.clone(), 118, true, true); const { seeds } = built(); for (const [i, s] of off.entries()) if (!s.gone) { s.gone = .01; s.p.set(0, 0, 0); s.v.copy(seeds[i]).multiplyScalar(130 + Math.random() * 120); s.v.y += 60; s.spin.set(R(.7), R(.7), R(.7)) } for (let i = 0; i < 14; i++) bang(C.clone().add(a.set(R(600), R(600), R(600))), 100, false) }
  },
  draw() {
    const { o, shards, seeds, core, barrel, shell: ball } = built(); o.visible = true; drawLobs(); o.position.copy(C); shards.forEach((m, i) => { const s = off[i]; m.visible = s.gone < 60; m.scale.setScalar(SIZE); m.position.copy(seeds[i]).multiplyScalar(SIZE * crack * (.6 + hash(i, 3, 452))).add(s.p); m.quaternion.copy(s.q); if (s.gone) { a.copy(seeds[i]).multiplyScalar(SIZE); m.position.add(a).sub(a.applyQuaternion(s.q)) } }) // turns round its own middle
    core.scale.setScalar(SIZE * (.7 + sin(t0 * 2) * .006) * (over > 3.4 ? max(.01, 1 - (over - 3.4) * .8) : 1)); core.rotation.y = t0 * .05; barrel.visible = over < 3.4; barrel.position.copy(aim).multiplyScalar(SIZE - 60 - kick * 110); barrel.quaternion.setFromRotationMatrix(M.lookAt(aim, O, UP)); ball.visible = shell.on; ball.position.copy(shell.p); ball.scale.setScalar(34); ball.rotation.set(t0 * 5, t0 * 3, 0)
  },
  shine() { if (shell.on) flare.set([shell.p.x, shell.p.y, shell.p.z, 420], 8); else if (load < 3 && !over) { muzzle(a); flare.set([a.x, a.y, a.z, 600], 8) } },
  stop() { clearLobs(); const { o, shell: ball } = built(); o.visible = ball.visible = false; shell.on = false },
}
