// The highway network: which towns are joined, and where each road runs. Worked out from the land alone, like height.js, so every game has the same roads and nothing is sent.
import { plain as height, hash, cityDist, baseDist, strip, clamp, ss, cityAt, CITIES, FLAK, CARRIER } from './height.js'
import { railNear } from './rail.js'

const SIZE = 480, REACH = 3800 // size of a chunk, and the longest road between two towns. With this every town can be reached from every other
export const STEP = 12, HALF = 11.4, RING = 23, GRADE = .07 // distance between two points of a road, half its width, outer radius of a roundabout, steepest climb
export const GROUND = 0, BRIDGE = 1, TUNNEL = 2
const AVOID = [[2500, -6250, 330], [-3600, 1200, 330], ...FLAK.map(([x, z]) => [x, z, 90])]
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const memo = f => { const m = new Map(); return (a, b) => { const k = a + ',' + b; let v = m.get(k); if (v === undefined) m.set(k, v = f(a, b, k)); return v } }
const segment = (x, z, a, b) => { const dx = b.x - a.x, dz = b.z - a.z, t = clamp(((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz), 0, 1); const p = x - a.x - dx * t, q = z - a.z - dz * t; return Math.sqrt(p * p + q * q) }

// A town of a chunk, if it has one. A big city counts as one, with a gate at the end of a main street on each side
export const town = memo((cx, cz, id) => {
  const c = CITIES.find(c => cx === Math.floor(c.x / SIZE) && cz === Math.floor(c.z / SIZE)); if (c) return { id, cx, cz, x: c.x, z: c.z, y: c.h, city: true }
  if (hash(cx, cz, 70) >= .3) return null
  const x = cx * SIZE + 145 + hash(cx, cz, 71) * 200, z = cz * SIZE + 145 + hash(cx, cz, 72) * 200, y = height(x, z)
  return y <= 9 || y >= 75 || cityDist(x, z) <= (cityAt(x, z) === CITIES[0] ? 950 : 1300) || baseDist(x, z) <= 300 ? null : { id, cx, cz, x, z, y }
})
const around = (x, z, r) => { const out = [], n = Math.ceil(r / SIZE), cx = Math.floor(x / SIZE), cz = Math.floor(z / SIZE); for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) { const t = town(cx + i, cz + j); if (t) out.push(t) } return out }

// Two towns are joined when no third one is closer to both. That joins them all, never crosses, and leaves at least 60 degrees between two roads
const roads = new Map()
export const links = memo((cx, cz) => {
  const a = town(cx, cz), near = around(a.x, a.z, REACH).filter(t => t !== a && flat(a, t) < REACH), out = []
  for (const b of near) { const d = flat(a, b); if (near.some(c => c !== b && flat(a, c) < d && flat(b, c) < d)) continue
    const [p, q] = a.id < b.id ? [a, b] : [b, a], k = p.id + ':' + q.id; if (!roads.has(k)) roads.set(k, { k, a: p, b: q, path: null }); out.push(roads.get(k)) }
  return out
})
const SIDES = [[0, -1], [0, 1], [-1, 0], [1, 0]] // the first city has the sea to its east
const gate = (t, to) => SIDES.slice(0, t.x === CITIES[0].x ? 3 : 4).reduce((m, [dx, dz]) => { const s = (to.x - t.x) * dx + (to.z - t.z) * dz; return s > m.s ? { x: t.x + (dz ? 26.5 : 0), z: t.z + (dx ? 26.5 : 0), dx, dz, s } : m }, { s: -1e9 })
const from = (t, to) => { if (!t.city) return t; const g = gate(t, to); return { x: g.x + g.dx * 870, z: g.z + g.dz * 870 } } // where the open road starts
const WIDE = 480 // how far a road may swing out from the straight line
const linesNear = (x, z, r) => { const s = new Set(); for (const t of around(x, z, REACH / 2 + r)) for (const l of links(t.cx, t.cz)) if (segment(x, z, from(l.a, l.b), from(l.b, l.a)) < r) s.add(l); return [...s] }
export const roadsNear = memo((cx, cz) => linesNear((cx + .5) * SIZE, (cz + .5) * SIZE, WIDE + SIZE * .71 + 140)) // everything that could touch a chunk

