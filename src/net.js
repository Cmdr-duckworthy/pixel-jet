// Online rooms: about 12 times a second each player sends where they are and what they did, and the room passes it on.
// Whoever fires decides what their shot hit; whoever is hit takes the damage.
import { markCode, wearMarks } from './marks.js'
import * as THREE from 'three'
import * as fx from './fx.js'
import { station } from './station.js' // it moves, and so does whoever is on it
import { jetModel } from './jet.js'
import { JETS, burn } from './flight.js'
import { tankModel, TANKS } from './armor.js'
import { lockedBy } from './threat.js'
import { emote, rock } from './emotes.js'
import { war, setMode, pack, unpack, wound, enemy } from './foes.js'
import { paint } from './jet.js'
import { stepGunner } from './gunner.js'
import { PAINTS, TRAILS, worn } from './looks.js'
import { packHeat, unpackHeat, reported } from './heat.js'
import { packRush, unpackRush, friendScored } from './rush.js'
import { wreckage } from './wear.js'
import { pilotModel, abandon } from './eject.js'
import { blast, redo, resetWorld, turnSeason, journal } from './world.js'
import { seasonCode } from './season.js'
import { saved } from './touch.js'

const SERVER = import.meta.env.VITE_ROOMS, FULL = 1000, HIT = 4 // hull points a gun round costs
const PAINT = [0x9fb8e8, 0xe8b070, 0x8fd0a0, 0xe08a9a, 0xc0a0e0, 0xe8dc80, 0x80d0d8, 0xe0a0c8]
export const net = { available: !!SERVER, on: false, code: '', id: 0, enemies: false, pvp: true, endless: false, again: () => {}, game: () => {}, fell: () => {}, hostile: () => net.pvp, marked: () => false, players: new Map(), changed: () => {}, others: () => net.on ? [...net.players.values()].filter(p => p.shown).map(p => p.f) : [], drop: () => ws?.close() }
let host = false, hostAge = 0, sent = 0 // one player's game runs the enemies for the room
let ws = null, out = [], ticks = 0, hitBy = 0, hitAge = 99, my = ''
const LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789' // nothing that looks like something else
const newCode = () => Array.from(crypto.getRandomValues(new Uint8Array(5)), b => LETTERS[b % LETTERS.length]).join('')
const WHY = { 4004: 'No room has that code. Check it with your friend.', 4008: 'That room is full.' }

function open(code, make, rules) { // settles once the room answers
  return new Promise((done, fail) => {
    const s = new WebSocket(`${SERVER}/${code}?name=${encodeURIComponent(my)}${make ? '&make&rules=' + rules : ''}`); let joined = false
    const slow = setTimeout(() => { fail({}); s.close() }, 9000)
    s.onmessage = e => {
      const m = JSON.parse(e.data)
      if (m.no) { clearTimeout(slow); fail({ code: m.no }); s.close(); return }
      if (m.you) { clearTimeout(slow); joined = true; ws = s; welcome(m, code); done() } else if (ws === s) heard(m)
    }
    s.onclose = e => { clearTimeout(slow); if (!joined) fail(e); else if (ws === s) retry(code) }
  })
}
export async function join(name, code, want = {}) { // no code: make a room
  my = name; leave()
  for (let i = 0; i < 4; i++) {
    try { return await open(code || newCode(), !code, (want.waves ? 5 : (want.police ? 1 : 0) + (want.pvp === false ? 0 : 2)) + seasonCode(saved.season) * 8) } catch (e) { if (e.code !== 4009) throw Error(WHY[e.code] ?? 'Could not reach the room server. Try again in a moment.') }
  }
  throw Error('Could not make a room. Try again.')
}
async function retry(code) {
  ws = null; clear(); fx.say('RECONNECTING')
  for (let i = 1; i < 6; i++) {
    await new Promise(r => setTimeout(r, i * 1200)); if (!net.on || ws) return
    try { await open(code); return } catch (e) { if (e.code === 4004) break }
  }
  if (!net.on || ws) return
  leave(true); fx.say('ROOM CONNECTION LOST')
}
export function leave(keep) { if (net.on && !keep) resetWorld(); const s = ws; ws = null; s?.close(); clear(); Object.assign(net, { on: false, code: '', id: 0, endless: false }); setMode('solo'); fx.share.to = null; turnSeason(seasonCode(saved.season)); net.changed() }
addEventListener('pagehide', () => ws?.close())

