// Endless mode: waves of enemies, points, and a multiplier that climbs with every kill and drains when things go quiet.
// Free flight has the points, multiplier and bonuses too, but no waves: a combo starts with the first thing you wreck and is added up when it runs dry (stepFree).
// This file keeps the score and sends the waves; rushhud.js draws it. main.js calls step() once per step.
// In a room everyone works out what their own kills are worth, and the game that runs the enemies keeps the shared score and passes it round.
import { foes, hooks, player, tell, say } from './fx.js'
import { war, clearFoes, spawn, spawnTank, enemy } from './foes.js'
import { blockAt, ground } from './world.js'
import { opts } from './touch.js'
import * as sfx from './audio.js'
import { fillFocus } from './focus.js'

export const TOP = 25, TIERS = [[5, 'HOT STREAK'], [10, 'ON FIRE'], [15, 'UNSTOPPABLE'], [20, 'LEGENDARY'], [25, 'MAXIMUM']]
// heat: 1 right after a kill, 0 costs a step of the multiplier. feed: the latest kill and its bonuses. calls: big announcements. pops: points floating where they were earned
// record: the score to beat, until it is beaten. got: paint jobs and trails earned in this run
// done: time for the results. back: a new wave, so whoever was shot down returns. run: how many times a room has started over
// free: the combo of free flight, running while heat is above 0. fill: how close wrecking things has come to the next step of its multiplier
export const rush = { free: false, fill: 0, coop: false, run: 0, on: false, over: false, rate: 1, punch: 0, feed: null, calls: [], pops: [], boss: null }
let queue = [], mine = new Set(), wait = 0, slow = 0, calm = 0, last = {}, arms = [], low = 0, lowGap = 0, combo = 0, open = false, leading = false, synced = false, gone = 0
const O = { x: 0, y: 0, z: 0 }
const HEADS = ['', 'JET SPLASHED', 'TANK SMASHED', 'GUN SMASHED', 'BOSS DOWN', 'DEMOLITION', 'MISSILE FOOLED', 'THREADED IT', 'LOW PASS', 'EJECTED'] // sent by number
const lead = () => war.mode !== 'guest' // whether this game sends the waves
const count = (o, k) => { o[k] = (o[k] ?? 0) + 1 }

function fresh(free, coop, run) {
  hooks.score = score; hooks.fallen = fallen
  Object.assign(rush, { free, fill: 0, coop, run, on: !free, over: false, done: false, back: false, mine: 0, rate: 1, punch: 0, wave: 0, score: 0, shown: 0, mult: 1, best: 1, heat: 0, kills: 0, biggest: 0, stunts: {}, feed: null, calls: [], pops: [], boss: null, t: 0, bump: 0, got: [], record: 0 })
  queue = []; mine.clear(); open = synced = false; leading = true; wait = 0; slow = calm = low = lowGap = combo = 0; last = {}; arms = []
}
export function startRush(coop = false, run = 0) { clearFoes(); war.rush = true; war.fierce = 1; fresh(false, coop, run) }
export function stopRush() { if (rush.free) { rush.free = false; hooks.score = hooks.fallen = null } if (!rush.on) return; rush.on = rush.over = rush.coop = false; rush.rate = player.guard = 1; war.rush = false; war.fierce = 1; hooks.score = hooks.fallen = null; clearFoes() }
export function endRush() { rush.done = false; rush.over = true; rush.rate = 1; clearFoes() } // the world carries on behind the results, without enemies

