// The rhythm of free flight by yourself: one big thing at a time, and a calm stretch after each. Whatever turns up by itself asks tempo.free first.
// Police are the exception, because the player calls them. While another short fight is on they hold off, and come when it is over (heat.js).
import { gale } from './gale.js'
import { breakers } from './breakers.js'
import { disaster } from './disaster.js'

// big: what is going on now. lasted: for how long. quiet: seconds of calm left. dull: seconds since anything happened
export const tempo = { big: '', lasted: 0, quiet: 0, dull: 0, get free() { return !tempo.big && tempo.quiet <= 0 }, get hold() { return ['breakers', 'storm', 'disaster', 'chase'].includes(tempo.big) } }
const DULL = 100, { min, max } = Math
export function stepTempo(dt, now, space) { // now: { name: whether it is going on }
  const T = tempo, was = T.big
  if (!now[was]) T.big = Object.keys(now).find(k => now[k]) ?? '' // the first one keeps its place until it is over
  if (T.big) { T.lasted = was ? T.lasted + dt : 0; T.dull = 0; return }
  if (was) { T.quiet = max(25, min(70, 20 + T.lasted * .5)); return }
  T.quiet -= dt; if (T.quiet > 0) return
  if ((T.dull += dt) > DULL) for (const o of space ? [gale, breakers] : [disaster]) if (o.wait > 20) o.wait -= dt // nothing for a while: the next one comes twice as fast
}
