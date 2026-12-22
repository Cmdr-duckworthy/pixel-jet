// What is after the player: someone's lock, then a missile in the air. Drives the warning beeps; the HUD draws the rest.
import { Vector3 } from 'three'
import { flying } from './fx.js'
import * as sfx from './audio.js'
export const threat = { lock: 0, by: new Vector3(), missile: null, dist: 0, beat: 0 } // beat: 1 at each beep, fading, so the picture pulses with the sound
let wait = 0
export const lockedBy = p => { if (threat.lock <= 0) wait = 0; threat.lock = 1.4; threat.by.copy(p) } // told again and again while the lock lasts
export function stepThreat(dt, f, alive) {
  const T = threat; T.lock = alive ? T.lock - dt : 0; T.beat = Math.max(0, T.beat - dt * 5); T.missile = null; T.dist = 1e9
  if (alive) for (const e of flying) if (e.life > 0 && e.lock === 'me') { const d = e.o.position.distanceTo(f.pos); if (d < T.dist) { T.dist = d; T.missile = e } }
  if ((!T.missile && T.lock <= 0) || (wait -= dt) > 0) return
  T.beat = 1
  if (T.missile) { wait = .07 + Math.min(T.dist, 1000) / 1000 * .38; sfx.beep(1480, .05, .13, T.missile.o.position) } // faster the closer it is
  else { wait = .7; sfx.beep(520, .16, .08, T.by) }
}
