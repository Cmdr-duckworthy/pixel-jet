// The police. Wrecking things earns stars, each star sends more after you, and they come off one at a time once nobody can see you.
// main.js calls stepHeat() once per step; hud.js draws the plate. In a room everyone shares the stars, and the game that runs the police (foes.js) keeps count.
import { Vector3, Quaternion } from 'three'
import { hooks, tell, say, jolt, buzz, spark } from './fx.js'
import { war, clearFoes, craft, spawn, spawnBird, spawnTank, open } from './foes.js'
import { surface } from './world.js'
import { clock } from './render.js'
import { quest } from './quests.js'
import * as sfx from './audio.js'

const COST = [0, 1, 70, 180, 380, 700] // a block is 1, a car 6, a helicopter 25, a jet 40: anything at all earns the first star
// Helicopters, jets and tanks at each star: after a jet, and after a tank
const AIR = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 2, 0], [2, 2, 1], [2, 3, 2]], LAND = [[0, 0, 0], [1, 0, 0], [1, 0, 1], [1, 0, 2], [2, 1, 2], [2, 2, 3]]
const FIERCE = [1, .6, .75, 1, 1.25, 1.6]
// at: where the police last saw the player or heard of a crime. lost: seconds since. slip: 0 to 1, how loose the last star is. plate: 0 to 1, how far the plate is out
// pegs: the five stars. y: how far off its hole, v: speed. on: pinned, fall: on its way down
export const heat = { on: false, points: 0, stars: 0, seen: false, lost: 0, slip: 0, at: new Vector3(), plate: 0, pegs: Array.from({ length: 5 }, () => ({ on: false, fall: false, y: 0, v: 0 })) }
const vel = new Vector3(), q = new Quaternion(), ghost = { id: 0, pos: new Vector3(), vel: new Vector3(), q, mount: { pos: new Vector3(), q }, spec: {}, tank: false }, UP = new Vector3(0, 1, 0)
let top = 0, next = 0, tick = 0, out = false, slide = 0, siren = 0

function show(n) { // pins stars on or lets them drop
  if (n > heat.stars) { sfx.ratchet(); sfx.clunk(); jolt(.35); buzz(35, .8); next = Math.min(next, 2) } else if (n < heat.stars) { sfx.dry(); setTimeout(sfx.impact, 260) }
  heat.pegs.forEach((p, i) => { if (i < n && !p.on) Object.assign(p, { on: true, fall: false, y: -16 - (i - heat.stars) * 9, v: 0 }); else if (i >= n && p.on) Object.assign(p, { on: false, fall: true, v: -30 - i * 6 }) })
  heat.stars = n; top = n && Math.max(top, n)
}
const escaped = () => hooks.feat('flee', top, true) // counts the most stars there were since the last time without any
const starsFor = points => COST.findLastIndex(c => points >= c)
export function setHeat(n) { clearFoes(); heat.points = COST[n]; heat.lost = heat.slip = 0; war.ghost = null; show(n) }
export function reported(points, p) { // a crime anywhere in the room, on the game that keeps count
  if (!heat.on || out) return
  heat.points = Math.min(heat.points + points, COST[5] * 1.2); heat.lost = heat.slip = 0; heat.at.copy(p); vel.set(0, 0, 0); if (heat.points >= COST[1]) show(Math.max(heat.stars, starsFor(heat.points)))
}
hooks.crime = (points, p) => {
  if (['go', 'bye'].includes(quest.stage) && ['attack', 'wreck'].includes(quest.kind) && Math.hypot(p.x - quest.town.x, p.z - quest.town.z) < 300) return // that town asked for it
  if (war.mode === 'guest') tell('q', points, p.x, p.y, p.z); else reported(points, p)
}
export const packHeat = () => [Math.round(heat.points), heat.stars, +heat.seen, +heat.slip.toFixed(2), ...heat.at.toArray().map(Math.round)]
export function unpackHeat([points, stars, seen, slip, x, y, z]) { Object.assign(heat, { points, seen: !!seen, slip }); heat.at.set(x, y, z); stars = Math.max(0, Math.min(5, stars | 0)); if (stars !== heat.stars) { if (!stars) escaped(); show(stars) } }

