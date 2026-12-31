// What the railway runs through on its way: steel bridges and long turfed tunnels, both wide enough to fly in behind a train.
// Worked out from the line itself, so every game has them in the same places. life.js builds them with the viaduct and asks them what is solid.
import { Build } from './jet.js'
import { height, cityDist, baseDist } from './height.js'
import { HALF, POSTS, at, slope, atStation } from './rail.js'
import { pointsNear, clear, hamlet } from './roads.js'
import { COURSES, KNOWN } from './racemap.js'

export const STRETCH = 24, R = 34, SKIN = 4 // posts to a stretch of viaduct. R: radius of a tunnel, SKIN: how thick it is
const WIDE = 24, TALL = 39, SIZE = 480, known = new Map(), { cos, sin, PI, abs, hypot, min } = Math
const raced = (x, z) => COURSES.slice(0, KNOWN).some(({ at }) => at.some(([a, b], i) => { const [c, d] = at[i + 1] ?? at[i], X = c - a, Z = d - b, t = Math.max(0, min(1, ((x - a) * X + (z - b) * Z) / (X * X + Z * Z || 1))); return hypot(x - a - X * t, z - b - Z * t) < 100 })) // one race goes under the railway again and again: no walls there. Later courses fly over them, so the line stays as it was
export function spanOf(n) { // { kind, from, to } in posts, or null. Every other stretch has one
  if (n % 2) return null; if (known.has(n)) return known.get(n)
  const a = n * STRETCH, P = Array.from({ length: STRETCH }, (_, i) => at(a + i)), cell = v => Math.floor(v / SIZE)
  const none = a + STRETCH > POSTS || P.some((p, i) => atStation(a + i) || cityDist(p[0], p[2]) < 820 || baseDist(p[0], p[2]) < 200)
  const dry = !none && spanOf(n - 2)?.kind !== 'tunnel' && P.slice(4, 22).every(([x, , z]) => {
    if (height(x, z) < 3 || raced(x, z) || clear(pointsNear(cell(x), cell(z)), x, z) < 48) return false
    for (const i of [-1, 0, 1]) for (const j of [-1, 0, 1]) if (hamlet(cell(x) + i, cell(z) + j)?.houses.some(h => hypot(h.x + 7 - x, h.z + 7 - z) < 65)) return false
    return true
  })
  const s = none ? null : dry ? { kind: 'tunnel', from: a + 4, to: a + 20 } : { kind: 'bridge', from: a + 7, to: a + 17 }
  known.set(n, s); return s
}
// r: from railNear(). What is solid there. A 'beam' is thin enough for the camera to look past
export function spanAt(r, y) {
  const s = spanOf(Math.floor(r.i / STRETCH)); if (!s || r.i < s.from || r.i >= s.to) return null
  const up = y - r.y
  if (s.kind === 'tunnel') { const d = up > 0 ? hypot(r.d, up) : r.d; return d > R && d < R + SKIN ? { kind: 'vault' } : null }
  if (up < -4 || up > TALL + 3 || r.d > WIDE + 2) return null
  const post = abs((r.i - s.from + r.t + 1) % 2 - 1) * 24 < 2.5 // next to one of the frames, on every other post
  return r.d > WIDE - 2 || post && (up > TALL - 2 || up < 0 && r.d > HALF) ? { kind: 'beam' } : null
}
// Whether a point is inside a tunnel. Undefined where there is none, before and after its mouths too
export const inTunnel = (r, y) => { const s = r && spanOf(Math.floor(r.i / STRETCH)); return s?.kind === 'tunnel' && r.i >= s.from && r.i < s.to ? hypot(r.d, Math.max(0, y - r.y)) < R : undefined }

