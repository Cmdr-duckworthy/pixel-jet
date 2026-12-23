// The gunner in the back of the B-25: finds, follows and shoots at enemies without being told. They can't aim down past the plane's own back, so low is where it is open.
import { Vector3, Quaternion } from 'three'
import { crewShoot } from './fx.js'
import { open } from './foes.js'

const REACH = 650, SPEED = 950, LOWEST = -.3, HIGHEST = 1.35, REST = Math.PI
const at = new Vector3(), to = new Vector3(), dir = new Vector3(), q = new Quaternion()
const turn = x => Math.atan2(Math.sin(x), Math.cos(x)), clamp = (x, a, b) => Math.min(b, Math.max(a, x)), R = () => (Math.random() - .5) * .022
// c: model.crew, made in jet.js. show: a friend's gunner in a room, whose rounds are only a picture here. Returns whether they are shooting
export function stepGunner(dt, t, c, f, targets, show = false) {
  const { head, gun } = c, s = c.s ??= { yaw: REST, up: 0, look: 0, foe: null, burst: 0, cool: 0, gap: 0, kick: 0 }
  at.copy(head.position).setY(head.position.y + .7).applyQuaternion(f.q).add(f.pos); q.copy(f.q).invert()
  const lead = e => to.copy(e.p).addScaledVector(e.v, e.p.distanceTo(at) / SPEED).addScaledVector(f.vel, -e.p.distanceTo(at) / SPEED).sub(at).applyQuaternion(q).normalize() // rounds carry the plane's own speed
  const fits = e => e.p.distanceTo(at) < REACH && Math.asin(lead(e).y) > LOWEST
  if ((s.look -= dt) <= 0 || s.foe?.hp <= 0) { s.look = .4; s.foe = null; for (const e of targets) if (fits(e) && !(s.foe && s.foe.p.distanceToSquared(at) < e.p.distanceToSquared(at)) && open(at, e.p)) s.foe = e }
  let yaw = REST + Math.sin(t * .45) * .7, up = .12, on = false // nobody about: they keep a lookout behind
  if (s.foe) { lead(s.foe); yaw = Math.atan2(-to.x, -to.z); up = Math.asin(to.y); on = up > LOWEST && up < HIGHEST }
  const off = turn(yaw - s.yaw), k = 3.2 * dt; s.yaw += clamp(off, -k, k); s.up += clamp(clamp(up, LOWEST, HIGHEST) - s.up, -k, k)
  if (!on || Math.abs(off) + Math.abs(up - s.up) > .1) s.burst = 0; else if ((s.cool -= dt) <= 0) { s.burst = 9; s.cool = 1.7 }
  if (s.burst > 0 && (s.gap -= dt) <= 0) {
    s.gap = .08; s.burst--; s.kick = .16; dir.set(-Math.sin(s.yaw) * Math.cos(s.up) + R(), Math.sin(s.up) + R(), -Math.cos(s.yaw) * Math.cos(s.up) + R()).applyQuaternion(f.q)
    crewShoot(at, dir, f.vel, show, f.spec.power)
  }
  s.kick *= .8; head.rotation.y = s.yaw; gun.rotation.x = s.up; gun.position.z = c.z + s.kick
  return s.burst > 0
}