function welcome(m, code) {
  clear(); const rules = m.rules ?? 2; Object.assign(net, { on: true, code, id: m.you, enemies: !!(rules & 1), pvp: !!(rules & 2), endless: !!(rules & 4) }); turnSeason(rules >> 3 & 7); war.me = m.you; host = false; hostAge = m.players.length ? 0 : 99; setMode(net.enemies ? 'guest' : 'off'); fx.share.to = e => out.push(e.map(n => typeof n === 'number' ? +n.toFixed(3) : n))
  resetWorld(); journal.off = true; for (const e of m.log) damage(e); journal.off = false
  m.players.forEach(add); net.changed()
}
function clear() { for (const p of net.players.values()) hide(p, true); net.players.clear(); out = []; hitAge = 99 }
function add({ id, name }) {
  const p = { id, name, net: true, foe: true, hp: FULL, p: new THREE.Vector3(), v: new THREE.Vector3(), age: 99, rides: [], heat: 0, to: new THREE.Vector3(), tq: new THREE.Quaternion(), tm: new THREE.Quaternion(),
    f: { id, pos: new THREE.Vector3(), q: new THREE.Quaternion(), vel: null, mount: { pos: new THREE.Vector3(), q: new THREE.Quaternion() }, barrel: 0, g: 1, aoa: 0, throttle: 0, gear: 0, left: 0, right: 0 }, input: { roll: 0, pitch: 0, yaw: 0 } }
  p.f.owner = p; net.players.set(id, p)
}
function hide(p, gone) {
  p.shown = false; if (p.pilot) { p.pilot.o.visible = false; if (gone) p.pilot.o.removeFromParent() } for (const m of p.rides) if (m) { m.o.visible = false; if (gone) m.o.removeFromParent() }
  if (gone) fx.dropTrail(p)
  const i = fx.foes.indexOf(p); if (i >= 0) fx.foes.splice(i, 1)
}
const nameOf = id => id === net.id ? 'YOU' : net.players.get(id)?.name ?? 'SOMEONE'
const damage = (e, onFall = () => {}) => { if (e[0] === 'x') blast({ x: e[1], y: e[2], z: e[3] }, Math.min(e[4], 1100), onFall); else redo(e, onFall) }

