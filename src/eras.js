// Missions: short battles for the planes, from the first ones to the space fleets. One row each; the plane that goes with it is lent for as long as it lasts, and the best time is kept.
// By yourself only. Lost means straight back to the start of it. main.js calls stepEra() once per step and drawEra() once per picture; armada.js does the battles between fleets.
import * as THREE from 'three'
import { scene, setClock, W, H } from './render.js'
import { jetModel, paint } from './jet.js'
import { JETS } from './flight.js'
import { put, life } from './life.js'
import { surface, ground } from './world.js'
import { CARRIER } from './height.js'
import { MOON, lunar } from './lunar.js'
import { war, spawn, spawnTank, cast, clearFoes } from './foes.js'
import { say, explode, bang, foeShoot, mates, trail, fire } from './fx.js'
import { store } from './front.js'
import { plate } from './races.js'
import { armada, startArmada, stepArmada, stopArmada } from './armada.js'
import { saved, save } from './touch.js'
import * as sfx from './audio.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), UP = V(0, 1, 0), O = V(), look = new THREE.Matrix4(), turn = new THREE.Quaternion(), to = V(), side = V(), R = n => (Math.random() - .5) * 2 * n
// at: where it starts, [x, z, heading in degrees, how high above the ground]. clock: the time of day, see TIMES in render.js. foe: the planes they fly, taken in turns. total: how many. once: how many of them at a time. skill: how quick they are to shoot
// kind: 'duel' shoot them all down, 'guard' they go for something of yours, 'escort' the same, and it flies, 'strike' things on the ground, 'tanks', 'fleet' see armada.js. bite: what each of their bombs takes off what you guard, out of 100. sting: they have a gunner in the back
const DAWN = 515, DAY = 600, LOW = 90, DUSK = 185, NIGHT = 320
export const MISSIONS = [
  { id: 'patrol', year: '1917', name: 'Dawn patrol', about: 'Five Camels over the farms', ride: 36, clock: DAWN, at: [-300, 2400, 0, 260], kind: 'duel', foe: [23], total: 5, once: 2, skill: .55, guns: true },
  { id: 'stuka', year: '1940', name: 'Finest hour', about: 'Stukas are after the docks', ride: 25, clock: DAY, at: [1500, -1500, 0, 420], kind: 'guard', what: 'DOCKS', mark: [976, 8, -2693], from: [2600, -6300, 700], foe: [41], total: 7, once: 3, bite: 9, hull: 24, sting: true, skill: .6, guns: true },
  { id: 'tigers', year: '1942', name: 'Shark teeth', about: 'Six Zeros, and they turn better', ride: 40, clock: LOW, at: [-1400, -5200, 90, 420], kind: 'duel', foe: [38], total: 6, once: 3, skill: .7, guns: true },
  { id: 'friends', year: '1944', name: 'Big friends', about: 'Bring the bombers home', ride: 8, clock: DAY, at: [0, 6300, 0, 620], kind: 'escort', what: 'BOMBERS', mark: [0, 640, 6000], goal: [300, -4600], friend: 43, foe: [44], total: 9, once: 3, skill: .7, guns: true },
  { id: 'roofs', year: '1944', name: 'Under the guns', about: 'Four stores next to a city full of flak', ride: 42, clock: DAWN, at: [-500, 900, 0, 120], kind: 'strike', spots: [[-560, -2050], [380, -1880], [-640, -3000], [820, -2050]], flak: true },
  { id: 'corsair', year: '1945', name: 'Bent wings', about: 'Zeros are diving on the carrier', ride: 39, clock: DUSK, at: [1850, 300, 0, 380], kind: 'guard', what: 'CARRIER', mark: [CARRIER.x, CARRIER.y + 8, CARRIER.z], from: [5200, -3300, 620], foe: [38], total: 9, once: 4, bite: 8, hull: 18, skill: .7, guns: true },
  { id: 'harrier', year: '1982', name: 'Jump jet', about: 'Off the deck against faster jets', ride: 50, clock: LOW, at: [1850, -200, 60, 300], kind: 'duel', foe: [47, 47, 48], total: 5, once: 2, skill: .8 },
  { id: 'tomcat', year: '1986', name: 'Fleet defence', about: 'Bombers and their guards, all for the carrier', ride: 46, clock: DAY, at: [1850, -300, 90, 500], kind: 'guard', what: 'CARRIER', mark: [CARRIER.x, CARRIER.y + 8, CARRIER.z], from: [7600, -2800, 900], foe: [35], total: 6, once: 2, bite: 22, hull: 90, big: 1.7, sting: true, guard: { foe: 0, once: 2 }, skill: .9 },
  { id: 'warthog', year: '1991', name: 'Tank line', about: 'Seven tanks on the way to the airfield', ride: 10, clock: DAY, at: [0, 2600, 0, 260], kind: 'tanks', site: [-177, 735], total: 7, once: 3, skill: .9 },
  { id: 'night', year: '1991', name: 'Night one', about: 'Three stores. Nobody knows you are there yet', ride: 51, clock: NIGHT, at: [1900, 1500, -25, 420], kind: 'strike', spots: [[380, -1880], [1050, -2050], [-560, -2050]], flak: true, guard: { foe: 0, once: 1 }, skill: .8 },
  { id: 'raptor', year: 'Today', name: 'Fifth generation', about: 'Four Dragons and four Felons', ride: 4, clock: DAY, at: [-3000, -1500, 0, 700], kind: 'duel', foe: [55, 53], total: 8, once: 3, skill: 1.15 },
  { id: 'fleet', year: 'Later', name: 'First fleet', about: 'Two fleets above the moon', ride: 14, world: 0, kind: 'fleet', size: 1 },
  { id: 'red', year: 'Later', name: 'The long line', about: 'Their whole fleet, and the Shrike', ride: 34, world: 1, kind: 'fleet', size: 2 },
]
// over: how it ended, { won, t, best, was, age }. hold: what is left of the thing you guard. marks: where to go, for the HUD
export const era = { on: false, i: -1, m: null, t: 0, total: 0, kills: 0, hold: 100, over: null, flak: false, marks: [], units: [] }
export const best = i => saved.eras?.[MISSIONS[i].id]
const slow = kind => JETS[kind]?.slow ?? 1, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
let next = 0, left = 0, out = 0, stores = [], air = null, seen = 0 // out: how many of the guards are up. air: the friends who are flown home
const mark = { p: V(), tag: '', plate: true }, ghost = { id: 0, pos: V(), vel: V(), q: new THREE.Quaternion(), mount: null, spec: {}, tank: false }; ghost.mount = ghost
const friends = [0, 1, 2].map(i => ({ i, p: V(), hp: 100, o: null }))
const quiet = () => { for (const u of era.units) if (u.e.hp > 0) { u.e.raid = null; u.e.prey = null; u.e.quit = true; u.e.away = 1e9; u.e.out?.set(R(1), .3, R(1)).normalize() } era.units = [] }
function clear() { clearFoes(); stopArmada(); era.units = []; stores = []; era.marks = []; store.count = 0; for (const b of friends) { if (b.o) b.o.visible = false; const i = mates.indexOf(b); if (i >= 0) mates.splice(i, 1) } air = null; war.fierce = 1; era.flak = false }
export function pickEra(i) { era.i = i; era.m = MISSIONS[i]; era.on = true; era.over = null }
export function stopEra() { if (!era.on) return; clear(); era.on = false; era.over = null }
// Back to the first second of it. Returns where the plane goes
export function startEra() {
  const { m } = era, [x, z, a, up] = m.at ?? [0, 0, 0, 0]; clear(); Object.assign(era, { t: 0, kills: 0, hold: 100, over: null, total: m.total ?? m.spots?.length ?? 0, flak: !!m.flak }); next = 1; left = m.total ?? 0; out = seen = 0
  if (m.clock) setClock(m.clock)
  if (m.kind === 'fleet') { const s = startArmada(m.size, V(0, MOON + 9000, 0)); era.total = armada.total; say('SINK THEIR FLEET'); return s }
  if (m.spots) stores = m.spots.map(([x, z], i) => { const y = Math.max(0, ground(x, z)), s = { k: `era${i}`, kind: 'stores', x, y, z, w: 13, h: 12, boom: 32, back: 1e6, foe: true, own: { points: 400 }, bear: r => { if (r < 12) return true; if (!s.gone) { s.gone = true; era.kills++ } return false } }; life.dead.delete(s.k); era.marks.push({ p: V(x, y + 14, z), tag: 'STORES', plate: true, s }); return s })
  if (m.mark) { mark.p.set(...m.mark); mark.tag = m.what; era.marks.push(mark) }
  if (m.kind === 'escort') { air = { p: V(...m.mark), v: V(m.goal[0] - m.mark[0], 0, m.goal[1] - m.mark[2]).normalize().multiplyScalar(170 * slow(m.friend)) }; for (const b of friends) { if (!b.o) { const j = jetModel(m.friend, 0xffffff); paint(j, { name: 'Friends', c: [0xc9ccd6, 0x59614a, 0xe8b050], kind: 5 }); b.jet = j; b.o = j.o; b.pilot = { pos: b.p, vel: air.v, q: b.o.quaternion, barrel: 0, gear: 0, fan: 0, cut: 0, throttle: .6, speed: 100, spec: {} } } b.pilot.vel = air.v; b.hp = 1e6; b.o.visible = true; mates.push(b) } }
  say({ duel: `SHOOT DOWN ${m.total}`, guard: `GUARD THE ${m.what}`, escort: 'BRING THEM HOME', strike: `HIT ${m.spots?.length} STORES`, tanks: `STOP ${m.total} TANKS` }[m.kind])
  return { p: V(x, Math.max(0, ground(x, z)) + up, z), a: a * Math.PI / 180 }
}
function end(won) {
  const { m, t } = era, was = best(era.i); quiet(); era.flak = false; war.fierce = 1; era.over = { won, t, was, best: won && !(was <= t), age: 0 }
  if (era.over.best) { (saved.eras ??= {})[m.id] = Math.round(t * 100) / 100; save() }
  say(won ? 'MISSION DONE' : m.kind === 'fleet' ? 'YOUR FLEET IS GONE' : `THE ${m.what} ${m.kind === 'escort' ? 'ARE' : 'IS'} LOST`.replace('DOCKS IS', 'DOCKS ARE')); won ? sfx.fanfare() : sfx.drain()
}

