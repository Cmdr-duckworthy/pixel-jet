// The rest of a world once people live on it: towns, fields and the roads between them, all over the place. Nothing of it is saved. It all follows from the
// world's own number, so everybody finds the same town in the same spot. main.js calls drawSettled() once per picture and asks struckTown() what is solid
import * as THREE from 'three'
import { scene, camera, far } from './render.js'
import { Build } from './jet.js'
import { MOON, LUNE, aloft, under } from './lunar.js'
import { world, terrain, wet, calm, site } from './worlds.js'
import { hash, noise } from './height.js'
import { planet, stuff, forget } from './planet.js'
import { block, light } from './station.js'
import { place, lived } from './colony.js'
import { hereHeld } from './corvus.js'
import { sky } from './stars.js'

const CELL = 2400, LOT = 36, SEEN = 2900, { floor, hypot, abs, max, min, PI } = Math
const WALLS = [0xcf8f78, 0xe3cdbb, 0xb36852, 0xd8b888, 0xf3e4e0, 0x9fb0b8], CROPS = [0x5fc987, 0x3f9a60, 0x86c070, 0xe8b050, 0x6f4c38], ROAD = 0x55505e, LINE = 0xe3cdbb
let key = '', keep = [], spots = new Map(), ways = new Map(), shown = new Map()
const seed = () => world.card.seed + 90
export const settled = () => !!world.i && !world.card.gas && (lived() || hereHeld())

