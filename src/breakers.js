// Breakers: a crew that cuts ships up for the metal, with whoever is flying them still inside. They do not chase and shoot like everybody else. They come up from behind with the lamps off, put a cable into you, and reel themselves in with the saw running.
// A cable holds you back, and more of them hold you harder. A barrel roll tears one off, or shoot whoever is at the other end. When enough of them are gone the foreman comes in person: that cable does not tear.
// main.js calls stepBreakers() once per step and drawBreakers() once per picture
import * as THREE from 'three'
import { scene } from './render.js'
import { Build } from './jet.js'
import { block, hull, light } from './station.js'
import { foes, hooks, bang, hurt, spark, scraps, jolt, buzz, say, foeShoot, hold } from './fx.js'
import { gale } from './gale.js'
import { career, pay } from './career.js'
import { speak } from './radio.js'
import * as sfx from './audio.js'

const V = () => new THREE.Vector3(), R = n => (Math.random() - .5) * 2 * n, { min, max, random } = Math, O = V(), UP = V().set(0, 1, 0)
const LINES = ['QUIT MOVING! WE JUST WANT THE ENGINES', "EASY, EASY, DON'T SCRATCH IT. I'VE GOT A BUYER FOR THAT", 'GET THE TAIL OFF FIRST. NO, THE TAIL, YOU MUPPET', "OH THIS IS A NICE ONE. WE'LL GET GOOD MONEY FOR THIS", 'KEEP WRIGGLING, MATE, SEE IF I CARE']
const LAST = ['CUT ME LOOSE! CUT ME LO', "I'M TANGLED, I'M BLOODY TANG", "I'M LEAKING AIR, I'M LEAK", "YOU'LL PAY FOR THAT, YOU LITTLE SHI"]
const make = big => {
  const o = new THREE.Group(), b = new Build(), l = new Build(), RUST = 0x8a4a48, DARK = 0x3a3042, STEEL = 0x8b8398, TAPE = 0xe8b050
  block(b, -3, 3, -2.4, 2, -3, 6, RUST, 0x9a5a50); block(b, -2, 2, 2, 4, -1, 3, DARK, STEEL); block(b, -3.3, 3.3, -.6, .5, -1.6, .2, TAPE); block(b, -3.3, 3.3, -.6, .5, 2, 3.8, TAPE) // a cab on an engine, with what is left of its warning tape
  for (const s of [-1, 1]) { block(b, s * 5.4 - 1.4, s * 5.4 + 1.4, -1.8, 1.4, 0, 9, DARK, STEEL); block(b, s * 3.6 - .8, s * 3.6 + .8, -.8, .2, 2, 5, STEEL); block(b, s * 4.2 - .6, s * 4.2 + .6, -1.6, -.4, -9, 0, STEEL); block(b, s * 3 - 1.4, s * 3 + 1.4, -1.7, -.3, -10.4, -9, TAPE) } // arms with a grip at the end
  o.add(b.mesh(hull)); for (const s of [-1, 1]) { block(l, s * 1.9 - .8, s * 1.9 + .8, 2.4, 3.6, -1.5, -1, 0xfffdf5); block(l, s * 5.4 - 1, s * 5.4 + 1, -1.2, .8, 9, 10, 0xf08a50) } const lamps = l.mesh(light); o.add(lamps)
  const s = new Build(), n = 10; for (let i = 0; i < n; i++) { const at = (k, r) => [0, Math.cos(k / n * 6.283) * r, Math.sin(k / n * 6.283) * r]; s.poly([[0, 0, 0], at(i, 2.6), at(i + .5, 3.5), at(i + 1, 2.6)], i % 2 ? 0xc5cad6 : STEEL) }
  const saw = s.mesh(hull); saw.position.set(0, -.6, -8.6); o.add(saw); o.scale.setScalar(big ? 1.7 : .62); o.visible = false; scene.add(o)
  return { o, lamps, saw, big, p: V(), v: V(), hp: 0, full: big ? 90 : 14, size: big ? 1.9 : 1.1, side: 1, z: 1, foe: true, boss: big, name: big ? 'FOREMAN' : 'BREAKER', on: 0, len: 0, t: 0, gun: 0, daze: 0, rel: V() }
}
const crew = [make(), make(), make(), make(true)], boss = crew[3], REACH = 330, SAW = 15
export const breakers = { on: false, wait: 130 + random() * 200, crew, held: 0, out: 0, begin }
const a = V(), b = V(), look = new THREE.Matrix4(), q = new THREE.Quaternion(); let told = false, talk = 0, came = 0
const drop = e => { e.o.visible = false; e.hp = 0; e.on = 0; const i = foes.indexOf(e); if (i >= 0) foes.splice(i, 1) }
export function stopBreakers() { crew.forEach(drop); breakers.on = false; breakers.held = 0; cables.visible = false }
const enter = (e, f, i) => { a.set(0, 0, 1).applyQuaternion(f.q); e.p.copy(f.pos).addScaledVector(a, e.big ? 900 : 620 + i * 70).add(b.set(R(260), R(200), R(260))); Object.assign(e, { hp: e.full, on: 0, t: 0, daze: 0, by: null, cut: 0, gun: 2, ang: i * 2.1 + R(.4) }); e.rel.set(0, 0, 0); e.o.visible = true; e.lamps.visible = false }
function begin(f) { breakers.on = true; came = breakers.out = 0; talk = 5; for (let i = 0; i < 3; i++) enter(crew[i], f, i) } // no word of it: the first anybody knows is the cable
export const slowBreakers = () => [Infinity, 650, 420, 270, 200, 200][breakers.held] // how fast it still goes with that many of them on it
const snap = (e, f) => { e.on = 0; e.daze = 4; e.v.copy(f.vel).multiplyScalar(.6).add(b.set(R(90), R(90), R(90))); sfx.snap(); sfx.clunk(); jolt(.7); buzz(50, 1); for (let i = 0; i < 10; i++) spark(f.pos.x, f.pos.y, f.pos.z, f.vel.x + R(50), f.vel.y + R(50), f.vel.z + R(50), { size: .7, life: .5, g: 0, color: 0xffe9a0 }) }

