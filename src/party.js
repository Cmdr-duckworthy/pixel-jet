// Games in a room, started from the pause menu by anyone: tag, a race, one outlaw against everyone else, or a sea battle: one battleship against jets.
// Every player's game runs its own copy and keeps its own score. The player with the lowest number repeats the state now and then, so copies stay in step and someone who joins late gets it too.
import { Vector3 } from 'three'
import { W, H } from './render.js'
import { net } from './net.js'
import { hooks, say, tell, buzz, jolt, player } from './fx.js'
import { surface, ground } from './world.js'
import { height, CARRIER } from './height.js'
import { fleet } from './fleet.js'
import { COURSES } from './racemap.js'
import { race, grid, stopRace, time, plate } from './races.js'
import { text, px, safe, scale } from './hud.js'
import './heat.js' // sets hooks.crime, which is wrapped below
import * as sfx from './audio.js'

const KINDS = ['TAG', 'RACE', 'OUTLAW', 'SEA BATTLE'], LIMIT = [180, 300, 180, 240], READY = 6, REACH = 45, AREA = 2600 // The last course is too long for a game. READY: seconds before it starts. REACH: how close counts as a touch. AREA: how far from the middle tag is played
// kind: -1 none, or a place in KINDS. t: seconds since the start. who: the one who is it, the outlaw or the captain. hunt: one against the rest. ship: this player is the captain. at: the middle, or for a race course
export const party = { kind: -1, t: 0, who: 0, seq: 0, at: new Vector3(), course: 0, score: new Map(), end: null, get on() { return party.kind >= 0 }, get outlaw() { return party.kind === 2 }, get hunt() { return party.kind > 1 }, get ship() { return party.kind === 3 && party.who === net.id }, place: () => {}, changed: () => {} }
net.party = party
let over = 0, touched = 0, beat = 0, told = 0, finished = 0 // over: the last game that ended, so a late message can't bring it back. touched: seconds since the last tag
const v = new Vector3(), here = id => id === net.id || !!net.players.get(id), ids = () => [net.id, ...net.players.keys()].filter(id => id === net.id || net.players.get(id).age < 3).sort((a, b) => a - b), nameOf = id => id === net.id ? 'YOU' : net.players.get(id)?.name ?? 'SOMEONE'
const send = (...a) => tell('j', ...a), state = () => send(1, party.seq, party.kind, party.who, party.t, party.at.x, party.at.z, party.course)

export function startGame(kind, f) {
  if (!net.on || net.endless || party.on) return; const all = ids(); if (all.length < 2) return
  const m = kind === 3 ? sea(f.pos) : f.pos; begin([1 + Math.floor(Math.random() * 1e6), kind, all[Math.floor(Math.random() * all.length)], -READY, m.x, m.z, Math.floor(Math.random() * (COURSES.length - 1))]); state()
}
// Open water nearby, deep for a long way round and with no warships about
function sea(p) {
  const deep = (x, z) => { for (const r of [0, 260, 520, 780]) for (let a = 0; a < 6.2; a += r ? .52 : 7) if (height(x + Math.cos(a) * r, z + Math.sin(a) * r) > -6) return false; return Math.hypot(x - CARRIER.x, z - CARRIER.z) > 1000 && fleet.every(s => Math.hypot(x - s.x, z - s.z) > 1500) }
  for (let r = 0; r < 9000; r += 400) for (let a = 0, n = Math.max(1, Math.round(r / 90)); a < n; a++) { const x = p.x + Math.cos(a / n * 6.2832) * r, z = p.z + Math.sin(a / n * 6.2832) * r; if (deep(x, z)) return { x, z } }
  return { x: 7000, z: -1500 }
}
export function stopGame() { if (!party.on) return; send(4, party.seq); done(null) }
function begin([seq, kind, who, t, x, z, course]) {
  if (party.on) done(null); Object.assign(party, { kind, seq, who, t, course, end: null }); party.at.set(x, 0, z); party.score.clear(); if (!kind && t > 5) party.score.set(net.id, -t / ids().length) // late: as if they had done their share
  touched = beat = told = finished = 0
  if (kind === 1) { race.party = true; race.on = course; race.i = 0; race.t = t; race.last = race.gap = null }
  party.place(); say(kind === 1 ? COURSES[course].name.toUpperCase() + ' RACE' : who === net.id ? ['YOU ARE IT', , 'YOU ARE THE OUTLAW', 'YOU HAVE THE BATTLESHIP'][kind] : `${nameOf(who)} ${['IS IT', , 'IS THE OUTLAW', 'HAS THE BATTLESHIP'][kind]}`); sfx.alarm(); party.changed()
}
function done(end) { // end: what to say, or null when it was called off
  if (!party.on) return; over = party.seq
  if (end) { party.end = { age: 0, say: end, rows: party.hunt ? [] : ranks().map(([id, n]) => [nameOf(id), party.kind ? n > 1000 ? time(1e4 - n) : 'DNF' : time(-n)]) }; say(end); sfx.fanfare() } else say('GAME OVER')
  party.kind = -1; player.guard = 1; if (race.party) { race.party = false; stopRace() } party.changed()
}
export function leaveGame() { if (party.on) { party.kind = -1; player.guard = 1; race.party = false; stopRace(); party.changed() } party.end = null }
const ranks = () => [...party.score].filter(([id]) => here(id)).sort((a, b) => b[1] - a[1]) // tag counts seconds down from 0, a race the rings and then 10,000 less the time

