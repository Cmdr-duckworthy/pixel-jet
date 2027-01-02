// The last boss of the Xtreme's quest (xtreme.js): the player's own car as it would be if nobody ever stopped it, longer than the city is wide. Nothing gets through its shield, except its own past.
// So it sends out the player's own winning flights, taken down by xtreme.js in the five fights before this one. Each of them goes home through the shield, and whoever sits right behind it slips in too.
// In there is one piece of its gear to shoot. Five flights, five pieces.
import * as THREE from 'three'
import { scene, flare, NOISE, skyTime } from './render.js'
import { Build } from './jet.js'
import { make } from './thirty.js'
import { box, many } from './life.js'
import { surface } from './world.js'
import { saved } from './touch.js'
import { PANELS } from './shield.js'
import { flying, player, bang, explode, fire, spark, hold, jolt, say, glare } from './fx.js'
import { thud, ram, heal, few, once, list, target, guns, lob, stepLobs, clearLobs, drawLobs } from './heavy.js'
import * as sfx from './audio.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = a => (Math.random() - .5) * 2 * a, { sin, cos, min, max, hypot, PI, exp, atan2 } = Math, TAU = PI * 2
const BIG = 208, AX = V(560, 430, 1010), MID = { x: 0, z: -1700 }, HIGH = 520, SPOTS = 10, LIMIT = 18 // AX: how far the shield reaches to the side, up and ahead. LIMIT: seconds in there before it shakes the player out
const PIECES = [[-.75, .55, 4.35], [1.75, .1, -.1], [0, .75, -2.5], [-1.9, .3, 2.05], [0, 1.55, .5]].map(p => V(...p).multiplyScalar(BIG))
const PIECE = 48, EVERY = .25 // a flight: this many places, this many seconds apart, seen from where it began
const canned = n => Array.from({ length: PIECE }, (_, i) => { const u = i / 4; return [sin(u * (.5 + n * .07) + n) * 130 - sin(n) * 130, sin(u * .8 + n * 2) * 45 - sin(n * 2) * 45, -u * 62] }) // for whoever won on another device
const flights = n => { const s = saved.flights?.[n]?.split(',').map(Number); return s?.length === PIECE * 3 && s.every(Number.isFinite) ? Array.from({ length: PIECE }, (_, i) => s.slice(i * 3, i * 3 + 3)) : canned(n) }