function dismiss() { // they turn away and are gone once out of sight
  for (const e of craft()) if (e.cop && !e.quit) { e.quit = true; if (!e.ground) { e.away = 1e9; e.out.subVectors(e.p, heat.at).setY(0).normalize().setY(.2) } }
}
// How far they can see one player: less at night and close to the ground, and a stealth jet has to be close
const sight = (e, f) => (e.ground ? 750 : e.bird ? 950 : 1200) * (f.spec.stealth ? .55 : 1) * (1 - clock.dark * .3) * (!f.tank && f.pos.y - surface(f.pos.x, f.pos.z) < 60 ? .35 : 1)
function look(T, cops) {
  for (const e of cops) if ((tick + e.slot * 3) % 18 === 0) { e.eye = false; for (const { f, alive } of T) if (alive && e.p.distanceTo(f.pos) < sight(e, f) && open(e.p, f.mount.pos)) { e.eye = true; heat.at.copy(f.pos); vel.copy(f.vel); break } }
  heat.seen = cops.some(e => e.eye)
}
function send(cops, tank) { // one at a time, towards the last place they know of
  const want = (tank ? LAND : AIR)[heat.stars], have = [0, 0, 0]; for (const e of cops) have[e.bird ? 0 : e.ground ? 2 : 1]++
  const kind = want.findIndex((n, i) => have[i] < n); if (kind < 0) return
  q.setFromAxisAngle(UP, vel.lengthSq() > 100 ? Math.atan2(-vel.x, -vel.z) : Math.random() * 6.28) // ahead of someone on the move
  ghost.pos.copy(heat.at); ghost.mount.pos.copy(heat.at)
  if (kind === 0) spawnBird(ghost); else if (kind === 1 || !spawnTank(ghost, tank ? 420 : 800, true)) spawn(ghost, 1300, true)
}

export function stepHeat(dt, t, T, dead, on) { // T: the players, this one first
  heat.on = on; tick++
  for (const [i, p] of heat.pegs.entries()) if (p.on) { p.v += (-p.y * 900 - p.v * 34) * dt; p.y += p.v * dt } else if (p.fall) { p.v += 420 * dt; p.y += p.v * dt; if (p.y > 90 + i) p.fall = false }
  slide += (((heat.stars || heat.pegs.some(p => p.fall) ? 1 : 0) - heat.plate) * 260 - slide * 22) * dt; heat.plate += slide * dt
  if (!on) { if (heat.stars) { heat.points = heat.slip = 0; show(0) } war.ghost = null; return }
  const cops = craft().filter(e => e.cop && e.hp > 0 && !e.quit); lights(dt, t, cops, T[0].f)
  if (war.mode === 'guest') return
  if (war.mode === 'solo') { out = dead; if (dead && heat.points) { if (heat.stars) { say('BUSTED'); show(0); dismiss() } heat.points = 0 } } else out = false
  war.fierce = heat.stars ? FIERCE[heat.stars] : 1
  if (!heat.stars) { heat.points = Math.max(0, heat.points - dt * .5); heat.seen = false; heat.slip = 0; war.ghost = null; return }
  for (const e of craft()) if (e.quit && e.hp > 0) { e.quit = false; e.away = 0 } // back on duty
  look(T, cops)
  heat.lost = heat.seen ? 0 : heat.lost + dt
  if (heat.lost > 2.5) { ghost.pos.copy(heat.at); ghost.pos.y = Math.max(heat.at.y, surface(heat.at.x, heat.at.z) + 20); ghost.mount.pos.copy(ghost.pos); war.ghost = ghost } else war.ghost = null
  // Every star takes a few seconds out of sight, the first one of a high score longest
  const hold = 7 + heat.stars * 2; heat.slip = Math.max(0, (heat.lost - 4) / (hold - 4))
  if (heat.slip >= 1) { heat.lost = 4; heat.slip = 0; heat.points = heat.stars > 1 ? COST[heat.stars - 1] : 0; if (heat.stars === 1) escaped(); show(heat.stars - 1); if (!heat.stars) return dismiss() }
  if ((next -= dt) <= 0 && T.some(t => t.alive || t.f.landed !== true)) { next = 6.5 - heat.stars * .8; send(cops, T[0].f.tank) }
}
function lights(dt, t, cops, f) { // red and blue on every one of them, and the nearest one's siren
  const red = Math.floor(t * 5) % 2; let near = null, d = 650
  if (Math.floor(t * 20) !== Math.floor((t - dt) * 20)) for (const e of cops) {
    const k = e.ground ? 2 : e.bird ? 1.5 : 4.4; lamp.set(red ? k : -k, e.ground ? 2.6 : e.bird ? 1.2 : .4, e.ground ? 1 : 0).applyQuaternion(e.o.quaternion).add(e.p)
    spark(lamp.x, lamp.y, lamp.z, e.v.x, e.v.y, e.v.z, { size: 1.5, life: .09, color: red ? 0xff4a38 : 0x4f8cff, spin: 0 })
  }
  for (const e of cops) if (e.p.distanceTo(f.pos) < d) { near = e; d = e.p.distanceTo(f.pos) }
  if ((siren -= dt) <= 0 && near && heat.seen) { siren = .5; sfx.beep(red ? 450 : 590, .42, .035 * (1 - d / 700), near.p) }
}
const lamp = new Vector3()
