// Somebody else out there. Nothing announces them: first lights, a mark, a voice on the radio, then a ship that folds like paper and copies you, then a landing. What they say is in tongue.js.
// What the player has come to with them: { m: meetings, w: words known, parts, cross, signs, danced, gave, to }. In the career save, or in the settings for free flight
import * as THREE from 'three'
import { scene, clock } from './render.js'
import { Build, makeMat } from './jet.js'
import { box } from './life.js'
import { aloft, MOON } from './lunar.js'
import { world } from './worlds.js'
import { baseDist } from './height.js'
import { sky, near, apart, system, star } from './stars.js'
import { career, write, visitor } from './career.js'
import { feat } from './looks.js'
import { saved, save } from './touch.js'
import { converse } from './scene.js'
import { strange } from './talk.js'
import { look, thanks, talkAbout } from './tongue.js'
import { WORDS } from './words.js'
import { guest, say, spark, buzz } from './fx.js'
import * as sfx from './audio.js'

const V = () => new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), { min, max, sin, cos, abs, hypot, PI, random } = Math, lerp = THREE.MathUtils.lerp
let own = null
export const mine = () => career.on ? career.data.alien : own && saved.alien === own ? own : own = saved.alien = visitor(saved.alien) ?? visitor({})
const keep = () => career.on ? write() : save()

const paper = Object.assign(makeMat(0xffffff), { emissive: new THREE.Color(0x6a647c) }), glow = () => new THREE.MeshBasicMaterial({ color: 0xffe2b0, fog: false }), seam = glow(), COLD = new THREE.Color(0x9fdcff), WARM = new THREE.Color(0xffe2b0), RED = new THREE.Color(0xff5a48), tint = new THREE.Color()
// The ship: six sheets on one spine, each with a second crease halfway out. Shut it is a sliver, open a star
const ship = new THREE.Group(), sheets = []; ship.visible = false; ship.scale.setScalar(1.35); scene.add(ship)
{
  const b = new Build(); b.poly([[0, .5, -13], [.6, 0, 0], [0, .7, 11], [-.6, 0, 0]], 0xf4f1e4).poly([[0, -.5, -13], [.6, 0, 0], [0, -.7, 11], [-.6, 0, 0]], 0xcfc6d8); ship.add(b.mesh(paper))
  const line = new THREE.Mesh(new THREE.OctahedronGeometry(1).scale(.35, .9, 12.4), seam); ship.add(line)
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1, k = i >> 1, a = new THREE.Group(), c = new THREE.Group(), L = [7, 6, 5][k], n = new Build(), m = new Build(), C = [[0xf4f1e4, 0xd9cfe0], [0xe6dfee, 0xf4f1e4], [0xcfc6d8, 0xe6dfee]][k]
    n.poly([[0, 0, -12 + k * 3], [s * L, 0, -3 + k * 2], [s * L, 0, 5 + k], [0, 0, 10 - k]], C[0]); m.poly([[0, 0, -3 + k * 2], [s * (6 - k), 0, 3 + k], [0, 0, 5 + k]], C[1])
    a.add(n.mesh(paper)); c.position.x = s * L; c.add(m.mesh(paper)); const e = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, 8), seam); e.position.z = 1 + k * 1.5; c.add(e); a.add(c); ship.add(a); sheets.push({ a, c, s, k })
  }
}
const SHUT = [1.52, 1.56, 1.48], OPEN = [.18, .95, -.75], BENT = [-.55, .5, .8], LEGS = [.5, 1.1, -.95]
function fold(u, down = 0) { for (const { a, c, s, k } of sheets) { a.rotation.z = s * lerp(SHUT[k], lerp(OPEN[k], LEGS[k], down), u); c.rotation.z = s * lerp(-3, lerp(BENT[k], k === 2 ? -.5 : BENT[k], down), u) } }

