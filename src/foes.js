import * as THREE from 'three'
import { jetModel, paint } from './jet.js'
import { chopperModel, flyChopper } from './chopper.js'
import { tankModel, TANKS } from './armor.js'
import { Tank, wrap } from './tank.js'
import { surface, ground, solid, blockAt, chunks, BH } from './world.js'
import { lockedBy } from './threat.js'
import { foes, hooks, foeMissile, tell as send, foeShoot, foeShell, explode, trail, dust, say, tell, showWear, scraps, hold } from './fx.js'
import { wreckage, tear, mend } from './wear.js'
import { HIGH } from './flight.js'
import { gale } from './gale.js'
import * as sfx from './audio.js'

// Everyone the computer flies or drives: the police (heat.js sends them), the waves of endless mode (rush.js) and the raiders of a quest (quests.js).
const V = () => new THREE.Vector3(), UP = V().set(0, 1, 0), O = V()
const goal = V(), rel = V(), side = V(), look = new THREE.Matrix4(), q = new THREE.Quaternion()
const pool = Array.from({ length: 5 }, (_, i) => { const jet = jetModel(i % 2, true); return { make: ['jet', i % 2], jet, o: jet.o, full: 10, p: V(), v: V(), d: V(), up: V(), out: V(), hp: 0, foe: true } })
// mode: solo, or in a room host (this game runs the enemies), guest (another player's does) or off
// ghost: where the police think the player is, once they have lost sight of everyone
export const war = { rush: false, fierce: 1, me: 0, mode: 'solo', ghost: null }
export function setMode(m) { const share = ['host', 'guest'], was = war.mode; if (m === was) return; war.mode = m; if (!share.includes(m) || !share.includes(was)) clearFoes(); else if (m === 'host') all().forEach(adopt) }
const all = () => [...pool.slice(0, 3), ...armour.slice(0, 3), ...pool.slice(3), ...armour.slice(3), ...birds]
export const clearFoes = () => all().forEach(remove)
const RED = { name: 'Factory', c: [0, 0, 0] }, POLICE = { name: 'Police', c: [0xe6e9f2, 0x2b3a68, 0x3f6fc0], kind: 5 }
// Everybody in a uniform has a name
const NAMES = ['OKAFOR', 'DUNNE', 'VESELY', 'TRAN', 'HOLLIS', 'ABADI', 'PRICE', 'KOWAL', 'NAIR', 'FITCH', 'REYES', 'HADDAD', 'SORENSEN', 'GALLO', 'MBEKI', 'LINDT']; let turn = Math.random() * 16 | 0
export const roll = { next: null } // next: who has asked to come
const sign = () => { const n = roll.next ?? NAMES[turn++ % NAMES.length]; roll.next = null; return n }
const dress = (e, cop) => { e.name = cop && war.mode !== 'guest' ? sign() : ''; e.cop = cop; e.quit = e.flee = false; e.coat = cop ? POLICE : RED; if (!e.bird) paint(e.jet ?? e.m, e.coat, e.ground ? TINT[1] : TINT[0]) }
export const TINT = [0xb0506a, 0xc8606c]
const plain = e => { if (e.era) uncast(e); e.raid = null; e.war = false; e.prey = e.ace = null; e.wing = false; e.turn = e.quick = 1; if (e.boss) { e.boss = false; e.size = 1; e.name = ''; e.full = e.ground ? 26 : 10; e.o.scale.setScalar(1) } e.by = null; e.who = 0 }
// era: an enemy in some other plane, for the missions: { slow: how fast it is next to a jet, skill, guns: no missiles }. It keeps the pace of that plane
const LOOSE = Array(6).fill(false), HANDS_OFF = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }
const swap = (e, jet, make) => { const on = e.o.visible; e.o.visible = false; e.jet = jet; e.o = jet.o; e.o.visible = on; e.make = make; e.o.position.copy(e.p) }
const uncast = e => { e.era = null; e.size = 1; e.full = 10; swap(e, ...e.first) }
export function cast(e, kind, era) {
  e.first ??= [e.jet, e.make]; swap(e, (e.casts ??= {})[kind] ??= jetModel(kind, true), ['jet', kind]); e.era = era; mend(e.jet); paint(e.jet, RED, TINT[0]); e.v.multiplyScalar(era.slow)
  e.pilot = { pos: e.p, vel: e.v, q: e.o.quaternion, barrel: 0, gear: 0, fan: 0, cut: 0, throttle: .6, speed: 100, spec: {}, wings: 1 }
}
export const patrol = e => { cast(e, 61, { slow: 1.7, skill: .55 }); e.turn = 1.5; paint(e.jet, POLICE, TINT[0]) } // what the police fly in space
const birds = [1, -1, 1].map(turn => { const jet = chopperModel(); return { make: ['bird', 0], jet, o: jet.o, bird: true, turn, full: 14, yaw: 0, p: V(), v: V(), d: V(), up: V(), out: V(), hp: 0, foe: true } })
const downed = e => { hooks.feat('kill'); if (e.cop && !e.ground && !e.bird) hooks.feat('cops'); if (e.ground) hooks.feat('tank'); if (e.boss) hooks.feat('boss') }
const down = e => { if (e.cop && (e.by || e.who)) hooks.crime?.(e.bird ? 25 : 40, e.p); e.who = e.by ? war.me : e.who ?? 0; if (e.by) { downed(e); hooks.last?.(e) } foes.splice(foes.indexOf(e), 1); if (hooks.fallen) hooks.fallen(e); else if (!e.name || !e.by) say('TARGET DOWN'); if (e.by) hold(.06) }
const remove = e => { plain(e); e.cut = 0; e.hp = 0; e.down = 0; e.o.visible = false; const i = foes.indexOf(e); if (i >= 0) foes.splice(i, 1) }

