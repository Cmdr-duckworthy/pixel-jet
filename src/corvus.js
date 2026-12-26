// Corvus, the other company that settles planets. It picks a good one near the player's, and whoever lands people there first keeps it. A world of theirs has a small fleet over it: beat that and the world changes hands.
// They also go after what the player carries between worlds. main.js calls stepCorvus() once per step, career.js pass() after every job; in free flight a while of flying counts as one.
import { Vector3 } from 'three'
import { career, towns, names, setTown, write, pay, rivals } from './career.js'
import { saved, save } from './touch.js'
import { known } from './scan.js'
import { sky, star, system, near, apart, habitable, landing, placeOf, starOf, worldOf } from './stars.js'
import { world } from './worlds.js'
import { MOON, aloft } from './lunar.js'
import { gun } from './railgun.js'
import { warp } from './warp.js'
import { convoy } from './convoy.js'
import { show } from './colony.js'
import { quest } from './quests.js'
import { armada, hauler, encounter, stopArmada } from './armada.js'
import { spawn, cast } from './foes.js'
import { say, player, jolt } from './fx.js'
import * as sfx from './audio.js'

const a = new Vector3(), R = n => (Math.random() - .5) * 2 * n, { max, min, round } = Math
// first: they were down before the player's ship was. fight: whose world the battle is about. race: how far their ship is, 0 to 1
export const corvus = { first: false, fight: 0, race: null, raid: null, clock: 0 }
export const books = () => career.on ? career.data.corvus : saved.corvus ??= rivals({})
const keep = () => career.on ? write() : save()
export const held = p => !!p && (career.on ? career.data.corvus : saved.corvus)?.own.includes(p), hereHeld = () => !!world.i && !!sky.at && held(placeOf(sky.at, world.i))
export const callIt = p => (career.on ? career.data.sys[starOf(p)]?.worlds[worldOf(p)]?.name : towns()[p]?.name || names()[p]) || `${star(starOf(p)).name} ${worldOf(p)}`
const mine = p => (career.on ? career.data.sys[starOf(p)]?.worlds[worldOf(p)] : towns()[p])?.col > 3
const awake = () => career.on ? career.data.drive > 3 : Object.keys(towns()).length > 0 // nobody races a player who has not started
const homes = () => career.on ? Object.keys(career.data.sys).map(Number) : Object.keys(towns()).map(p => starOf(+p))
function choose(b) { // the best air close by, and a light of the player's makes a world look even better
  const stars = [...new Set([0, ...homes().slice(-6)].flatMap(id => [id, ...near(id)]))].filter(Boolean).sort((s, t) => apart(s, 0) - apart(t, 0)).slice(0, 14)
  const worth = p => -Math.abs(system(starOf(p))[worldOf(p)].air - 1) - apart(starOf(p), 0) * .2 + (career.on && career.data.sys[starOf(p)]?.worlds[worldOf(p)]?.beacon ? .5 : 0) - b.own.filter(o => starOf(o) === starOf(p)).length * .4 + Math.random() * .4
  return stars.flatMap(id => system(id).map((_, i) => i).filter(i => i && habitable(id, i)).map(i => placeOf(id, i))).filter(p => !b.own.includes(p) && !mine(p)).map(p => [worth(p), p]).sort((x, y) => y[0] - x[0])[0]?.[1] ?? 0
}
export function pass() { // a day goes by for them too. Returns what there is to tell
  if (!awake()) return ''; const b = books(); let tell = ''
  if (b.to && mine(b.to)) { tell = 'Corvus turned round. You were first'; Object.assign(b, { to: 0, wait: 2 }) }
  else if (b.to) { if (--b.left < 1) { tell = `Corvus landed on ${callIt(b.to)}`; land(b) } }
  else if ((b.wait = max(0, b.wait - 1)) < 1 && b.own.length < 6 && (b.to = choose(b))) { b.left = 4; tell = `Corvus is after ${callIt(b.to)}` }
  keep(); return tell
}
const land = b => { b.own.push(b.to); b.to = 0; b.wait = 3 }
export const toll = () => 1 - .1 * min(4, awake() ? books().own.length : 0) // what is left of the wages of the player's own pilots
career.passed = () => { career.wages = round(career.wages * toll() / 10) * 10; return pass() }