// A new one, in the plane of its time
function enter(f, kind, how) {
  const { m } = era, e = spawn(f, 1500 * Math.max(.45, slow(kind)), false); if (!e) return null
  cast(e, kind, { slow: slow(kind), skill: m.skill, guns: !!m.guns }); e.war = true; era.units.push({ e, how }); return e
}
function raider(f, kind) { // one that has somewhere to be
  const { m } = era, e = enter(f, kind, 'raid'); if (!e) return; const [x, z, up] = m.from, k = seen++; e.p.set(x + R(300), 0, z + R(300)); e.p.y = Math.max(0, ground(e.p.x, e.p.z)) + up + k % 3 * 40; e.d.subVectors(mark.p, e.p).normalize(); e.up.copy(UP)
  e.full = e.hp = m.hull; e.size = m.big ?? 1; e.raid = { off: 0, gap: 2 }; return e
}
function raid(e, dt, f, alive) { // straight in, let go, climb away, come round again
  const { m } = era, r = e.raid, v = 190 * slow(e.make[1]); r.off -= dt; to.subVectors(mark.p, e.p); const far = Math.hypot(to.x, to.z)
  if (r.off > 0) to.set(e.d.x, .35, e.d.z); else if (far > 1000) to.y = mark.p.y + 420 - e.p.y; else to.y += 60
  to.normalize(); const low = Math.max(0, ground(e.p.x + e.d.x * 200, e.p.z + e.d.z * 200)) + 45; if (e.p.y < low) to.y = Math.max(to.y, .5)
  const angle = e.d.angleTo(to); side.copy(to).addScaledVector(e.d, -to.dot(e.d)); if (angle > .001) e.d.lerp(to, Math.min(1, .7 * dt / angle)).normalize(); e.up.lerp(side.multiplyScalar(1.4).addScaledVector(UP, .6), 2 * dt).normalize()
  e.v.copy(e.d).multiplyScalar(v); e.p.addScaledVector(e.v, dt); e.o.position.copy(e.p); e.o.quaternion.slerp(turn.setFromRotationMatrix(look.lookAt(O, e.d, e.up)), .2)
  if (r.off <= 0 && far < 130) { r.off = 9; era.hold -= m.bite; const p = V(mark.p.x + R(34), mark.p.y, mark.p.z + R(50)); bang(p, 26, false); for (let i = 0; i < 5; i++) fire(p.x, p.y + 4, p.z, 14, 9, 1.4); say(era.hold > 0 ? `${m.what} HIT` : ''); sfx.alarm() }
  if (m.sting && alive && (r.gap -= dt) <= 0) { to.subVectors(f.pos, e.p); const d = to.length(); r.gap = .14; if (d < 430 && to.normalize().dot(e.d) < .3 && (e.t % 2.6) < .7) { to.x += R(.05); to.y += R(.05); to.z += R(.05); foeShoot({ p: e.p, d: to.normalize().clone() }) } }
}