export function spawn(f, ahead = 1300, cop = false, from = pool) {
  const e = from.find(e => !e.o.visible); if (!e) return
  rel.set(0, 0, -1).applyQuaternion(f.q); const a = Math.atan2(rel.x, -rel.z) + (Math.random() - .5) * 1.4
  e.p.set(f.pos.x + Math.sin(a) * ahead, 0, f.pos.z - Math.cos(a) * ahead)
  e.p.y = Math.max(surface(e.p.x, e.p.z) + 260, f.pos.y + 60 + Math.random() * 80)
  e.d.subVectors(f.pos, e.p).setY(0).normalize(); e.up.copy(UP); e.v.copy(e.d).multiplyScalar(150)
  plain(e); Object.assign(e, ready(), { hp: 10, side: 1, z: 1, down: 0, away: 0, cool: 2, burst: 0, t: Math.random() * 9 }); e.o.visible = true; mend(e.jet); dress(e, cop); e.yaw = Math.atan2(e.d.x, -e.d.z); foes.push(e)
  return e
}
export const spawnBird = f => { const e = spawn(f, 900, true, birds); if (e) { e.hp = e.full; e.p.y = Math.max(surface(e.p.x, e.p.z) + 130, Math.min(e.p.y, f.pos.y + 60)); e.v.setLength(60) } return e }