// One town at most in each square: [x, z, radius]. It keeps away from the first colony and from whatever else already stands there
export function townIn(i, k) {
  const id = i + ',' + k; if (spots.has(id)) return spots.get(id)
  const s = seed(), h = hash(i, k, s), r = h < .1 ? 420 : 110 + h * 260, room = CELL / 2 - r - 60, home = place() ?? { x: 0, z: 0 }; let t = null
  if (h < .75) for (let n = 0; n < 9 && !t; n++) {
    const x = floor((i + .5) * CELL + (hash(i, k, s + 1 + n) - .5) * 2 * room), z = floor((k + .5) * CELL + (hash(i, k, s + 11 + n) - .5) * 2 * room), far = (X, Z, R) => hypot(X - x, Z - z) > R + r
    if (far(home.x, home.z, 560) && keep.every(c => far(...c)) && calm(x, z)) t = { x, z, r, i, k, h }
  }
  spots.set(id, t); return t
}
// Its houses: [x, z, half its width, ground, height, number]. Streets run between every second one, and the middle is the tallest
function houses(t) {
  if (t.houses) return t.houses; const l = t.houses = [], n = floor(t.r / LOT), s = seed() + 30
  for (let u = -n; u <= n; u++) for (let v = -n; v <= n; v++) {
    if (u % 3 === 0 || v % 3 === 0) continue; const X = t.x + u * LOT, Z = t.z + v * LOT, d = hypot(u, v) * LOT / t.r, a = hash(X, Z, s); if (d > .65 + .5 * noise(X / 120, Z / 120, s + 1) || a < .1) continue
    const w = 8 + hash(X, Z, s + 2) * 6, g = [[-w, -w], [w, -w], [w, w], [-w, w]].map(([x, z]) => terrain(X + x, Z + z)), y = max(...g); if (g.some(h => wet(h)) || y - min(...g) > 16) continue
    l.push([X, Z, w, y, 7 * (1 + floor(a * 3 + max(0, 1 - d) ** 2 * (t.r / 40) * (.4 + a))) + 3, floor(a * 1e4)])
  }
  return l
}
// The road from a town to the next one east (e = 1) or south: points along its middle, or null if there is none or the ground is too steep for it
function road(i, k, e) {
  const id = i + ',' + k + ',' + e; if (ways.has(id)) return ways.get(id)
  const a = townIn(i, k), b = townIn(i + e, k + 1 - e); let l = null
  if (a && b) {
    const L = hypot(b.x - a.x, b.z - a.z), n = Math.ceil(L / 24), dx = (b.x - a.x) / L, dz = (b.z - a.z) / L, home = place() ?? { x: 0, z: 0 }; l = []
    for (let j = 0; j <= n; j++) { const u = j / n, o = Math.sin(u * PI) * Math.sin(u * PI * 2 + a.h * 9) * 150, x = a.x + (b.x - a.x) * u - dz * o, z = a.z + (b.z - a.z) * u + dx * o, h = terrain(x, z); l.push([x, wet(h) ? h + 5 : h, z]) }
    if (l.some((p, j) => j && abs(p[1] - l[j - 1][1]) > 15 || hypot(p[0] - home.x, p[2] - home.z) < 330 || keep.some(c => hypot(p[0] - c[0], p[2] - c[1]) < c[2]))) l = null
  }
  ways.set(id, l); return l
}
const near = (x, z, n, f) => { const I = floor(x / CELL), K = floor(z / CELL); for (let i = I - n; i <= I + n; i++) for (let k = K - n; k <= K + n; k++) if (f(i, k)) return true; return false }
planet.built = (x, z) => settled() && near(x, z, 1, (i, k) => { const t = townIn(i, k); return t && hypot(t.x - x, t.z - z) < t.r + 220 || [0, 1].some(e => road(i, k, e)?.some(p => hypot(p[0] - x, p[2] - z) < 34)) }) // no stones there
export function struckTown(o) { // does a point lie inside a house?
  if (!world.i || o.y - MOON > 2500 || !settled()) return false; const t = townIn(floor(o.x / CELL), floor(o.z / CELL)), y = o.y - MOON
  return !!t && hypot(t.x - o.x, t.z - o.z) < t.r * 1.2 + 20 && houses(t).some((l, n) => !t.gone?.has(n) && (([x, z, w, g, h]) => abs(o.x - x) < w && abs(o.z - z) < w && y < g + h)(l))
}
// Knocks down every house a blast at p reaches, r wide, and tells which: [x, y, z, half its width, height]. They stand again when the player comes back from another world
export function razeTown(p, r) {
  const down = [], y = p.y - MOON; if (!world.i || !aloft(p.y) || y > 2500 || !settled()) return down
  near(p.x, p.z, Math.ceil(r / CELL), (i, k) => {
    const t = townIn(i, k); if (!t || hypot(t.x - p.x, t.z - p.z) > t.r * 1.2 + 20 + r) return
    houses(t).forEach(([x, z, w, g, h], n) => { if (t.gone?.has(n) || hypot(max(0, abs(x - p.x) - w), max(0, abs(z - p.z) - w), max(0, y - g - h)) > r) return; (t.gone ??= new Set()).add(n); down.push([x, g + MOON, z, w, h]); const o = shown.get(i + ',' + k); if (o) flatten(t, o, n) })
  })
  return down
}
const chips = new Map()
export function chipTown(p, n) { // n bullets went into the wall here. True once that was enough for it
  const id = floor(p.x / LOT + .5) + ',' + floor(p.z / LOT + .5), had = (chips.get(id) ?? 0) + n; chips.set(id, had); if (had < 24) return false; chips.delete(id); return true
}
function flatten(t, o, n) { // the house's own corners in the town's picture come down to a heap of dark rubble, and its windows go under the ground
  const g = houses(t)[n][3]; o.children.forEach((e, k) => {
    const { position: q, color: c } = e.geometry.attributes; for (let j = t.spans[n][k]; j < t.spans[n + 1][k]; j++) { const y = q.getY(j); if (k) q.setY(j, g - 40); else if (y > g) { q.setY(j, g + min(3.5, (y - g) * .12) * (.5 + hash(Math.round(q.getX(j)), Math.round(q.getZ(j)), 7))); c.setXYZ(j, c.getX(j) * .35, c.getY(j) * .32, c.getZ(j) * .36) } }
    q.needsUpdate = c.needsUpdate = true
  })
}