// Two of them: tall, thin, and one soft light where a face would be
const folk = [0, 1].map(i => {
  const o = new THREE.Group(), b = new Build(), W = i ? 0xb9b0c4 : 0xcfc6d8, D = 0x8b8396, soft = glow(), halo = new THREE.MeshBasicMaterial({ color: 0xffe2b0, transparent: true, opacity: .28, depthWrite: false, fog: false })
  for (const s of [-1, 1]) box(b, s * .24, 0, 0, .17, 2.9, .2, W, D); b.poly([[-.42, 2.7, .1], [.42, 2.7, .1], [.62, 4.5, 0], [-.62, 4.5, 0]], W).poly([[-.42, 2.7, -.12], [.42, 2.7, -.12], [.62, 4.5, -.1], [-.62, 4.5, -.1]], D).poly([[-.42, 2.7, .1], [-.62, 4.5, 0], [-.62, 4.5, -.1], [-.42, 2.7, -.12]], D).poly([[.42, 2.7, .1], [.62, 4.5, 0], [.62, 4.5, -.1], [.42, 2.7, -.12]], D); box(b, 0, 4.4, 0, .16, .9, .16, W, D)
  o.add(b.mesh(paper)); const arms = [-1, 1].map(s => { const a = new Build(); box(a, 0, -1.5, 0, .13, 1.5, .14, W, D); box(a, 0, -3, -.1, .1, 1.55, .12, D, W); const m = a.mesh(paper); m.position.set(s * .66, 4.4, 0); o.add(m); return m })
  const face = new THREE.Mesh(new THREE.IcosahedronGeometry(.42), soft), air = new THREE.Mesh(new THREE.IcosahedronGeometry(.72, 1), halo); face.position.y = air.position.y = 5.6; o.add(face, air); o.scale.setScalar(i ? .92 : 1); o.visible = false; scene.add(o); return { o, arms, soft, halo, air }
})
// Three lights that keep pace, and the mark with somebody's long narrow prints leading up to it
const lamps = [0, 1, 2].map(() => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: 0xfff4d8, fog: false })); m.visible = false; m.frustumCulled = false; scene.add(m); return m })
const ink = new THREE.MeshBasicMaterial({ color: 0x1c1a30, transparent: true, opacity: .5, side: THREE.DoubleSide }), mark = new THREE.Group(); mark.visible = false; scene.add(mark)
for (let i = 0; i < 6; i++) { const g = new THREE.Mesh(new THREE.CircleGeometry(4.6, 3).scale(1, .28, 1).rotateX(-PI / 2).translate(6, 0, 0), ink); g.rotation.y = i * PI / 3; mark.add(g) }
const prints = [...Array(12)].map(() => { const m = new THREE.Mesh(new THREE.BoxGeometry(.28, .08, 1.5), ink); mark.add(m); return m })

// what: null, 'lights', 'dance' or 'land'. t: seconds in it. wait: until something may happen again. floor: main.js says how high the ground is. ask: whether the player shares this with nobody
export const visitors = { what: null, t: 0, wait: 0, p: ship.position, ship, folk, lamps, mark, seen: 0, rel: V(), leave: 0, floor: () => 0, begin, meet, get did() { return did } }
const v = visitors, fwd = V(), a = V(), b = V(), side = V(), q = new THREE.Quaternion(), past = [], did = new Set()
let open = 0, turned = 0, fast = 0, spin = null, watch = 0, ground = 0, down = 0, dir = 1, marked = 0, angry = 0, slow = false, mode = null
const free = () => !career.on, rest = () => { v.wait = free() ? 1100 + random() * 1300 : 230 + random() * 260 }
export function hush() { v.what = null; v.leave = 0; guest.p = null; ship.visible = false; for (const o of [...lamps, ...folk.map(f => f.o)]) o.visible = false } // gone at once: another place, or another life
const known = c => !career.on || c.up > 5 || c.own.includes(14)