// Enemy tanks drive with the same model as the player's, steered by the computer
const armour = [0, 1, 1, 0].map(kind => { const m = tankModel(kind); m.material.color.set(0xc8606c); return { make: ['tank', kind], m, o: m.o, t: new Tank(TANKS[kind]), p: V(), v: V(), hp: 0, foe: true, ground: true, full: kind ? 14 : 26 } })
// Now and then an enemy with a clear view locks on for a moment, then lets a homing missile go
function menace(e, dt, f, alive, dist, sees, dir) {
  if (e.prey || e.era?.guns) return // after somebody else than a player
  if (gale.k > .5 || !alive || !sees || dist < 200 || dist > (f.spec.stealth ? 450 : 1050)) { e.aims = 0; return }
  if ((e.next -= dt) > 0) return
  if (e.aims % .7 < dt) f.id ? send('l', e.slot, f.id) : lockedBy(e.p)
  if ((e.aims += dt) < 1.6) return
  e.aims = 0; e.next = (12 + Math.random() * 8) / pace(e); send('m', e.slot, f.id ?? war.me, ...dir); foeMissile(e.p, dir, f.id ? f.owner : 'me')
}
const pace = e => war.fierce * (e.boss ? 1.6 : e.ace?.pace ?? e.era?.skill ?? 1)
const ready = () => ({ next: 3 + Math.random() * 4, aims: 0 })
// Teamwork, breaking away and searching: from the second star, and from the wave where they turn fierce
const sharp = () => war.fierce > (war.rush ? 1 : .7)
const spread = (v, e) => { v.x += Math.cos(e.slot * 2.4) * 380; v.z += Math.sin(e.slot * 2.4) * 380 } // each to a patch of its own round where the player was last seen
const spot = V()
function hide(e, f) { // somewhere close with a hill between it and the player
  for (let i = 0; i < 8; i++) {
    const a = (i + e.slot) * Math.PI / 4; spot.set(e.p.x + Math.sin(a) * 260, 0, e.p.z + Math.cos(a) * 260); spot.y = surface(spot.x, spot.z) + 90
    if (spot.y < e.p.y + 40 && !open(spot, f.mount.pos)) { (e.cover ??= V()).copy(spot); return 2.5 }
  }
  return 0
}
export const fight = () => ({ ...ready(), cool: 3, burst: 0, gap: 0, back: 0, stall: 0, blind: 0, jam: 0, duck: 0, shook: 0, side: Math.random() < .5 ? 1 : -1, sees: false, t0: Math.random() * 20 | 0 })
all().forEach((e, slot) => Object.assign(e, { slot, to: V(), tq: new THREE.Quaternion(), tm: new THREE.Quaternion(), age: 0, sent: 0 }))
export const terrain = { ground, blocked: (x, y, z) => !!blockAt(x, y, z) }
export function spawnTank(f, near = f.tank ? 420 : 1000, cop = false) {
  const e = armour.find(e => !e.o.visible); if (!e) return
  rel.set(0, 0, -1).applyQuaternion(f.mount.q)
  for (let i = 0; i < 40; i++) { // somewhere ahead on dry, open, fairly flat ground
    const a = Math.atan2(rel.x, -rel.z) + (Math.random() - .5) * (1.6 + i * .1), d = near * (1 + Math.random() * .7), x = f.pos.x + Math.sin(a) * d, z = f.pos.z - Math.cos(a) * d, y = ground(x, z)
    if (y < 4 || y > 130 || [[14, 0], [-14, 0], [0, 14], [0, -14]].some(([a, b]) => Math.abs(ground(x + a, z + b) - y) > 5 || blockAt(x + a * .5, y + 4, z + b * .5))) continue
    if (i < 25 && !open(goal.set(x, y + 3, z), f.mount.pos)) continue // in plain sight if possible
    e.t.reset(goal.set(x, y, z), a + Math.PI); e.p.copy(e.t.mount.pos)
    plain(e); Object.assign(e, { hp: e.full, down: 0 }, fight()); e.o.visible = true; mend(e.m); dress(e, cop); foes.push(e)
    return e
  }
}
export function stepArmour(e, dt, f, alive) { // alive: whether there is anyone to shoot at. e.shot, e.shoot: how a tank on the player's side fires (cargo.js)
  const t = e.t
  if (e.hp <= 0) { // burnt-out hulk, left standing for a while
    if (!e.down) { blowUp(e); down(e); e.m.material.color.set(0x4a4252); t.aimPitch = -.14; explode(e.p.clone(), 24, false, war.mode !== 'solo') }
    e.down += dt; t.step({ drive: 0, steer: 0 }, terrain); e.m.pose(t); if (Math.random() < .5) trail(e.p, true); if (e.down > 12) remove(e); return
  }
  rel.subVectors(f.pos, e.p); const dist = rel.length(), flat = Math.hypot(rel.x, rel.z); if (flat > 2600 || e.quit && (!e.sees || flat > 700)) return remove(e)
  // Close in, then circle; back off and turn when something is in the way
  if (f === war.ghost && sharp()) spread(rel, e)
  let want = Math.atan2(rel.x, -rel.z); e.blind = e.sees ? 0 : e.blind + dt
  if (flat < (e.sees ? 330 : e.blind > 4 ? 30 : 90)) want += e.side * (flat < 200 ? 2.2 : 1.35) // no line of sight: come closer
  if (e.t0 % 10 === 0) { // look along a fan of headings and take the clear one nearest to where it wants to go
    e.way = 0
    for (const k of [0, .4, -.4, .8, -.8, 1.3, -1.3, 1.9, -1.9]) if (clearRoad(t, want + k * e.side)) { e.way = k * e.side; break }
  }
  want += e.way ?? 0
  const turn = wrap(want - t.yaw); let drive = Math.abs(turn) > 1.2 ? .25 : .8, steer = THREE.MathUtils.clamp(turn * 2, -1, 1)
  e.stall = t.stuck || t.speed < 2 && drive > .5 ? e.stall + dt : 0
  if (e.stall > .5) { e.back = 1.5; e.stall = 0; e.side = -e.side }
  if (e.back > 0) { e.back -= dt; drive = -1; steer = e.side }
  else if (e.sees && flat < 420 && e.cool < .6) drive *= .15 // hold the clear line until the shot is away
  e.jam = t.speed < 2 && Math.abs(drive) > .5 ? e.jam + dt : Math.max(0, e.jam - dt * 2); if (e.jam > 12 && flat > 200) return remove(e) // wedged somewhere out of the fight: let a new one come
  // Aim ahead of the target; needs a clear line before it fires
  const speed = f.tank ? 430 : 620; goal.copy(f.pos).addScaledVector(f.vel, dist / speed); if (f.tank) goal.y += 2
  rel.subVectors(goal, t.mount.pos); t.aimYaw = Math.atan2(rel.x, -rel.z); t.aimPitch = THREE.MathUtils.clamp(Math.atan2(rel.y, Math.hypot(rel.x, rel.z)), -.2, 1.2)
  t.step({ drive, steer }, terrain); dust(t); e.m.pose(t); showWear(e.m, e, e.hp / e.full, e.v); e.p.copy(t.mount.pos); e.v.copy(t.vel)
  if (++e.t0 % 20 === 0) e.sees = open(e.p, f.mount.pos)
  const on = Math.abs(wrap(t.aimYaw - t.tYaw)) < .05 && Math.abs(t.aimPitch - t.gPitch) < .05
  e.cool -= dt; menace(e, dt, f, alive, dist, e.sees && dist > 300, side.subVectors(f.pos, e.p).normalize().setY(Math.max(side.y, .3)).normalize())
  if (alive && on && e.sees && e.cool <= 0 && dist < 700) {
    if (f.tank) { e.cool = (3 + Math.random() * 1.4) / pace(e); e.m.fire(); (e.shot ?? foeShell)(e, goal.add(side.set(Math.random() - .5, Math.random() * .3, Math.random() - .5).multiplyScalar(dist * .045))) }
    else { e.cool = 2.8 / pace(e); e.burst = 6 }
  }
  if (e.burst > 0 && (e.gap -= dt) <= 0) { e.gap = .11; e.burst--; (e.shoot ?? foeShoot)({ p: e.p, d: side.set(0, 0, -1).applyQuaternion(t.mount.q) }) }
}
// A tank loses its turret, a jet the wing on the side that was hit
export function blowUp(e) { if (e.ground) { wreckage(e.m, e.v); e.m.turret.visible = false } else tear(e.jet, e.side ?? 1, 1.5, e.v) }
const clearRoad = (t, a) => { for (let d = 8; d <= 48; d += 8) for (const b of [-3, 3]) { const x = t.pos.x + Math.sin(a) * d + Math.cos(a) * b, z = t.pos.z - Math.cos(a) * d + Math.sin(a) * b, y = ground(x, z); if (y < 2 || blockAt(x, y + 3, z)) return false } return true }
export const open = (a, b) => { const n = Math.ceil(a.distanceTo(b) / 12); for (let i = 1; i < n; i++) { side.lerpVectors(a, b, i / n); side.y += 1.5; if (solid(side.x, side.y, side.z)) return false } return true }