function heard(m) {
  if (m.join) { add({ id: m.join, name: m.name }); fx.say(m.name + ' JOINED'); return net.changed() }
  if (m.left) { const p = net.players.get(m.left); if (p) { hide(p, true); net.players.delete(m.left); fx.say(p.name + ' LEFT') } return net.changed() }
  const p = net.players.get(m.i); if (!p) return
  if (m.s?.length >= 23) state(p, m.s)
  for (const e of m.e ?? []) event(p, e)
  if (m.n && net.enemies && !(host && p.id > net.id && performance.now() - sent < 1000)) { host = false; hostAge = 0; setMode('guest'); unpack(m.n); if (m.r?.length === 11) unpackRush(m.r); else if (m.r?.length === 7) unpackHeat(m.r) } // two at once: the lower number keeps it
}
function state(p, s) {
  const [ride, alive, x, y, z, a, b, c, d, vx, vy, vz, throttle, gear, firing, roll, pitch, e, g, h, k, left, right, hull = 100, look = 0, docked] = s, f = p.f; p.look = look
  const back = p.age > 1 || !p.alive // seen again after a gap
  Object.assign(p, { ride: JETS[ride] || TANKS[ride - 2] ? ride : 0, alive: !!alive, friend: !net.hostile(p.id) || alive > 1, hot: net.marked(p.id), firing: !!(firing & 1), crew: !!(firing & 2), marks: Math.min(728, firing >> 2), hull: Math.abs(hull) / 100, side: Math.sign(hull) || 1, ground: !!TANKS[ride - 2], age: 0 }); p.to.set(x, y, z); p.v.set(vx, vy, vz); if (docked) { p.to.add(station.p); p.v.add(station.v) } f.vel = p.v; p.tq.set(a, b, c, d).normalize(); p.tm.set(e, g, h, k).normalize()
  if (alive === 3 && f.down !== 3 && p.shown && p.rides[p.ride]) abandon(p.rides[p.ride], p.v)
  Object.assign(f, { down: alive > 1 ? alive : 0, throttle, gear, left, right, fan: p.ground ? 0 : left, tank: p.ground, spec: TANKS[p.ride - 2] ?? JETS[p.ride] }); p.input.roll = roll; p.input.pitch = pitch
  if (back || p.f.pos.distanceToSquared(p.to) > 22500) { f.pos.copy(p.to); f.q.copy(p.tq); f.mount.q.copy(p.tm) }
}
const at = new THREE.Vector3(), way = new THREE.Quaternion()
function event(p, e) {
  if (e[0] === 'x') { at.set(e[1], e[2], e[3]); fx.explode(at.clone(), Math.min(e[4], 1100), !!e[5], 'net') }
  else if ('btuv'.includes(e[0])) damage(e, fx.ghostFall)
  else if (e[0] === 'f') {
    const lock = e[12] === net.id ? 'me' : e[12] > 9 ? enemy(e[12] - 10) : net.players.get(e[12]);
    fx.ghostFire({ pos: at.set(e[2], e[3], e[4]), q: way.set(e[5], e[6], e[7], e[8]).normalize(), vel: p.v, spec: p.f.spec ?? {}, tank: p.ground, live: p.f }, e[1], new THREE.Vector3(e[9], e[10], e[11]), lock)
  } else if (e[0] === 'd') { if (host) wound(e[1], e[2], e[3], p.id) }
  else if (e[0] === 'p') friendScored(p.name, e)
  else if (e[0] === 'w') { if (net.endless) net.again(e[1]) }
  else if (e[0] === 'q') { if (host) reported(Math.max(0, Math.min(500, e[1])), at.set(e[2], e[3], e[4])) }
  else if (e[0] === 'g') fx.foeShoot({ p: at.set(e[1], e[2], e[3]), d: new THREE.Vector3(e[4], e[5], e[6]) }, 'ai')
  else if (e[0] === 'c') { const t = enemy(e[1]); if (t?.ground) { t.m.fire(); fx.foeShell(t, new THREE.Vector3(e[2], e[3], e[4]), 'ai') } }
  else if (e[0] === 'h') { if (e[1] === net.id && net.hostile(p.id) && !net.safe()) { fx.hurt(Math.max(0, Math.min(100, e[2])), me, p.f.pos); hitBy = p.id; hitAge = 0 } }
  else if (e[0] === 'l') { if (e[2] === net.id) lockedBy(e[1] < 0 ? p.f.pos : enemy(e[1])?.p ?? p.f.pos) }
  else if (e[0] === 'm') { const t = enemy(e[1]), lock = e[2] === net.id ? 'me' : net.players.get(e[2]); if (t && lock) fx.foeMissile(t.p, new THREE.Vector3(e[3], e[4], e[5]).normalize(), lock) }
  else if (e[0] === 'e') { emote(p.f, e[1]); if (e[1] === 2) fx.say(p.name + (p.ground ? ' SALUTES' : ' WAVES')) }
  else if (e[0] === 's') { if (p.f.vel) fx.decoy(p.f, p) }
  else if (e[0] === 'j') net.game(p, e)
  else if (e[0] === 'k') { fx.say(e[1] ? `${nameOf(e[1])} GOT ${p.name}` : p.name + ' WENT DOWN'); net.fell(p.id, e[1]) }
}
export function died() { if (!net.on) return; const by = hitAge < 8 ? hitBy : 0; out.push(['k', by]); if (by) fx.say(nameOf(by) + ' GOT YOU'); hitAge = 99; net.fell(net.id, by) }
export const fired = (f, aim, lock) => { if (net.on) fx.tell('f', fx.AMMO[fx.sel].id, ...f.mount.pos, ...f.mount.q.toArray(), ...aim, lock?.id ?? (lock?.slot >= 0 ? lock.slot + 10 : 0)) }

