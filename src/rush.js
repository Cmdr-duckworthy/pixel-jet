// Endless mode: waves of enemies, points, and a multiplier that climbs with every kill and drains when things go quiet.
// This file keeps the score and sends the waves; rushhud.js draws it. main.js calls step() once per step.
import { foes, hooks, player } from './fx.js'
import { war, setWar, spawn, spawnTank } from './foes.js'
import { blockAt, ground } from './world.js'
import { opts } from './touch.js'
import * as sfx from './audio.js'

export const TOP = 25, TIERS = [[5, 'HOT STREAK'], [10, 'ON FIRE'], [15, 'UNSTOPPABLE'], [20, 'LEGENDARY'], [25, 'MAXIMUM']]
// heat: 1 right after a kill, 0 costs a step of the multiplier. feed: the latest kill and its bonuses. calls: big announcements. pops: points floating where they were earned
export const rush = { on: false, over: false, rate: 1, punch: 0, feed: null, calls: [], pops: [], boss: null }
let was = false, queue = [], mine = new Set(), wait = 0, slow = 0, calm = 0, last = {}, arms = [], low = 0, lowGap = 0, combo = 0, open = false
const count = (o, k) => { o[k] = (o[k] ?? 0) + 1 }

export function startRush() {
  if (!rush.on) was = war.on
  setWar(false); setWar(true); war.rush = true; war.fierce = 1; hooks.score = score; hooks.fallen = fallen
  Object.assign(rush, { on: true, over: false, rate: 1, punch: 0, wave: 0, score: 0, shown: 0, mult: 1, best: 1, heat: 0, kills: 0, biggest: 0, stunts: {}, feed: null, calls: [], pops: [], boss: null, t: 0, bump: 0 })
  queue = []; mine.clear(); open = false; wait = 0; slow = calm = low = lowGap = combo = 0; last = {}; arms = []
}
export function stopRush() { if (!rush.on) return; rush.on = rush.over = false; rush.rate = player.guard = 1; war.rush = false; war.fierce = 1; hooks.score = hooks.fallen = null; setWar(was) }
export function endRush() { rush.over = true; rush.rate = 1; war.rush = false; setWar(false); war.rush = true } // the world carries on behind the results, without enemies

const call = (text, tone = 'gold', big = 3, t = 1.9) => { if (rush.calls.length > 2) rush.calls.shift(); rush.calls.push({ text, tone, big, t, max: t }) }
const pop = (p, text, tone) => { if (rush.pops.length > 7) rush.pops.shift(); rush.pops.push({ p: { x: p.x, y: p.y, z: p.z }, text, tone, t: 1.4 }) }
const slowly = t => { if (opts.action && calm <= 0) { slow = t; calm = 6; sfx.whoosh() } } // only now and then, or it would stop being special
const add = n => { n = Math.round(n * rush.mult / 10) * 10; rush.score += n; rush.biggest = Math.max(rush.biggest, n); return n }
function raise(n = 1) {
  const from = rush.mult; rush.mult = Math.min(TOP, from + n); rush.best = Math.max(rush.best, rush.mult); rush.heat = 1; rush.bump = 1
  const t = TIERS.find(t => from < t[0] && rush.mult >= t[0]); if (t) { call(t[1], t[0] > 9 ? 'fire' : 'gold', 3); rush.punch += 5 }
}

// Everything the player destroys or pulls off that is not an enemy
function score(kind, n, p) {
  if (rush.over) return
  if (kind === 'BLOCKS') { add(n * 10); rush.heat = Math.max(rush.heat, Math.min(.5, rush.heat + n * .008)); if (n > 24) { count(rush.stunts, 'DEMOLITION'); cheer('DEMOLITION', 500, p) } }
  else if (kind === 'TRAFFIC') { rush.heat = Math.max(rush.heat, Math.min(.6, rush.heat + .06)); pop(p, '+' + add(n), 'cream') }
  else if (kind === 'FOOLED') { rush.heat = Math.max(rush.heat, .8); cheer('MISSILE FOOLED', 400) }
}
function cheer(text, points, p) { // a bonus by itself, without a kill
  count(rush.stunts, text); const n = add(points); rush.feed = { head: text, tone: 'cyan', lines: [], sum: n, t: 2, max: 2 }; if (p) pop(p, '+' + n, 'cyan'); sfx.combo(rush.mult, 1)
}

let me = null
function fallen(e) { // called by foes.js and flak.js when an enemy goes down
  if (!rush.on || rush.over) return
  const boss = e.boss, own = mine.delete(e); if (boss) rush.boss = null
  const p = e.p, f = me; if (!e.by || !f) { if (own) { const n = add(100); rush.feed = { head: 'ENEMY CRASHED', tone: 'cream', lines: [], sum: n, t: 1.8, max: 1.8 }; pop(p, '+' + n, 'cream') } return }
  rush.kills++; raise(boss ? 3 : 1); player.hp = Math.min(100, player.hp + (boss ? 40 : 6)) // going after them keeps you alive a little longer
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
  const base = boss ? 5000 : e.k ? 400 : e.ground ? e.full > 20 ? 900 : 600 : 500, sum = add(base + lines.reduce((a, l) => a + l[1], 0))
  rush.feed = { head: boss ? e.name + ' DOWN' : e.k ? 'GUN SMASHED' : e.ground ? 'TANK SMASHED' : 'JET SPLASHED', tone: lines.length > 1 || boss ? 'fire' : 'gold', lines: lines.slice(0, 4), sum, t: 2.6, max: 2.6 }
  pop(p, '+' + sum, lines.length > 1 ? 'fire' : 'gold'); sfx.combo(rush.mult, Math.min(5, 2 + lines.length)); rush.punch += 4 + lines.length * 2.5
  if (boss) { call(e.name + ' DESTROYED', 'fire', 3, 2.6); slowly(1.1) } else if (own && !mine.size && !queue.length) slowly(.7); else if (lines.length > 2 || combo > 2) slowly(.5)
}

