// Moths: machines as big as houses that eat light. They come for the player's own stations: one, then two, then four, then the Queen.
// Two ways out: shoot them, or switch the station off by hand and lead them away with your own engine. The Queen can be led to a red star, which will feed her for ever. Nothing is lost for good: a module goes dark until it is mended
import * as THREE from 'three'
import { scene } from './render.js'
import { Build } from './jet.js'
import { sky, star } from './stars.js'
import { box } from './life.js'
import { hull, light } from './station.js'
import { yard, siteOf, load, middle } from './yard.js'
import { yards, setYard, career, write } from './career.js'
import { read } from './modules.js'
import { mine, visitors } from './visitors.js'
import { save } from './touch.js'
import { foes, bang, say, foeShoot, hurt, puff, spark, buzz } from './fx.js'
import * as sfx from './audio.js'

const V = () => new THREE.Vector3(), { min, max, sin, cos, random, abs } = Math, rnd = n => (random() - .5) * 2 * n, UP = new THREE.Vector3(0, 1, 0), O = new THREE.Vector3()
const COUNT = [1, 2, 4, 3], MEAL = 15, BIG = 13 // how many come, how long one feeds before a module goes dark, how much bigger the Queen is
// One moth: a body in rings, and four wings of dark glass on hinges with an eye on each. Its belly lights up with what it has eaten
const make = () => {
  const o = new THREE.Group(), b = new Build(), DARK = 0x5a5078, LOW = 0x352e4c, RIM = 0x9a8fc0, wings = []
  b.loft([[-12, 1.4, 1.4, -1], [-10, 3, 2.8, -2.2], [-7, 2.4, 2.2, -2]], RIM, DARK).loft([[-7, 2.2, 2, -2], [-4, 4, 3.6, -3.2], [0, 3.4, 3, -3]], DARK, LOW); for (let i = 0; i < 4; i++) { const z = 1 + i * 3.4, r = 3.4 - i * .62; b.loft([[z, r * .86, r * .8, -r * .8], [z + 1.4, r, r * .9, -r * .9], [z + 2.8, r * .84, r * .8, -r * .8]], i % 2 ? DARK : RIM, LOW) }
  for (const s of [-1, 1]) { b.poly([[s * 1, 2, -11], [s * 1.6, 2, -10.6], [s * 7, 7, -17]], RIM).poly([[s * 5, 5, -14.6], [s * 6, 6, -15.6], [s * 9, 5.4, -15]], RIM); for (let i = 0; i < 3; i++) b.poly([[s * 2, -2, -6 + i * 3], [s * 2.6, -2, -5.4 + i * 3], [s * 6, -7, -7 + i * 4]], LOW).poly([[s * 6, -7, -7 + i * 4], [s * 5.4, -6.6, -6 + i * 4], [s * 4.4, -11, -5 + i * 4]], LOW) }
  o.add(b.mesh(hull)); const eyes = new Build(); for (const s of [-1, 1]) box(eyes, s * 2.2, .2, -10.6, 1.1, 1.3, 1.2, 0xffb04a); o.add(eyes.mesh(light)); const mat = new THREE.MeshBasicMaterial({ color: 0x2a2030, fog: false }), belly = new THREE.Mesh(new THREE.SphereGeometry(2.4, 8, 6).scale(1, .6, 2.4).translate(0, -1.7, 5), mat); o.add(belly)
  for (const s of [-1, 1]) for (const k of [0, 1]) {
    const w = new Build(), e = new Build(), P = k ? [[2, 0], [17, 7], [15, 17], [8, 20], [2, 9]] : [[2, -5], [13, -15], [24, -11], [22, -1], [12, 5], [2, 3]], at = P.map(([x, z]) => [s * x, 0, z]), c = k ? [s * 11, .3, 11] : [s * 15, .3, -6]
    for (let i = 0; i < at.length; i++) { const p = at[i], q = at[(i + 1) % at.length]; w.poly([c, p, q], i % 2 ? DARK : 0x4a4268); const m = (a, t) => a.map((v, n) => v + (c[n] - v) * t); w.poly([m(p, .06), m(q, .06), m(q, .16), m(p, .16)].map(([x, y, z]) => [x, y + .14, z]), RIM) }
    for (const y of [.5, -.2]) for (let i = 0; i < 6; i++) { const a = i * 1.047, r = k ? 2.4 : 3.2; e.poly([[c[0], y, c[2]], [c[0] + cos(a) * r, y, c[2] + sin(a) * r], [c[0] + cos(a + 1.047) * r, y, c[2] + sin(a + 1.047) * r]], i % 2 ? 0xe8b050 : 0xd9733c) }
    const g = new THREE.Group(); g.add(w.mesh(hull), e.mesh(light)); g.userData = { s, k }; o.add(g); wings.push(g)
  }
  o.visible = false; scene.add(o); return { o, wings, mat, p: V(), v: V(), hp: 0, full: 46, size: 2.1, side: 1, z: 1, foe: true, boss: true, name: 'MOTH', eat: 0, angry: 0, gun: 0, last: 0, to: -1, t: random() * 9 }
}
const flock = [0, 1, 2, 3].map(make), queen = Object.assign(make(), { full: 520, size: 17, name: 'THE QUEEN' }); queen.o.scale.setScalar(BIG)
// on: an attack is going on, at: which station. dark: it has been switched off. lost: how many modules so far. lure: how many of them follow the player, wait: until the next one may come
export const moths = { on: false, at: -1, dark: false, t: 0, lost: 0, lure: 0, wait: 0, mark: { p: V(), tag: 'STATION' }, flock, queen, begin, jumped, power, finale: 0, follow: false, leaving() { m.follow = m.on && m.lure > 0 && live().includes(queen) } }
const m = moths, a = V(), b = V(), q = new THREE.Quaternion(), look = new THREE.Matrix4(); let mode = null, scent = 0
const rest = () => { m.wait = career.on ? 420 + random() * 400 : 1500 + random() * 1500 }, keep = () => career.on ? write() : save()
const live = () => [...flock, queen].filter(e => e.o.visible && e.hp > 0), lit = () => yard.s && !m.dark ? yard.s.all.map((o, i) => i).filter(i => i && yard.s.on[i]) : []
const drop = e => { e.o.visible = false; e.hp = 0; const i = foes.indexOf(e); if (i >= 0) foes.splice(i, 1) }
export function power(on) { m.dark = !on; yard.off = !on; yard.list = 0; load(siteOf(m.at < 0 ? yard.at : m.at).y); sfx.clunk(); if (on) sfx.whoosh(); else sfx.drain(); buzz(60, .7) } // by hand, on foot. The station is drawn again, without a light on it
export function calm() { for (const e of [...flock, queen]) drop(e); if (m.dark) { m.dark = yard.off = false; yard.list = 0 } m.on = false; m.at = -1; m.lure = 0; scent = 0 }

