// Paint jobs and trails: looks only, worn in every mode and seen by friends. Some are there from the start, the rest are earned.
// need: [what is counted, how many]. Counts live in the same save as the other settings
import { saved, save } from './touch.js'
export const PAINTS = [ // base, pattern colour, accent (fins and tips), pattern number in jet.js
  { name: 'Factory', c: [0xe6e9f2, 0x6a7092, 0xd9482f] },
  { name: 'Night Shift', c: [0x454b72, 0x1f2238, 0xe8b050], kind: 7 },
  { name: 'Racer', c: [0xf3e4cf, 0xd9542f, 0xd9542f], kind: 1 },
  { name: 'Forest', c: [0x93a35f, 0x55643f, 0xb98f63], kind: 2, need: ['kill', 5], how: 'Take down 5 enemies' },
  { name: 'Deck Crew', c: [0xa5a3b8, 0x242133, 0xe8b050], kind: 5, need: ['deck', 1], how: 'Land on the aircraft carrier' },
  { name: 'Deep Sea', c: [0x86d0ca, 0x24466a, 0xf3e4cf], kind: 7, need: ['ship', 1], how: 'Sink a ship' },
  { name: 'Wrecking Crew', c: [0xe8b050, 0x303048, 0x303048], kind: 1, need: ['block', 1500], how: 'Knock 1,500 blocks out of the city' },
  { name: 'Checkmate', c: [0xf4f1e4, 0x242133, 0xd9482f], kind: 4, need: ['roll', 25], how: 'Do 25 barrel rolls' },
  { name: 'Tiger', c: [0xec9a4c, 0x2b2438, 0xf3e4cf], kind: 3, need: ['mult', 10], how: 'Endless: reach x10' },
  { name: 'Warlord', c: [0xb23a42, 0x2b2438, 0xe8b050], kind: 2, need: ['boss', 1], how: 'Endless: beat a boss' },
  { name: 'Firestarter', c: [0x3a3650, 0xf08a40, 0xffd070], kind: 6, need: ['score', 250000], how: 'Endless: score 250,000' },
  { name: 'Solid Gold', c: [0xf2bc48, 0xfff0b0, 0xfffdf5], kind: 1, need: ['score', 1000000], how: 'Endless: score 1,000,000' },
  { name: 'Taxi', c: [0xf0b850, 0x242133, 0x242133], kind: 4, need: ['car', 50], how: 'Wreck 50 cars' },
  { name: 'Air Mail', c: [0xf4f1e4, 0x3f6fc0, 0xd9482f], kind: 8, need: ['quest', 5], how: 'Help 5 towns that call' },
  { name: 'Thunderhead', c: [0x565a7c, 0xffe070, 0x2b2438], kind: 9, need: ['bolt', 1], how: 'Get struck by lightning and fly on' },
  { name: 'Most Wanted', c: [0x242133, 0xf4f1e4, 0x4d7792], kind: 10, need: ['flee', 5], how: 'Shake off five police stars' },
  { name: 'High Roller', c: [0x2f6b56, 0xf4f1e4, 0xd9482f], kind: 11, need: ['combo', 500000], how: 'Free flight: make a 500,000 point combo' },
  { name: 'Old Legend', c: [0xb98f63, 0x6f4c38, 0x7cc7c4], kind: 6, need: ['points', 10000000], how: 'Score 10,000,000 points altogether' },
  { name: 'Undecided', c: [0xcfc6d8, 0x9fdcff, 0xffa8d0], kind: 6, shift: true, need: ['guest', 1], how: 'Not from around here' }, // see shiftPaint in jet.js
  // The DeLorean's own, worn by nothing else: plain colours with a stripe
  { name: 'DeLorean Red', c: [0xc63a34, 0xc63a34, 0xf4ead0], kind: 0, car: true },
  { name: 'DeLorean Blue', c: [0x3565b0, 0x3565b0, 0xf4ead0], kind: 0, car: true },
  { name: 'DeLorean Black', c: [0x343543, 0x343543, 0xe8b050], kind: 0, car: true },
  { name: 'DeLorean White', c: [0xf2efe6, 0xf2efe6, 0x3565b0], kind: 0, car: true },
  { name: 'DeLorean Green', c: [0x3f7d56, 0x3f7d56, 0xf4ead0], kind: 0, car: true },
  { name: 'DeLorean Yellow', c: [0xf0bc42, 0xf0bc42, 0x343543], kind: 0, car: true },
  { name: 'DeLorean Orange', c: [0xe67a35, 0xe67a35, 0x343543], kind: 0, car: true },
  { name: 'DeLorean Teal', c: [0x2f9aa0, 0x2f9aa0, 0xe67a35], kind: 0, car: true },
  { name: 'Early Bird', c: [0xf2a7a0, 0x5b4a86, 0xffe9a0], kind: 8, need: ['daily', 7], how: 'Finish 7 daily jobs' },
]
export const TRAILS = [ // colours one after another along the trail. fire: they follow its length instead
  { name: 'Vapour', c: [0xffffff] },
  { name: 'Coral', c: [0xf08a70, 0xffb8a0] },
  { name: 'Mint', c: [0x7cc7c4, 0xc8f0e4] },
  { name: 'Marigold', c: [0xe8b050, 0xffe9a0], need: ['land', 5], how: 'Make 5 landings' },
  { name: 'Candy', c: [0xd9482f, 0xfffdf5], need: ['train', 1], how: 'Derail a train' },
  { name: 'Blue Streak', c: [0x3f6fc0, 0x9fd8ff], need: ['tank', 10], how: 'Take out 10 tanks' },
  { name: 'Afterburn', c: [0xfffdf5, 0xffe9a0, 0xf08a50, 0xd9482f, 0x5a3048], fire: true, need: ['mult', 15], how: 'Endless: reach x15' },
  { name: 'Parade', c: [0xd9482f, 0xf08a50, 0xffe9a0, 0x8fcf8a, 0x7cc7c4, 0x4f7fd0], need: ['wave', 8], how: 'Endless: reach wave 8' },
  { name: 'Siren', c: [0xe0402c, 0xfffdf5, 0x4f8cff, 0xfffdf5], need: ['flee', 3], how: 'Shake off three police stars' },
  { name: 'Neon', c: [0xff6fb0, 0x86f0a8], need: ['gap', 10], how: 'Fly between buildings 10 times' },
  { name: 'Royal', c: [0x7a5ab8, 0xf0b850], need: ['combo', 100000], how: 'Free flight: make a 100,000 point combo' },
  { name: 'Sunset', c: [0xffe9a0, 0xf08a70, 0xb0506a, 0x5a4a86], fire: true, need: ['points', 1000000], how: 'Score 1,000,000 points altogether' },
  { name: 'Daybreak', c: [0xffd9a0, 0xf2a7a0, 0x9fc8f0], need: ['daily', 3], how: 'Finish 3 daily jobs' },
]
const count = k => saved.tally?.[k] ?? 0
export const got = l => !l?.need || count(l.need[0]) >= l.need[1]
export const progress = l => got(l) ? '' : l.need[1] > 1 && !['mult', 'wave', 'flee'].includes(l.need[0]) ? ` (${Math.min(count(l.need[0]), l.need[1]).toLocaleString('en')} of ${l.need[1].toLocaleString('en')})` : ''
export const kindOf = l => PAINTS.includes(l) ? 'paint' : 'trail'
export const nearest = () => [...PAINTS, ...TRAILS].filter(l => !got(l) && count(l.need[0])).map(l => ({ l, u: count(l.need[0]) / l.need[1] })).sort((a, b) => b.u - a.u)[0] // the next one to be earned, and how far along it is
export const seat = { car: false } // in the DeLorean? It keeps a paint job of its own, and until one is picked it wears what the planes wear
export const worn = (car = seat.car) => { const p = car ? saved.coat ?? saved.paint : saved.paint, l = PAINTS[p]; return [l && got(l) && (car || !l.car) ? p : 0, got(TRAILS[saved.trail]) ? saved.trail ?? 0 : 0] }
let dirty = false
export function feat(k, n = 1, best = false) { // best: keep the highest instead of adding up. Returns what it unlocked
  const was = count(k), now = best ? Math.max(was, n) : was + n; if (now === was) return []
  ;(saved.tally ??= {})[k] = now; dirty = true
  const fresh = [...PAINTS, ...TRAILS].filter(l => l.need?.[0] === k && was < l.need[1] && now >= l.need[1]); if (fresh.length) keep(); return fresh
}
const keep = () => { if (dirty) { dirty = false; save() } }
setInterval(keep, 5000); addEventListener('pagehide', keep)
