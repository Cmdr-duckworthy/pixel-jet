// The territory war in the world: a flag over every place, stores to wreck in the ones the enemy holds, and jets and tanks that defend it or attack yours.
// frontline.js keeps count and warmap.js draws the map. By yourself only. main.js calls stepFront() once per step.
import * as THREE from 'three'
import { Build } from './jet.js'
import { box, many, put, life } from './life.js'
import { surface } from './world.js'
import { height, hash, cityDist, baseDist, forest } from './height.js'
import { pointsNear, clear, hamlet } from './roads.js'
import { railNear } from './rail.js'
import { war, spawn, spawnTank, craft } from './foes.js'
import { say, hooks, fire, puff, spark, explode, buzz } from './fx.js'
import { plate } from './races.js'
import { safe } from './hud.js'
import { minimap } from './minimap.js'
import { W, H } from './render.js'
import { saved, save } from './touch.js'
import { front, stepWar, unpackWar, packWar, newWar, weaken, repel, open, count, gap } from './frontline.js'
import * as sfx from './audio.js'

const NEAR = 1500, SEEN = 2600, STORES = 5, WORTH = 17, KILL = 24, V = () => new THREE.Vector3() // NEAR: where the fighting starts. WORTH and KILL: what a wrecked store and a lost jet or tank cost a garrison
Object.assign(front, { goal: null, here: null, mark: { p: V(), tag: '', plate: true }, flak: false, ending: 0 }) // goal: the place picked on the map. here: the one being fought over around the player

const YOURS = new THREE.Color(0x6fc7b8), THEIRS = new THREE.Color(0xd9402c), pole = many(box(new Build(), 0, 0, 0, 1.4, 58, 1.4, 0xe6e2da, 0xb8b0b8), front.nodes.length)
const flag = many(new Build().slab([[0, 0], [26, 2], [22, 8], [26, 15], [0, 16]], 0, .6, 0xffffff, 0xd8d0d8, ([x, y, z]) => [z, y + 40, x]), front.nodes.length)
export const store = many([[-7, -4], [0, -5], [7, -3]].reduce((b, [x, z], i) => box(b, x, 0, z, 6, i === 1 ? 8 : 5, 6, 0xb08a58, 0x7d6248), box(new Build().loft([[-9, 3.2, 6.4, 0], [9, 3.2, 6.4, 0]], 0xb83a2e, 0x7a2c30).loft([[-9.4, 1, 7.4, 6], [-6, 1, 7.4, 6]], 0x3a3448), 0, 0, 9, 22, 1, 7, 0x4a4252)), STORES * 4)
pole.count = flag.count = store.count = 0

// (the missions put up the same stores, see eras.js)
// Open, level ground around a place, away from roads and houses. The first spot is for the flag
function spots(n) {
  if (n.spots) return n.spots; n.spots = []
  const homes = [], cx = Math.floor(n.x / 480), cz = Math.floor(n.z / 480); if (n.kind === 'town') for (const i of [-1, 0]) for (const k of [-1, 0]) homes.push(...hamlet(cx + i, cz + k)?.houses ?? [])
  const good = (x, z, picky) => { const h = height(x, z); return h > 3 && h < 140 && [[14, 0], [-14, 0], [0, 14], [0, -14]].every(([a, b]) => Math.abs(height(x + a, z + b) - h) < 4) && cityDist(x, z) > 700 && baseDist(x, z) > 30 && !((railNear(x, z)?.d ?? 99) < 45) && (!picky || forest(x, z) < .5) && homes.every(o => Math.hypot(o.x + 7 - x, o.z + 7 - z) > 34) && n.spots.every(s => Math.hypot(s.x - x, s.z - z) > 85) && clear(pointsNear(Math.floor(x / 480), Math.floor(z / 480)), x, z) > 26 }
  for (const picky of [true, false]) for (let r = 60; r < 1050 && n.spots.length <= STORES; r += 35) for (let i = 0; i < 12 && n.spots.length <= STORES; i++) { const a = i / 12 * 6.283 + hash(r, i, n.x | 0) * .5, x = n.x + Math.sin(a) * r, z = n.z - Math.cos(a) * r; if (good(x, z, picky)) n.spots.push({ x, z, a }) }
  return n.spots
}

