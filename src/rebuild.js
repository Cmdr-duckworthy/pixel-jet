// Builders: a while after the last hit they come back to a broken building and put it up again block by block, then fill in the craters around it.
// In a room each building is repaired by the game of whoever is closest, which tells the others; every game shows the same cranes.
import * as THREE from 'three'
import { Build } from './jet.js'
import { box, many, put, gone } from './life.js'
import { chunks, edits, missing, rebuildTo, packMissing, fillCrater, surface, site, inPit, BW, BH, SIZE } from './world.js'
import { CITY, cityDist, strip, baseDist, ss } from './height.js'
import { skyTime } from './render.js'
import { tell, puff } from './fx.js'
import { war } from './foes.js'
import * as sfx from './audio.js'

const MOST = 3, SHOWN = 8, REACH = 1700, CREW = 4, HOOK = .9 // jobs this game runs at once, jobs drawn, how far from the player
export const rebuild = { WAIT: 120, STEP: 4, jobs: new Map() } // seconds of quiet before they dare to come, and from one block to the next
const id = (c, b) => c.k + ':' + b.base
site.built = (c, b) => { const k = id(c, b), j = rebuild.jobs.get(k) ?? { c, b, k }; rebuild.jobs.set(k, Object.assign(j, { c, b, t: 0, mine: false })); placed(j) }

const AMBER = 0xf0b850, mast = many(box(box(box(box(box(new Build(), -1, 0, -1, .5, 1, .5, AMBER), 1, 0, -1, .5, 1, .5, AMBER), -1, 0, 1, .5, 1, .5, AMBER), 1, 0, 1, .5, 1, .5, AMBER), 0, 0, 0, 1, 1, 1, 0xb8862c), SHOWN)
const jib = many(box(box(box(box(new Build(), 0, 0, -17, 1.4, 1.4, 46, AMBER, 0xb8862c), 0, -2, 9, 3, 3.4, 4, 0x6f6e84), 0, -3, -2.4, 2.4, 3, 2.4, 0xf4f1e4, 0x55597a), 0, 1.4, 0, 1, 6, 1, AMBER), SHOWN) // points north, the counterweight behind
const cable = many(box(new Build(), 0, 0, 0, .3, 1, .3, 0x303048), SHOWN), load = many(box(new Build(), 0, 0, 0, BW, BH, BW, 0xffffff, 0xdbd2d0), SHOWN)
const crew = many(box(box(box(new Build(), 0, 0, 0, .8, 1.1, .5, 0x4d7792), 0, 1.1, 0, 1.1, 1.1, .6, 0xf08a50), 0, 2.25, 0, .7, .7, .7, 0xffe9a0), SHOWN * CREW)
const M = new THREE.Matrix4(), col = new THREE.Color(), at = new THREE.Vector3(), all = [mast, jib, cable, load, crew]; rebuild.all = all; for (const o of all) o.visible = false
const spot = (b, n) => at.set(b.x + (n % b.nx + .5) * BW, b.y + Math.floor(n / b.nx / b.nz) * BH, b.z + (Math.floor(n / b.nx) % b.nz + .5) * BW)
const placed = j => { if (j.next === undefined) return; const p = spot(j.b, j.next); sfx.impact(p); for (const s of [-6, 6]) puff(p.x + s, p.y + 1, p.z + s, 5, 1.2, 0xd8c4bc, 1); j.next = missing(j.c, j.b)[0] }