export function stepEra(dt, f, alive) {
  if (!era.on) return; const { m } = era; if (era.over) { era.over.age += dt; if (m.kind === 'fleet') stepArmada(dt, f, alive); return }
  if (alive) era.t += dt
  for (const [i, s] of stores.entries()) if (!s.gone) { put(store, i, s.x, s.y - .2, s.z, i); life.things.push(s) } else put(store, i, s.x, -500, s.z, 0)
  if (stores.length) { store.count = stores.length; store.instanceMatrix.needsUpdate = true; era.marks = era.marks.filter(k => !k.s?.gone) }
  // A plane with no hull left that is still to be seen has been shot down; one that is out of sight has only lost its way
  for (const u of era.units) { const { e } = u; if (!e.o.visible) { u.gone = true; u.how === 'guard' ? out-- : left++ } else if (e.hp <= 0) { u.gone = true; if (u.how === 'guard') out--; else era.kills++ } else if (e.raid) raid(e, dt, f, alive) }
  era.units = era.units.filter(u => !u.gone); war.fierce = m.kind === 'fleet' ? 1 : m.skill ?? 1

  if ((next -= dt) <= 0 && alive) {
    const busy = era.units.filter(u => u.how !== 'guard').length, kind = m.foe?.[seen % m.foe.length]
    if (left > 0 && busy < m.once) {
      next = busy ? 1.2 : 2.5
      if (m.kind === 'guard') { if (raider(f, kind)) left-- /* else none is free while the last ones still fall */ }
      else if (m.kind === 'tanks') { ghost.pos.set(m.site[0] + R(250), 0, m.site[1] + R(250)); ghost.pos.y = Math.max(0, surface(ghost.pos.x, ghost.pos.z)) + 8; ghost.q.setFromAxisAngle(UP, Math.random() * 6.283); const e = spawnTank(ghost, 200); if (e) { e.war = true; era.units.push({ e, how: 'tank' }); left-- } }
      else if (m.kind === 'duel' || m.kind === 'escort') { const e = enter(air ? { ...ghost, pos: air.p, q: turn.setFromAxisAngle(UP, Math.random() * 6.283), mount: ghost } : f, kind, 'duel'); if (e) { left--; seen++; if (air) { e.prey = friendly(seen % 3); e.full = e.hp = 16 } } }
    }
    if (m.guard && out < m.guard.once && era.t > 6 && enter(f, m.guard.foe, 'guard')) { out++; next = Math.max(next, 3) }
  }
  if (air) convoy(dt, f)
  if (m.kind === 'fleet') { stepArmada(dt, f, alive); era.kills = armada.total - armada.left; era.hold = armada.ours }
  if (!alive && m.kind !== 'fleet') return
  if (era.hold <= 0) end(false); else if (air ? flat(air.p, { x: m.goal[0], z: m.goal[1] }) < 120 || era.kills >= era.total : era.kills >= era.total) end(true)
}
const friendly = i => friends[i].prey ??= { id: 0, pos: friends[i].p, vel: V(), q: new THREE.Quaternion(), mount: { pos: friends[i].p }, spec: {}, tank: false }
function convoy(dt, f) {
  air.p.addScaledVector(air.v, dt); const want = Math.max(0, ground(air.p.x, air.p.z), ground(air.p.x + air.v.x * 6, air.p.z + air.v.z * 6)) + 420; air.p.y += THREE.MathUtils.clamp(want - air.p.y, -12 * dt, 24 * dt); mark.p.copy(air.p).setY(air.p.y + 12)
  side.copy(air.v).normalize(); for (const b of friends) { const s = [0, -46, 46][b.i], back = b.i ? 34 : 0; b.p.set(air.p.x - side.z * s - side.x * back, air.p.y + Math.sin(era.t * .7 + b.i * 2) * 2, air.p.z + side.x * s - side.z * back); b.o.quaternion.setFromRotationMatrix(look.lookAt(O, side, UP)); b.jet.pose(b.pilot, STILL, NONE, era.t + b.i, 0, 0); friendly(b.i).vel.copy(air.v); if (era.hold < 55 - b.i * 18 && Math.random() < .4) trail(b.p, true) }
  for (const { e } of era.units) { if (e.hp < e.full || e.p.distanceTo(f.pos) < 170) e.prey = null; if (e.prey && e.p.distanceTo(e.prey.pos) < 520 && e.burst > 0) era.hold -= dt * 3.4 }
}
const STILL = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }, NONE = Array(6).fill(false)
export function drawEra(view, touch, shown) {
  if (!era.on || !shown || era.over) return; const { m, t } = era, clock = `${Math.floor(t / 60)}:${String(Math.floor(t % 60)).padStart(2, '0')}`, guard = m.what || m.kind === 'fleet', n = Math.max(0, Math.ceil(era.hold))
  plate(view, touch, `${era.kills} OF ${era.total}`, '#e8b050', '', guard ? `${m.kind === 'fleet' ? 'FLEET' : m.what} ${n}` : clock, guard && n < 40 ? '#d9542f' : '#f3e4cf', 12)
}
