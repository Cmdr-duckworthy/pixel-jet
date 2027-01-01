// The police. Wrecking things earns stars, each star sends more after you, and they come off one at a time once nobody can see you.
// main.js calls stepHeat() once per step; hud.js draws the plate. In a room everyone shares the stars, and the game that runs the police (foes.js) keeps count.
import { Vector3, Quaternion } from 'three'
import { hooks, tell, say, jolt, buzz, spark } from './fx.js'
import { war, clearFoes, craft, spawn, spawnBird, spawnTank, open, patrol, roll } from './foes.js'
import { surface } from './world.js'
import { clock } from './render.js'
import { quest } from './quests.js'
import { HIGH } from './flight.js'
import { station } from './station.js'
import { gale } from './gale.js'
import { speak } from './radio.js'
import { tempo } from './tempo.js'
import { cutter, callCutter, dropCutter, stepCutter } from './cutter.js'
import * as sfx from './audio.js'

const COST = [0, 1, 70, 180, 380, 700] // a block is 1, a car 6, a helicopter 25, a jet 40: anything at all earns the first star
// Helicopters, jets and tanks at each star: after a jet, and after a tank
const AIR = [[0, 0, 0], [1, 0, 0], [2, 0, 0], [1, 2, 0], [2, 2, 1], [2, 3, 2]], LAND = [[0, 0, 0], [1, 0, 0], [1, 0, 1], [1, 0, 2], [2, 1, 2], [2, 2, 3]]
const VOID = [[0, 0, 0], [0, 1, 0], [0, 2, 0], [0, 2, 0], [0, 3, 0], [0, 4, 0]] // out in space only patrol craft, and from three stars a cutter
const FIERCE = [1, .6, .75, 1, 1.25, 1.6]
// at: where the police last saw the player or heard of a crime. lost: seconds since. slip: 0 to 1, how loose the last star is. plate: 0 to 1, how far the plate is out
// pegs: the five stars. y: how far off its hole, v: speed. on: pinned, fall: on its way down
export const heat = { on: false, points: 0, stars: 0, seen: false, lost: 0, slip: 0, at: new Vector3(), plate: 0, pegs: Array.from({ length: 5 }, () => ({ on: false, fall: false, y: 0, v: 0 })) }
const vel = new Vector3(), q = new Quaternion(), ghost = { id: 0, pos: new Vector3(), vel: new Vector3(), q, mount: { pos: new Vector3(), q }, spec: {}, tank: false }, UP = new Vector3(0, 1, 0)
let gone = null, spoke = 0, cutters = 0 // gone: the last one of them the player shot down
let top = 0, next = 0, tick = 0, out = false, slide = 0, siren = 0

function show(n) { // pins stars on or lets them drop
  if (n > heat.stars) { sfx.ratchet(); sfx.clunk(); jolt(.35); buzz(35, .8); next = Math.min(next, 2) } else if (n < heat.stars) { sfx.dry(); setTimeout(sfx.impact, 260) }
  heat.pegs.forEach((p, i) => { if (i < n && !p.on) Object.assign(p, { on: true, fall: false, y: -16 - (i - heat.stars) * 9, v: 0 }); else if (i >= n && p.on) Object.assign(p, { on: false, fall: true, v: -30 - i * 6 }) })
  heat.stars = n; top = n && Math.max(top, n)
}
const escaped = () => hooks.feat('flee', top, true) // counts the most stars there were since the last time without any
const starsFor = points => COST.findLastIndex(c => points >= c)
export function setHeat(n) { clearFoes(); dropCutter(); cutters = 0; heat.points = COST[n]; heat.lost = heat.slip = 0; war.ghost = null; show(n) }
export function reported(points, p) { // a crime anywhere in the room, on the game that keeps count
  if (!heat.on || out) return
  heat.points = Math.min(heat.points + points, COST[5] * 1.2); heat.lost = heat.slip = 0; heat.at.copy(p); vel.set(0, 0, 0); if (heat.points >= COST[1]) show(Math.max(heat.stars, starsFor(heat.points)))
}
hooks.crime = (points, p) => {
  if (quest.stage === 'go' && quest.kind === 'today') return // the daily job asks for worse
  if (['go', 'bye'].includes(quest.stage) && ['attack', 'wreck'].includes(quest.kind) && Math.hypot(p.x - quest.town.x, p.z - quest.town.z) < 300) return // that town asked for it
  if (war.mode === 'guest') tell('q', points, p.x, p.y, p.z); else reported(points, p)
}
hooks.orbit = (p, r) => { if (station.built && p.distanceTo(station.p) < 420 + r) hooks.crime(r * 1.2, p) } // people live there
// What comes over the radio when one goes down, up to where it stops, and what the next one has to say about it
const LAST = ["I'M HIT, I'M HIT, TELL SARAH I", 'NO NO NO NO NO', "IT'S NOT RESPONDING, I'VE GOT NO", 'OH YOU BASTARD', "I'M ON FIRE, I'M ON FI", "NO, I'M ALRIGHT, I CAN STILL HOLD IT, I CAN", 'SHIT SHIT SHIT SHI', 'WHERE DID THEY EVEN COME FR', "I'M EJECTING, I'M EJECT"]
const AFTER = [n => `${n}'S KID IS IN MY SON'S CLASS. OH GOD`, n => `THEY JUST GOT ${n}! FORGET ARRESTING THEM, JUST SHOOT!`, n => `I WAS WITH ${n} ON FRIDAY. WE WERE JUST AT THE PUB`, n => `WHO'S GOING TO TELL ${n}'S WIFE?`, n => `THIS IS FOR ${n}, YOU PRICK`]
let words = Math.random() * 9 | 0
hooks.last = e => {
  if (!e.cop || !e.name) return; gone = e.name; speak(gone, e.flee ? 'I WAS GOING! I WAS GO' : LAST[words++ % LAST.length], true)
  const left = craft().filter(o => o !== e && o.cop && o.hp > 0 && !o.quit); if (left.length === 1 && !left[0].ground && Math.random() < .5) rout(left[0])
}
// The last one left of a group sometimes has had enough: off they go, without a shot. Nobody new comes for a while
const ENOUGH = ["NOPE. NO. I'M GOING HOME", "I DON'T GET PAID ENOUGH FOR THIS", "I'VE GOT TWO KIDS, MAN, I'M OUT OF HERE", "SORRY, CAN'T HEAR YOU, RADIO'S BROKEN. BYE"]
export function rout(e) { Object.assign(e, { quit: true, flee: true, nerve: 1.6, away: 1e9, quick: 1.55, burst: 0 }); e.out.subVectors(e.p, heat.at).setY(0).normalize().setY(.12); next = Math.max(next, 16) }
export const packHeat = () => [Math.round(heat.points), heat.stars, +heat.seen, +heat.slip.toFixed(2), ...heat.at.toArray().map(Math.round)]
export function unpackHeat([points, stars, seen, slip, x, y, z]) { Object.assign(heat, { points, seen: !!seen, slip }); heat.at.set(x, y, z); stars = Math.max(0, Math.min(5, stars | 0)); if (stars !== heat.stars) { if (!stars) escaped(); show(stars) } }

