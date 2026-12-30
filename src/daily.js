// One small challenge a day in free flight, the same for everybody. It is told once at the first take-off of the day and otherwise only stands on the pause page.
// Nothing is lost by missing a day: only how many were done altogether counts, for a trail and a paint job in looks.js.
import { saved } from './touch.js'

// What feat() in looks.js counts, how much of it, and in words. most: the highest at once instead of all together
const LIST = [
  ['roll', 10, 'Do 10 barrel rolls'], ['car', 15, 'Wreck 15 cars'], ['land', 3, 'Make 3 landings'], ['gap', 3, 'Fly between buildings 3 times'],
  ['combo', 50000, 'Make a 50,000 point combo', true], ['train', 1, 'Derail a train'], ['deck', 1, 'Land on the carrier'], ['kill', 5, 'Take down 5 enemies'],
  ['quest', 1, 'Help a town that calls'], ['block', 800, 'Knock down 800 blocks'], ['ship', 2, 'Sink 2 ships'], ['flee', 2, 'Shake off two stars', true],
]
export const today = () => { const d = new Date(); return Math.floor((d - d.getTimezoneOffset() * 6e4) / 864e5) } // turns over at midnight where the player is
export function challenge(day = today()) {
  const n = LIST.length, a = LIST[day % n], [kind, need, text, most] = a[0] === 'roll' && !saved.roll ? ['points', 100000, 'Score 100,000 points'] : a, inside = (day + Math.floor(day / n)) % 2 === 1 // every other one from the cockpit, so it takes 24 days to come round
  return { day, kind, need, most, inside, text: text + (inside ? ', cockpit only' : '') }
}
const state = ({ day, kind }) => saved.daily?.day === day && (saved.daily.kind ?? kind) === kind ? saved.daily : saved.daily = { day, kind, n: 0 } // the switch for barrel rolls can change the challenge half way through a day
export const done = (c = challenge()) => state(c).n >= c.need || saved.tally?.today === c.day // or on another device with the same account
export function daily(kind, n = 1, inside = false) { // something was done in free flight. True if that was the challenge
  const c = challenge(); if (kind !== c.kind || c.inside && !inside || done(c)) return false
  const s = state(c); s.n = c.most ? Math.max(s.n, n) : s.n + n; return s.n >= c.need
}
export function news() { const s = state(challenge()); if (s.told || done()) return ''; s.told = true; return challenge().text } // once a day
export function line() { const c = challenge(), n = state(c).n; return `Today: ${c.text}. ${done(c) ? 'Done' : c.need > 1 && !c.most ? `${Math.min(n, c.need).toLocaleString('en')} of ${c.need.toLocaleString('en')}` : ''}`.trim() }
