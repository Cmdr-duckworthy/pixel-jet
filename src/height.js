// Seeded terrain: pure functions of world position, so chunks can be rebuilt at any time.
const SEED = 1983
export const CITY = { x: 100, z: -2900, r: 640, h: 14 }, BASE = { x: 0, z: -500, h: 16 }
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
export const cityDist = (x, z) => Math.hypot(x - CITY.x, z - CITY.z)
export const baseDist = (x, z) => Math.hypot(Math.max(Math.abs(x - BASE.x - 40) - 170, 0), Math.max(Math.abs(z - BASE.z) - 540, 0))
export const forest = (x, z) => fbm(x / 620, z / 620, 50, 3)
export const leaf = (x, z) => clamp((fbm(x / 330, z / 330, 55, 3) - .5) * 2 + .52, 0, 1) // autumn colour, 0 green to 1 red

export function height(x, z) {
  const home = 1 - ss(3200, 6200, Math.hypot(x, z + 1500))
  let c = (fbm(x / 2600, z / 2600, 1, 4) - .42) * 4
  if (home > 0) c += (((800 - x + 420 * (noise(z / 620, 7, 9) - .5)) / 1300) - c) * home
  if (c < .05) c += ss(.55, .75, noise(x / 380 + 9, z / 380, 15)) * .62 * ss(-1.4, -.25, c) // islands off the coast
  let h = c < 0 ? Math.max(-30, c * 140) : Math.min(c, 1) * 22 + fbm(x / 420, z / 420, 20, 3) * 60 * ss(.08, .6, c)
  const m = ss(.8, 1.7, c + (noise(x / 1300, z / 1300, 30) - .5) * .7)
  if (m > 0) { const r = 1 - Math.abs(fbm(x / 900, z / 900, 40, 4) * 2 - 1); h += m * (r * r * r * 620 + 20) }
  const cw = 1 - ss(CITY.r, CITY.r + 260, cityDist(x, z)); h += (CITY.h - h) * cw
  const bw = 1 - ss(0, 260, baseDist(x, z)); h += (BASE.h - h) * bw
  return h
}