// Everything a room needs to show the enemies, 16 numbers each. An enemy with no hull left is still burning.
export const pack = () => all().filter(e => e.o.visible).flatMap(e => [e.slot, e.hp > 0 ? Math.max(1, Math.round(e.hp)) + (e.side < 0 ? .25 : 0) : -(e.who ?? 0) - (e.side < 0 ? .25 : 0), // once it is down: who got it
    ...e.p, ...e.v, ...e.o.quaternion.toArray(), ...(e.ground ? e.t.mount.q : e.o.quaternion).toArray()].map(n => +n.toFixed(3)))
export function unpack(n) {
  const seen = new Set()
  for (let i = 0; i + 16 <= n.length; i += 16) {
    const e = all()[n[i]]; if (!e) continue; const [, left, x, y, z, vx, vy, vz, a, b, c, d, g, h, j, k] = n.slice(i, i + 16), fresh = !e.o.visible, hp = Math.max(0, Math.floor(left)); seen.add(e); e.side = left % 1 ? -1 : 1
    e.to.set(x, y, z); e.v.set(vx, vy, vz); e.tq.set(a, b, c, d).normalize(); e.tm.set(g, h, j, k).normalize(); e.age = 0
    if (fresh) { mend(e.jet ?? e.m); e.p.copy(e.to); e.o.quaternion.copy(e.tq); if (e.ground) { e.t.reset(goal.copy(e.to), 0); e.t.q.copy(e.tq); e.t.mount.q.copy(e.tm) } dress(e, !war.rush); e.o.visible = true; e.down = 0; if (hp > 0) { foes.push(e); if (war.rush) { say(e.ground ? 'ENEMY TANK' : 'ENEMY JET'); sfx.alarm() } } }
    if (hp <= 0 && foes.includes(e)) { foes.splice(foes.indexOf(e), 1); if (Math.trunc(-left) !== war.me) e.by = null; else { e.by ??= 'CHAIN'; downed(e) } if (hooks.fallen) hooks.fallen(e); else say('TARGET DOWN'); blowUp(e); e.m?.material.color.set(0x4a4252) }
    e.hp = e.sent = hp
  }
  for (const e of all()) if (e.o.visible && !seen.has(e)) remove(e)
}
const back = new THREE.Vector3()
function follow(e, dt) { // a copy of an enemy that another player's game is flying
  if (e.hp < e.sent) { tell('d', e.slot, e.sent - e.hp, e.side ?? 1); e.hp = e.sent }
  e.age += dt; if (e.age < .4) e.p.addScaledVector(e.v, dt)
  e.p.lerp(back.copy(e.to).addScaledVector(e.v, Math.min(e.age, .4)), .14); if (e.sent <= 0) { if (Math.random() < .5) trail(e.p, true) } else showWear(e.jet ?? e.m, e, e.hp / e.full, e.v)
  if (!e.ground) { if (e.bird) e.jet.spin((e.t = (e.t ?? 0) + dt) * 23); e.o.position.copy(e.p); e.o.quaternion.slerp(e.tq, .2); return }
  const t = e.t; t.q.slerp(e.tq, .2); t.mount.q.slerp(e.tm, .2); t.mount.pos.copy(e.p); t.pos.copy(back.set(0, -t.spec.high, 0).applyQuaternion(t.q).add(e.p))
  t.v = t.speed = e.v.length(); t.left += t.v * dt; t.right += t.v * dt; if (e.sent > 0) dust(t); e.m.pose(t)
}
function adopt(e) { // the player who ran the enemies has gone: carry on from the copy
  if (!e.o.visible) return
  if (e.sent <= 0) e.down = .01
  if (!e.ground) { e.d.copy(e.v).normalize(); if (!e.d.lengthSq()) e.d.set(0, 0, -1); e.up.set(0, 1, 0).applyQuaternion(e.o.quaternion); back.set(0, 0, -1).applyQuaternion(e.o.quaternion); Object.assign(e, ready(), { yaw: Math.atan2(back.x, -back.z), away: 0, cool: 2, burst: 0, t: 0 }); return }
  const t = e.t, nose = back.set(0, 0, -1).applyQuaternion(t.q); t.yaw = Math.atan2(nose.x, -nose.z); nose.set(0, 0, -1).applyQuaternion(t.mount.q); t.tYaw = t.aimYaw = Math.atan2(nose.x, -nose.z); t.gPitch = t.aimPitch = Math.asin(nose.y)
  Object.assign(e, fight(), { cool: 2 })
}
export const wound = (slot, n, side = 1, who = 0) => { const e = all()[slot]; if (e && e.hp > 0 && e.o.visible) { e.hp -= n; e.side = side; e.by = null; e.who = who } } // hit by another player
export const craft = () => all().filter(e => e.o.visible)
export const enemy = slot => all()[slot]
const choose = (p, T) => T.reduce((a, b) => a.alive !== b.alive ? a.alive ? a : b : a.f.pos.distanceToSquared(p) <= b.f.pos.distanceToSquared(p) ? a : b) // the nearest player still in the fight

