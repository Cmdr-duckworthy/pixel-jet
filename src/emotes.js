// Quick signals to friends in a room: flares, a coloured smoke trail, a wave of the wings. Only for show, they fool nothing and hurt nobody.
import { Vector3, Quaternion } from 'three'
import { puff, spark, tell } from './fx.js'
import * as sfx from './audio.js'

const LAST = [.9, 5, 1.9]
const live = new Map(), v = new Vector3(), q = new Quaternion(), Z = new Vector3(0, 0, 1), X = new Vector3(1, 0, 0), R = n => (Math.random() - .5) * 2 * n // who: { kind, t, beat }
export const emoting = who => live.get(who)?.t > 0
export function emote(who, kind) { if (!LAST[kind]) return; live.set(who, { kind, t: LAST[kind], beat: 0 }); if (kind === 0 && who.pos) sfx.pops(who.pos) }
export function signal(f, kind) { if (live.get(f)?.t > 0) return false; emote(f, kind); tell('e', kind); return true }
export const stopEmotes = () => live.clear()
export function stepEmotes(dt, colours) { // colours: the player's own smoke. Friends' vehicles bring theirs along
  for (const [f, e] of live) {
    if ((e.t -= dt) <= 0 || !f.vel) { live.delete(f); continue }
    if (e.kind === 0) for (e.beat += dt; e.beat > .07; e.beat -= .07) for (const s of [-1, 1]) { // two curtains falling away to the sides
      v.set(s * (38 + R(8)), 16 + R(8), 0).applyQuaternion(f.q).addScaledVector(f.vel, .55); spark(f.pos.x, f.pos.y, f.pos.z, v.x, v.y, v.z, { size: 1.5, life: 2.6, color: 0xffe9a0, g: 22, drag: .9 }); puff(f.pos.x + v.x * .1, f.pos.y + v.y * .1, f.pos.z + v.z * .1, 5, 2.4, 0xf3f0f6, 0)
    }
    if (e.kind === 1) { const c = f.smoke ?? colours; for (const s of [-1, 1]) for (const k of [0, .5]) { v.set(s * (f.tank ? 1.4 : 3), f.tank ? 1.5 : 0, 5).applyQuaternion(f.q).add(f.pos).addScaledVector(f.vel, -dt * k); puff(v.x, v.y, v.z, 4.2, 3.6, c[(s > 0 ? 1 : 0) % c.length], f.tank ? 7 : 0) } }
  }
}
export function rock(f, o) { // after the model has been posed: wings rock from side to side, a tank bows
  const e = live.get(f); if (e?.kind !== 2) return
  if (f.spec?.foot) { f.wave = +(e.t > .1); return }
  const u = 1 - e.t / LAST[2], a = Math.sin(u * Math.PI * 6) * Math.sin(u * Math.PI); o.quaternion.multiply(f.tank ? q.setFromAxisAngle(X, a * .16) : q.setFromAxisAngle(Z, a * .85))
}
