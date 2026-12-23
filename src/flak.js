// Anti-air guns around the city and on the coast, and the turrets of the warships. They only wake for the most wanted, and in endless mode. Ships also shoot, and send homing missiles, while their group is angry.
// shortcut: every game works out the fire at its own player only, so in a room you don't see the bursts around friends; send them if that is ever missed
import { Vector3, Quaternion } from 'three'
import { Build, makeMat } from './jet.js'
import { scene } from './render.js'
import { solid } from './world.js'
import { height, FLAK } from './height.js'
import { foes, hooks, explode, flakShell, foeMissile, hurt, say } from './fx.js'
import { lockedBy } from './threat.js'
import { life } from './life.js'
import { fleet, turrets, bearing, aim, angry } from './fleet.js'
import { giants, giantGuns } from './giants.js'
import * as sfx from './audio.js'

const SPEED = 520, still = new Vector3(), to = new Vector3(), jit = new Vector3(), R = n => (Math.random() - .5) * 2 * n
const mat = makeMat(0xffffff)
export const guns = FLAK.map(([x, z], i) => {
  const y = height(x, z), g = { k: 'g' + i, p: new Vector3(x, y + 4, z), v: still, hp: 0, foe: true, ground: true, side: 1, cool: 1 + i * .4, left: 0, out: false, back: 120, range: 900 }
  g.o = new Build().loft([[-5, 5, 1.6, -4], [5, 5, 1.6, -4]], 0xb8aa94, 0x8a7d78).mesh(mat); g.o.position.set(x, y, z)
  g.top = new Build().loft([[-2, 1.6, 2, -1.4], [2.4, 2, 2, -1.4]], 0xc8606c, 0x8a4a58).loft([[-9, .35, 1.3, .6], [-1, .45, 1.4, .5]], 0x303048, 0x303048, -.8).loft([[-9, .35, 1.3, .6], [-1, .45, 1.4, .5]], 0x303048, 0x303048, .8).mesh(mat); g.top.position.set(0, 3.6, 0)
  g.o.add(g.top); scene.add(g.o); return g
}).concat(turrets, giantGuns)
const shells = [], face = new Quaternion(), look = new Vector3(), NORTH = new Vector3(0, 0, -1)
let salvo = 6 // seconds until the next missile from an angry group
const leave = g => { const i = foes.indexOf(g); if (i >= 0) foes.splice(i, 1); g.out = false }
export function stepFlak(dt, on, f, target) { // target: this player is fair game: in the air, or on a battleship, which only the big guns of the warships go for
  const ship = f.spec.ship
  for (const g of guns) {
    let dead = life.dead.get(g.k)
    if (dead && dead <= life.t) { life.dead.delete(g.k); dead = 0 }
    if (g.off) { if (g.out) { g.hp = 0; leave(g) } continue } // went with its part of the ship
    if (g.out && g.hp <= 0 && !dead) { life.dead.set(g.k, dead = life.t + g.back); explode(g.p.clone(), 30); if (hooks.fallen) hooks.fallen(g); else say('GUN DESTROYED') } // the blast tells everyone else
    if (!g.ship) g.o.visible = !dead; const d = g.p.distanceTo(f.pos), near = (on && !g.free || g.ship && angry(g.ship)) && !dead && d < g.range + 300
    if (near !== g.out) if (near) { g.hp = g.main ? 26 : 10; g.by = null; g.out = true; foes.push(g) } else leave(g)
    if (!near || !target || d > g.range || (g.free ? g.flip && f.pos.y > g.p.y + 20 : ship ? !g.ship : f.pos.y < g.p.y + 25)) { g.left = 0; if (g.ship) aim(g, null, .02); continue }
    const time = d / SPEED; to.copy(f.pos).addScaledVector(f.vel, time)
    look.subVectors(to, g.p).normalize(); if (g.ship) { aim(g, look, g.main ? .03 : .12); if (bearing(g, look) === null) { g.left = 0; continue } } else g.top.quaternion.slerp(face.setFromUnitVectors(NORTH, look), .12)
    if ((g.cool -= dt) > 0) continue
    if (g.main) { // the big guns: all three barrels at once, slow, with a wide burst
      g.cool = 5 + Math.random() * 3; sfx.cannon(g.p)
      for (let i = 0; i < 3; i++) { const p = to.clone().add(jit.set(R(75), ship ? 6 : R(45), R(75))); shells.push({ p, t: time, r: 42, hit: 10, big: 1.7 }); flakShell(jit.copy(look).multiplyScalar(24).add(g.p), p, time, 1.7) }
      continue
    }
    if (!g.left) { g.left = 5; if (solid(g.p.x + look.x * 90, g.p.y + look.y * 90, g.p.z + look.z * 90)) { g.left = 0; g.cool = .5; continue } }
    g.cool = --g.left ? .28 : 2.6 + Math.random() * 2
    to.x += R(38); to.y += R(26); to.z += R(38) // aimed at where a jet that keeps straight on will be
    shells.push({ p: to.clone(), t: time, r: 20, hit: 6, big: 1 }); flakShell(g.p, to, time); sfx.foeGun(g.p)
  }
  for (let i = shells.length; i--;) { const s = shells[i]; if ((s.t -= dt) > 0) continue; shells.splice(i, 1); flakShell(null, s.p, 0, s.big); if (target && (f.off?.(s.p) ?? s.p.distanceTo(f.pos)) < (ship ? s.r / 3 : s.r)) hurt(s.hit, f, s.p) }
  // One of the ships still afloat locks on for two seconds, then fires
  const s = target && [...fleet, ...giants.list].filter(s => s.on && angry(s) && s.far < 1500).sort((a, b) => a.far - b.far)[0]
  if (!s) salvo = Math.max(salvo, 4); else { if ((salvo -= dt) < 2) lockedBy(look.set(s.x, (s.y ?? 0) + 30, s.z)); if (salvo <= 0) { salvo = 11 + Math.random() * 6; jit.set(s.x, (s.y ?? 0) + 34 * s.size, s.z); foeMissile(jit, look.subVectors(f.pos, jit).normalize().setY(Math.max(look.y, .5)).normalize(), 'me') } }
  life.fleet.burn(dt)
}