// What it looks like. The ground bends away with distance (planet.js), so these bend with it
const bend = m => { const o = m.clone(), was = m.onBeforeCompile; o.customProgramCacheKey = () => 'bent' + m.type; o.onBeforeCompile = (s, r) => { was.call(m, s, r); s.vertexShader = s.vertexShader.replace('#include <project_vertex>', `{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nfloat l=distance((modelMatrix*q).xz,cameraPosition.xz);transformed.y-=(1.-cos(l/${LUNE}.))*${LUNE}.*smoothstep(1000.,3500.,l);}\n#include <project_vertex>`) }; return o }
const paint = bend(stuff), lamp = bend(light)
for (const m of [paint, lamp]) { const o = new Build().poly([[0, 0, 0], [1, 0, 0], [0, 0, 1]], 0xffffff).mesh(m); o.receiveShadow = m === paint; o.visible = false; scene.add(o) } // so that warm() builds these too
const strip = (b, l, w, up, c) => { for (let j = 1; j < l.length; j++) { const [p, q] = [l[j - 1], l[j]], L = hypot(q[0] - p[0], q[2] - p[2]) || 1, x = (q[2] - p[2]) / L * w, z = (p[0] - q[0]) / L * w; b.poly([[p[0] - x, p[1] + up, p[2] - z], [p[0] + x, p[1] + up, p[2] + z], [q[0] + x, q[1] + up, q[2] + z], [q[0] - x, q[1] + up, q[2] - z]], c) } }
function drawTown(t, b, l) {
  const X = x => x - t.x, n = floor(t.r / LOT / 3), at = (x, z) => { const h = terrain(t.x + x, t.z + z); return [x, h, z, wet(h)] }
  for (let q = -n; q <= n; q++) { const u = q * 3 * LOT, half = Math.sqrt(max(0, t.r * t.r - u * u)), m = floor(half / LOT); for (const f of [v => at(u, v), v => at(v, u)]) { const p = []; for (let v = -m; v <= m; v++) p.push(f(v * LOT)); if (!p.some(c => c[3])) strip(b, p, 6, 1.3, ROAD) } }
  t.spans = []; for (const [x, z, w, y, h, k] of houses(t)) {
    t.spans.push([b.p.length / 3, l.p.length / 3])
    const u = X(x), v = z - t.z, c = WALLS[k % 6], y1 = y + h
    if (h < 20 && k % 9 === 0) { for (let i = 0; i < 8; i++) for (let j = 0; j < 3; j++) { const P = (i, j) => { const a = i * PI / 4, e = j * PI / 6; return [u + Math.cos(a) * Math.cos(e) * w, y - 1 + Math.sin(e) * h, v + Math.sin(a) * Math.cos(e) * w] }; b.poly([P(i, j), P(i + 1, j), P(i + 1, j + 1), P(i, j + 1)], j === 1 && i % 2 ? 0xa9d4dc : 0xf4f1e4) } continue }
    block(b, u - w, u + w, y - 18, y1, v - w, v + w, c, 0x906752); if (k % 3) block(b, u - w * .5, u + w * .3, y1, y1 + 3.5, v - w * .4, v + w * .5, 0xf4f1e4, 0xc9ccd6)
    if (h > 60) block(l, u - .8, u + .8, y1 + 3.5, y1 + 12, v - .8, v + .8, 0xff6a4a)
    for (let f = 0; f < floor(h / 7); f++) for (const s of [-1, 1]) { const Y = y + 3 + f * 7, on = q => hash(k + f, s + q, 73) < .7 ? k % 4 ? 0xffe9a0 : 0x7fe8c0 : 0x55597a, a = w * .7, o = s * (w + .4); l.poly([[u - a, Y, v + o], [u + a, Y, v + o], [u + a, Y + 3, v + o], [u - a, Y + 3, v + o]], on(0)).poly([[u + o, Y, v - a], [u + o, Y, v + a], [u + o, Y + 3, v + a], [u + o, Y + 3, v - a]], on(9)) }
  }
  t.spans.push([b.p.length / 3, l.p.length / 3]) // where each house starts in the town's two pictures, and where the last one ends
  for (let q = 0; q < 9; q++) { // fields round about
    const a = q * .7 + t.h * 9, R = t.r * 1.1 + 95, u = Math.cos(a) * R, v = Math.sin(a) * R, g = [-60, 0, 60].flatMap(x => [-40, 0, 40].map(z => at(u + x, v + z))); if (hash(t.i * 9 + q, t.k, seed() + 40) < .3 || g.some(p => p[3]) || max(...g.map(p => p[1])) - min(...g.map(p => p[1])) > 26) continue
    for (let z = -40; z < 40; z += 10) { const p = []; for (let x = -60; x <= 60; x += 24) p.push(at(u + x, v + z + 5)); strip(b, p, 4, 1.2, CROPS[(q + (z / 10 & 1) * (q % 2 ? 4 : 1)) % 5]) }
  }
}
function make(o, draw) { const b = new Build(), l = new Build(), g = new THREE.Group(); draw(b, l); for (const [q, m] of [[b, paint], [l, lamp]]) if (q.p.length) { const e = q.mesh(m); e.castShadow = e.receiveShadow = m === paint; e.frustumCulled = false; g.add(e) } g.position.set(o[0], MOON, o[1]); scene.add(g); return g }
const drop = g => { g.traverse(o => o.geometry?.dispose()); g.removeFromParent() }
const CARS = 60, car = (() => { const b = new Build(); block(b, -2, 2, 1, 3.4, -4, 4, 0xffffff); block(b, -1.7, 1.7, 3.4, 5.2, -2, 2.6, 0x3a3553); const m = new THREE.InstancedMesh(b.mesh(paint).geometry, paint, CARS); for (let i = 0; i < CARS; i++) m.setColorAt(i, new THREE.Color([0xd9482f, 0xf0b850, 0x4d7792, 0xf4f1e4, 0x7cc7c4][i % 5])); m.frustumCulled = false; m.visible = false; scene.add(m); return m })()
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), Y = new THREE.Vector3(0, 1, 0), P = new THREE.Vector3(), ONE = new THREE.Vector3(1, 1, 1)
export const hideSettled = () => { car.visible = false; for (const g of shown.values()) g.visible = false }
export function drawSettled(t) {
  hideSettled(); const on = settled(), home = on && place(), now = on ? [sky.at, world.i, home?.x, home?.z, planet.clear.length].join() : ''
  far.folk.value = +on
  if (now !== key) { key = now; chips.clear(); spots = new Map(); ways = new Map(); shown.forEach(drop); shown.clear(); keep = on ? [...planet.clear, [...site(0), 260], [...site(31, world.card, 5200), 200], [...site(45), 300], [...site(46), 300]] : []; forget() } // people have just moved in, or it is another world
  const c = camera.position; if (!on || !aloft(c.y) || c.y - MOON > SEEN || world.card.hollow && !under(c.y)) return
  const want = new Set(); let made = false, n = 0
  const have = (id, o, draw, then) => { want.add(id); let g = shown.get(id); if (!g) { if (made) return; made = true; shown.set(id, g = make(o, draw)); then?.(g) } g.visible = true } // one new thing per picture, so that nothing stutters
  near(c.x, c.z, 2, (i, k) => {
    const T = townIn(i, k); if (T && hypot(T.x - c.x, T.z - c.z) < SEEN + T.r) have(i + ',' + k, [T.x, T.z], (b, l) => drawTown(T, b, l), g => T.gone?.forEach(n => flatten(T, g, n)))
    for (const e of [0, 1]) { const w = road(i, k, e); if (!w || !w.some((p, j) => j % 8 === 0 && hypot(p[0] - c.x, p[2] - c.z) < SEEN)) continue; const [ox, , oz] = w[0], id = i + ',' + k + ',' + e
      have(id, [ox, oz], b => { const l = w.map(p => [p[0] - ox, p[1], p[2] - oz]); strip(b, l, 7, 1, ROAD); for (let j = 2; j < l.length; j += 2) strip(b, l.slice(j - 1, j + 1), .5, 1.4, LINE) })
      for (let q = 0; q < 8 && n < CARS; q++) { const way = q % 2 ? 1 : -1, u = ((q / 8 + t * (.9 + q % 3 * .1) / w.length + e * .3) % 1) * (w.length - 1), s = way > 0 ? u : w.length - 1 - u, j = min(floor(s), w.length - 2), f = s - j, [a, b] = [w[j], w[j + 1]], dx = b[0] - a[0], dz = b[2] - a[2], L = hypot(dx, dz); M.compose(P.set(a[0] + dx * f - dz / L * 3.4 * way, MOON + a[1] + (b[1] - a[1]) * f + .8, a[2] + dz * f + dx / L * 3.4 * way), Q.setFromAxisAngle(Y, Math.atan2(-dx * way, -dz * way)), ONE); car.setMatrixAt(n++, M) } }
  })
  for (const [id, g] of shown) if (!want.has(id)) { drop(g); shown.delete(id) }
  car.count = n; car.visible = n > 0; car.instanceMatrix.needsUpdate = true
}