let units = [], next = 0, keep = 0, waving = 0
const ghost = { id: 0, pos: V(), vel: V(), q: new THREE.Quaternion(), mount: { pos: V(), q: new THREE.Quaternion() }, spec: {}, tank: false }, UP = V().set(0, 1, 0), p = V()
const flat = (n, o) => Math.hypot(n.x - o.x, n.z - o.z)
const keepWar = () => { saved.war = packWar(); save() }
const home = () => { for (const { e } of units) if (e.hp > 0) { e.quit = true; if (!e.ground) { e.away = 1e9; e.out.set(Math.random() - .5, .2, Math.random() - .5).normalize() } } units = [] } // the fight here is over: they turn away
export const pick = n => { front.goal = n; aim() }
export const targets = pos => [...front.nodes.filter(n => n.own > 0 && n.raid), ...front.nodes.filter(n => open(n, 1))].sort((a, b) => flat(a, pos) - flat(b, pos)) // where the player is of use, nearest first
function aim() { const n = front.goal; if (n) { front.mark.tag = n.name; front.mark.p.set(n.x, Math.max(0, height(n.x, n.z)) + 60, n.z) } }
export const base = pos => front.nodes.filter(n => n.kind === 'strip' && n.own > 0).sort((a, b) => flat(a, pos) - flat(b, pos))[0] ?? front.nodes[0] // the nearest airstrip that is still yours
export const hostile = (x, z) => front.on && front.nodes.some(n => n.own < 0 && n.kind === 'strip' && Math.hypot(n.x - x, n.z - z) < 800)
export function startFront() { unpackWar(saved.war); front.on = true; front.here = null; front.ending = 0; units = []; next = 4; for (const n of front.nodes) n.stores = null; war.fierce = .75 + front.lv * .12; pick(targets(front.nodes[0])[0]) }
export function stopFront() { if (!front.on) return; keepWar(); front.on = front.flak = false; home(); front.here = front.goal = null; pole.count = flag.count = store.count = 0; war.fierce = 1 }
export function again(lv = front.lv) { home(); newWar(lv); front.ending = 0; front.here = null; for (const n of front.nodes) n.stores = null; war.fierce = .75 + lv * .12; keepWar(); pick(targets(front.nodes[0])[0]) }

front.news = (what, n) => {
  if (what === 'won' || what === 'lost') { if (n === front.here) { home(); if (what === 'won') { hooks.score?.('DIVE', 3000, { name: n.kind === 'town' ? 'TOWN TAKEN' : n.kind === 'dock' ? 'DOCKS TAKEN' : n.kind === 'city' ? 'CITY TAKEN' : 'AIRSTRIP TAKEN' }); buzz(50, .8) } } n.stores = null; say(n.name + (what === 'won' ? ' IS OURS' : ' IS LOST')); what === 'won' ? sfx.fanfare() : sfx.beep(260, .3, .1); if (n === front.goal) front.goal = null }
  if (what === 'raid' && n.own > 0) { say(n.name + ' IS UNDER ATTACK'); sfx.alarm() }
  if (what === 'held' && n.own > 0 && n === front.here) { say('ATTACK BEATEN OFF'); hooks.score?.('DIVE', 1500, { name: 'PLACE HELD' }); home() }
  if (what === 'victory' || what === 'defeat') { say(what === 'victory' ? 'THE WAR IS WON' : 'THE WAR IS LOST'); front.ending = 5; home(); sfx.fanfare(what === 'defeat') }
}