const spots = Array.from({ length: SPOTS }, () => new THREE.Vector4(0, 0, 0, 9))
const built = once(() => {
  const o = new THREE.Group(), mat = k => { const m = new THREE.MeshLambertMaterial({ vertexColors: true, fog: false, emissive: 0x000001, side: THREE.DoubleSide }); m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', `totalEmissiveRadiance=diffuseColor.rgb*vec3(${k},${k},${k + .04});`) }; m.customProgramCacheKey = () => 'last' + k; return m }
  const car = m => { const g = new THREE.Group(), k = make('DeLorean Xtreme')(m); g.add(k.body.mesh(m), ...k.surf.map(s => s.m)); g.traverse(x => { x.frustumCulled = false; x.castShadow = false }); return { g, move: f => { for (const s of k.surf) s.move?.(f) } } }
  const giant = car(mat(.34)), you = car(mat(.9)); giant.g.scale.setScalar(BIG); you.g.scale.setScalar(2.4); o.add(giant.g)
  const lit = new Build(); for (let i = 0; i < 90; i++) for (const s of [-1, 1]) if ((i * 7 + s) % 5) box(lit, s * 1.4, .02 + (i % 3) * .1, -3.2 + i * .071, .02, .028, .03, i % 4 ? 0xffd070 : 0xfffdf5); for (let i = 0; i < 40; i++) for (const s of [-1, 1]) box(lit, s * (.1 + i % 5 * .22), .5 + (i % 4) * .004, -3.2 + (i >> 2) * .2, .024, .02, .024, 0xf0b850) // lamps no bigger than houses, all along it
  const lamps = new THREE.Mesh(lit.mesh().geometry, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); lamps.frustumCulled = false; giant.g.add(lamps)
  const dome = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 9), new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, uniforms: { spots: { value: spots }, t: skyTime, ax: { value: AX }, all: { value: 0 } },
    vertexShader: 'uniform vec3 ax;varying vec3 p;varying float e;void main(){p=position*ax;vec4 v=modelViewMatrix*vec4(position,1.);vec3 n=normalize(mat3(modelViewMatrix)*(position/ax/ax*1e5));e=1.-abs(dot(n,normalize(v.xyz)));gl_Position=projectionMatrix*v;}',
    fragmentShader: `uniform vec4 spots[${SPOTS}];uniform float all;varying vec3 p;varying float e;${NOISE}\n${PANELS}
    void main(){float g=all;for(int i=0;i<${SPOTS};i++){float u=spots[i].w/1.3;if(u>=1.)continue;float d=distance(p,spots[i].xyz),r=90.+u*330.;g=max(g,(1.-u*u)*smoothstep(r,r*.35,d));}
      vec3 c=panel(p/62.,g);if(c.r<0.){if(bayer(gl_FragCoord.xy)>pow(e,5.)*.55)discard;c=hex(0xf6c985);}gl_FragColor=vec4(c,.5);}` })); dome.renderOrder = 3; dome.frustumCulled = false; dome.scale.copy(AX); o.add(dome)
  const cage = new Build(); for (let i = 0; i < 3; i++) for (const s of [-1, 1]) for (const r of [-1, 1]) { const p = [0, 0, 0]; const w = [.12, .12, .12]; w[i] = 2.1; p[(i + 1) % 3] = s; p[(i + 2) % 3] = r; box(cage, p[0], p[1] - w[1] / 2, p[2], ...w, 0x35324a) } box(cage, 0, -.62, 0, 1.24, 1.24, 1.24, 0xfffdf5, 0x9fdcff)
  const pieces = many(cage, 5, new THREE.MeshBasicMaterial({ vertexColors: true, fog: false })); pieces.visible = o.visible = you.g.visible = false; scene.add(o, you.g); return { o, giant, you: you, dome, pieces }
})