export function stepBreakers(dt, f, alive, on) { // on: they may turn up
  const B = breakers
  if (!B.on) { if (!alive || !on || !f.space || f.landed) return; const was = B.wait; B.wait -= dt; if (!told && was > 14 && B.wait <= 14) { told = true; speak('ORBITAL TRAFFIC', "HEADS UP, WE'VE GOT BREAKERS ON YOUR SIDE. IF SOMETHING GRABS ON, SHAKE IT OFF") } if (B.wait <= 0) begin(f); return }
  came += dt; let live = 0, held = 0, cuts = 0
  for (const e of crew) {
    if (!e.o.visible) continue
    if (e.hp <= 0) { const p = e.p.clone(); bang(p, e.big ? 60 : 24, false); scraps(p, e.v); hold(e.big ? .1 : .06); if (e.big) for (let i = 1; i < 5; i++) setTimeout(() => bang(p.clone().add(b.set(R(30), R(20), R(30))), 26, false), i * 190); if (e.on) sfx.snap(); drop(e); B.out++; hooks.feat('kill'); if (e.big) hooks.feat('boss'); hooks.score?.('BREAKER', e.big ? 6 : 1, p); speak(e.name, e.big ? "I'VE STRIPPED BIGGER SHIPS THAN Y" : LAST[B.out % LAST.length], true); if (career.on) pay(e.big ? 60000 : 12000); continue }
    live++; const far = e.p.distanceTo(f.pos); e.t += dt; e.saw.rotation.x += dt * (e.on ? 34 : 6)
    if (far > 14000 || !alive) { drop(e); live--; continue } // left behind
    if (e.cut > 0 || e.daze > 0) { e.daze -= dt; e.on = 0; e.p.addScaledVector(e.v, dt); e.o.rotateX(dt * 1.7); e.o.rotateZ(dt * 2.3); continue }
    a.subVectors(e.p, f.pos); const sway = Math.sin(e.t * 1.3 + e.ang) * .35
    if (!e.on) { // creeping up: whatever speed they go, and a bit more
      b.set(Math.cos(e.ang + sway) * 70, Math.sin(e.ang + sway) * 70, 170).applyQuaternion(f.q).add(f.pos).sub(e.p); const d = b.length(); b.setLength(min(d * 1.2, e.big ? 210 : 170 + e.t * 9)); e.v.copy(e.rel.lerp(b, min(1, dt * 3))).add(f.vel)
      if (far < REACH && e.t > 2.5 && (e.aim = (e.aim ?? 0) + dt) > (e.big ? .5 : 1.1)) { e.aim = 0; e.on = 1; e.len = far; e.lamps.visible = true; if (!foes.includes(e)) foes.push(e); sfx.clunk(); sfx.ratchet(); setTimeout(sfx.creak, 140, 1); jolt(1); buzz(110, 1); if (B.held === 0 && !e.big) say('SOMETHING HAS HOLD OF YOU') }
    } else {
      e.len = max(e.big ? 38 : SAW - 4, e.len - (e.big ? 34 : 26) * dt); b.set(Math.cos(e.ang + sway) * .55, Math.sin(e.ang + sway) * .55 - .25, .12).applyQuaternion(f.q).normalize().multiplyScalar(e.len).add(f.pos).sub(e.p); e.v.copy(b).multiplyScalar(3).clampLength(0, 260).add(f.vel); held += e.big ? 2 : 1
      if (random() < dt * .7) sfx.creak(.6)
      if (f.barrel > 0 && f.barrel < .55 && !e.big) { snap(e, f); held--; continue }
      if (far < (e.big ? 56 : SAW + 8)) { cuts++; if (Math.floor(e.t * 8) !== Math.floor((e.t - dt) * 8)) { hurt(e.big ? .5 : .28, f, e.p); sfx.grind(); a.multiplyScalar(.22).add(f.pos); for (let i = 0; i < 5; i++) spark(a.x, a.y, a.z, f.vel.x + R(60), f.vel.y + R(60), f.vel.z + R(60), { size: .8, life: .35, g: 0, color: random() < .5 ? 0xffe9a0 : 0xf08a50 }) } }
    }
    e.p.addScaledVector(e.v, dt); look.lookAt(O, b.subVectors(f.pos, e.p), UP); e.o.quaternion.slerp(q.setFromRotationMatrix(look), 1 - Math.exp(-5 * dt))
    if (e.big && (e.gun -= dt) <= 0 && far < 900 && gale.k < .5) { e.n = (e.n ?? 0) + 1; e.gun = e.n % 6 ? .13 : 2.4; foeShoot({ p: a.copy(e.p).clone(), d: b.subVectors(f.pos, e.p).addScaledVector(f.vel, far / 620).normalize().clone() }) }
  }
  B.held = held
  if ((talk -= dt) <= 0 && held) { talk = 13 + random() * 8; speak('BREAKERS', LINES[random() * LINES.length | 0]) }
  if (!boss.o.visible && !B.boss && live && (B.out > 1 || came > 45)) { B.boss = true; enter(boss, f, 3); boss.lamps.visible = true; foes.push(boss); say('THE FOREMAN IS HERE'); sfx.quake(boss.p, 1); live++ }
  if (!live) { if (B.out > 2 && !B.boss) { B.boss = true; enter(boss, f, 3); boss.lamps.visible = true; foes.push(boss); say('THE FOREMAN IS HERE'); sfx.quake(boss.p, 1); return } B.boss = false; B.wait = 260 + random() * 300; stopBreakers() }
}
const SEG = 7, cables = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(crew.length * SEG * 6), 3).setUsage(THREE.DynamicDrawUsage)), new THREE.LineBasicMaterial({ color: 0xc5cad6, fog: false })); cables.frustumCulled = false; cables.visible = false; scene.add(cables)
export function drawBreakers(f, t) {
  if (!breakers.on) return; const p = cables.geometry.attributes.position; let k = 0
  for (const e of crew) { if (!e.o.visible) continue; e.o.position.copy(e.p); if (!e.on) continue
    const at = u => { a.lerpVectors(f.pos, e.p, u); const w = Math.sin(u * Math.PI) * Math.sin(t * 40 + e.ang) * .5; a.y += w; a.x += w; p.setXYZ(k++, a.x, a.y, a.z) }; for (let i = 0; i < SEG; i++) { at(i / SEG); at((i + 1) / SEG) } }
  cables.visible = k > 0; cables.geometry.setDrawRange(0, k); p.needsUpdate = true
}