function nextWave() {
  const n = ++rush.wave, boss = n % 4 === 0; war.fierce = Math.min(2.2, .85 + n * .06); player.guard = Math.min(1, .25 + n * .03); wait = 0 // hits hurt less in the early waves
  queue = Array.from({ length: boss ? 1 + (n >> 2) : Math.min(14, 2 + Math.floor(n * .8)) }, () => Math.random() < (n < 2 ? .25 : .4) ? 'tank' : 'jet')
  if (boss) queue.unshift('boss'); call(boss ? 'BOSS WAVE' : 'WAVE ' + n, boss ? 'fire' : 'gold', 4, 2.2); sfx.fanfare(boss)
}
function send(f) {
  const kind = queue[0], n = rush.wave / 4, big = kind === 'boss' && n % 2 === 0
  let e = kind === 'tank' || big ? spawnTank(f) : spawn(f, 1050 + Math.random() * 300)
  if (!e && (kind === 'tank' || big)) e = spawn(f, 1200) // out at sea there is nowhere to put a tank
  if (!e) return
  queue.shift(); mine.add(e); e.kind = kind; e.by = null
  if (kind === 'boss') { Object.assign(e, { boss: true, size: e.ground ? 1.8 : 2.3, hp: 45 + n * 25, full: 45 + n * 25, name: e.ground ? 'JUGGERNAUT' : 'WARLORD' }); e.o.scale.setScalar(e.size); rush.boss = e }
}

export function stepRush(dt, f, alive) { // dt: real time, even in slow motion
  if (!rush.on) return
  rush.t += dt; me = f; calm -= dt; if (slow > 0) slow -= dt
  rush.rate += ((slow > 0 && alive ? .32 : 1) - rush.rate) * (slow > 0 ? .3 : .12); if (rush.rate > .985) rush.rate = 1
  rush.shown += (rush.score - rush.shown) * .14; if (rush.score - rush.shown < 6) rush.shown = rush.score
  rush.bump = Math.max(0, rush.bump - dt * 3)
  if (rush.feed && (rush.feed.t -= dt) <= 0) rush.feed = null
  for (const l of [rush.calls, rush.pops]) for (let i = l.length; i--;) if (l === rush.calls && i) continue; else if ((l[i].t -= dt) <= 0) l.splice(i, 1)
  if (rush.over || !alive) return
  // Enemies that wandered off without being shot down come back
  for (const e of mine) if (!e.o.visible || (e.hp > 0 && !foes.includes(e))) { mine.delete(e); queue.push(e.kind); if (e === rush.boss) rush.boss = null }
  const busy = mine.size || queue.length; if (busy) open = true
  if (busy) { if (queue.length && mine.size < Math.min(5, 2 + Math.floor(rush.wave / 3)) && !f.landed && (wait -= dt) <= 0) { wait = 1.6; send(f) } }
  else if (open) {
    open = false; wait = 0; const n = add(400 + rush.wave * 100); call('WAVE CLEAR +' + n, 'cyan', 2, 1.8); rush.heat = 1; sfx.combo(rush.mult, 4)
  } else if (!f.landed && (wait += dt) > (rush.wave ? 3 : 1.5)) nextWave()
  // The multiplier holds between waves, then drains, faster the higher it is
  if (busy && rush.mult > 1 && (rush.heat -= dt / (13 - rush.mult * .24)) <= 0) { rush.mult--; rush.heat = rush.mult > 1 ? .22 : 0; sfx.drain() }
  if (f.tank || f.landed || f.wheels) { low = 0; return }
  // Low and fast over land, better still between buildings
  const y = f.pos.y - ground(f.pos.x, f.pos.z); lowGap -= dt
  if (f.speed > 135 && y < 30 && ground(f.pos.x, f.pos.z) > 2) low += dt; else low = 0
  if (lowGap <= 0 && f.speed > 110) {
    const l = Math.hypot(f.vel.x, f.vel.z) || 1, a = -f.vel.z / l, b = f.vel.x / l, wall = s => [14, 24, 34].some(d => blockAt(f.pos.x + a * d * s, f.pos.y, f.pos.z + b * d * s))
    if (wall(1) && wall(-1)) { lowGap = 1.6; rush.heat = Math.max(rush.heat, Math.min(.9, rush.heat + .3)); cheer('THREADED IT', 600) }
    else if (low > .8) { low = 0; lowGap = 1.6; rush.heat = Math.max(rush.heat, Math.min(.7, rush.heat + .15)); cheer('LOW PASS', 250) }
  }
}
export const favourite = () => Object.entries(rush.stunts).sort((a, b) => b[1] - a[1])[0]
