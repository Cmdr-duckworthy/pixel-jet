// Focus: slow time for as long as the pegs last. Everything here runs in real time, whatever speed the world is at.
import * as sfx from './audio.js'

export const FULL = 7, REFILL = 40, SLOW = .32 // seconds of focus, seconds to get it all back without a combo, how fast the world goes
const CALM = 5, { min, max, ceil, floor } = Math
// left: seconds in hand. seen: pegs in place. peg: the one falling out or clicking back. show: how long the pegs stay up
export const focus = { left: FULL, on: false, rate: 1, seen: FULL, peg: null, show: 0, calm: 0, fought: false }

const slow = on => { focus.on = on; sfx.setPitch(on ? .6 : 1); sfx.whoosh() }
export const toggleFocus = ok => { if (focus.on) slow(false); else if (ok && focus.left > .05) slow(true) }
export const fillFocus = () => { focus.left = FULL; focus.fought = false }
export function resetFocus() { if (focus.on) sfx.setPitch(1); Object.assign(focus, { left: FULL, on: false, rate: 1, seen: FULL, peg: null, show: 0, calm: 0, fought: false }) }

// ok: allowed here. fighting: anyone after the player. boost: 0 to 1, how high the combo is
export function stepFocus(dt, ok, fighting, boost) {
  const F = focus
  if (F.on && (!ok || F.left <= 0)) slow(false)
  if (fighting) { F.fought = true; F.calm = 0 } else if (F.fought && (F.calm += dt) >= CALM) fillFocus() // well clear of it: all back at once
  F.left = F.on ? max(0, F.left - dt) : min(FULL, F.left + dt * FULL / REFILL * (1 + 3 * boost))
  F.rate += ((F.on ? SLOW : 1) - F.rate) * .2; if (F.rate > .985) F.rate = 1
  const seen = F.on ? ceil(F.left - 1e-6) : floor(F.left + 1e-6)
  if (seen !== F.seen) { F.peg = { i: seen < F.seen ? seen : seen - 1, out: seen < F.seen, t: 0 }; sfx.beep(seen < F.seen ? 240 : 660, .03, .05); F.seen = seen }
  if (F.peg && (F.peg.t += dt) > .3) F.peg = null
  F.show = F.on || F.left < FULL || F.peg ? .4 : F.show - dt
  return F.rate
}