const prey = (e, T) => e.prey ? { f: e.prey, alive: true } : e.cop && war.ghost ? { f: war.ghost, alive: true } : choose(e.p, T)
export function stepFoes(dt, T) { // T: the players, this one first
  if (war.mode === 'guest') { for (const e of all()) if (e.o.visible) follow(e, dt); return }
  for (const e of armour) if (e.o.visible) { const { f, alive } = prey(e, T); stepArmour(e, dt, f, alive && !(e.cop && war.ghost) && !e.quit) }
  for (const e of [...pool, ...birds]) {
    if (!e.o.visible) continue
    const { f, alive } = prey(e, T), dark = e.cut > 0, hunt = alive && !dark && !(e.cop && war.ghost) && !e.quit; e.t += dt; if (e.bird && e.hp > 0) e.jet.spin(e.t * 23); if (dark) e.burst = 0 // struck by lightning: no engine and nothing to shoot with
    if (e.hp <= 0) { // shot down: burn, spin and hit the ground
      if (!e.down) { hooks.bailed?.(e); e.down = .01; e.pop = Math.random() < .5 ? .5 + Math.random() : 99; blowUp(e); down(e); explode(e.p.clone(), 26, false, war.mode !== 'solo') }
      e.down += dt; if (e.down > e.pop) { e.pop = 99; scraps(e.p, e.v); tear(e.jet, -(e.side ?? 1), 1.5, e.v); explode(e.p.clone(), 22, false, war.mode !== 'solo') } /* what is left of the fuel */ if (e.p.y < HIGH) e.v.y -= 34 * dt; e.p.addScaledVector(e.v, dt); e.o.rotateZ(-7 * (e.side ?? 1) * dt); e.o.rotateX(-.5 * dt); e.o.position.copy(e.p); trail(e.p, true)
      if (e.p.y < surface(e.p.x, e.p.z) || solid(e.p.x, e.p.y, e.p.z) || e.down > (e.p.y > HIGH ? 3 : 9)) { explode(e.p.clone(), 38, true, war.mode !== 'solo'); remove(e) }
      continue
    }
    if (e.wing) continue // the rival, still only flying alongside: rival.js moves it
    e.base = e.cop && e.p.y > HIGH ? e.v : null; showWear(e.jet, e, e.hp / e.full, e.v); if (e.era) e.jet.pose(e.pilot, HANDS_OFF, LOOSE, e.t, 0, 0)
    if (e.raid) continue // on its way to something: eras.js flies it
    rel.subVectors(f.pos, e.p); const dist = rel.length()
    if (dist > (e.p.y > HIGH ? 7000 : 3400) && !e.raid) { remove(e); continue }
    if (e.bird) { // it can hang back and still see everything, so it shoots less often
      const off = flyChopper(e, dt, f); e.cool -= dt; e.d.copy(rel).addScaledVector(f.vel, dist / 620).normalize()
      if (war.fierce > .9) menace(e, dt, f, hunt, dist, e.eye && off < .4, e.d)
      if (hunt && e.eye && off < .3 && dist < 520 && e.cool <= 0) { e.burst = 5; e.cool = 3.4 / pace(e) }
      if (e.burst > 0 && (e.gap = (e.gap ?? 0) - dt) <= 0) { e.gap = .13; e.burst--; const wild = () => (Math.random() - .5) * .07 / war.fierce; e.d.x += wild(); e.d.y += wild(); e.d.z += wild(); foeShoot(e) }
      continue
    }
    if (e.away > 0) { e.away -= dt; goal.copy(e.out) }
    else {
      goal.copy(rel).addScaledVector(f.vel, e.base && dist > 700 ? 0 : dist / 620); if (e.base && dist < 700) goal.addScaledVector(e.v, -dist / 620)
      if (dist < (e.base ? 110 : 150 * Math.max(.5, e.era?.slow ?? 1)) || !alive) { e.away = (e.base ? .8 : 2) + Math.random() * 1.5; e.out.set(Math.random() - .5, .25 + Math.random() * .3, Math.random() - .5).addScaledVector(e.d, .3).addScaledVector(f.vel, .004) }
    }
    const wits = !e.era && !e.ace && !e.base && !e.raid && sharp()
    if (wits && !(e.away > 0)) {
      if (f === war.ghost) spread(goal, e)
      else if (hunt && dist > 350 && pool.some(o => o.slot < e.slot && o.o.visible && o.hp > 0 && !o.quit)) goal.addScaledVector(f.vel, 1.5).addScaledVector(side.set(-f.vel.z, 0, f.vel.x).normalize(), e.side * 320) // one chases, the rest cut in from the side
    }
    goal.normalize(); if (dark) goal.y = Math.min(goal.y, -.12)
    if ((e.shook = (e.shook || 0) - dt) <= 0 && wits && hunt && f !== war.ghost && dist < 600) { // the player is on its tail with the guns lined up: get out
      side.set(0, 0, -1).applyQuaternion(f.mount.q); const behind = side.dot(e.d) > .3, lined = side.angleTo(spot.copy(rel).negate()) < .1
      if (behind && lined) { e.shook = 6; e.chased = 1.4; e.duck = hide(e, f) }
    }
    if (e.chased > 0) { e.chased -= dt; side.crossVectors(e.d, UP).normalize(); goal.copy(e.d).addScaledVector(side, Math.sin(e.t * 1.7) * 1.5).normalize() } // weave when a missile is on it
    if (e.duck > 0) { e.duck = e.p.distanceTo(e.cover) < 60 ? 0 : e.duck - dt; goal.subVectors(e.cover, e.p).normalize(); e.burst = 0 } // behind the hill first
    const up = e.p.y > HIGH ? e.p.y : undefined, look1 = Math.max(surface(e.p.x + e.d.x * 260, e.p.z + e.d.z * 260, up), surface(e.p.x + e.d.x * 90, e.p.z + e.d.z * 90, up))
    if (e.p.y < look1 + 80 || solid(e.p.x + e.d.x * 150, e.p.y + e.d.y * 150 - 12, e.p.z + e.d.z * 150)) { goal.y = Math.max(goal.y, 0) + 1.1; goal.normalize() }
    const angle = e.d.angleTo(goal), keen = e.ace || e.era ? !(e.away > 0) : !e.away // shortcut: away ends just below 0, so ordinary jets hold their guns after their first pass. The police are tuned around that, so only the ace and the missions get it right
    side.copy(goal).addScaledVector(e.d, -goal.dot(e.d)) // direction of the turn, which is where the canopy points
    if (angle > .001) e.d.lerp(goal, Math.min(1, .95 * e.turn * dt / angle)).normalize()
    e.up.lerp(rel.copy(UP).multiplyScalar(.5).addScaledVector(side, 1.6), 3 * dt).normalize()
    e.v.copy(e.d).multiplyScalar(e.base ? dark ? e.v.length() : angle > 1 ? 260 : Math.min(4500, Math.max(180, f.vel.length() + (keen ? THREE.MathUtils.clamp((dist - 180) * .7, -200, 1500) : 80))) : e.era && !dark ? (keen ? THREE.MathUtils.clamp(f.vel.length() * (dist > 260 ? 1.25 : .95), 110 * e.era.slow, 310 * e.era.slow) : 170 * e.era.slow) : dark ? Math.max(90, e.v.length() - 25 * dt) : e.ace && keen ? Math.min(330, Math.max(150, f.vel.length() * (dist > 260 ? 1.25 : .95)) * e.quick) : keen && dist > 500 ? 290 : 150 * e.quick); e.p.addScaledVector(e.v, dt)
    e.o.position.copy(e.p); e.o.quaternion.slerp(q.setFromRotationMatrix(look.lookAt(O, e.d, e.up)), .2)
    if (solid(e.p.x, e.p.y, e.p.z)) { e.hp = 0; continue }
    e.cool -= dt; menace(e, dt, f, hunt, dist, angle < .35, e.d)
    if (hunt && keen && !(e.duck > 0) && dist < 620 && angle < .09 && e.cool <= 0) { e.burst = e.boss ? 14 : e.ace?.burst ?? 7; e.cool = 2.6 / pace(e) }
    if (e.burst > 0 && (e.gap = (e.gap ?? 0) - dt) <= 0) { e.gap = .1; e.burst--; foeShoot(e) }
  }
}