const call = (text, tone = 'gold', big = 3, t = 1.9) => { if (rush.calls.length > 2) rush.calls.shift(); rush.calls.push({ text, tone, big, t, max: t }) }
const pop = (p, text, tone) => { if (rush.pops.length > 7) rush.pops.shift(); rush.pops.push({ p: { x: p.x, y: p.y, z: p.z }, text, tone, t: 1.4 }) }
const slowly = t => { if (opts.action && !rush.coop && !rush.free && calm <= 0) { slow = t; calm = 6; sfx.whoosh() } } // only now and then, or it would stop being special
const worth = (points, up) => Math.round(points * Math.min(TOP, rush.mult + up) / 10) * 10
function setMult(m) {
  const from = rush.mult; if (m === from) return; rush.mult = m; if (m < from) return sfx.drain(); rush.best = Math.max(rush.best, m); rush.bump = 1
  const t = TIERS.findLast(t => from < t[0] && m >= t[0]); if (t) { call(t[1], t[0] > 9 ? 'fire' : 'gold', 3); rush.punch += 5 }
}
function apply(points, up, cap, warm, head) { // up: steps of the multiplier. warm: how much it fills the drain bar, up to cap
  rush.score += worth(points, up)
  if (rush.free && !up && head !== 'LOW PASS') { // few enemies here, so everything wrecked counts: 500 points make a step
    const w = Math.min(1, points / 500); cap = 1; warm = w * 2; if ((rush.fill += w) >= 1) { rush.fill--; up = 1; if (!head) sfx.combo(Math.min(TOP, rush.mult + 1), 1) }
  }
  if (up > 0) rush.kills++; setMult(Math.min(TOP, rush.mult + up)); rush.heat = Math.max(rush.heat, Math.min(cap, rush.heat + warm))
}
function earn(points, up, cap, warm, head = '', p = O) {
  const n = worth(points, up); rush.biggest = Math.max(rush.biggest, n); hooks.feat('points', n)
  if (rush.coop) tell('p', Math.round(points), up, cap, warm, Math.max(0, HEADS.indexOf(head)), p.x, p.y, p.z)
  if (rush.free || lead()) apply(points, up, cap, warm, head)
  return n
}
export function friendScored(name, [, points, up, cap, warm, head, x, y, z]) {
  if (!rush.on || rush.over) return
  points = Math.max(0, Math.min(20000, points)); up = Math.max(0, Math.min(3, up)); const n = worth(points, up)
  if (lead()) apply(points, up, Math.min(1, cap), Math.min(1, warm))
  if (HEADS[head]) { say(name + ': ' + HEADS[head]); pop({ x, y, z }, '+' + n, 'cyan'); sfx.combo(rush.mult, 1) }
}

// Everything the player destroys or pulls off that is not an enemy
function score(kind, n, p) {
  if (rush.over) return
  if (kind === 'BLOCKS') { earn(n * 10, 0, .5, n * .008); if (n > 24) { count(rush.stunts, 'DEMOLITION'); cheer('DEMOLITION', 500, p) } }
  else if (kind === 'TRAFFIC') pop(p, '+' + earn(n, 0, .6, .06), 'cream')
  else if (kind === 'EJECTED') cheer('EJECTED', 1500)
  else if (kind === 'DIVE') cheer(p.name, n) // where the parachute came down
  else if (kind === 'FOOLED') cheer('MISSILE FOOLED', 400, null, .8, 1)
}
function cheer(text, points, p, cap = 0, warm = 0) { // a bonus by itself, without a kill
  count(rush.stunts, text); const n = earn(points, 0, cap, warm, text, p ?? me?.pos); rush.feed = { head: text, tone: 'cyan', lines: [], sum: n, t: 2, max: 2 }; if (p) pop(p, '+' + n, 'cyan'); sfx.combo(rush.mult, 1)
}