// Looks for the cheapest line: around hills, off the airstrips and their approach, straight over water only when that is shorter
const DU = 96, DV = 48
function plan(l) {
  const A = from(l.a, l.b), B = from(l.b, l.a), d = flat(A, B), ux = (B.x - A.x) / d, uz = (B.z - A.z) / d, n = Math.max(4, Math.round(d / DU)), m = Math.floor(Math.min(WIDE, d * .42) / DV), w = m * 2 + 1
  const mid = { x: (A.x + B.x) / 2, z: (A.z + B.z) / 2 }, others = linesNear(mid.x, mid.z, d / 2 + WIDE).filter(o => o !== l).map(o => [from(o.a, o.b), from(o.b, o.a)]), towns = around(mid.x, mid.z, d / 2 + WIDE).filter(t => t !== l.a && t !== l.b)
  const at = (i, j) => [A.x + ux * d * i / n - uz * (j - m) * DV, A.z + uz * d * i / n + ux * (j - m) * DV]
  let cost = new Float64Array(w).fill(1e9), was = null; cost[m] = 0; const back = [], du = d / n
  let old = null
  for (let i = 1; i <= n; i++) {
    const next = new Float64Array(w).fill(1e9), b = new Int8Array(w), hs = new Float64Array(w), straight = i < 3 || i > n - 3
    for (let j = 0; j < w; j++) {
      if (straight && j !== m) { hs[j] = 1e3; continue }
      const [x, z] = at(i, j), h = hs[j] = height(x, z), own = Math.abs(j - m) * DV
      let c = h < 3 ? 1.3 : clamp((h - 80) / 50, 0, 5)
      if (j !== m && others.some(([p, q]) => segment(x, z, p, q) < own + 40)) c += 200 // keeps to its own side, so roads never cross
      const s = strip(x, z), bd = baseDist(x, z); if (bd < 110) c += 400; else if (Math.abs(x - s.x) < 110 && Math.abs(z - s.z) < 1300) c += 2
      if (cityDist(x, z) < 850 && !straight || AVOID.some(a => Math.hypot(x - a[0], z - a[1]) < a[2]) || towns.some(t => Math.hypot(x - t.x, z - t.z) < 190)) c += 200
      for (let k = Math.max(0, j - 1); k <= Math.min(w - 1, j + 1); k++) {
        const e = cost[k] + (1 + c + (j === k ? 0 : .22) + (old ? Math.min(2, Math.abs(h - old[k]) / du * 3) : 0)) * du; if (e < next[j]) { next[j] = e; b[j] = k - j }
      }
    }
    cost = next; old = hs; back.push(b)
  }
  const line = []; for (let i = n, j = m; i >= 0; i--) { line.push(at(i, j)); if (i) j += back[i - 1][j] } line.reverse()
  const ends = [2, 2]; for (const [k, t] of [l.a, l.b].entries()) if (t.city) { const g = gate(t, k ? l.a : l.b), more = [660, 760].map(r => [g.x + g.dx * r, g.z + g.dz * r]); if (k) line.push(...more.reverse()); else line.unshift(...more); ends[k] = 2 }
  for (let r = 0; r < 5; r++) { const o = line.map(p => [...p]); for (let i = ends[0]; i < line.length - ends[1]; i++) for (const k of [0, 1]) line[i][k] = (o[i - 1][k] + 2 * o[i][k] + o[i + 1][k]) / 4 } // sweeping curves
  return line
}
const envelope = (y, s, f) => { const o = Float64Array.from(y); for (let i = 1; i < o.length; i++) o[i] = f(o[i], o[i - 1] + s); for (let i = o.length - 2; i >= 0; i--) o[i] = f(o[i], o[i + 1] + s); return o }
// path: n points STEP apart: x, y, z, direction (dx, dz), height of the land (g), width from 0 to 1 (w) and kind
export function pathOf(l) {
  if (l.path) return l.path
  const c = l.line ?? plan(l), last = c.length - 1, P = i => i < 0 ? [0, 1].map(k => 2 * c[0][k] - c[1][k]) : i > last ? [0, 1].map(k => 2 * c[last][k] - c[last - 1][k]) : c[i], pts = []
  for (let i = 0; i < last; i++) for (let s = 0; s < 24; s++) { // a B-spline has no corners and no sudden change of bend
    const t = s / 24, a = (1 - t) ** 3 / 6, b = (3 * t ** 3 - 6 * t * t + 4) / 6, e = (-3 * t ** 3 + 3 * t * t + 3 * t + 1) / 6, f = t ** 3 / 6, q = [P(i - 1), P(i), P(i + 1), P(i + 2)]
    pts.push([0, 1].map(k => q[0][k] * a + q[1][k] * b + q[2][k] * e + q[3][k] * f))
  }
  pts.push(c[last])
  const run = [0]; for (let i = 1; i < pts.length; i++) run.push(run[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]))
  const s0 = l.a.city ? 0 : RING - 2, s1 = run.at(-1) - (l.b.city ? 0 : RING - 2), n = Math.round((s1 - s0) / STEP) + 1, F = () => new Float32Array(n), p = { n, x: F(), y: F(), z: F(), dx: F(), dz: F(), g: F(), w: F(), kind: new Uint8Array(n) }
  for (let i = 0, k = 0; i < n; i++) {
    const s = s0 + (s1 - s0) * i / (n - 1); while (k < pts.length - 2 && run[k + 1] < s) k++
    const [a, b] = [pts[k], pts[k + 1]], t = (s - run[k]) / (run[k + 1] - run[k]), len = run[k + 1] - run[k]
    p.x[i] = a[0] + (b[0] - a[0]) * t; p.z[i] = a[1] + (b[1] - a[1]) * t; p.dx[i] = (b[0] - a[0]) / len; p.dz[i] = (b[1] - a[1]) / len; p.g[i] = height(p.x[i], p.z[i])
    p.w[i] = Math.min(ss(-20, 130, s - s0), ss(-20, 130, s1 - s)) * .3 + .7 // narrows towards a junction
  }
  // Climbs gently: hills are cut into, dips are filled, and the sea is kept well below
  const rise = GRADE * STEP, land = p.g.map(g => Math.max(g, 8)), low = envelope(land, rise, Math.min), high = envelope(land, -rise, Math.max), sea = envelope(p.g.map(g => g < 3 ? l.pier ? QUAY : 15 : 0), -rise, Math.max)
  let y = low.map((v, i) => Math.max(v * .62 + high[i] * .38, sea[i]))
  const pin = () => { for (let i = 0; i < n; i++) y[i] = clamp(clamp(y[i], l.a.y - rise * Math.max(0, i - 2), l.a.y + rise * Math.max(0, i - 2)), l.b.y - rise * Math.max(0, n - 3 - i), l.b.y + rise * Math.max(0, n - 3 - i)) }
  pin(); for (let r = 0; r < 4; r++) { y = y.map((_, i) => { let s = 0, k = Math.min(3, i, n - 1 - i); for (let q = -k; q <= k; q++) s += y[i + q]; return s / (2 * k + 1) }); } pin()
  p.y.set(y); const kind = p.kind
  for (let i = 0; i < n; i++) { const d = p.y[i] - p.g[i]; kind[i] = i < 3 || i > n - 4 && !l.pier ? GROUND : p.g[i] < 3 || d > 9 ? BRIDGE : d < -20 ? TUNNEL : GROUND }
  const runs = (k, least, to) => { for (let i = 0, j; i < n; i = j) { for (j = i; j < n && kind[j] === kind[i];) j++; if (kind[i] === k && j - i < least && i && j < n) { const v = to(i, j); if (v !== undefined) kind.fill(v, i, j) } } }
  runs(TUNNEL, 7, () => GROUND); runs(GROUND, 5, (i, j) => kind[i - 1] === kind[j] ? kind[j] : undefined); runs(BRIDGE, 3, i => p.g[i] < 3 ? undefined : GROUND)
  for (let i = 1; i < n; i++) if (kind[i] + kind[i - 1] === BRIDGE + TUNNEL && kind[i] && kind[i - 1]) for (const k of kind[i] === TUNNEL ? [i, i + 1, i + 2] : [i - 1, i - 2, i - 3]) kind[k] = GROUND // solid ground in front of a tunnel
  return l.path = p
}

