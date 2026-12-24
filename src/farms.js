// Where farms and wind turbines stand. Worked out from the land alone, so everyone in a room has the same; no Three.js in here.
import { hash, forest, cityDist, baseDist, CITY, FLAK } from './height.js'
import { clear, town } from './roads.js'
import { railNear } from './rail.js'

const SIZE = 480
export const FIELD = { w: 128, d: 96 } // whole cells of the ground, so the crops end where a cell does
const open = (roads, x, z, gap) => clear(roads, x, z) > gap && !railNear(x, z) && baseDist(x, z) > 80 && cityDist(x, z) > CITY.r + 320 && FLAK.every(g => Math.hypot(x - g[0], z - g[1]) > 60)
export const plots = { own: null } // fields that are only there in a career, by chunk
export function sites(cx, cz, roads, at) { // at(x, z): the untouched ground. Everything stays inside its own chunk
  const out = { farm: null, mills: [] }, X = cx * SIZE, Z = cz * SIZE, t = town(cx, cz)
  if (plots.own?.[cx + ',' + cz]) out.farm = { ...plots.own[cx + ',' + cz] }
  if (hash(cx, cz, 130) < .5) for (let n = 0; n < 7 && !out.farm; n++) {
    const x = X + 48 + 16 * Math.floor(hash(cx, cz, 131 + n) * 12), z = Z + 32 + 16 * Math.floor(hash(cz, cx, 131 + n) * 20)
    let low = 1e9, high = -1e9, free = true
    for (let i = -44; i <= 212 && free; i += 32) for (let k = 0; k <= 96 && free; k += 24) { const h = at(x + i, z + k); low = Math.min(low, h); high = Math.max(high, h); free = high - low < 26 && low > 9 && high < 85 && open(roads, x + i, z + k, 22) && !(t && Math.hypot(x + i - t.x, z + k - t.z) < 170) }
    if (free) out.farm = { x, z, tone: hash(cx, cz, 139) }
  }
  if (!out.farm && hash(cx, cz, 140) < .3) { // a row of turbines on the highest ground
    let best = 60, bx = 0, bz = 0; for (let n = 0; n < 12; n++) { const x = X + 110 + hash(cx, n, 141 + cz) * 260, z = Z + 40 + hash(cz, n, 142 + cx) * 400, h = at(x, z); if (h > best && h < 330) { best = h; bx = x; bz = z } }
    if (bx) for (const i of [-1, 0, 1]) { const x = bx + i * 72, z = bz + (hash(cx + i, cz, 143) - .5) * 30, h = at(x, z); if (h > 25 && Math.abs(at(x + 8, z) - h) < 7 && Math.abs(at(x, z + 8) - h) < 7 && open(roads, x, z, 45)) out.mills.push({ x, y: h, z }) }
  }
  return out
}
export const planted = (s, x, z) => !!s.farm && x >= s.farm.x && x <= s.farm.x + FIELD.w && z >= s.farm.z && z <= s.farm.z + FIELD.d
export const cleared = (s, x, z) => !!s.farm && x > s.farm.x - 46 && x < s.farm.x + 212 && z > s.farm.z - 10 && z < s.farm.z + 106 || s.mills.some(m => Math.hypot(m.x - x, m.z - z) < 14) // no trees here