function begin(at = yard.at) { // also for the tests
  const n = min(3, mine().moth), p = siteOf(at); Object.assign(m, { on: true, at, t: 0, lost: 0, lure: 0 }); m.mark.p.copy(p); scent = 0
  ;[...flock.slice(0, COUNT[n]), ...n === 3 ? [queen] : []].forEach((e, i) => { const big = e === queen, A = random() * 6.28, d = big ? 5200 : 1500 + i * 260; Object.assign(e, { hp: e.full, last: e.full, eat: 0, angry: 0, to: -1, gun: 0, by: null }); e.p.set(cos(A) * d, 500 + rnd(500), sin(A) * d).add(p); e.v.set(0, 0, 0); e.o.visible = true; foes.push(e) })
  say(n === 3 ? 'SOMETHING VERY BIG IS NEAR YOUR STATION' : n ? 'THEY ARE BACK AT YOUR STATION' : 'SOMETHING IS ON YOUR STATION'); sfx.alarm()
}
function over(how) { // 'won', 'led', 'fed'
  const c = mine(), big = c.moth > 2; calm(); rest(); if (big && how !== 'won') m.wait *= .5; else c.moth = min(3, c.moth + 1)
  if (big && how === 'won') { c.end = 1; m.wait = 1e9; visitors.wait = 40 } keep()
  if (how === 'won') { sfx.fanfare(true); say(big ? 'THE QUEEN IS GONE' : 'YOUR STATION IS SAFE') } else say(how === 'led' ? big ? 'SHE LOST YOU IN THE DARK. SHE IS STILL HUNGRY' : 'THEY LOST YOU IN THE DARK' : 'THEY HAVE EATEN, AND LEFT')
}
function bite(at, k) { // module k goes dark until it is mended
  const l = [...yards()[at] ?? []], o = l[k] === undefined ? null : read(l[k]); if (!o || o.state !== 1) return; l[k] += 3456; setYard(at, l); m.lost++
  if (yard.at === at) { load(siteOf(at).y); a.copy(siteOf(at)).add(middle(yard.s.all[k])); for (let i = 0; i < 16; i++) spark(a.x + rnd(16), a.y + rnd(16), a.z + rnd(16), rnd(30), rnd(30), rnd(30), { size: 1.8, life: .9, color: 0xffd070 }); bang(a.clone(), 14, false) } say(m.lost > 1 ? `${m.lost} MODULES ARE DARK` : 'A MODULE WENT DARK')
}
const inFight = f => f.pos.distanceTo(siteOf(m.at)) < 60000 && yard.at === m.at