function look(p, mine) { // which buildings this game takes care of
  const now = skyTime.value, list = []
  for (const c of chunks.values()) if (c.edit?.blocks.size) for (const b of c.buildings) {
    if (b.alive === b.nx * b.nz * b.ny || now - (c.edit.hit?.get(b.base) ?? -1e9) < rebuild.WAIT || inPit(b.x, b.z)) continue // nobody builds in the Tsar Bomba's pit
    const d = Math.hypot(b.x - p.x, b.z - p.z), k = id(c, b), j = rebuild.jobs.get(k); if (d > REACH || !mine(b.x, b.z) || gone('c' + k) || j && !j.mine && j.t < 12) continue
    list.push({ c, b, k, d: d - (j ? 400 : 0) }) // whatever they have started comes first
  }
  list.sort((a, b) => a.d - b.d); const keep = new Set()
  for (const { c, b, k } of list.slice(0, MOST)) { keep.add(k); const j = rebuild.jobs.get(k) ?? { t: 0 }; rebuild.jobs.set(k, Object.assign(j, { c, b, k, mine: true })) }
  for (const [k, j] of rebuild.jobs) if (j.mine && !keep.has(k) || !j.mine && j.t > 12 || chunks.get(j.c.k) !== j.c || !missing(j.c, j.b).length || now - (j.c.edit.hit?.get(j.b.base) ?? -1e9) < 5) rebuild.jobs.delete(k)
  for (const c of chunks.values()) for (const q of c.edit?.craters ?? []) { // one crater at a time, once everything around it stands
    if (Math.floor(q.x / 480) !== c.cx || Math.floor(q.z / 480) !== c.cz) continue
    q.t ??= now; if (now - q.t < rebuild.WAIT || inPit(q.x, q.z) || !mine(q.x, q.z)) continue
    const near = c.buildings.filter(b => Math.hypot((b.x + b.x1) / 2 - q.x, (b.z + b.z1) / 2 - q.z) < 90)
    if (!near.length && cityDist(q.x, q.z) > CITY.r || near.some(b => b.alive < b.nx * b.nz * b.ny)) continue
    tell('v', q.x, q.z); return fillCrater(q.x, q.z)
  }
}
const inside = (b, all) => all.some(o => o.pos.x > b.x - 9 && o.pos.x < b.x1 + 9 && o.pos.z > b.z - 9 && o.pos.z < b.z1 + 9 && o.pos.y < b.y + b.ny * BH + 12)
// Whoever goes down gets the airstrip closest to them back as new, hangars included
export function mendStrip(p, others) {
  const s = strip(p.x, p.z), on = (x, z, r) => { const o = strip(x, z); return o.x === s.x && o.z === s.z && baseDist(x, z) <= r }
  const holes = [...edits].flatMap(([k, e]) => e.craters.filter(q => k === Math.floor(q.x / SIZE) + ',' + Math.floor(q.z / SIZE) && on(q.x, q.z, q.r * 1.7))) // a crater is listed in every chunk it touches: count it once
  for (const q of holes) { tell('v', q.x, q.z); fillCrater(q.x, q.z) }
  for (const c of chunks.values()) if (c.edit) for (const b of c.buildings) if (on(b.x, b.z, 0) && (b.smashed || missing(c, b).length) && !inside(b, others)) { rebuildTo(c, b, []); tell('u', c.cx, c.cz, b.base, 0, 0, 0) }
}
let tick = 0
export function stepRebuild(dt, f, others, on, things) { // on: not in endless mode, where the ruins are part of the run
  const p = f.pos, all = [f, ...others]
  // The nearest player's game does the work. Each sees the others a little off from where they are, so when it is close the lower number has it
  if (tick++ % 60 === 0) { if (on) look(p, (x, z) => { const d = Math.hypot(x - p.x, z - p.z); return others.every(o => Math.hypot(x - o.pos.x, z - o.pos.z) > d + (war.me < o.id ? -100 : 100)) }); else rebuild.jobs.clear() }
  let n = 0, m = 0
  for (const j of rebuild.jobs.values()) {
    const { c, b } = j; j.next ??= missing(c, b)[0]; if (j.next === undefined) continue
    if (j.t < rebuild.STEP || !j.mine) j.t += dt; else if (!inside(b, all)) { const left = missing(c, b).slice(1); rebuildTo(c, b, left); tell('u', c.cx, c.cz, b.base, ...packMissing(left)); j.t = 0; placed(j); if (j.next === undefined) continue }
    const d = Math.hypot(b.x - p.x, b.z - p.z); if (n >= SHOWN || d > 2200) continue
    const x = b.x - 4, z = b.z - 4, y = surface(x, z), big = b.nx * b.nz * b.ny > 1, u = Math.min(1, j.t / rebuild.STEP)
    if (d < 520) for (let i = 0; i < CREW; i++) { const a = i * 2.4 + b.x, w = b.x - 3 + (i % 2) * (b.x1 - b.x + 6), v = b.z + 3 + (Math.sin(skyTime.value * .35 + a) * .5 + .5) * (b.z1 - b.z - 6), hop = i % 2 ? Math.abs(Math.sin(skyTime.value * 5 + i)) * .35 : 0; put(crew, m++, w, surface(w, v) + hop, v, i % 2 ? (i > 1 ? Math.PI / 2 : -Math.PI / 2) : Math.cos(skyTime.value * .35 + a) > 0 ? Math.PI : 0) }
    if (!big) continue
    // The crane fetches a block from the street, swings round and lowers it into its place
    const top = b.y + b.ny * BH + 17, q = spot(b, j.next), a0 = -2.3, r0 = 10, a1 = Math.atan2(q.x - x, -(q.z - z)), r1 = Math.hypot(q.x - x, q.z - z), s = ss(.2, .65, u), a = a0 + Math.atan2(Math.sin(a1 - a0), Math.cos(a1 - a0)) * s, r = r0 + (r1 - r0) * s
    const high = top - BH - 5, hy = u < .65 ? y + 1 + (high - y - 1) * ss(0, .24, u) : high + (q.y - high) * ss(.65, .97, u), X = x + Math.sin(a) * r, Z = z - Math.cos(a) * r
    mast.setMatrixAt(n, M.makeScale(1, top - y, 1).setPosition(x, y, z)); put(jib, n, x, top, z, a); cable.setMatrixAt(n, M.makeScale(1, Math.max(1, top - hy - BH), 1).setPosition(X, hy + BH, Z)); put(load, n, X, hy, Z, a * (1 - ss(.5, .7, u)), HOOK + (1 - HOOK) * u); load.setColorAt(n++, col.set(b.tone))
    things.push({ k: 'c' + j.k, kind: 'crane', x, y, z, w: 2.4, h: top - y + 6, back: 90, boom: 14, frail: true })
  }
  for (const [o, count] of [[mast, n], [jib, n], [cable, n], [load, n], [crew, m]]) { o.count = count; o.visible = count > 0; o.instanceMatrix.needsUpdate = count > 0 }
  load.instanceColor.needsUpdate = n > 0
}