const on = (p, u, r, y) => [p[0] - u[1] * r, p[1] + y, p[2] + u[0] * r]
function bar(b, A, B, w, c, dark) { // a square beam between two points
  const d = A.map((v, i) => B[i] - v), l = hypot(...d), up = abs(d[1] / l) > .95 ? [1, 0, 0] : [0, 1, 0], x = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = v => { const n = hypot(...v); return v.map(k => k / n * w / 2) }
  const s = unit(x(d, up)), t = unit(x(d, s)), q = [[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([i, j]) => s.map((v, k) => v * i + t[k] * j)), put = (P, o) => P.map((v, k) => v + o[k])
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; b.poly([put(A, q[i]), put(A, q[j]), put(B, q[j]), put(B, q[i])], i % 2 ? c : dark) }
}
export function dress(n, b) { // adds the outside to a stretch of viaduct, and returns the inside of a tunnel, which has light of its own
  const s = spanOf(n); if (!s) return null
  const inner = new Build(), N = 10, arc = (i, r) => { const e = i / N * PI; return [cos(e) * r, sin(e) * r] }
  for (let i = s.from; i <= s.to; i++) {
    const p = at(i), u = slope(i), q = at(i + 1), v = slope(i + 1), k = i - s.from, end = i === s.to
    if (s.kind === 'bridge') {
      const RED = 0xd9482f, DARK = 0x9c3a34
      if (k % 2 === 0) { for (const e of [-1, 1]) bar(b, on(p, u, e * WIDE, -4), on(p, u, e * WIDE, TALL + 2), 3, RED, DARK); for (const y of [-2.5, TALL]) bar(b, on(p, u, -WIDE, y), on(p, u, WIDE, y), 3, RED, DARK) }
      if (!end) for (const e of [-1, 1]) { for (const y of [-2.5, TALL]) bar(b, on(p, u, e * WIDE, y), on(q, v, e * WIDE, y), 2.6, RED, DARK); bar(b, on(p, u, e * WIDE, k % 2 ? TALL : -2.5), on(q, v, e * WIDE, k % 2 ? -2.5 : TALL), 1.8, RED, DARK) }
      continue
    }
    const foot = (p, u, r) => { const [x, y, z] = on(p, u, r, 0); return [x, min(y, height(x, z)) - 5, z] }
    if (k === 0 || end) { // a striped collar round the mouth, like the tunnels of the air races
      for (let i = 0; i < N; i++) { const [a, c] = [arc(i, R - 1), arc(i, R + SKIN + 2)], [d, e] = [arc(i + 1, R - 1), arc(i + 1, R + SKIN + 2)]; b.poly([a, c, e, d].map(o => on(p, u, ...o)), i % 2 ? 0xdbd2d0 : 0xd9542f) }
      for (const e of [-1, 1]) b.poly([on(p, u, e * (R - 1), 0), on(p, u, e * (R + SKIN + 2), 0), foot(p, u, e * (R + SKIN + 2)), foot(p, u, e * (R - 1))], 0xa89aa8)
    }
    if (end) continue
    for (const e of [-1, 1]) for (const [B, r, c] of [[inner, R, k % 2 ? 0x55485c : 0x443e58], [b, R + SKIN, 0xa89aa8]]) B.poly([on(p, u, e * r, 0), on(q, v, e * r, 0), foot(q, v, e * r), foot(p, u, e * r)], c)
    for (let i = 0; i < N; i++) {
      const strip = r => { const a = arc(i, r), c = arc(i + 1, r); return [on(p, u, ...a), on(p, u, ...c), on(q, v, ...c), on(q, v, ...a)] }
      b.poly(strip(R + SKIN), i < 2 || i > N - 3 ? 0xa89aa8 : i % 2 ? 0x7d8a4a : 0x8f9150); inner.poly(strip(R), k < 1 || k > s.to - s.from - 2 ? 0x8b7f8c : k % 2 ? 0x55485c : 0x443e58)
      if (k % 2 && (i === 2 || i === N - 3)) { const a = arc(i + .3, R - 1.2), c = arc(i + .7, R - 1.2), h = p.map((x, j) => x + (q[j] - x) * .6); inner.poly([on(p, u, ...a), on(p, u, ...c), on(h, u, ...c), on(h, u, ...a)], 0xffc860) }
    }
  }
  return s.kind === 'tunnel' ? inner : null
}