export function stepMoths(dt, f, alive, quiet) {
  if (mode !== career.on) { mode = career.on; calm(); rest() }
  if (m.finale) return ending(dt, f)
  if (!m.on) {
    const c = mine(); if (!alive || !quiet || !f.space || !yard.s || c.end || career.on && !c.m || yard.s.on.filter(Boolean).length < 4) return
    if ((m.wait -= dt) <= 0) begin(); return
  }
  if (m.follow) return; m.t += dt; if (!inFight(f)) { const l = yards()[m.at] ?? []; if ((m.away = (m.away ?? 0) + dt) > 20) { m.away = 0; const k = l.findLastIndex((n, i) => i && read(n).state === 1); if (k > 0 && m.lost < 2) bite(m.at, k); over('fed') } return } m.away = 0
  const all = live(), p = siteOf(m.at), glow = alive && !f.landed && !f.spec.foot && f.throttle > .3; m.lure = 0
  for (const e of [...flock, queen]) if (e.o.visible && e.hp <= 0) { bang(e.p.clone(), e === queen ? 120 : 26, false); if (e === queen) for (let i = 0; i < 10; i++) setTimeout(() => bang(e.p.clone().add(a.set(rnd(260), rnd(60), rnd(260))), 50, false), i * 170); drop(e) }
  if (!all.length) return over('won')
  const eat = lit(); if (!eat.length && !m.dark) return over('fed'); if (m.lost >= (mine().moth > 2 ? 8 : 3)) return over('fed')
  for (const e of all) move(e, dt, f, alive, eat, glow, p)
  if (m.dark && m.lure === all.length && f.pos.distanceTo(p) > 9000) { if ((scent += dt) > 4) { if (!(all.includes(queen) && star(sky.at).sun.dim)) over('led') } } else scent = 0
}
function move(e, dt, f, alive, eat, glow, p) {
  const big = e === queen; e.t += dt; e.gun -= dt; e.angry = max(0, e.angry - dt); if (e.hp < e.last - (big ? 12 : 0)) { e.angry = big ? 6 : 11; e.last = e.hp }
  const near = e.p.distanceTo(f.pos), me = alive && e.angry > 0 && near < 2500; let top = big ? 210 : 260, goal = b, base = O, sit = false
  if (m.dark && glow && near < (big ? 6000 : 3500)) { m.lure++; goal.copy(f.pos).addScaledVector(a.copy(f.vel).normalize(), big ? -420 : -70 - e.t % 3 * 8); goal.y += sin(e.t * .8) * 30; base = f.vel; top = big ? 260 : 330 } // moths to a flame
  else if (me && !big) goal.copy(f.pos)
  else if (eat.length) {
    if (!eat.includes(e.to)) { const w = eat.filter(i => yard.s.all[i].kind === 2), l = w.length && random() < .7 ? w : eat; e.to = l[Math.floor(random() * l.length)]; e.eat = 0 }
    goal.copy(middle(yard.s.all[e.to])).add(p); goal.y += big ? 330 : 21; sit = goal.distanceTo(e.p) < (big ? 90 : 16)
  } else goal.set(sin(e.t * .13 + e.full) * 700, 260 + sin(e.t * .3) * 200, cos(e.t * .11 + e.full * 2) * 700).add(p) // it is dark, and they look about
  const d = goal.distanceTo(e.p); a.subVectors(goal, e.p).normalize().multiplyScalar(min(top * (d > 1200 ? 3 : 1), d * 1.1)).add(base).sub(e.v); const most = (base === O ? 220 : 900) * dt; if (a.length() > most) a.setLength(most); e.v.add(a); e.p.addScaledVector(e.v, dt)
  if (sit) { e.eat += dt; if (e.eat > (big ? 9 : MEAL)) { e.eat = 0; bite(m.at, e.to); e.to = -1 } if (random() < .3) spark(e.p.x + rnd(8), e.p.y - 16, e.p.z + rnd(8), 0, 14, 0, { size: 1.2, life: .6, color: 0xffd070 }) }
  else if (!e.to) e.eat = max(0, e.eat - dt)
  a.copy(me ? b.subVectors(f.pos, e.p) : e.v).setY(me ? a.y : e.v.y * .4); if (a.lengthSq() > 4) { look.lookAt(O, a, UP); q.setFromRotationMatrix(look); if (!sit) e.o.quaternion.slerp(q, 1 - Math.exp(-dt * (big ? .8 : 2.6))) }
  if (me && e.gun <= 0 && near < 700 * (big ? 2.4 : 1)) { e.burst = (e.burst ?? 0) + 1; e.gun = e.burst % 3 ? .22 : big ? 1.4 : 2.6; b.subVectors(f.pos, e.p).addScaledVector(f.vel, near / 700).addScaledVector(e.v, -near / 700).normalize(); foeShoot({ p: a.copy(b).multiplyScalar(big ? 200 : 14).add(e.p).clone(), d: b.clone() }) }
  if (alive && !big && near < 24) { hurt(dt * 14, f, e.p); if (random() < .2) puff(f.pos.x, f.pos.y, f.pos.z, 2, .5, 0xffd070) }
}
// The hyperdrive takes the player to another star. If she was right behind, she comes too
function jumped(id) {
  if (!m.on) return; const with_ = m.follow, to = star(id); m.follow = false; if (id && with_ && to.sun.dim) { for (const e of flock) drop(e); m.finale = .01; m.on = false; const i = foes.indexOf(queen); if (i >= 0) foes.splice(i, 1); return }
  if (id !== sky.at || with_) over(with_ ? 'led' : 'fed')
}
function ending(dt, f) { // she comes out of the dark, crosses in front of you, and opens her wings to the red sun
  if (m.finale < .02) { a.set(0, 0, -1).applyQuaternion(f.q); queen.p.copy(f.pos).addScaledVector(a, 900).add(b.set(-900, -200, 0)); m.dir = a.clone().add(b.set(.5, .16, 0)).normalize(); say('SHE FOLLOWED YOU') }
  m.finale += dt; queen.v.copy(m.dir).multiplyScalar(150 + m.finale * 40); queen.p.addScaledVector(queen.v, dt).addScaledVector(f.vel, dt * max(0, 1 - m.finale / 14)); look.lookAt(O, m.dir, UP); queen.o.quaternion.setFromRotationMatrix(look); queen.eat = min(15, m.finale); queen.t += dt
  if (m.finale > 7 && !m.told) { m.told = true; say('A FIRE THAT LASTS FOR EVER') } if (m.finale > 16) { m.finale = 0; m.told = false; calm(); m.wait = 1e9; const c = mine(); c.end = 2; visitors.wait = 40; keep(); sfx.fanfare(true); say('SHE WILL NOT BE BACK') }
}
export function drawMoths() {
  for (const e of [...flock, queen]) if (e.o.visible) {
    e.o.position.copy(e.p); const slow = e === queen ? 1.3 : 6, sit = e.eat > .5 && !m.finale; for (const w of e.wings) { const { s, k } = w.userData; w.rotation.z = s * (sit ? -.12 + sin(e.t * 1.4 + k) * .1 : .12 + sin(e.t * slow - k * .7) * .55); w.rotation.y = s * (sit ? .12 : 0) }
    const u = min(1, e.eat / MEAL); e.mat.color.setRGB(.16 + u * .84, .12 + u * .6, .19 + u * .1)
  }
}
export const hideMoths = () => { for (const e of [...flock, queen]) if (!e.hp && !m.finale) e.o.visible = false }
