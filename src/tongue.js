// What a meeting is made of: they say something in colours and notes, and one of three keys fits. A wrong one makes them laugh.
import { WORDS } from './words.js'

// What answers what, once a pattern will not do any more
export const PAIRS = [[2, 3], [5, 1], [6, 4], [8, 7], [0, 4], [7, 8]]
export const WANTS = ['apples', 'tyre', 'photo']
// The rounds of meeting n: { say: words, fits: the word that answers }. First they want it back, then the end of a pattern, then an answer
export function rounds(n) {
  const [x, y] = PAIRS[n % PAIRS.length], [u, w] = PAIRS[(n + 1) % PAIRS.length]
  return n ? [{ say: [x, y, x], fits: y }, { say: [x], fits: y }, { say: [0, u], fits: w }] : [{ say: [0], fits: 0 }, { say: [x, y, x], fits: y }, { say: [x], fits: y }]
}
export function three(fits, n) { const l = [fits]; for (let i = 1; l.length < 3; i++) { const w = (fits + i * (2 + n % 3) + (n >> 1)) % WORDS.length; if (!l.includes(w)) l.push(w) } return l.map((w, i) => [(i * 2 + n) % 3, w]).sort((a, b) => a[0] - b[0]).map(e => e[1]) } // the right one and two others, never at the same place twice running
// Hands out one node after another, null when they have nothing left to say. learn(word): it has been understood
export function talkAbout(n, known, learn) {
  const all = rounds(n); let at = 0, wrong = []
  return () => {
    const r = all[at]; if (!r) return null
    return { who: 'guest', tones: r.say, mood: wrong.length ? 'happy' : 'calm', line: '', keys: three(r.fits, n + at).map(w => ({ word: w, means: known >> w & 1 ? WORDS[w].m : '', off: wrong.includes(w), go() { if (w === r.fits) { at++; wrong = []; known |= 1 << w; learn(w); if (r.say.length < 3) { known |= 1 << r.say.at(-1); learn(r.say.at(-1)) } return true } wrong.push(w); return false } })), known }
  }
}
export const look = (want, has, then) => ({ who: 'guest', tones: [3], show: WANTS[want], mood: 'calm', line: '', keys: has ? [{ say: 'GIVE IT', next: () => then(true) }, { say: 'NOT TODAY', next: () => then(false) }] : [{ say: 'I WILL LOOK FOR ONE', next: () => then(false) }] })
export const thanks = (line, end) => ({ who: 'guest', tones: [4], mood: 'happy', line, keys: [{ say: 'GOODBYE', next: end }] })