let me = null
function fallen(e) { // called by foes.js and flak.js when an enemy goes down
  if (!rush.on && !rush.free || rush.over) return
  const boss = e.boss, own = mine.delete(e); if (boss) rush.boss = null
  const p = e.p, f = me; if (!e.by || !f) { if (own && !e.who) { const n = earn(100, 0, 0, 0); rush.feed = { head: 'ENEMY CRASHED', tone: 'cream', lines: [], sum: n, t: 1.8, max: 1.8 }; pop(p, '+' + n, 'cream') } return }
  rush.mine++; if (rush.on) player.hp = Math.min(100, player.hp + (boss ? 40 : 6)) // going after them keeps you alive a little longer
  const now = rush.t, lines = [], give = (s, n) => { lines.push([s, n]); count(rush.stunts, s) }, far = p.distanceTo(f.pos)
  combo = now - (last.t ?? -9) < 4 ? combo + 1 : 1
  if (combo > 1) give(['', '', 'DOUBLE KILL', 'TRIPLE KILL', 'QUAD KILL'][combo] ?? 'KILLING SPREE', combo * 250)
  if (now - (last.t ?? -9) < .12 && e.by !== 'GUNS') give('TWO IN ONE', 800)
  if (e.by === 'RUBBLE') give('BUILDING DROP', 1500)
  else if (e.by === 'CHAIN') give('CHAIN REACTION', 700)
  else { // weapons one after another
    if (last.by && last.by !== e.by) { arms = [...arms.filter(a => a !== e.by), e.by].slice(-3); if (new Set([...arms, last.by]).size > 2) { give('FULL ARSENAL', 1200); arms = [] } else give('WEAPON SWAP', 300) }
    last.by = e.by
  }
  if (!f.tank && !f.landed) {
    if (f.barrel > 0) give('MID ROLL', 700); else if (Math.abs(f.bank) > 2) give('UPSIDE DOWN', 700)
    if (f.pos.y - Math.max(0, ground(f.pos.x, f.pos.z)) < 45) give('LOW FLYER', 400)
  } else if (f.tank && !e.ground) give('SWATTED', 400)
  if (e.by === 'GUNS' && far < 170) give('POINT BLANK', 350); else if (far > 850) give('LONG SHOT', 400)
  if (player.hp < 30) give('LAST GASP', 500)
  last.t = now
  const base = boss ? 5000 : e.k || e.bird ? 400 : e.ground ? e.full > 20 ? 900 : 600 : 500, head = boss ? 'BOSS DOWN' : e.k ? 'GUN SMASHED' : e.bird ? 'CHOPPER DOWN' : e.ground ? 'TANK SMASHED' : 'JET SPLASHED', sum = earn(base + lines.reduce((a, l) => a + l[1], 0), boss ? 3 : 1, 1, 1, head, p)
  if (rush.on) hooks.best?.({ sum, head: boss ? e.name + ' DOWN' : lines.length ? lines.at(-1)[0] : head, e, p: p.clone(), v: e.v.clone() })
  rush.feed = { head: boss ? e.name + ' DOWN' : head, tone: lines.length > 1 || boss ? 'fire' : 'gold', lines: lines.slice(0, 4), sum, t: 2.6, max: 2.6 }
  pop(p, '+' + sum, lines.length > 1 ? 'fire' : 'gold'); sfx.combo(rush.mult, Math.min(5, 2 + lines.length)); rush.punch += 4 + lines.length * 2.5
  if (boss) { call(e.name + ' DESTROYED', 'fire', 3, 2.6); slowly(1.1) } else if (own && !mine.size && !queue.length) slowly(.7); else if (lines.length > 2 || combo > 2) slowly(.5)
}

