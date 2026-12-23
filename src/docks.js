// The battleship that lies at the nearest dock, for whoever wants to take it out. The docks themselves are in roads.js and traffic.js
import { Vector3, Quaternion } from 'three'
import { tankModel } from './armor.js'
import { life, gone } from './life.js'
import { berth } from './roads.js'

const model = tankModel(9), pose = { pos: new Vector3(), q: new Quaternion(), mount: { q: new Quaternion() }, speed: 0 }, UP = new Vector3(0, 1, 0), hurt = new Map()
export const docks = { near: null, free: false, taken: null } // near: the closest dock in sight. free: a ship is lying there. taken: the dock whose ship the player has
export const hideShip = () => { model.o.visible = docks.free = false }
export const alongside = (p, r = 130) => !!docks.near && Math.hypot(p.x - docks.near.pier.x, p.z - docks.near.pier.z) < r
export function stepDocks(t, p, riders, things) { // things: see life.js
  let near = null, best = 2600; for (const r of life.roads.shown.values()) if (r.l.pier) { const d = Math.hypot(r.l.pier.x - p.x, r.l.pier.z - p.z); if (d < best) { best = d; near = r.l } }
  docks.near = near; if (!near) return hideShip()
  const k = 'm' + near.k, b = berth(near), away = docks.taken === near.k && riders[0]?.spec.ship || riders.some(f => f.spec?.ship && Math.hypot(f.pos.x - b.x, f.pos.z - b.z) < 150)
  if (away || gone(k)) return hideShip()
  docks.free = model.o.visible = true; pose.pos.set(b.x, Math.sin(t * .6) * .25 - .2, b.z); pose.mount.q.copy(pose.q.setFromAxisAngle(UP, -b.a)); model.pose(pose)
  // shortcut: hits are only counted by games that are near it; count them for everyone if friends ever see different wrecks
  for (let i = -3; i <= 3; i++) things.push({ k, x: b.x + Math.sin(b.a) * i * 26, y: -1, z: b.z - Math.cos(b.a) * i * 26, w: 13, h: i ? 14 : 36, boom: 44, back: 150, kind: 'ship', bear: r => { const n = (hurt.get(k) ?? 0) + r; hurt.set(k, n < 220 ? n : 0); return n < 220 } })
}
