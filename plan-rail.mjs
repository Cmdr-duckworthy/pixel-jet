// Works out the line of the railway and writes src/railmap.js. Only needed again after the land, the cities or the highways change: node plan-rail.mjs
import { writeFileSync } from 'fs'
import { height, baseDist, strip, cityDist, CITIES, FLAK, clamp } from './src/height.js'
import { roadsNear, pathOf, town } from './src/roads.js'

const G = 60, X0 = -9600, Z0 = -11400, W = 210, H = 310, SIZE = 480, UP = 17, GRADE = .045, STEP = 24, KEEP = 4, OUT = 260
const AVOID = [[2500, -6250, 400], [-3600, 1200, 400], ...FLAK.map(([x, z]) => [x, z, 55])]
const roads = new Set(), towns = []
for (let a = X0 / SIZE - 1 | 0; a < (X0 + W * G) / SIZE; a++) for (let b = Z0 / SIZE - 1 | 0; b < (Z0 + H * G) / SIZE; b++) { for (const l of roadsNear(a, b)) roads.add(l); const t = town(a, b); if (t && !t.city) towns.push(t) }
const near = new Map(), cell = (x, z) => Math.floor(x / 60) * 65536 + Math.floor(z / 60) // road points by place
for (const l of roads) { const p = pathOf(l); for (let i = 0; i < p.n; i++) { const k = cell(p.x[i], p.z[i]); if (!near.has(k)) near.set(k, []); near.get(k).push([p.x[i], p.z[i], p.y[i], p.kind[i]]) } }
const roadsAt = (x, z, r) => { const o = []; for (const a of [-60, 0, 60]) for (const b of [-60, 0, 60]) for (const q of near.get(cell(x + a, z + b)) ?? []) if (Math.hypot(q[0] - x, q[1] - z) < r) o.push(q); return o }
const banned = (x, z) => { const s = strip(x, z); return baseDist(x, z) < 150 || Math.abs(x - s.x) < 170 && Math.abs(z - s.z) < 1900 || cityDist(x, z) < 740 || AVOID.some(a => Math.hypot(x - a[0], z - a[1]) < a[2]) || towns.some(t => Math.hypot(x - t.x, z - t.z) < 170) }