function begin(what, f) { // also for the tests
  const m = mine(); fwd.set(0, 0, -1).applyQuaternion(f.q); v.t = 0; v.leave = 0; watch = 0; angry = 0; guest.hit = 0; dir = random() < .5 ? -1 : 1
  if (what === 'lights') { side.crossVectors(fwd, UP); if (side.lengthSq() < .01) side.set(1, 0, 0); v.rel.copy(side.normalize()).multiplyScalar(dir * (aloft(f.pos.y) ? 1150 : 550)).addScaledVector(fwd, aloft(f.pos.y) ? 2100 : 1000).setY(aloft(f.pos.y) ? 160 : 240); m.signs |= 1 }
  else if (what === 'echo') { m.signs |= 4; strange(saved.said[0]); rest(); keep(); return true }
  else if (what === 'mark') { // behind their back, beside the way they came
    const x = f.pos.x - sin(f.aimYaw) * 17 + cos(f.aimYaw) * 9 * dir, z = f.pos.z + cos(f.aimYaw) * 17 + sin(f.aimYaw) * 9 * dir, y = v.floor(x, z, f.pos.y); if (abs(y - f.pos.y) > 2.5) return false
    mark.position.set(x, y + .12, z); mark.rotation.y = random() * 6.28; mark.visible = true; marked = world.i; prints.forEach((p, i) => { const X = (i % 2 ? .5 : -.5) + sin(i * .4) * .8, Z = 9 + i * 2.6, c = cos(mark.rotation.y), s = sin(mark.rotation.y); p.position.set(X, v.floor(x + X * c + Z * s, z - X * s + Z * c, f.pos.y) - y, Z) }); m.signs |= 2; rest(); keep(); return true
  } else if (what === 'dance') { v.rel.copy(fwd).multiplyScalar(1500).add(a.set(dir * 500, 260, 0)); past.length = 0; did.clear(); turned = 0; fast = 0; spin = null; open = 0; down = 0 }
  else { // somewhere level, about as far as one shouts, and in front
    let best = null; for (let i = 0; i < 24 && !best; i++) { const A = (f.spec.foot ? f.aimYaw : f.heading) + (i % 2 ? 1 : -1) * (i * .13), d = 46 + (i % 4) * 9, x = f.pos.x + sin(A) * d, z = f.pos.z - cos(A) * d, y = v.floor(x, z, f.pos.y); if ([[9, 0], [-9, 0], [0, 9], [0, -9], [0, 0]].every(([X, Z]) => abs(v.floor(x + X, z + Z, f.pos.y) - y) < 1.3) && abs(y - f.pos.y) < 14) best = a.set(x, y, z).clone() }
    if (!best) return false; ground = best.y; ship.position.copy(best); v.spot = best; open = .3; down = 0; ship.rotation.set(0, Math.atan2(f.pos.x - best.x, f.pos.z - best.z) + PI + dir * 1.05, 0); q.copy(ship.quaternion)
  }
  v.what = what; return true
}
function away(bad) { v.leave = .01; angry = bad ? 1 : 0; guest.p = null; const m = mine(); if (bad) { m.cross = min(9, m.cross + 3); sfx.drain() } else sfx.whoosh(); rest(); if (bad) v.wait *= 1.6; keep() }