const was = new THREE.Vector3(), nose = new THREE.Vector3(), no = [false, false, false, false, false, false]
let me = null
export function stepNet(dt, t, f, ride, input, alive, firing) {
  me = f
  if (!net.on) return
  hitAge += dt
  for (const p of net.players.values()) {
    p.age += dt
    if (!p.alive || p.age > 3) { if (p.shown) { const m = p.rides[p.ride]; if (m && !p.alive && p.last !== 3) wreckage(m, p.v); hide(p) } continue }
    if (!p.shown) { p.shown = true; p.hp = FULL; fx.foes.push(p) }
    if (p.hp < FULL) { if (net.hostile(p.id)) out.push(['h', p.id, Math.round((FULL - p.hp) * HIT)]); p.hp = FULL }
    // Carry on along the last known course and ease towards where they should be by now
    const g = p.f, k = Math.min(p.age, .4); g.pos.addScaledVector(p.v, p.age < .4 ? dt : 0); g.pos.lerp(at.copy(p.to).addScaledVector(p.v, k), .14); was.set(0, 0, -1).applyQuaternion(g.q); g.q.slerp(p.tq, .2);
    g.g += (nose.set(0, 0, -1).applyQuaternion(g.q).angleTo(was) / dt * p.v.length() / 20 - g.g) * .12 // how hard they turn, judged by the nose: their trail shows only then
    g.mount.q.slerp(p.tm, .2)
    if (p.ground) g.mount.pos.set(0, g.spec.high, 0).applyQuaternion(g.q).add(g.pos); else { g.mount.pos.copy(g.pos); g.mount.q.copy(g.q) }
    p.p.copy(g.mount.pos)
    p.last = g.down; if (g.down === 3) { for (const o of p.rides) if (o) o.o.visible = false; (p.pilot ??= pilotModel()).pose(g.pos, p.v, t, dt); continue }
    if (p.pilot) p.pilot.o.visible = false
    const m = p.rides[p.ride] ??= p.ground ? tankModel(p.ride - 2) : jetModel(p.ride, PAINT[p.id - 1])
    if (!p.ground) wearMarks(m, p.marks)
    if (m.look !== p.look) { m.look = p.look; p.coat = PAINTS[p.look & 31] ?? PAINTS[0]; p.plain = PAINT[p.id - 1]; paint(m, PAINTS[p.look & 31] ?? PAINTS[0], PAINT[p.id - 1]) }
    p.make = p.ground ? ['tank', p.ride - 2] : ['jet', p.ride]
    const trail = TRAILS[p.look >> 5] ?? TRAILS[0]; if (p.ground) fx.dust(Object.assign(g, { speed: p.v.length() * .6, v: 1 }), trail); fx.stepTrail(p, trail, g, !p.ground)
    p.rides.forEach(o => { if (o) o.o.visible = o === m }); m.pose(g, p.input, no, t, 0, 0); rock(g, m.o); g.smoke = trail.name === 'Vapour' ? [PAINT[p.id - 1]] : trail.c; if (g.down) fx.trail(g.pos, true); fx.showWear(m, p, p.hull, p.v)
    if (m.crew) stepGunner(dt, t, m.crew, g, p.crew ? [...fx.foes.filter(e => e !== p && !e.friend && e.hp > 0), ...net.hostile(p.id) && alive ? [{ p: f.pos, v: f.vel, hp: 1 }] : []] : [], true) // shortcut: this game guesses who a friend's gunner is after; send it if that ever looks wrong
    if (p.firing) for (p.heat += dt; p.heat > 0; p.heat -= .08) fx.showShot(g.mount, p.v, false, g.spec?.gatling); else p.heat = 0
  }
  hostAge += dt // take the enemies over once nobody has sent any for a while
  if (net.enemies && !host && hostAge > 3 && ![...net.players.values()].some(p => p.id < net.id && p.age < 3)) { host = true; setMode('host') }
  if (++ticks % 5 || ws?.readyState !== 1) return
  const r = (v, n = 3) => +v.toFixed(n), m = f.mount, docked = f.drift === 1 // by the station places are measured from it, so that a clock a second off doesn't leave a friend parked beside the strip
  sent = performance.now(); ws.send(JSON.stringify({ n: host ? pack() : undefined, r: host ? packRush() ?? packHeat() : undefined, s: [ride, alive, ...f.pos.toArray().map((v, i) => r(v - docked * station.p.getComponent(i), 2)), ...f.q.toArray().map(v => r(v, 4)), ...f.vel.toArray().map((v, i) => r(v + station.v.getComponent(i) * (docked ? 0 : f.drift ?? 0), 2)), r(burn(f)), r(f.gear ?? 0), +firing + markCode() * 4, r(input.roll), r(input.pitch), ...m.q.toArray().map(v => r(v, 4)), r(f.left ?? f.wings ?? f.fan), r(f.right ?? 0), Math.max(1, Math.round(fx.player.hp)) * fx.player.side, worn()[0] + worn()[1] * 32, +docked], e: out.splice(0, 60) }))
}