const h = new Float32Array(W * H), cost = new Float32Array(W * H)
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) { const x = X0 + i * G, z = Z0 + j * G, n = j * W + i, y = h[n] = Math.max(0, height(x, z)); cost[n] = 1 + (y < 3 ? .5 : 0) + clamp((y - 60) / 25, 0, 8) + (roadsAt(x, z, 45).length ? 1.5 : 0) + (banned(x, z) ? 200 : 0) }
const NB = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1], [2, 1], [2, -1], [-2, 1], [-2, -1], [1, 2], [1, -2], [-1, 2], [-1, -2]].map(([a, b]) => [a, b, Math.hypot(a, b)])
const at = ([x, z]) => Math.round((z - Z0) / G) * W + Math.round((x - X0) / G)
function search(from) {
  const d = new Float64Array(W * H).fill(1e9), done = new Uint8Array(W * H), back = new Int32Array(W * H).fill(-1), Q = [], s = at(from); d[s] = 0; Q[0] = [s]
  for (let q = 0; q < Q.length; q++) for (const n of Q[q] ?? []) { if (done[n]) continue; done[n] = 1
    const i = n % W, j = n / W | 0; for (const [a, b, l] of NB) { const I = i + a, J = j + b; if (I < 0 || J < 0 || I >= W || J >= H) continue; const m = J * W + I, e = d[n] + l * (cost[n] + cost[m]) / 2 + Math.min(20, Math.abs(h[m] - h[n]) / 12); if (e < d[m]) { d[m] = e; back[m] = n; (Q[e | 0] ??= []).push(m) } } }
  return { d, back }
}
// Stations lie on the diagonals of a city, clear of the roads that leave it. Every corner and direction is tried
const R = 800, state = c => [0, 1, 2, 3].flatMap(k => [1, -1].map(s => { const a = Math.PI / 4 + k * Math.PI / 2, u = [Math.sin(a), -Math.cos(a)], t = [-u[1] * s, u[0] * s], p = [c.x + u[0] * R, c.z + u[1] * R], q = e => [p[0] + t[0] * e, p[1] + t[1] * e]; return { p, q, open: ![-OUT, 0, OUT].some(e => banned(...q(e))) } })).filter(s => s.open)
const S = CITIES.map(state), runs = S.map(l => l.map(s => search(s.q(OUT)))), N = CITIES.length
const route = (k, i, e) => { const w = []; for (let n = at(e.q(-OUT)); n >= 0; n = runs[k][i].back[n]) w.push([X0 + n % W * G, Z0 + (n / W | 0) * G]); return w.reverse() }
const turn = (a, b, c, d) => { const x = b[0] - a[0], z = b[1] - a[1], p = d[0] - c[0], q = d[1] - c[1]; return Math.abs(Math.atan2(x * q - z * p, x * p + z * q)) }
const leg = (k, i, j) => { const s = S[k][i], e = S[(k + 1) % N][j], w = route(k, i, e); return runs[k][i].d[at(e.q(-OUT))] + 25 * (turn(s.p, s.q(OUT), w[0], w[6]) + turn(w.at(-7), w.at(-1), e.q(-OUT), e.p)) } // sharp turns next to a station cost extra
const legs = S.map((l, k) => l.map((_, i) => S[(k + 1) % N].map((_, j) => leg(k, i, j))))
let best = { c: 1e9 }; const go = (k, picks, c) => { if (c >= best.c) return; if (k === N) { const e = c + legs[N - 1][picks[N - 1]][picks[0]]; if (e < best.c) best = { c: e, picks }; return } S[k].forEach((s, i) => go(k + 1, [...picks, i], c + (k ? legs[k - 1][picks[k - 1]][i] : 0))) }
go(0, [], 0)
let line = [], fixed = [], stops = []
for (let k = 0; k < N; k++) {
  const s = S[k][best.picks[k]], e = S[(k + 1) % N][best.picks[(k + 1) % N]]; stops.push(s.p); for (let a = -OUT; a <= OUT; a += 40) { line.push(s.q(a)); fixed.push(Math.abs(a) <= 200) }
  for (const p of route(k, best.picks[k], e).slice(1, -1)) { line.push(p); fixed.push(false) }
}
const clearOf = p => { for (const [c, r] of [...towns.map(t => [t, 150]), ...CITIES.map(c => [c, 760])]) { const x = p[0] - c.x, z = p[1] - c.z, d = Math.hypot(x, z); if (d < r) p = [c.x + x / d * r, c.z + z / d * r] } return p } // smoothing cuts corners, so towns and cities push back
for (let r = 0; r < 68; r++) { const o = line, n = o.length; line = o.map((p, i) => { if (fixed[i] && r < 45) return p; const q = [0, 1].map(k => (o[(i + n - 1) % n][k] + 2 * p[k] + o[(i + 1) % n][k]) / 4); return r < 60 ? clearOf(q) : q }) }
// Evenly spaced posts, the first one in the middle of the first station
const closed = (P, step) => { const q = [...P, P[0]], run = [0]; for (let i = 1; i < q.length; i++) run.push(run[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1])); const L = run.at(-1), n = Math.round(L / step / KEEP) * KEEP, o = []; for (let i = 0, k = 0; i < n; i++) { const s = L * i / n; while (run[k + 1] < s) k++; const t = (s - run[k]) / (run[k + 1] - run[k]); o.push([0, 1].map(a => q[k][a] + (q[k + 1][a] - q[k][a]) * t)) } return o }
const zero = line.findIndex(p => Math.hypot(p[0] - stops[0][0], p[1] - stops[0][1]) < 1); line = [...line.slice(zero), ...line.slice(0, zero)]
const posts = closed(line, STEP), n = posts.length, need = posts.map(([x, z]) => { let y = Math.max(0, height(x, z)) + UP; for (const q of roadsAt(x, z, 34)) y = Math.max(y, q[2] + 20); return y })
let y = need.map((_, i) => { let m = 0; for (let k = -4; k <= 4; k++) m = Math.max(m, need[(i + k + n) % n]); return m }); const rise = GRADE * STEP
for (let r = 0; r < 2; r++) { for (let i = 0; i < n; i++) y[i] = Math.max(y[i], y[(i + n - 1) % n] - rise); for (let i = n; i--;) y[i] = Math.max(y[i], y[(i + 1) % n] - rise) }
for (let r = 0; r < 6; r++) y = y.map((_, i) => (y[(i + n - 1) % n] + 2 * y[i] + y[(i + 1) % n]) / 4)
const map = []; for (let i = 0; i < n; i += KEEP) map.push(Math.round(posts[i][0]), Math.round(y[i]), Math.round(posts[i][1]))
const halts = stops.map(s => posts.reduce((m, p, i) => Math.hypot(p[0] - s[0], p[1] - s[1]) < Math.hypot(posts[m][0] - s[0], posts[m][1] - s[1]) ? i : m, 0))
writeFileSync(new URL('src/railmap.js', import.meta.url), `// Written by plan-rail.mjs: one point (x, y, z) of the railway every ${KEEP * STEP} units, and the posts (every ${STEP}) where the stations are\nexport const LINE = [${map}]\nexport const STOPS = [${halts}]\n`)
let bend = 1e9; for (let i = 0; i < n; i++) { const a = posts[(i + n - 2) % n], b = posts[i], c = posts[(i + 2) % n], t = Math.abs(Math.atan2((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]), (b[0] - a[0]) * (c[0] - b[0]) + (b[1] - a[1]) * (c[1] - b[1]))); if (t > 1e-4) bend = Math.min(bend, 48 / t) }
const tall = y.map((v, i) => v - Math.max(0, height(...posts[i])))
if (process.argv[2]) for (let i = 0, was = ''; i < n; i++) { const [x, z] = posts[i], s = strip(x, z), w = [baseDist(x, z) < 150 && 'base', Math.abs(x - s.x) < 170 && Math.abs(z - s.z) < 1900 && 'approach ' + (z - s.z | 0), cityDist(x, z) < 740 && 'city ' + (cityDist(x, z) / 20 | 0) * 20, AVOID.some(a => Math.hypot(x - a[0], z - a[1]) < a[2]) && 'mark', towns.some(t => Math.hypot(x - t.x, z - t.z) < 170) && 'town ' + (Math.min(...towns.map(t => Math.hypot(x - t.x, z - t.z))) / 10 | 0) * 10, tall[i] > 60 && 'tall ' + (tall[i] / 20 | 0) * 20].filter(Boolean).join(); if (w !== was) console.log(i, x | 0, z | 0, w); was = w }
console.log({ length: n * STEP, cost: best.c, stops, halts, tightest: bend, tallest: Math.max(...tall), mean: tall.reduce((a, b) => a + b) / n, highest: Math.max(...y), over60: tall.filter(v => v > 60).length, banned: posts.filter(p => banned(...p)).length, sea: posts.filter(p => height(...p) < 0).length })
