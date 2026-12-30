// Seeded terrain: pure functions of world position, so chunks can be rebuilt at any time.
const SEED = 1983
// The big cities, joined by the railway of rail.js. All sit the same way on the 60 unit street grid. h: height of the ground there
export const CITIES = [{ x: 100, z: -2900, r: 640, h: 14 }, { x: -2600, z: 4600, r: 640, h: 43 }, { x: -7160, z: -1460, r: 640, h: 23 }, { x: -2360, z: -9260, r: 640, h: 21 }]
export const CITY = CITIES[0], BASE = { x: 0, z: -500, h: 16 }
// The aircraft carrier, long side north to south. y: deck, tower: middle, width and length of the island on its right side
export const CARRIER = { x: 1850, z: -700, w: 78, l: 340, y: 22, tower: [29, 20, 13, 44] }
export const deck = (x, z) => { const a = x - CARRIER.x, b = z - CARRIER.z, [i, j, w, l] = CARRIER.tower; return Math.abs(a) > CARRIER.w / 2 || Math.abs(b) > CARRIER.l / 2 ? 0 : Math.abs(a - i) < w / 2 && Math.abs(b - j) < l / 2 ? CARRIER.y + 23 : CARRIER.y }
export const FLAK = [[-395, -3395], [595, -3395], [-395, -2405], [595, -2405], [900, -1650], [-560, -1700]] // anti-air guns
export const deckNear = (x, z) => Math.abs(x - CARRIER.x) < 500 && Math.abs(z - CARRIER.z) < 900
export const clamp = (x, a, b) => x < a ? a : x > b ? b : x
export const ss = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }
export function hash(x, z, s = 0) {
  let h = Math.imul(x, 374761393) ^ Math.imul(z, 668265263) ^ Math.imul(s + SEED, 1274126177)
  h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296
}
export function noise(x, z, s) {
  const i = Math.floor(x), k = Math.floor(z); let u = x - i, v = z - k
  u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v)
  const a = hash(i, k, s), b = hash(i + 1, k, s), c = hash(i, k + 1, s), d = hash(i + 1, k + 1, s)
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v
}
export function fbm(x, z, s, o) { let r = 0, a = .5; for (let i = 0; i < o; i++) { r += a * noise(x, z, s + i); x *= 2.03; z *= 2.03; a *= .5 } return r / (1 - a * 2) }
export function cityAt(x, z) { let m = Infinity, c; for (const t of CITIES) { const a = x - t.x, b = z - t.z, d = a * a + b * b; if (d < m) { m = d; c = t } } return c } // the closest one
export const cityDist = (x, z) => { const c = cityAt(x, z), a = x - c.x, b = z - c.z; return Math.sqrt(a * a + b * b) }
// The home airbase repeats on a wide grid, so an airstrip is never more than about 4000 units away
export const SPAN = 6000
const cell = (v, o) => Math.round((v - o) / SPAN)
export const strip = (x, z) => ({ x: BASE.x + cell(x, BASE.x) * SPAN, z: BASE.z + cell(z, BASE.z) * SPAN })
export const baseDist = (x, z) => Math.hypot(Math.max(Math.abs(x - BASE.x - cell(x, BASE.x) * SPAN - 40) - 170, 0), Math.max(Math.abs(z - BASE.z - cell(z, BASE.z) * SPAN) - 540, 0))
const levels = new Map()
function stripHeight(s) { // away from home a strip sits as high as the land it was put on
  if (s.x === BASE.x && s.z === BASE.z) return BASE.h
  const k = s.x + ',' + s.z; if (!levels.has(k)) levels.set(k, clamp(land(s.x, s.z), BASE.h, 90)); return levels.get(k)
}
export const forest = (x, z) => fbm(x / 620, z / 620, 50, 3)
export const leaf = (x, z) => clamp((fbm(x / 330, z / 330, 55, 3) - .5) * 2 + .52, 0, 1) // autumn colour, 0 green to 1 red

function land(x, z) {
  const home = 1 - ss(3200, 6200, Math.hypot(x, z + 1500))
  let c = (fbm(x / 2600, z / 2600, 1, 4) - .42) * 4
  if (home > 0) c += (((800 - x + 420 * (noise(z / 620, 7, 9) - .5)) / 1300) - c) * home
  if (c < .05) c += ss(.55, .75, noise(x / 380 + 9, z / 380, 15)) * .62 * ss(-1.4, -.25, c) // islands off the coast
  let h = c < 0 ? Math.max(-30, c * 140) : Math.min(c, 1) * 22 + fbm(x / 420, z / 420, 20, 3) * 60 * ss(.08, .6, c)
  const m = ss(.8, 1.7, c + (noise(x / 1300, z / 1300, 30) - .5) * .7)
  if (m > 0) { const r = 1 - Math.abs(fbm(x / 900, z / 900, 40, 4) * 2 - 1); h += m * (r * r * r * 620 + 20) }
  const cw = 1 - ss(CITY.r, CITY.r + 260, cityDist(x, z)); if (cw > 0) h += (cityAt(x, z).h - h) * cw
  return h
}
// Volcano island, far out at sea. top: height of the rim, rim: radius of the crater, lake: height of the lava in it
export const VOLCANO = { x: 4200, z: -4100, r: 660, top: 400, rim: 88, lake: 352 }
const volcano = (x, z) => {
  const a = x - VOLCANO.x, b = z - VOLCANO.z, d = Math.sqrt(a * a + b * b) + (fbm(x / 170, z / 170, 210, 3) - .5) * 90 * ss(VOLCANO.rim, 330, Math.sqrt(a * a + b * b))
  if (d > VOLCANO.r) return -30
  if (d < VOLCANO.rim) return VOLCANO.top - (VOLCANO.top - VOLCANO.lake + 4) * (1 - ss(48, VOLCANO.rim, d))
  const u = (d - VOLCANO.rim) / (VOLCANO.r - VOLCANO.rim); return (VOLCANO.top + 34) * (1 - u) ** 2.1 - 34 * u ** .5 + noise(x / 46, z / 46, 214) * 26 * ss(0, .12, u) * (1 - u)
}
export const height = (x, z) => Math.abs(x - VOLCANO.x) < 800 && Math.abs(z - VOLCANO.z) < 800 ? Math.max(plain(x, z), volcano(x, z)) : plain(x, z)
export function plain(x, z) { // without the volcano, for the roads: they were laid before it rose
  let h = land(x, z); const s = strip(x, z), H = stripHeight(s)
  if (s.x !== BASE.x || s.z !== BASE.z) { // hills give way around a strip, most of all along the approach
    const dx = Math.max(Math.abs(x - s.x - 40) - 170, 0), dz = Math.max(Math.abs(z - s.z) - 540, 0)
    h = Math.min(h, H + dx * .3 + dz * .12 + (dz / 1000) ** 2 * 80)
  }
  return h + (H - h) * (1 - ss(0, 260, baseDist(x, z)))
}