const anyone = () => Math.random() < (rush.wave < 2 ? .25 : .4) ? 'tank' : 'jet'
function nextWave(team) {
  const n = rush.wave + 1, boss = n % 4 === 0; wait = 0; open = false
  queue = Array.from({ length: Math.min(20, Math.round((boss ? 1 + (n >> 2) : Math.min(14, 2 + Math.floor(n * .8))) * (.4 + team * .6))) }, anyone)
  if (boss) queue.unshift('boss'); begins(n)
}
function begins(n) { // for everyone in the room
  const boss = n % 4 === 0; rush.wave = n; rush.back = true; war.fierce = Math.min(2.2, .85 + n * .06); player.guard = Math.min(1, .25 + n * .03) // hits hurt less in the early waves
  call(boss ? 'BOSS WAVE' : 'WAVE ' + n, boss ? 'fire' : 'gold', 4, 2.2); sfx.fanfare(boss)
}
const cleared = () => fillFocus() ?? call('WAVE CLEAR +' + worth(400 + rush.wave * 100, 0), 'cyan', 2, 1.8)
const crown = (e, full) => { if (!e || e.boss) return; Object.assign(e, { boss: true, size: e.ground ? 1.8 : 2.3, full, name: e.ground ? 'JUGGERNAUT' : 'WARLORD' }); e.o.scale.setScalar(e.size); rush.boss = e }
function send(f, near, team) {
  const kind = queue[0], n = rush.wave / 4, big = kind === 'boss' && n % 2 === 0
  let e = near && !f.spec.ship && (kind === 'tank' || big) ? spawnTank(f) : spawn(f, 1050 + Math.random() * 300)
  if (!e && (kind === 'tank' || big)) e = spawn(f, 1200) // out at sea there is nowhere to put a tank
  if (!e) return
  queue.shift(); mine.add(e); e.kind = kind; e.by = null
  if (kind === 'boss') { e.hp = Math.round((45 + n * 25) * (.4 + team * .6)); crown(e, e.hp) }
}

// What the others in a room need to know, sent along with the enemies
export const packRush = () => rush.on ? [rush.run, +rush.over, rush.wave, rush.score, rush.mult, +rush.heat.toFixed(3), rush.kills, +open, queue.length, rush.boss ? rush.boss.slot + 1 : 0, rush.boss?.full ?? 0] : undefined
export function unpackRush([run, over, wave, points, mult, heat, kills, busy, left, boss, full]) {
  if (!rush.on || run < rush.run) return
  rush.run = run; rush.left = left
  if (!synced) { synced = true; if (wave) begins(wave); rush.mult = mult } // joined half way
  else if (wave > rush.wave) begins(wave); else if (open && !busy && wave) { cleared(); sfx.combo(mult, 4) }
  open = !!busy; setMult(mult); Object.assign(rush, { score: points, heat, kills })
  if (boss) crown(enemy(boss - 1), full); else if (rush.boss) { call(rush.boss.name + ' DESTROYED', 'fire', 3, 2.6); rush.boss = null }
  if (over && !rush.over) rush.done = true
}

