// Endless mode against yourself: the best run flown with each ride comes along as a ghost, and after every wave the score is held against it.
// main.js calls stepGhost() once per step, after stepRace(), which clears the ghosts of the races away.
import { ghostOf, showGhost, hide, row } from './races.js'
import { tankModel } from './armor.js'
import { DT } from './flight.js'

// { slot: { score, ride, splits: the score after each wave, at: where it was, four times a second of the game's own time } }
// shortcut: only the last few rides keep a ghost, and only its first quarter of an hour, because this shares the browser's 5 MB with the save itself
const KEY = 'pixel-jet-ghosts', GAP = .25, KEEP = 4, LONG = 900, NEAR = 14, TANKS = { 2: 0, 3: 1, 11: 9 }
let all = null, slot = 0, best = null, on = false, t = 0, at = [], splits = []
export const ghost = { get best() { return best }, get t() { return t }, get at() { return at } }

export function startGhost(k) { // k: where this ride keeps its best score
  if (!all) try { all = JSON.parse(localStorage.getItem(KEY)) ?? {} } catch { all = {} }
  slot = k; best = all[k] ?? null; on = true; t = 0; at = []; splits = []; hide()
  if (best) best.o = ghostOf(best.ride, TANKS[best.ride] === undefined ? undefined : () => tankModel(TANKS[best.ride])) // made now, on the runway, and not in the middle of a fight
}
export function stepGhost(f, alive) {
  if (!on || !alive || !t && f.landed) { if (on && best) best.o.visible = false; return } // the clock starts at take-off
  if (t < LONG && t >= at.length / 7 * GAP) row(f, at)
  t += DT
  if (!best) return
  showGhost(best, t, GAP); if (best.o.position.distanceTo(f.pos) < NEAR) best.o.visible = false // not in your face
}
export function split(score) { if (!on) return; splits.push(score); const was = best?.splits[splits.length - 1]; return was === undefined ? undefined : score - was } // a wave is over: how far ahead of the best run
export function endGhost(score, ride) {
  if (!on) return; on = false; hide(); if (best) best.o.visible = false
  if (!t || best && best.score >= score) return
  delete all[slot]; all = Object.fromEntries([...Object.entries(all).sort((a, b) => a[1].when - b[1].when).slice(1 - KEEP), [slot, { score, ride, splits, at, when: Date.now() }]])
  try { localStorage.setItem(KEY, JSON.stringify(all, (k, v) => k === 'o' ? undefined : v)) } catch {} // no room left: it lasts until the page is closed
}
export function dropGhost() { on = false; if (best) best.o.visible = false } // left half way