// Which of them is due. on foot or standing on a far world: prints or a landing. In space: lights, and the ship once two signs have been there. At night over home: lights
function due(f) {
  const m = mine(), out = aloft(f.pos.y), still = f.spec.foot ? !f.air && !f.swim : f.landed && f.speed < 1, ship = !m.cross && ((m.signs & 1) + (m.signs >> 1 & 1) + (m.signs >> 2 & 1) > 1 || free() && m.signs)
  if (still) { if (!out && baseDist(f.pos.x, f.pos.z) < 260) return null; if (m.danced && !m.cross) return 'land'; return out && f.spec.foot && f.pos.y < MOON + 30000 && !(m.signs & 2) ? 'mark' : null }
  if (f.landed || f.spec.foot) return null
  if (career.on && saved.said?.length && !(m.signs & 4) && random() < .5) return 'echo'
  return f.space ? ship && (!m.danced || random() < .4) ? 'dance' : 'lights' : clock.dark > .6 && f.pos.y > 150 && !f.tank ? 'lights' : null
}
export function stepVisitors(dt, f, alive, quiet) { // quiet: nothing else is going on
  if (mark.visible && (world.i !== marked || !aloft(f.pos.y))) mark.visible = false
  if (mode !== career.on) { mode = career.on; rest() }
  if (!v.what) { if (!alive || !quiet || career.on && !known(career.data)) return; if ((v.wait -= dt) > 0) return; const w = due(f); if (!w || !begin(w, f)) v.wait = 6; return }
  v.t += dt; const m = mine()
  if (v.leave) { v.leave += dt; if (v.leave > 3) hush(); return }
  if (!alive || !quiet) return away()
  fwd.set(0, 0, -1).applyQuaternion(f.mount.q)
  if (v.what === 'lights') { // look straight at them, and they are gone
    watch = a.copy(v.rel).normalize().dot(fwd) > .985 ? watch + dt : 0; if (watch > 1.1 || v.t > 50) { if (m.cross) m.cross--; away() } return
  }
  if (guest.hit) { guest.hit = 0; for (let i = 0; i < 12; i++) spark(ship.position.x, ship.position.y, ship.position.z, random() * 20 - 10, random() * 20 - 10, random() * 20 - 10, { size: 1.4, life: .7, color: 0xffe2b0 }); return away(true) }
  if (v.what === 'dance') {
    past.push({ q: f.q.clone(), v: f.throttle }); const old = past.length > 24 ? past.shift() : past[0]; q.copy(old.q)
    side.crossVectors(fwd, UP); if (side.lengthSq() < .02) side.set(1, 0, 0); a.copy(side.normalize()).multiplyScalar(dir * 40).addScaledVector(fwd, 74).add(b.set(0, 12, 0)); v.rel.lerp(a, 1 - Math.exp(-dt * (v.t < 5 ? .9 : 1.2))); ship.position.copy(f.pos).add(v.rel); guest.p = v.rel.length() < 400 ? ship.position : null
    // it notices a roll, a stop, a start and a hard turn, and three of them are enough
    b.set(1, 0, 0).applyQuaternion(f.q); const s = spin ?? { x: b.clone(), d: fwd.clone(), t: 0 }; turned += Math.asin(max(-1, min(1, a.crossVectors(s.x, b).dot(fwd)))); s.x.copy(b); if (abs(turned) > 6) { turned = 0; note('roll') } turned *= 1 - dt * .1
    s.t += dt; if (s.t > 2.5) { if (s.d.dot(fwd) < .3) note('turn'); s.d.copy(fwd); s.t = 0 } spin = s; fast = max(fast * (1 - dt * .05), f.speed); if (v.t > 6 && fast > 60 && f.speed < fast * .3) { fast = 0; note('stop') } if (v.t > 6 && fast < 30 && f.speed < 30) slow = true; if (slow && f.speed > 200) { slow = false; note('go') }
    open += (min(1, .45 + old.v * .5 + did.size * .06) - open) * min(1, dt * 2)
    if (v.t > 8 && did.size > 2 || v.t > 75) { m.danced = min(3, m.danced + 1); if (m.cross) m.cross--; sing([0, 4, 0]); away() } return
  }
  open = min(1, open + dt * .16); down = max(0, min(1, (v.t - 5) / 2)); guest.p = ship.position
  if (v.t > 8 && !v.stood) { v.stood = true; sing([0]) } if (v.t < 1) v.stood = false
  if (f.pos.distanceTo(ship.position) > 900 || v.t > 300) away()
}
function note(what) { if (did.has(what) || v.t < 4) return; did.add(what); sing([did.size]); buzz(20, .3) }
const sing = l => l.forEach((w, i) => setTimeout(() => sfx.chime(WORDS[w].f, .34, v.what ? ship.position : undefined), i * 260))

export function greet(f) { // what the job button does beside them
  if (v.what !== 'land' || v.leave || v.t < 8 || hypot(f.pos.x - folk[0].o.position.x, f.pos.z - folk[0].o.position.z) > 9) return null
  return { say: 'Say hello', go: meet }
}
const photo = () => { try { return Object.keys(JSON.parse(localStorage.getItem('pixel-jet-album')) ?? {}).length > 0 } catch { return false } }
export const has = i => free() || [() => career.data.seen.includes('june-guests'), () => career.data.seen.includes('otis-tyre'), photo][i]()
function far() { // the nearest star nobody has been to that has a world worth the way
  const l = near(sky.at, 3).map(s => s.id ?? s).filter(id => id && !(career.on && career.data.sys[id])).sort((x, y) => apart(sky.at, x) - apart(sky.at, y)); return l.find(id => system(id).some(c => c && (c.isles || c.rift || c.ring || c.life))) ?? l[0] ?? 0
}
export function meet() {
  const m = mine(), want = m.gave % 3, talk = talkAbout(m.m, m.w, w => { m.w |= 1 << w }), end = then => { m.m = min(9999, m.m + 1); keep(); then?.(); away() }
  converse(() => talk() ?? look(want, has(want), give => {
    if (!give) return thanks('THEY WILL BE BACK', () => end())
    const first = !m.gave, map = m.gave % 2; m.gave = min(9999, m.gave + 1); m.parts = min(999, m.parts + 1); if (map) m.to = far(); if (first) feat('guest'); keep(); sfx.fanfare()
    return thanks(first ? 'A SMALL WARM STONE. IT HUMS. AND A POT OF PAINT THAT WILL NOT DECIDE' : map && m.to ? `ANOTHER WARM STONE. AND THEY DRAW YOU A STAR. ${star(m.to).name}` : 'ANOTHER WARM STONE. THIS ONE HUMS HIGHER', () => end())
  }), () => { if (v.what === 'land' && !v.leave) { keep(); away() } })
}