// dt: real time, even in slow motion. T: the players, this one first. team: how many are still flying
export function stepRush(dt, f, alive, T = [{ f, alive }], team = +alive) {
  if (!rush.on) return
  tick(dt, f, alive)
  if (rush.over) return
  if (lead()) runWaves(dt, f, alive, T, team); else leading = false
  if (rush.record && rush.score > rush.record) { rush.record = 0; call('NEW BEST', 'gold', 3); sfx.fanfare() }
  if (alive) style(dt, f)
}
export function stepFree(dt, f, alive) {
  if (!rush.free) fresh(true, false, 0)
  tick(dt, f, alive)
  if (alive) style(dt, f)
  if (rush.heat <= 0) return
  if (!alive || (rush.heat -= fade(dt, f)) <= 0 && rush.mult === 1) { // that was it
    if (rush.best > 2) call('COMBO +' + rush.score.toLocaleString('en'), 'cyan', 2, 2.4)
    if (rush.mult > 1) sfx.drain(); Object.assign(rush, { heat: 0, fill: 0, score: 0, shown: 0, mult: 1, best: 1 }); return
  }
  if (rush.heat <= 0) { setMult(rush.mult - 1); rush.heat = .22 }
}
function tick(dt, f, alive) { // what is on the screen
  rush.t += dt; me = f; calm -= dt; if (slow > 0) slow -= dt
  rush.rate += ((slow > 0 && alive ? .32 : 1) - rush.rate) * (slow > 0 ? .3 : .12); if (rush.rate > .985) rush.rate = 1
  rush.shown += (rush.score - rush.shown) * .14; if (rush.score - rush.shown < 6) rush.shown = rush.score
  rush.bump = Math.max(0, rush.bump - dt * 3)
  if (rush.feed && (rush.feed.t -= dt) <= 0) rush.feed = null
  for (const l of [rush.calls, rush.pops]) for (let i = l.length; i--;) if (l === rush.calls && i) continue; else if ((l[i].t -= dt) <= 0) l.splice(i, 1)
}
const fade = (dt, f) => f.cut > 0 ? 0 : dt / (13 - rush.mult * .24) // it waits while lightning has your guns out
function runWaves(dt, f, alive, T, team) {
  if (!leading) { leading = true; mine = new Set(foes.filter(e => e.slot >= 0 && e.hp > 0)); for (const e of mine) e.kind = e.boss ? 'boss' : e.ground ? 'tank' : 'jet'; queue = Array.from({ length: rush.left ?? 0 }, anyone) } // whoever ran the waves has gone: carry on from here
  if (!team) { if (rush.coop && (gone += dt) > 2.4) rush.done = true; return } gone = 0
  // Enemies that wandered off without being shot down come back
  for (const e of mine) if (!e.o.visible || (e.hp > 0 && !foes.includes(e))) { mine.delete(e); queue.push(e.kind); if (e === rush.boss) rush.boss = null }
  const busy = mine.size || queue.length, out = T.filter((t, i) => i ? t.alive || t.f.tank : alive && !f.landed); if (busy) open = true
  if (busy) { if (queue.length && out.length && mine.size < Math.min(7, Math.min(5, 2 + Math.floor(rush.wave / 3)) + team - 1) && (wait -= dt) <= 0) { wait = 1.6 / team; const t = out[Math.floor(Math.random() * out.length)].f; send(t, t === f || t.pos.distanceTo(f.pos) < 1500, team) } }
  else if (open) {
    open = false; wait = 0; cleared(); apply(400 + rush.wave * 100, 0, 1, 1); sfx.combo(rush.mult, 4)
    const d = hooks.wave?.(rush.score); if (d) call(`${Math.abs(d).toLocaleString('en')} ${d > 0 ? 'AHEAD' : 'BEHIND'}`, d > 0 ? 'cyan' : 'cream', 2, 1.8) // of the best run
  } else if (out.length && (wait += dt) > (rush.wave ? 3 : 1.5)) nextWave(team)
  // The multiplier holds between waves, then drains, faster the higher it is
  if (busy && rush.mult > 1 && (rush.heat -= fade(dt, f)) <= 0) { setMult(rush.mult - 1); rush.heat = rush.mult > 1 ? .22 : 0 }
}
function style(dt, f) {
  if (f.tank || f.landed || f.wheels) { low = 0; return }
  // Low and fast over land, better still between buildings
  const y = f.pos.y - ground(f.pos.x, f.pos.z), fast = f.speed / f.spec.slow; lowGap -= dt
  if (fast > 135 && y < 30 && ground(f.pos.x, f.pos.z) > 2) low += dt; else low = 0
  if (lowGap <= 0 && fast > 110) {
    const l = Math.hypot(f.vel.x, f.vel.z) || 1, a = -f.vel.z / l, b = f.vel.x / l, wall = s => [14, 24, 34].some(d => blockAt(f.pos.x + a * d * s, f.pos.y, f.pos.z + b * d * s))
    if (wall(1) && wall(-1)) { lowGap = 1.6; cheer('THREADED IT', 600, null, .9, .3); hooks.feat('gap') }
    else if (low > .8 && (rush.on || rush.heat > 0)) { // in free flight only as part of a combo, or every quiet low flight would ring
      low = 0; lowGap = 1.6; cheer('LOW PASS', 250, null, .7, .15)
    }
  }
}
export const favourite = () => Object.entries(rush.stunts).sort((a, b) => b[1] - a[1])[0]
