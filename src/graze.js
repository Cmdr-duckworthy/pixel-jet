// Near misses: passing close to something solid, or to another plane, is felt as a rush of air on that side and a small push. Nothing is written on the screen.
import { Vector3 } from 'three'
import { blockAt, treeAt } from './world.js'
import { lifeAt } from './life.js'
import { mates, foes, buzz } from './fx.js'
import * as sfx from './audio.js'

const ROOM = 9, FAST = 110, PUSH = .4, SIDES = [[1, 0], [-1, 0], [0, 1], [0, -1]], p = new Vector3(), rel = new Vector3()
export const graze = { n: 0, count: 0 } // n: how many in a row, count: all of them, for the tests
let last = null, since = 9, push = 0, tick = 0
function close(f) { // what is within reach of a wingtip, with p at that place
  const wide = f.spec.tip?.[0] ?? 4.7
  for (const e of [...mates, ...foes]) if (!e.ground && e.hp > 0 && e.v && e.p.distanceTo(f.pos) < wide + ROOM + 3 * (e.size ?? 1) && rel.subVectors(e.v, f.vel).length() > 30) { p.copy(e.p); return e } // flying along in formation is no near miss
  for (const [x, y] of SIDES) {
    p.set(x * (wide + ROOM), y * ROOM, 0).applyQuaternion(f.q).add(f.pos)
    const h = blockAt(p.x, p.y, p.z)?.b ?? lifeAt(p.x, p.y, p.z); if (h) return h.k ?? h.kind ?? h
    if (!y && treeAt(p.x, p.y, p.z)) return 'tree'
  }
}
export function stepGraze(dt, f, on) { // on: in the air, with wings, below space
  since += dt; if (since > 4) { last = null; graze.n = 0 }
  if (!on) { push = 0; return }
  if (push > 0) { push -= dt; if (f.speed < 400) f.vel.addScaledVector(rel.copy(f.vel).normalize(), 36 * f.spec.slow * dt) }
  if (f.speed < FAST * f.spec.slow || ++tick % 2 || since < .8 + Math.min(graze.n, 6) * .2) return // further apart the longer it goes on, so a street full of them does not wear out
  const h = close(f); if (!h || h === last) return
  last = h; since = 0; push = PUSH; graze.count++; sfx.graze(p, graze.n++); buzz(18, .5)
}