net.game = (p, [, op, seq, ...a]) => {
  if (net.endless) return
  if (op === 1) {
    const [kind, who, t, x, z, course] = a; if (!KINDS[kind] || !COURSES[course] || !(t <= LIMIT[kind]) || t < -READY || seq === over) return
    if (!party.on || seq !== party.seq && (party.t < -READY + 2 ? seq < party.seq : t > party.t)) return begin([seq, ...a]) // two at the same moment: everyone settles on the same one
    if (seq !== party.seq) return
    if (Math.abs(t - party.t) > .5) party.t = t; if (touched > 2 && who !== party.who && here(who)) { party.who = who; touched = 0 }
  } else if (seq !== party.seq || !party.on) {}
  else if (op === 2) { if (here(a[0])) tagged(a[0]) }
  else if (op === 3) party.score.set(p.id, a[0])
  else if (op === 4) done(null)
}
function tagged(id) { party.who = id; touched = 0; say(id === net.id ? 'YOU ARE IT' : nameOf(id) + ' IS IT'); if (id === net.id) { sfx.alarm(); jolt(.6); buzz(90, 1) } else sfx.clunk() }
net.fell = (id, by) => { if (party.hunt && id === party.who && party.t > 0) done(party.outlaw ? by && by !== id ? `${nameOf(by)} GOT THE OUTLAW` : 'THE OUTLAW CRASHED' : by && by !== id ? `${nameOf(by)} SANK THE SHIP` : 'THE SHIP WENT DOWN') }
// Who can hurt whom: the outlaw and the police each other, the same for the battleship and the jets, nobody in a race or in tag
net.hostile = id => party.on ? party.hunt && (id === party.who || party.who === net.id) : net.pvp
net.marked = id => party.on && party.kind !== 1 && id === party.who
export const wanted = id => party.kind !== 3 && !party.outlaw || (id || net.id) === party.who // the computer's police only want the outlaw
const crime = hooks.crime; hooks.crime = (...a) => { if (wanted(0)) crime(...a) }

// Where someone comes in, at the start or after a crash
export function spot() {
  if (!party.on) return
  if (party.kind === 1) { if (finished) return; if (party.t < 0) return line(); const c = COURSES[party.course], i = race.i - 1; if (i < 0) return grid(party.course, slot()); const n = c.n[i]; return { p: c.p[i].clone(), heading: Math.atan2(n.x, -n.z) } }
  if (party.ship) return { p: party.at.clone(), heading: 0 }
  const o = party.hunt && party.who !== net.id && party.t > 0 && net.players.get(party.who)?.f.pos, m = o || party.at, alone = party.outlaw && party.who === net.id, r = alone ? 0 : party.hunt ? 1300 : 700, a = party.t < 0 ? net.id * Math.PI / 4 : Math.random() * 6.28
  const p = new Vector3(m.x + Math.sin(a) * r, 0, m.z + Math.cos(a) * r); p.y = Math.max(surface(p.x, p.z) + 160, 300); return { p, heading: a }
}
const slot = () => { const k = ids().indexOf(net.id); return (k + 1 >> 1) * (k % 2 ? 1 : -1) }
function line() { // a rolling start: everyone is flown up to the line side by side, over any hill on the way
  const a = grid(party.course, slot(), 900), b = grid(party.course, slot(), 900 + READY * 150), u = Math.max(0, -party.t / READY); let y = 0
  for (let k = 0; k <= 1; k += .06) { v.copy(a.p).lerp(b.p, k); y = Math.max(y, ground(v.x, v.z) + 60 - Math.abs(k - u) * READY * 75) }
  a.p.lerp(b.p, u); a.p.y = Math.max(a.p.y, y); return a
}