// Docks: a road that leaves the highway where the sea is close and ends on a quay over deep water. Which highways have one depends only on the land as well: every one that comes close enough.
// pier: the end of that road, where the quay starts. (dx, dz) points out to sea
export const QUAY = 8
function spur(k, x, z, y, dx, dz, long) {
  const n = Math.max(4, Math.round(long / 48)), X = x + dx * long, Z = z + dz * long, end = (x, z, y) => ({ x, z, y, city: true, cx: Math.floor(x / SIZE), cz: Math.floor(z / SIZE) })
  const l = { k, a: end(x, z, y), b: end(X, Z, QUAY), line: Array.from({ length: n + 1 }, (_, i) => [x + dx * long * i / n, z + dz * long * i / n]), pier: { x: X, z: Z, dx, dz }, path: null, dock: null }
  pathOf(l); return l
}
export const PORT = spur('port', 706, -2693.5, 14, 1, 0, 270) // the end of a street of the first city
const deep = (x, z, dx, dz) => [30, 52, 75, 110, 170, 280, 450].every(v => [0, -50, 50, -105, 105].slice(0, v < 200 ? 5 : 3).every(u => height(x + dx * v - dz * u, z + dz * v + dx * u) < -5)) // room for a ship, and a way out
export function dockOf(l) {
  if (l.dock !== undefined) return l.dock
  l.dock = null
  const p = pathOf(l), A = from(l.a, l.b), B = from(l.b, l.a), mx = (A.x + B.x) / 2, mz = (A.z + B.z) / 2, reach = flat(A, B) / 2 + WIDE
  let near = null // the other roads and towns around, looked up once there is any coast at all
  const free = (x, z, gap) => {
    near ??= { roads: linesNear(mx, mz, reach + 200).filter(o => o !== l).map(o => [from(o.a, o.b), from(o.b, o.a)]), towns: around(mx, mz, reach + 300) }
    const own = segment(x, z, A, B); return own < 430 && near.roads.every(([p, q]) => segment(x, z, p, q) > own + gap) && near.towns.every(t => Math.hypot(x - t.x, z - t.z) > 200) && cityDist(x, z) > 900 && baseDist(x, z) > 200 && !((railNear(x, z)?.d ?? 99) < 40) && Math.hypot(x - CARRIER.x, z - CARRIER.z) > 600
  }
  let best = null
  for (let i = 18; i < p.n - 18; i += 3) if (p.kind[i] === GROUND && p.kind[i - 2] === GROUND && p.kind[i + 2] === GROUND) for (const s of [-1, 1]) for (let d = 90; d < Math.min(480, best?.d ?? 480); d += 20) {
    const dx = -p.dz[i] * s, dz = p.dx[i] * s, x = p.x[i] + dx * d, z = p.z[i] + dz * d, h = height(x, z); if (h > 60) break; if (h > -6) continue
    if (Math.abs(p.y[i] - QUAY) < (d - 50) * GRADE * .95 && deep(x, z, dx, dz) && free(x, z, 110) && [.3, .6].every(k => free(p.x[i] + dx * d * k, p.z[i] + dz * d * k, 40))) { best = { i, d, dx, dz }; break }
  }
  if (!best) return null
  const { i, d, dx, dz } = best, from0 = HALF * p.w[i] - 1, o = spur('d' + l.k, p.x[i] + dx * from0, p.z[i] + dz * from0, p.y[i] - .06, dx, dz, d - from0)
  return l.dock = o.path.kind.includes(TUNNEL) ? null : o
}
// Where a ship lies along the quay: n places out from it. a: the way it points
export const berth = ({ pier: { x, z, dx, dz } }, n = 0) => ({ x: x + dx * (52 + n * 40), z: z + dz * (52 + n * 40), a: Math.atan2(-dz, -dx) })
export const nearestDock = memo((cx, cz) => { // from a chunk. Works out every road for miles around the first time
  const x = (cx + .5) * SIZE, z = (cz + .5) * SIZE, far = l => Math.hypot(l.pier.x - x, l.pier.z - z); let best = PORT
  for (const t of around(x, z, Math.min(far(PORT), 9000))) for (const l of links(t.cx, t.cz)) { const o = dockOf(l); if (o && far(o) < far(best)) best = o }
  return best
})