export function stepFront(t, dt, f, alive) {
  if (!front.on) return
  stepWar(dt); if ((keep += dt) > 10) { keep = 0; keepWar() }
  front.flak = front.nodes[1].own < 0 // whoever holds the first city has its guns
  if (!front.goal || front.goal.own > 0 && !front.goal.raid) pick(targets(f.pos)[0] ?? null)

  // The fight around the player
  const { own, raid } = front.here ?? {}, near = front.nodes.filter(n => (n.own < 0 || n.raid) && flat(n, f.pos) < NEAR).sort((a, b) => flat(a, f.pos) - flat(b, f.pos))[0] ?? null
  if (near !== front.here && !(front.here && flat(front.here, f.pos) < NEAR + 300 && (own < 0 || raid))) { home(); front.here = near; next = 1.5 }
  for (const u of units) if (u.e.hp <= 0 || !u.e.o.visible) { u.gone = true; if (u.e.hp <= 0 && u.n === front.here) u.n.own < 0 ? weaken(u.n, KILL) : u.n.raid && repel(u.n.raid, KILL) }
  units = units.filter(u => !u.gone)
  const n = front.here, left = !n ? 0 : n.own < 0 ? n.hold : n.raid?.force ?? 0
  if (n && alive && left > 12 && !front.over && (next -= dt) <= 0) {
    next = Math.max(4, 8 - front.lv * .5); const air = units.filter(u => !u.e.ground).length, land = units.length - air, most = Math.min(3, 1 + Math.ceil(left / 50) + (front.lv > 3))
    ghost.pos.set(n.x, Math.max(0, height(n.x, n.z)) + 8, n.z); ghost.mount.pos.copy(ghost.pos); ghost.q.setFromAxisAngle(UP, Math.random() * 6.283); ghost.mount.q.copy(ghost.q)
    const e = land < (f.tank ? 3 : 2) && land <= air ? spawnTank(ghost, 170) : air < (f.tank ? 1 : most) ? spawn(ghost, 700) : null
    if (e) { e.war = true; units.push({ e, n }) }
  }

  // Flags and stores
  let flags = 0, k = 0
  for (const n of front.nodes) {
    const d = flat(n, f.pos); if (d > SEEN) continue
    const [mast, ...rest] = spots(n), c = n.own > 0 ? YOURS : THEIRS; if (mast) { const y = surface(mast.x, mast.z); put(pole, flags, mast.x, y, mast.z, 0); flag.setColorAt(flags, c); put(flag, flags++, mast.x, y, mast.z, 1.1 + Math.sin(t * 1.3 + n.x) * .25) }
    if (n.own < 0) for (const [i, s] of rest.entries()) {
      n.stores ??= rest.map((s, i) => ({ k: `w${front.nodes.indexOf(n)}-${i}`, kind: 'stores', x: s.x, y: 0, z: s.z, w: 13, h: 12, boom: 32, back: 150, foe: true, own: { points: 400 }, bear: r => { if (r < 12) return true; weaken(n, WORTH); return false } }))
      const o = n.stores[i]; if (!o || life.dead.get(o.k) > life.t) continue
      if (k < store.instanceMatrix.count) { o.y = surface(s.x, s.z) - 1; life.things.push(o); put(store, k++, s.x, o.y + .8, s.z, s.a) }
    }
    if (n.raid && Math.random() < dt * 5) { // the two sides at it on the ground
      const a = Math.random() * 6.283, r = 60 + Math.random() * 200, x = n.x + Math.sin(a) * r, z = n.z + Math.cos(a) * r, y = surface(x, z)
      if (Math.random() < .35) { fire(x, y + 2, z, 6, 7, .5); puff(x, y + 6, z, 12, 5, 0x3a3042, 7); sfx.boom(p.set(x, y, z), 12) }
      else for (let i = 0; i < 5; i++) spark(x, y + 3, z, Math.sin(a + 2) * 190 + i * 6, 22 + i * 3, Math.cos(a + 2) * 190, { size: .9, life: .7, color: i % 2 ? 0xffc040 : 0xff6a38, spin: 0 })
    }
  }
  pole.count = flag.count = flags; store.count = k; for (const o of [pole, flag, store]) o.instanceMatrix.needsUpdate = true; if (flag.instanceColor) flag.instanceColor.needsUpdate = true
}
export function drawFront(view, touch, shown) {
  if (!front.on || !shown) return; const n = front.here, hot = n && (n.own > 0 && n.raid)
  plate(view, touch, `${count(1)}-${count(-1)}`, hot ? '#d9542f' : '#e8b050', '', n && (hot ? `ENEMY ${Math.ceil(n.raid.force)}` : `HOLD ${Math.ceil(n.hold)}`), hot ? '#d9542f' : '#f3e4cf', 12, view > .5 ? null : touch ? [safe.l + 14, minimap.y + minimap.r + 18] : [10, 54]) // under the speed or the little map: the points of a combo have the middle
}