export function stepParty(dt, f, alive) {
  if (party.end && (party.end.age += dt) > 12) party.end = null
  if (!net.on) return leaveGame(); if (!party.on) return
  const was = party.t; party.t += dt; touched += dt; const { t, kind } = party, me = net.id
  if (t < 0) { if (Math.ceil(-was) !== Math.ceil(-t) && t > -3.1) { say(String(Math.ceil(-t))); sfx.beep(560, .09, .12) } } else if (was < 0) { say('GO'); sfx.beep(1120, .3, .14); buzz(60) }
  if (kind === 1 && t < 0 && alive) { const s = line(), { p, heading } = s; f.reset(p, heading); f.vel.set(Math.sin(heading), 0, -Math.cos(heading)).multiplyScalar(150); f.throttle = .75; f.gear = 0 }
  if (kind === 1) { if (race.on >= 0) race.t = t; if (!finished && race.last) finished = race.last.t }
  if (!here(party.who)) { if (kind > 1 || ids().length < 2) return done(['', '', 'THE OUTLAW LEFT', 'THE SHIP LEFT'][kind] || null); if (ids()[0] === me && touched > 1) { const n = ids()[Math.floor(Math.random() * ids().length)]; send(2, party.seq, n); tagged(n) } }
  player.guard = kind > 1 && party.who === me ? 1 / (1 + .5 * (ids().length - 2)) : 1 // one against many needs a stronger hull
  let mine = party.score.get(me) ?? 0
  if (kind === 0 && t > 0) {
    party.out = Math.hypot(f.pos.x - party.at.x, f.pos.z - party.at.z) > AREA; if (party.who === me || party.out) mine -= dt // hiding far away costs as much as being it
    if (party.out && Math.floor(t / 3) !== Math.floor(was / 3)) say('TOO FAR OUT')
    if (party.who === me && alive && touched > 5) for (const p of net.players.values()) if (p.shown && p.alive && !p.f.down && p.f.pos.distanceTo(f.pos) < REACH) { send(2, party.seq, p.id); tagged(p.id); break }
  } else if (kind === 1) mine = finished ? 1e4 - finished : race.i + (race.i < COURSES[party.course].p.length ? .9 - Math.min(.9, f.pos.distanceTo(COURSES[party.course].p[race.i]) / 4000) : 0)
  party.score.set(me, mine)
  if ((told -= dt) <= 0) { told = .5; send(3, party.seq, mine) }
  if ((beat += dt) > 2) { beat = 0; if (ids()[0] === me) state() }
  const all = ids(), in1 = all.filter(id => party.score.get(id) > 1000)
  if (kind === 1 && (in1.length === all.length || in1.length && t > 1e4 - Math.max(...party.score.values()) + 60)) return done(`${nameOf(ranks()[0][0])} WON`)
  if (t > LIMIT[kind]) done(kind === 2 ? 'THE OUTLAW GOT AWAY' : kind === 3 ? 'THE SHIP HELD OUT' : kind === 1 && !in1.length ? 'NOBODY FINISHED' : `${nameOf(ranks()[0][0])} WON`)
}

const CREAM = '#f3e4cf', AMBER = '#e8b050', RED = '#d9542f', GREEN = '#86f0a8', INK = '#110f1c', clock = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`
export function drawParty(view, touch) {
  if (party.on) {
    const { kind, t } = party, hot = kind !== 1 && party.who === net.id
    if (kind === 1) { const all = ranks(), k = all.findIndex(([id]) => id === net.id) + 1; plate(view, touch, time(Math.max(0, finished || t)), finished ? GREEN : AMBER, `${k}/${all.length}`, `RING ${race.on < 0 ? COURSES[party.course].p.length : race.i}`) }
    else plate(view, touch, clock(Math.max(0, LIMIT[kind] - Math.max(0, t))), hot ? RED : AMBER, kind === 3 ? hot ? 'SHIP' : 'AIR' : kind ? hot ? 'OUTLAW' : 'POLICE' : hot ? 'IT' : '', kind === 3 ? hot ? '' : `HULL ${Math.max(0, Math.round((net.players.get(party.who)?.hull ?? 1) * 100))}` : kind ? '' : 'IT ' + clock(-(party.score.get(net.id) ?? 0)))
  } else if (party.end?.rows.length && view >= 0) { // who came where
    const k = touch ? 2 : 1, { rows } = party.end, w = 108, x = Math.round(W / 2 / k - w / 2), y = Math.round((W < H ? safe.t + 170 / scale : safe.t + 64) / k); plate.scaled(k, () => {
      px(x, y, w, rows.length * 10 + 6, INK); px(x + 1, y + 1, w - 2, rows.length * 10 + 4, '#242133')
      rows.forEach(([n, s], i) => { const c = n === 'YOU' ? AMBER : CREAM; text(`${i + 1} ${n}`, x + 6, y + 5 + i * 10, c); text(s, x + w - 6, y + 5 + i * 10, c, 2) })
    })
  }
}