function dismiss() { // they turn away and are gone once out of sight
  cutter.quit = true; for (const e of craft()) if (e.cop && !e.quit) { e.quit = true; if (!e.ground) { e.away = 1e9; e.out.subVectors(e.p, heat.at).setY(0).normalize().setY(.2) } }
}
// How far they can see one player: less at night and close to the ground, and a stealth jet has to be close
const sight = (e, f) => f.pos.y > HIGH ? (e === cutter ? 5000 : 3000) * (f.spec.stealth ? .55 : 1) * (1 - gale.k * .8) : (e.ground ? 750 : e.bird ? 950 : 1200) * (f.spec.stealth ? .55 : 1) * (1 - clock.dark * .3) * (!f.tank && f.pos.y - surface(f.pos.x, f.pos.z) < 60 ? .35 : 1)
function look(T, cops) {
  for (const e of cops) if ((tick + e.slot * 3) % 18 === 0) { e.eye = false; for (const { f, alive } of T) if (alive && e.p.distanceTo(f.pos) < sight(e, f) && open(e.p, f.mount.pos)) { e.eye = true; heat.at.copy(f.pos); vel.copy(f.vel); break } }
  heat.seen = cops.some(e => e.eye)
}
function send(cops, tank) { // one at a time, towards the last place they know of
  const up = heat.at.y > HIGH, want = (up ? VOID : tank ? LAND : AIR)[heat.stars], have = [0, 0, 0]; if (up && heat.stars > 2 && war.mode === 'solo' && !cutter.o.visible && cutters < heat.stars - 2) { cutters++; return callCutter(heat.at, vel) } // a new one for each star, but not for ever
  for (const e of cops) if (e !== cutter) have[e.bird ? 0 : e.ground ? 2 : 1]++
  const kind = want.findIndex((n, i) => have[i] < n); if (kind < 0) return
  q.setFromAxisAngle(UP, vel.lengthSq() > 100 ? Math.atan2(-vel.x, -vel.z) + (up ? Math.PI : 0) : Math.random() * 6.28) // ahead of someone on the move, but in space from behind: nobody can turn round fast enough there
  ghost.pos.copy(heat.at); ghost.mount.pos.copy(heat.at)
  let e; if (kind === 0) e = spawnBird(ghost); else if (kind === 1 || !(e = spawnTank(ghost, tank ? 420 : 800, true))) { e = spawn(ghost, up ? 1900 : 1300, true); if (e && up) patrol(e) }
  if (e && up) e.eye = false // the same craft are used again, and one that saw them last time has not seen them yet
  if (!e || !e.name || spoke > 0) return; if (heat.grudge === e.name) { heat.grudge = null; spoke = 25; speak(e.name, "OH, IT'S YOU AGAIN. RIGHT") } else if (gone) { spoke = 25; speak(e.name, AFTER[words++ % AFTER.length](gone)); gone = null }
}