// Seeker: enemies first, otherwise the building nearest the nose. Holding it in view for a moment locks it.
export const seeker = { target: null, lock: 0, beep: 0 }
const LOCK = .75
const alive = g => g.foe ? g.hp > 0 : g.b.alive > g.full * .5
const cone = (g, f, nose) => { rel.subVectors(g.p, f.pos); const d = rel.length(); return d > 1700 || d < 60 ? 9 : rel.angleTo(nose) }
const clear = (from, to, b) => { // nothing standing between the jet and the target
  const n = Math.ceil(from.distanceTo(to) / 14)
  for (let i = 3; i < n; i++) {
    side.lerpVectors(from, to, i / n)
    if (side.x > b.x - 8 && side.x < b.x1 + 8 && side.z > b.z - 8 && side.z < b.z1 + 8) return true
    if (solid(side.x, side.y, side.z)) return false
  }
  return true
}
export function stepSeeker(dt, f, nose, on, tick) {
  const s = seeker
  if (!on) { s.target = null; s.lock = 0; return }
  if (s.target && (!alive(s.target) || cone(s.target, f, nose) > (s.target.foe ? .62 : .42))) { s.target = null; s.lock = 0 }
  if (tick % 8 === 0 && !(s.target?.foe)) {
    let best = null, score = .5
    for (const e of foes) { if (e.friend) continue; const a = cone(e, f, nose); if (a < score) { score = a; best = e } }
    if (!best && !s.target) {
      score = .24; let hit = null
      for (const c of chunks.values()) for (const b of c.buildings) {
        const full = b.nx * b.nz * b.ny; if (b.alive < full * .5) continue
        goal.set((b.x + b.x1) / 2, b.y + b.ny * BH * .7, (b.z + b.z1) / 2); const a = cone({ p: goal }, f, nose) + goal.distanceTo(f.pos) / 9000
        if (a < score && clear(f.pos, goal, b)) { score = a; hit = { c, b, full, p: goal.clone() } }
      }
      if (hit) best = { ...hit, v: O }
    }
    if (best && best !== s.target) { s.target = best; s.lock = 0; s.beep = 0 }
  }
  if (!s.target) return
  const was = s.lock; s.lock = Math.min(1, s.lock + dt / LOCK)
  s.beep -= dt
  if (s.lock === 1 && was < 1) { sfx.beep(1250, .22, .12); s.beep = .45 }
  else if (s.beep <= 0) { s.beep = s.lock < 1 ? .13 : .45; sfx.beep(s.lock < 1 ? 780 : 1250, .05, s.lock < 1 ? .09 : .04) }
}
