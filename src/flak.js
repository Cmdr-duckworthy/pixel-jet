// Anti-air guns around the city and on the coast. They only wake while enemies are on.
// shortcut: every game works out the fire at its own player only, so in a room you don't see the bursts around friends; send them if that is ever missed
import { Vector3, Quaternion } from 'three'
import { Build, makeMat } from './jet.js'
import { scene } from './render.js'
import { solid } from './world.js'
import { height, FLAK } from './height.js'
import { foes, hooks, explode, flakShell, hurt, say } from './fx.js'
import { life } from './life.js'
import * as sfx from './audio.js'

const RANGE = 900, SPEED = 520, BACK = 120, still = new Vector3(), to = new Vector3(), R = n => (Math.random() - .5) * 2 * n
const mat = makeMat(0xffffff)
export const guns = FLAK.map(([x, z], i) => {
  const y = height(x, z), g = { k: 'g' + i, p: new Vector3(x, y + 4, z), v: still, hp: 0, foe: true, ground: true, side: 1, cool: 1 + i * .4, left: 0, out: false }
  g.o = new Build().loft([[-5, 5, 1.6, -4], [5, 5, 1.6, -4]], 0xb8aa94, 0x8a7d78).mesh(mat); g.o.position.set(x, y, z)
  g.top = new Build().loft([[-2, 1.6, 2, -1.4], [2.4, 2, 2, -1.4]], 0xc8606c, 0x8a4a58).loft([[-9, .35, 1.3, .6], [-1, .45, 1.4, .5]], 0x303048, 0x303048, -.8).loft([[-9, .35, 1.3, .6], [-1, .45, 1.4, .5]], 0x303048, 0x303048, .8).mesh(mat); g.top.position.set(0, 3.6, 0)
  g.o.add(g.top); scene.add(g.o); return g
})
const shells = [], face = new Quaternion(), look = new Vector3(), NORTH = new Vector3(0, 0, -1)
const leave = g => { const i = foes.indexOf(g); if (i >= 0) foes.splice(i, 1); g.out = false }
export function stepFlak(dt, on, f, target) { // target: this player is in the air and fair game
  for (const g of guns) {
    let dead = life.dead.get(g.k)
    if (dead && dead <= life.t) { life.dead.delete(g.k); dead = 0 }
    if (g.out && g.hp <= 0 && !dead) { life.dead.set(g.k, dead = life.t + BACK); explode(g.p.clone(), 30); if (hooks.fallen) hooks.fallen(g); else say('GUN DESTROYED') } // the blast tells everyone else
    g.o.visible = !dead; const d = g.p.distanceTo(f.pos), near = on && !dead && d < RANGE + 300
    if (near !== g.out) if (near) { g.hp = 10; g.by = null; g.out = true; foes.push(g) } else leave(g)
    if (!near || !target || d > RANGE || f.pos.y < g.p.y + 25) { g.left = 0; continue }
    const time = d / SPEED; to.copy(f.pos).addScaledVector(f.vel, time)
    look.subVectors(to, g.p).normalize(); g.top.quaternion.slerp(face.setFromUnitVectors(NORTH, look), .12)
    if ((g.cool -= dt) > 0) continue
    if (!g.left) { g.left = 5; if (solid(g.p.x + look.x * 90, g.p.y + look.y * 90, g.p.z + look.z * 90)) { g.left = 0; g.cool = .5; continue } }
    g.cool = --g.left ? .28 : 2.6 + Math.random() * 2
    to.x += R(38); to.y += R(26); to.z += R(38) // aimed at where a jet that keeps straight on will be
    shells.push({ p: to.clone(), t: time }); flakShell(g.p, to, time); sfx.foeGun(g.p)
  }
  for (let i = shells.length; i--;) { const s = shells[i]; if ((s.t -= dt) > 0) continue; shells.splice(i, 1); flakShell(null, s.p); if (target && s.p.distanceTo(f.pos) < 20) hurt(6, f, s.p) }
}