export function stepHeat(dt, t, T, dead, on) { // T: the players, this one first
  spoke -= dt; if (!on) dropCutter(); else stepCutter(dt, t, T[0].f, T[0].alive)
  heat.on = on; tick++
  for (const [i, p] of heat.pegs.entries()) if (p.on) { p.v += (-p.y * 900 - p.v * 34) * dt; p.y += p.v * dt } else if (p.fall) { p.v += 420 * dt; p.y += p.v * dt; if (p.y > 90 + i) p.fall = false }
  slide += (((heat.stars || heat.pegs.some(p => p.fall) ? 1 : 0) - heat.plate) * 260 - slide * 22) * dt; heat.plate += slide * dt
  if (!on) { if (heat.stars) { heat.points = heat.slip = 0; show(0) } war.ghost = null; return }
  const cops = craft().filter(e => e.cop && e.hp > 0 && !e.quit); if (cutter.hp > 0 && !cutter.quit) cops.push(cutter); lights(dt, t, cops, T[0].f)
  if (war.mode === 'guest') return
  if (war.mode === 'solo') { out = dead; if (dead && heat.points) { if (heat.stars) { const by = cops.filter(e => e.name && e !== cutter).sort((a, b) => a.p.distanceToSquared(T[0].f.pos) - b.p.distanceToSquared(T[0].f.pos))[0]; say(by ? `${by.name} GOT YOU` : 'THEY GOT YOU'); if (by) roll.next = heat.grudge = by.name; gone = null; cutters = 0; show(0); dismiss() } heat.points = 0 } } else out = false
  war.fierce = heat.stars ? FIERCE[heat.stars] : 1
  if (!heat.stars) { cutters = 0; heat.points = Math.max(0, heat.points - dt * .5); heat.seen = false; heat.slip = 0; war.ghost = null; return }
  for (const e of craft()) if (e.flee) { if (e.hp > 0 && e.nerve > 0 && (e.nerve -= dt) <= 0) speak(e.name, ENOUGH[words++ % ENOUGH.length]) } else if (e.quit && e.hp > 0) { e.quit = false; e.away = 0 } // back on duty
  cutter.quit = false
  look(T, cops)
  if (tempo.hold && !cops.length) { heat.at.copy(T[0].f.pos); vel.copy(T[0].f.vel); heat.lost = heat.slip = 0; next = 6; return } // something else has the player busy: the stars stay up, and whoever they are for comes a moment after it is over
  heat.lost = heat.seen ? 0 : heat.lost + dt
  if (heat.at.y > HIGH && !heat.seen && heat.lost < 6 && gale.k < .5) { const r = T.find(({ f, alive }) => alive && f.pos.y > HIGH && f.pos.distanceTo(heat.at) < 15000); if (r) { heat.at.copy(r.f.pos); vel.copy(r.f.vel) } } // nothing to hide behind up there: radar has them for a few seconds more
  if (heat.lost > 2.5) { ghost.pos.copy(heat.at); ghost.pos.y = Math.max(heat.at.y, surface(heat.at.x, heat.at.z) + 20); ghost.mount.pos.copy(ghost.pos); war.ghost = ghost } else war.ghost = null
  // Every star takes a few seconds out of sight, the first one of a high score longest
  const hold = 7 + heat.stars * 2; heat.slip = Math.max(0, (heat.lost - 4) / (hold - 4))
  if (heat.slip >= 1) { heat.lost = 4; heat.slip = 0; heat.points = heat.stars > 1 ? COST[heat.stars - 1] : 0; if (heat.stars === 1) escaped(); show(heat.stars - 1); if (!heat.stars) return dismiss() }
  if ((next -= dt) <= 0 && T.some(t => t.alive || t.f.landed !== true)) { next = 6.5 - heat.stars * .8; send(cops, T[0].f.tank) }
}
function lights(dt, t, cops, f) { // red and blue on every one of them, and the nearest one's siren
  const red = Math.floor(t * 5) % 2; let near = null, d = 650
  if (Math.floor(t * 20) !== Math.floor((t - dt) * 20)) for (const e of cops) {
    const k = e.wide ?? (e.ground ? 2 : e.bird ? 1.5 : 4.4); lamp.set(red ? k : -k, e.ground ? 2.6 : e.bird ? 1.2 : .4, e.ground ? 1 : 0).applyQuaternion(e.o.quaternion).add(e.p)
    spark(lamp.x, lamp.y, lamp.z, e.v.x, e.v.y, e.v.z, { size: e.wide ? 6 : 1.5, life: .09, color: red ? 0xff4a38 : 0x4f8cff, spin: 0 })
  }
  for (const e of cops) if (e.p.distanceTo(f.pos) < d) { near = e; d = e.p.distanceTo(f.pos) }
  if ((siren -= dt) <= 0 && near && heat.seen) { siren = .5; sfx.beep(red ? 450 : 590, .42, .035 * (1 - d / 700), near.p) }
}
const lamp = new Vector3()