export function drawVisitors(t, f) {
  if (!v.what) return
  const fly = v.leave ? v.leave ** 3 : 0
  if (v.what === 'lights') { lamps.forEach((o, i) => { o.visible = v.t > .6; o.position.copy(f.pos).add(v.rel).add(a.set(sin(t * .7 + i * 2.1) * 60 + i * 70, sin(t * 1.1 + i) * 40 + fly * (300 + i * 120), cos(t * .6 + i * 1.7) * 60 + fly * 900 * dir)); o.scale.setScalar(v.rel.length() / 170 * (1 + sin(t * 5 + i * 2) * .25) * (v.leave ? max(0, 1 - v.leave / 1.6) : min(1, v.t / 5))) }); return }
  ship.visible = true; const M = mine(), land = v.what === 'land'
  seam.color.copy(angry ? RED : tint.copy(COLD).lerp(WARM, land ? 1 : did.size / 3)).multiplyScalar(.8 + sin(t * 3) * .2)
  if (land) {
    const h = v.leave ? 0 : 420 * (1 - min(1, v.t / 6)) ** 2.4; ship.position.set(v.spot.x, ground + 9.6 + h + fly * 26, v.spot.z); ship.quaternion.copy(q); if (v.leave) { ship.rotateX(min(1.4, v.leave * 1.2)); ship.position.addScaledVector(fwd.set(0, 0, -1).applyQuaternion(q), fly * 30) } fold(v.leave ? max(.05, 1 - v.leave) : open, v.leave ? 0 : down)
    a.set(f.pos.x - v.spot.x, 0, f.pos.z - v.spot.z).normalize(); if (!v.leave && v.t < 9) b.copy(a), side.copy(a)
    folk.forEach(({ o, arms, soft, halo, air }, i) => { o.visible = v.t > 7.4 && v.leave < .5; if (!o.visible) return; if (!o.set || v.t < 8) { o.set = true; const x = v.spot.x + a.x * 15 - a.z * (i ? 3.4 : -1), z = v.spot.z + a.z * 15 + a.x * (i ? 3.4 : -1); o.position.set(x, v.floor(x, z, ground + 1), z) }
      o.rotation.y = Math.atan2(o.position.x - f.pos.x, o.position.z - f.pos.z); o.rotation.z = sin(t * .8 + i * 2) * .035; arms.forEach((m, k) => { m.rotation.set(sin(t * .9 + i + k * 2) * .12, 0, (k ? 1 : -1) * (.07 + sin(t * .7 + i) * .03)); if (k && !i && f.pos.distanceTo(o.position) < 26) m.rotation.z = 2.5 + sin(t * 1.6) * .2 }) // long slow waves
      soft.color.setHex(WORDS[(Math.floor(t / 1.7) + i * 3) % WORDS.length].c).lerp(WARM, .55); halo.color.copy(soft.color); air.scale.setScalar(1 + sin(t * 2 + i) * .12) })
  } else { ship.position.copy(f.pos).add(v.rel); ship.quaternion.slerp(q, .5); if (v.leave) ship.position.addScaledVector(fwd.set(0, 0, -1).applyQuaternion(q), fly * 380).addScaledVector(UP, fly * 120); fold(v.leave ? max(0, open - v.leave * 1.2) : open); if (!angry && v.leave && v.leave < 1) ship.rotateZ(v.leave * 6.28) }
}
export const hideVisitors = () => { ship.visible = false; for (const o of [...lamps, ...folk.map(f => f.o)]) o.visible = false }