const P = V(), body = { a: 0, bank: 0, pitch: 0, v: 0, rev: 0, dash: 0, q: new THREE.Quaternion(), vel: V() }, g = { on: false, home: false, p: V(), v: V(), q: new THREE.Quaternion(), t: 0, from: V(), a: 0, s: 1, path: null, wait: 0 }, hole = { p: V(), t: 9 }, core = target('THE PIECE', 150, 5, { small: false })
let round = 0, t0 = 0, tick = 0, over = 0, inside = 0, said = null, spit = 0, tries = 0, small = 1, white = 0; const gun = { cool: 0, shots: 0 }, own = { cool: 0, shots: 0 }, a = V(), b = V(), c = V(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(0, 0, 0, 'YXZ'), O = V(), UP = V(0, 1, 0), S = V(), gap = V(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0)
const local = (v, p) => v.subVectors(p, P).applyQuaternion(Q.copy(body.q).invert()), world = (v, p) => v.copy(p).applyQuaternion(body.q).add(P), depth = p => local(a, p).divide(AX).length() // under 1: inside the shield
const flash = p => { const s = spots.reduce((o, s) => s.w > o.w ? s : o); local(c, p); s.set(c.x, c.y, c.z, 0) }

export const lastcar = {
  get mark() { return { p: P } }, get over() { return over }, get round() { return round }, get inside() { return inside > 0 }, ghost: g, body, core, clock: 215, season: 0, far: 6500, clear: true, at: { x: MID.x, z: MID.z - 200 },
  start(f, on) {
    built(); round = on ? min(4, round) : 0; t0 = tick = over = inside = spit = tries = 0; small = 1; said = null; gun.cool = 12; own.cool = 14; gun.shots = own.shots = 0; clearLobs(); for (const s of spots) s.w = 9
    P.set(MID.x - 100, HIGH, MID.z - 1900); Object.assign(body, { a: PI, bank: 0, pitch: 0, v: 0, rev: 0, dash: 0 }); body.vel.set(0, 0, 0); body.q.setFromEuler(E.set(0, -PI, 0)); g.on = false; g.wait = 9; hole.t = 9; core.hp = core.full; return { p: V(0, 16, -90), a: 0, v: 45, ground: true }
  },
  step(dt, t, f, alive) {
    tick++; t0 += dt; heal(dt); said = null; stepLobs(dt, tick, f, alive); for (const s of spots) s.w += dt; hole.t += dt; if (white > 0) { white = max(0, white - dt * 1.3); glare.k = white }
    if (t0 >= 2.6 && t0 - dt < 2.6) { sfx.sonic(); sfx.thunder(P); jolt(1.7); hold(.12); white = .8; for (let i = 0; i < 9; i++) bang(V(P.x + R(400), P.y + R(200), P.z + R(700)), 90, false) }
    if (over) return this.end(dt, f, alive)
    this.drive(dt, f, alive); this.ghosts(dt, f, alive); this.wall(dt, f, alive)
    world(core.p, PIECES[round]); core.v.copy(body.vel); list(core, inside > 0)
    if (core.hp <= 0) this.broke(f)
    else if (alive && t0 > 8 && !inside) {
      guns(gun, dt, f, [[-.8, 0, -3.6], [.8, 0, -3.6], [-1.4, .1, 1], [1.4, .1, 1], [0, .3, 3.5]].map(p => world(V(), a.set(...p).multiplyScalar(BIG)).add(b.subVectors(f.pos, P).normalize().multiplyScalar(260))), 2.6 - round * .2, 1.1)
      if ((spit -= dt) < 0) { spit = 7 - round * .6; for (const s of [-1, 1]) lob(world(V(), a.set(s * .7, -.3, 3.7).multiplyScalar(BIG)), f, { hit: 80, slow: .4, wide: 40 }) }
    }
    return said && { say: said }
  },
  drive(dt, f, alive) { // it turns towards the player like something that weighs a million tonnes, and sometimes it floors it
    if (t0 < 3) return; const far = hypot(P.x - MID.x, P.z - MID.z) > 1300, x = far ? MID.x : f.pos.x, z = far ? MID.z : f.pos.z; let turn = atan2(x - P.x, -(z - P.z)) - body.a; turn = atan2(sin(turn), cos(turn)); const w = max(-1, min(1, turn)) * (body.dash > 0 || inside ? .02 : .13); body.a += w * dt; body.bank += (-w * 1.8 - body.bank) * dt
    if (!g.home && !inside && alive && t0 > 16 && body.dash <= 0) { if ((body.rev += dt) > 17 - round && body.rev < 90 && Math.abs(turn) < .5) { body.rev = 99; body.dash = -2.2; say("IT'S REVVING"); sfx.horn(P); sfx.creak(1) } }
    if (body.rev === 99) { const was = body.dash; body.dash += dt; if (was < 0 && body.dash >= 0) { sfx.sonic(); sfx.thunder(P); jolt(1.3); white = .35 } if (body.dash < 0 && tick % 3 === 0) for (const s of [-1, 1]) { world(b, a.set(s * .7, -.3, 3.9).multiplyScalar(BIG)); fire(b.x + R(30), b.y + R(30), b.z + R(30), 40, 30, .8) } if (body.dash > 2.3) { body.dash = body.rev = 0 } }
    const go = body.dash > 0 ? 400 : inside ? 20 : 46; body.v += (go - body.v) * dt * (body.dash > 0 ? 3 : .9); body.pitch += ((body.dash > 0 ? .05 : body.dash < 0 ? -.05 : 0) + (inside ? sin(t0 * 1.7) * .02 : 0) - body.pitch) * dt * 2
    body.vel.set(sin(body.a) * body.v, (HIGH - round * 25 + sin(t0 * .4) * 16 - P.y) * .4, -cos(body.a) * body.v); P.addScaledVector(body.vel, dt); body.q.setFromEuler(E.set(body.pitch, -body.a, body.bank))
    if (tick % 4 === 0) for (const s of [-1, 1]) { world(b, a.set(s * 1.7, 0, 2.05).multiplyScalar(BIG)); b.y = max(0, surface(b.x, b.z)) + 2; fire(b.x + R(12), b.y, b.z + R(12), 16, 16, 1.6); if (body.dash > 0) { bang(b.clone(), 40, false); if (tick % 12 === 0) thud(b, 6, f.pos) } } // two lines of fire on the ground below, as ever
  },
  ghosts(dt, f, alive) {
    if (!g.on) { if (inside || !alive || (g.wait -= dt) > 0) return; Object.assign(g, { on: true, home: false, t: 0, path: flights(round) }); b.subVectors(f.pos, P).normalize(); g.a = atan2(b.x, -b.z); const l = local(c, f.pos).divide(AX).length(); g.from.copy(P).addScaledVector(f.pos.clone().sub(P), 1.12 / l); g.p.copy(g.from); g.v.copy(b).multiplyScalar(90); let long = 0; for (let i = 1; i < PIECE; i++) long += hypot(...g.path[i].map((v, k) => v - g.path[i - 1][k])); g.s = min(1.6, 130 * PIECE * EVERY / max(200, long)); flash(g.from); sfx.whoosh(); say(["THAT'S YOU, BEATING THE TRAIN", 'YOU, BEATING THE FLOCK', 'YOU, BEATING THE FLEET', 'YOU, BEATING THE DRAIN', 'YOU, BEATING THE MOON'][round]); if (!round && !tries) said = "STAY BEHIND YOURSELF. IT'S ABOUT TO HEAD HOME, AND THE SHIELD WILL LET IT IN"; return }
    g.t += dt; const i = g.t / EVERY | 0
    if (!g.home) {
      if (i >= PIECE - 1) { g.home = true; g.t = 0; say("IT'S GOING HOME. GET IN BEHIND IT!"); sfx.gate?.(2) } else {
        const p = g.path[i], q = g.path[i + 1], u = g.t / EVERY - i, k = cos(g.a), n = sin(g.a), at = j => (p[j] + (q[j] - p[j]) * u) * g.s, x = at(0), z = at(2); b.set(g.from.x + x * k - z * n, g.from.y + at(1), g.from.z + x * n + z * k); b.y = min(1400, max(b.y, max(0, surface(b.x, b.z)) + 45)); if (depth(b) < 1.08) { local(a, b).divide(AX).normalize().multiplyScalar(1.1).multiply(AX); world(b, a) }
        c.subVectors(b, g.p).divideScalar(dt).clampLength(20, 230); g.v.lerp(c, .12); if (alive) guns(own, dt, f, [g.p], 1.6) }
    } else { // straight for its own piece, with the weave it flew with
      world(b, PIECES[round]); c.subVectors(b, g.p); const d = c.length(), w = min(1, d / 900) * 34, near = f.pos.distanceTo(g.p) > 420 ? .72 : 1; c.multiplyScalar(118 * near / d); c.y += sin(t0 * 1.7) * w; c.x += cos(t0 * 1.3) * w; g.v.lerp(c.add(body.vel), dt * 1.6)
      const was = depth(g.p); a.copy(g.p).addScaledVector(g.v, dt); if (was > 1 && depth(a.copy(g.p).addScaledVector(g.v, dt)) <= 1) { hole.t = 0; local(hole.p, g.p); flash(g.p); sfx.beam?.(g.p) }
      if (d < 60 || depth(g.p) < .6) { g.on = false; g.wait = inside ? 2 : 5; if (!inside && alive) { tries++; said = tries > 1 ? 'CLOSER. RIGHT ON ITS TAIL' : "YOU MISSED IT. DON'T WORRY, THERE'S ANOTHER ONE COMING" } }
    }
    g.p.addScaledVector(g.v, dt); M.lookAt(O, a.copy(g.v), UP); g.q.slerp(Q.setFromRotationMatrix(M), dt * 5); if (tick % 2) for (const s of [-1, 1]) { b.set(s * 4, -1, 9).applyQuaternion(g.q).add(g.p); spark(b.x, b.y, b.z, 0, 0, 0, { size: 3.4, life: 1.6, color: s > 0 ? 0xf0e953 : 0xf6c985, spin: 0 }) }
  },
  wall(dt, f, alive) { // the shield, for the player and whatever the player fires
    if (t0 < 2.6) return; if (!inside) for (const m of flying) if (m.life > 0 && !m.foe && !m.ghost && depth(m.o.position) < 1) { m.life = 0; m.o.visible = false; flash(m.o.position); bang(m.o.position.clone(), 24, false) }
    if (!alive) return; const d = depth(f.pos)
    if (inside) {
      inside += dt; if (d > .96) { a.normalize().multiplyScalar(.95).multiply(AX); world(b, a); c.subVectors(b, f.pos).normalize(); f.pos.copy(b); const k = f.vel.dot(c); if (k < 0) f.vel.addScaledVector(c, -k * 1.4); if (tick % 14 === 0) { flash(f.pos); sfx.clunk() } }
      local(a, f.pos); const X = 1.45 * BIG, Y = 1.05 * BIG, Z = 3.6 * BIG; if (Math.abs(a.x) < X && a.y > -.6 * BIG && a.y < (Math.abs(a.z) > 1.4 * BIG ? .5 : 1.2) * BIG && Math.abs(a.z) < Z) { const s = a.x < 0 ? -1 : 1; if (a.y > .3 * BIG) a.y = (Math.abs(a.z) > 1.4 * BIG ? .52 : 1.22) * BIG; else a.x = s * X; world(b, a); f.vel.addScaledVector(c.subVectors(b, f.pos), 2); f.pos.copy(b); ram(f, b.clone().addScaledVector(c, -3), 8, 0, 0, 0) }
      if (inside > LIMIT) { this.out(f, 90); say('IT SHOOK YOU OUT'); said = 'GO AGAIN, THAT PIECE IS STILL CRACKED' }
    } else if (d < 1) {
      world(b, hole.p); if (hole.t < 3.2 && b.distanceTo(f.pos) < 170) { inside = .01; core.name = ['THE VENT', 'THE CABLES', 'THE NOSE', 'THE WHEEL', 'THE REACTOR'][round]; flash(f.pos); hold(.12); white = .5; jolt(.8); sfx.fanfare(); say("YOU'RE IN"); if (!round) said = "SEE THE PIECE THAT'S GLOWING? SHOOT IT OFF"; return }
      a.normalize().multiplyScalar(1.02).multiply(AX); world(b, a); c.subVectors(b, P).divide(AX).divide(AX).normalize(); f.pos.copy(b); const k = f.vel.dot(c) - body.vel.dot(c); if (k < 0) f.vel.addScaledVector(c, -k * 1.7); flash(b); ram(f, b.clone().addScaledVector(c, -8), body.dash > 0 ? 200 : 30, c.x * 40, c.z * 40, c.y * 40)
    }
  },
  now() { // the step that is on, for the HUD: see xtreme.task
    const o = { n: round, of: 5 }; if (inside) return { ...o, goal: 'SHOOT ' + core.name, p: core.p, tag: core.name.slice(4), bar: 1 - inside / LIMIT, hot: true }
    if (hole.t < 3.2) return { ...o, goal: 'NOW! THROUGH THE HOLE!', p: world(gap, hole.p), tag: 'HOLE', bar: 1 - hole.t / 3.2, hot: true }
    if (body.rev === 99) return { ...o, goal: 'GET OUT OF ITS WAY', p: g.on ? g.p : null, tag: 'YOU', hot: true }
    if (g.on) return { ...o, goal: g.home ? 'FOLLOW YOURSELF INSIDE' : 'GET BEHIND YOURSELF', p: g.p, tag: 'YOU', hot: g.home }
    return { ...o, goal: 'WAIT FOR YOURSELF', bar: 1 - min(1, g.wait / 9) }
  },
  out(f, v) { inside = 0; list(core, false); local(a, f.pos).divide(AX).normalize().multiplyScalar(1.06).multiply(AX); world(b, a); c.subVectors(b, P).normalize(); f.pos.copy(b); f.vel.copy(body.vel).addScaledVector(c, v); g.on = false; g.wait = 5; flash(b); jolt(1.2); sfx.sonic() },
  broke(f) {
    const p = core.p.clone(); hold(.2); explode(p, 118, true, true); for (let i = 0; i < 6; i++) bang(p.clone().add(a.set(R(130), R(90), R(130))), 70, false); sfx.thunder(p); sfx.horn(P); player.hp = min(100, player.hp + 45); body.bank += R(.16); body.pitch -= .06; round++; tries = 0; core.hp = core.full = 150 + round * 30; body.rev = 0
    this.out(f, 160); if (round > 4) { round = 4; over = .01; say('THE SHIELD IS DOWN'); said = null; return } say(`${5 - round} PIECES LEFT`); said = [, "YOU FELT THAT AS WELL, DIDN'T YOU?", 'I REMEMBER BOLTING THAT BIT ON. TOOK ME A WHOLE WEEKEND', "IT'S GETTING ANGRY NOW. YEAH, I REMEMBER THIS PART", "ONE MORE. COME ON, ONE MORE AND WE'RE DONE"][round]
  },
  end(dt, f, alive) { // it folds up into the car the player is sitting in
    const was = over; over += dt; list(core, false); P.addScaledVector(body.vel, dt); body.vel.multiplyScalar(1 - dt); if (over < 3.6) { body.bank += dt * .03; body.pitch += dt * .02; P.y -= dt * 14 * over; if (tick % 9 === 0) { bang(world(V(), a.set(R(1.3), R(.7), R(3.3)).multiplyScalar(BIG)), 80, false); jolt(.6) } if (tick % 7 === 0) flash(world(V(), a.set(R(1), R(1), R(1)).normalize().multiply(AX))) }
    else { if (was < 3.6) { hold(.26); sfx.sonic(); sfx.thunder(P); jolt(1.7); white = .9 } const u = min(1, (over - 3.6) / 2.6); small = exp(-u * 5.3); b.set(0, 6, -40).applyQuaternion(f.q).add(f.pos); P.lerp(b, min(1, dt * (1 + u * 9))); body.a += dt * u * 7; if (tick % 2) for (let i = 0; i < few(4); i++) { c.set(R(1), R(1), R(1)).normalize().multiplyScalar(500 * small + 12); spark(P.x + c.x, P.y + c.y, P.z + c.z, -c.x * 1.6, -c.y * 1.6, -c.z * 1.6, { size: 3, life: .5, color: [0xf6c985, 0xf0e953, 0xf7f5ba][i % 3], spin: 0 }) } }
    body.q.setFromEuler(E.set(body.pitch, -body.a, body.bank)); return over > 6.3 && alive ? { won: true } : null
  },
  draw() {
    const { o, giant, you, dome, pieces } = built(); drawLobs(); o.visible = t0 >= 2.6 && over < 6.3; you.g.visible = g.on; o.position.copy(P); o.quaternion.copy(body.q); o.scale.setScalar(small); giant.move({ gear: 0, landed: false, speed: 99, wheel: 0, spec: { won: 6 }, throttle: 1 }); dome.material.uniforms.all.value = over ? max(0, .9 - (over % .5) * 2 - max(0, over - 3) * .5) : 0; dome.visible = over < 3.6
    if (g.on) { you.g.position.copy(g.p); you.g.quaternion.copy(g.q); you.move({ gear: 0, landed: false, speed: 99, wheel: 0, spec: { won: round } }) }
    pieces.visible = o.visible; for (let i = 0; i < 5; i++) { const on = i >= round && !over; pieces.setMatrixAt(i, on ? M.compose(world(a, PIECES[i]), Q.copy(body.q), S.setScalar((i === round && inside ? 30 + sin(t0 * 9) * 3 : 22))) : HIDE) } pieces.instanceMatrix.needsUpdate = true
  },
  shine() { if (g.on) flare.set([g.p.x, g.p.y, g.p.z, 160], 8); else if (over && over < 6) flare.set([P.x, P.y, P.z, 900 * small], 8) },
  stop() { list(core, false); white = 0; clearLobs(); const { o, you, pieces } = built(); o.visible = you.g.visible = pieces.visible = false; g.on = false },
}