// Both ships going down to the same world. Theirs is quicker, until somebody does something about its engines. On the short way down one engine is enough
function race(dt) {
  const b = awake() && books(), r = corvus.race, short = convoy.trip < 60, on = convoy.stage === 2 && b.to && b.to === placeOf(convoy.to.star, convoy.to.w) && !corvus.first
  if (!on) { if (r) { corvus.race = null; if (convoy.stage > 2 && b.to) { Object.assign(b, { to: 0, wait: 2 }); keep(); setTimeout(say, 5000, 'CORVUS TURNED ROUND') } if (armada.haul) stopArmada() } return }
  if (!r) {
    corvus.race = { u: 0, t: 0, ahead: true }
    return hauler(S => { S.p.set(-760, 130, -max(-1, min(1, (corvus.race?.u ?? 0) - convoy.u)) * 6000).clampLength(0, 1900).applyQuaternion(show.q).add(convoy.p); S.q.copy(show.q) })
  }
  const jets = armada.ships[0].parts.filter(e => e.what === 'jet'), left = jets.filter(e => !e.out).length; r.t += dt; if (r.t > (short ? 1.5 : 5) && !r.told) { r.told = true; say('A CORVUS SHIP. SAME WORLD. HIT ITS ENGINES'); sfx.alarm() }
  r.u += dt / convoy.trip * 1.077 * (left ? short ? left / jets.length : .4 + .6 * left / jets.length : .15); const ahead = r.u > convoy.u; if (ahead !== r.ahead && r.t > 6) { r.ahead = ahead; say(ahead ? 'CORVUS IS IN FRONT' : 'YOUR SHIP IS IN FRONT'); sfx.beep(ahead ? 220 : 440, .3, .08) }
  if (r.u >= 1) { corvus.first = true; corvus.race = null; land(b); keep(); stopArmada(); sfx.drain() }
}

// Three of them, after the load. What they hit is worth less when it gets there
const LOADS = ['goods', 'trade', 'dock', 'scoop']; let asked = null, wait = 9
function raid(dt, f, alive) {
  const j = career.on && !career.over && career.job, r = corvus.raid
  if (!r) {
    if (!j || j === asked || !LOADS.includes(j.kind)) return; if (!alive || !f.space || f.landed || gun.on || warp.stage || armada.on) { wait = 9; return } if ((wait -= dt) > 0) return
    asked = j; if (!awake() || !(books().own.length || books().to) || career.data.day % 2) return
    const pack = Array.from({ length: 3 }, () => { const e = spawn(f, 1500); if (!e) return; cast(e, 64, { slow: 1.6, skill: .7, guns: true }); e.war = true; e.turn = 1.6; return { e } }).filter(Boolean); if (pack.length) { corvus.raid = { j, pack, full: j.pay, load: 1, hp: player.hp, t: 0 }; say('CORVUS RAIDERS. THEY WANT THE LOAD'); sfx.alarm() } return
  }
  r.t += dt; if (player.hp < r.hp && r.load > .5) { const was = Math.ceil(r.load * 10); r.load = max(.5, r.load - (r.hp - player.hp) * .004); r.j.pay = round(r.full * r.load / 100) * 100; if (Math.ceil(r.load * 10) < was) say(`LOAD ${round(r.load * 100)}`) } r.hp = player.hp
  r.pack = r.pack.filter(({ e }) => { if (e.o.visible && e.hp <= 0) { pay(20000); say('RAIDER DOWN. 20,000'); return false } return e.o.visible })
  if (!r.pack.length || !alive || j !== r.j || r.t > 60) { for (const { e } of r.pack) { e.quit = true; e.away = 1e9; e.out?.set(R(1), .3, R(1)).normalize() } if (alive && r.pack.length && j === r.j) say('THEY HAVE HAD ENOUGH'); corvus.raid = null }
}

export const slowRaid = () => corvus.raid ? 480 : Infinity // nobody can fight at the speed of a trip between worlds
let seen = 0, tried = 0
function guard(dt, f, quiet) { // over a world of theirs
  if (!hereHeld() || !aloft(f.pos.y)) { seen = tried = 0; if (corvus.fight && armada.on) stopArmada(); return }
  const p = placeOf(sky.at, world.i); if (!quiet || armada.on || quest.stage || !f.space || f.pos.y > MOON + 60000 || tried === p || (seen += dt) < 5) return
  seen = 0; corvus.fight = p; encounter(f, MOON + 9000); say('CORVUS SHIPS. THIS WORLD IS THEIRS'); jolt(.2)
}
export function fought(won) { // the battle is over. True if it was about a world
  const p = corvus.fight; if (!p) return false; corvus.fight = 0; if (!won) { tried = p; say(`${callIt(p)} IS STILL THEIRS`); return true }
  const b = books(), k = known(worldOf(p), starOf(p)); b.own = b.own.filter(o => o !== p); b.back++; Object.assign(k, { scan: max(k.scan, 6), beacon: k.beacon ?? landing(starOf(p), worldOf(p)), col: 8, hurt: 0, town: 4 }); if (career.on) write(); else { setTown(p, k); save() }
  say(`${callIt(p)} IS YOURS NOW`); return true
}
export function stepCorvus(dt, f, alive, quiet) { // quiet: they are by themselves and nothing else is going on
  if (!armada.on) corvus.fight = 0
  if (!career.on && quiet && awake() && (corvus.clock += dt) > 300) { corvus.clock = 0; const s = pass(); if (s) say(s.toUpperCase()) }
  race(dt); raid(dt, f, alive); guard(dt, f, quiet)
}