// What a chunk needs to know: the points of roads and roundabouts close to it. [x, z, y, dx, dz, climb, kind, radius]
const FAR = 130
export function pointsNear(cx, cz) {
  const x0 = cx * SIZE - FAR, z0 = cz * SIZE - FAR, S = SIZE + 2 * FAR, out = [], put = (x, z, ...o) => x > x0 && z > z0 && x < x0 + S && z < z0 + S && out.push([x, z, ...o])
  for (const l of [...roadsNear(cx, cz).flatMap(l => dockOf(l) ? [l, l.dock] : l), PORT]) { const p = pathOf(l); for (let i = 0; i < p.n; i++) if (p.kind[i] !== TUNNEL) { const j = Math.min(i, p.n - 2); put(p.x[i], p.z[i], p.y[i], p.dx[i], p.dz[i], (p.y[j + 1] - p.y[j]) / STEP, p.kind[i], l.pier && i > 9 ? 16 : 0) } } // room for the sheds of a dock
  for (const t of around(cx * SIZE + 240, cz * SIZE + 240, SIZE)) if (!t.city && links(t.cx, t.cz).length) put(t.x, t.z, t.y, 0, 0, 0, GROUND, RING)
  return out
}
export const ready = (cx, cz) => { const l = roadsNear(cx, cz).find(l => !l.path || l.dock === undefined); if (l) l.path ? dockOf(l) : pathOf(l); return !l } // works out one road at a time, to keep frames short
const gap = (p, x, z) => { const a = x - p[0], b = z - p[1]; return Math.sqrt(a * a + b * b) - p[7] } // called very often, and Math.hypot is slow
export function clear(list, x, z) { let m = 999; for (const p of list) { const d = gap(p, x, z); if (d < m) m = d } return m } // distance to the nearest road
export function grade(list, x, z, h) { // cuttings and embankments
  let m = FAR, q = null; for (const p of list) if (p[6] === GROUND) { const d = gap(p, x, z); if (d < m) { m = d; q = p } }
  if (!q) return h
  const y = q[2] - .25 + clamp((x - q[0]) * q[3] + (z - q[1]) * q[4], -STEP, STEP) * q[5], e = Math.max(0, m - 33), slope = e * .55 + e * e / 40; return clamp(h, y - slope, y + slope)
}

// The houses of a town stand between its roads
export const hamlet = memo((cx, cz, k) => {
  const t = town(cx, cz); if (!t || t.city) return null
  const arms = links(cx, cz).map(l => { const o = from(l.a === t ? l.b : l.a, t), d = flat(t, o); return [(o.x - t.x) / d, (o.z - t.z) / d] }), spots = []
  for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
    const n = (i + 2) * 5 + j + 2, x = i * 38 + (hash(cx * 25 + n, cz, 74) - .5) * 10, z = j * 38 + (hash(cx * 25 + n, cz, 76) - .5) * 10, r = Math.hypot(x, z)
    if (r > 41 && arms.every(([a, b]) => x * a + z * b < 0 || Math.abs(x * b - z * a) > 23)) spots.push({ x: t.x + x - 7, z: t.z + z - 7, r: r + hash(cx * 25 + n, cz, 77) * 50, tone: n % 2 ? 0xf4f1e4 : 0xd9a090 })
  }
  let many = 0; for (let i = 0; i < 9; i++) many += hash(cx * 9 + i, cz, 73) < .75
  return { k, x: t.x - 45, z: t.z - 45, arms: arms.length, houses: spots.sort((a, b) => a.r - b.r).slice(0, Math.max(many, 5)) }
})
