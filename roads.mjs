// Checks the highways: every town joined, no road over another or over an airstrip, gentle climbs, and the cars and bridges. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { town, links, roadsNear, pathOf, hamlet, GRADE, BRIDGE, GROUND } from './src/roads.js'
import { baseDist } from './src/height.js'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
{ // the land itself, about 30 km across
  const T = [], up = new Map(), root = i => up.get(i) === i ? i : (up.set(i, root(up.get(i))), up.get(i)), all = new Set()
  for (let a = -48; a < 48; a++) for (let b = -48; b < 48; b++) { const t = town(a, b); if (t) up.set(t.id, t.id) }
  for (let a = -40; a < 40; a++) for (let b = -40; b < 40; b++) { const t = town(a, b); if (!t) continue; if (Math.abs(a) < 31 && Math.abs(b) < 31) T.push(t.id); for (const l of links(a, b)) { all.add(l); if (up.has(l.a.id) && up.has(l.b.id)) up.set(root(l.a.id), root(l.b.id)) } }
  ok('every town can be reached from every other', new Set(T.map(root)).size === 1, [T.length, all.size])
  const near = new Set(); for (let a = -14; a < 10; a++) for (let b = -18; b < 14; b++) for (const l of roadsNear(a, b)) near.add(l)
  const R = [...near], paths = R.map(pathOf); let strip = 0, steep = 0, bend = 1e9
  for (const p of paths) for (let i = 1; i < p.n; i++) { if (baseDist(p.x[i], p.z[i]) < 40) strip++; steep = Math.max(steep, Math.abs(p.y[i] - p.y[i - 1]) / 11.8); const a = Math.acos(Math.min(1, p.dx[i] * p.dx[i - 1] + p.dz[i] * p.dz[i - 1])); if (a > .001) bend = Math.min(bend, 12 / a) }
  ok('none on an airstrip', strip === 0, strip); ok('gentle climbs and sweeping bends', steep < GRADE * 1.06 && bend > 180, [steep, bend])
  let close = 1e9; for (let i = 0; i < R.length; i++) for (let j = 0; j < i; j++) { const A = paths[i], B = paths[j], both = [R[i].a, R[i].b].filter(t => t === R[j].a || t === R[j].b); if (Math.hypot(A.x[0] - B.x[0], A.z[0] - B.z[0]) > 6000) continue
    for (let u = 0; u < A.n; u++) if (!both.some(t => Math.hypot(A.x[u] - t.x, A.z[u] - t.z) < 150)) for (let v = 0; v < B.n; v += 2) close = Math.min(close, Math.hypot(A.x[u] - B.x[v], A.z[u] - B.z[v])) }
  ok('roads never cross', close > 60, close)
  let least = 99, on = 0; for (let a = -14; a < 10; a++) for (let b = -18; b < 14; b++) { const h = hamlet(a, b); if (!h) continue; least = Math.min(least, h.houses.length); for (const l of links(a, b)) { const p = pathOf(l); for (const o of h.houses) for (let i = 0; i < p.n; i++) if (Math.hypot(o.x + 7 - p.x[i], o.z + 7 - p.z[i]) < 18) on++ } }
  ok('towns keep their houses, none on a road', least >= 5 && on === 0, [least, on])
}
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text().slice(0, 600)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; window.run = n => { for (let i = 0; i < n; i++) game.step() } })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => { await p.screenshot({ path: `${process.env.HOME}/shots/r-${n}.png` }) }
await g(() => { game.play(0); game.auto = false
  window.go = (x, y, z, h = 0) => { while (game.dead) run(1); game.f.reset(game.f.pos.clone().set(x, y, z), h); game.updateWorld(game.f.pos, 0, 999); run(2) }
  window.look = (x, y, z, X, Y, Z, fov = 50) => { const P = game.photo; P.on = true; P.pos.set(x, y, z); const d = [X - x, Y - y, Z - z], l = Math.hypot(...d); P.yaw = Math.atan2(-d[0], -d[2]); P.pitch = Math.asin(d[1] / l); P.fov = fov; game.draw(); P.on = false }
  window.R = () => [...game.life.roads.shown.values()]
  window.pick = kind => { for (const r of R()) { const q = r.l.path; for (let i = 24; i < q.n - 24; i++) if (Array.from({ length: 13 }, (_, k) => q.kind[i + k - 6]).every(k => k === kind)) return { r, q, i, x: q.x[i], y: q.y[i], z: q.z[i], dx: q.dx[i], dz: q.dz[i] } } } })
// From the air, along the road and at a roundabout
await g(() => { go(-150, 160, 300); window.H = pick(0); const { x, y, z, dx, dz } = H; look(x - dx * 160 - dz * 90, y + 90, z - dz * 160 + dx * 90, x + dx * 80, y, z + dz * 80) }); await shot('air')
await g(() => { const { x, y, z, dx, dz } = H; look(x - dx * 70 - dz * 12, y + 11, z - dz * 70 + dx * 12, x + dx * 60, y, z + dz * 60) }); await shot('road')
await g(() => { const t = R().map(r => r.l).flatMap(l => [l.a, l.b]).filter(t => !t.city).sort((a, b) => Math.hypot(a.x, a.z) - Math.hypot(b.x, b.z))[0]; go(t.x + 200, 200, t.z + 200); window.T = t; look(t.x + 110, t.y + 85, t.z + 130, t.x, t.y, t.z) }); await shot('town')
await g(() => { go(126, 160, -1900); look(190, 75, -2010, 126, 14, -2230) }); await shot('gate')
const sunk = await g(() => { let worst = 0, n = 0, at; for (const r of R()) { const q = r.l.path; for (let i = 1; i < q.n - 1; i++) if (q.kind[i] === 0) for (const s of [-10, 0, 10]) { const x = q.x[i] - q.dz[i] * s * q.w[i], z = q.z[i] + q.dx[i] * s * q.w[i], c = game.chunks.get(Math.floor(x / 480) + ',' + Math.floor(z / 480)); if (!c) continue; const d = game.surface(x, z) - q.y[i]; n++; if (d > worst) { worst = d; at = [x | 0, z | 0, i, q.n] } } } return [worst, n, at] }); ok('the ground never covers the road', sunk[0] < .12 && sunk[1] > 500, sunk)
const same = await g(() => { const o = []; for (const k of [20, 60]) { run(k); game.stepLife(7000, game.f.pos); o.push(JSON.stringify(R().slice(0, 3).flatMap(r => r.lanes.map(l => { const c = game.life.roads.carAt(l, 0); return [c.x, c.z] })))) } return o[0] === o[1] }); ok('the same time puts every car in the same place', same)
const smooth = await g(() => { let far = 0, turn = 0; for (const r of R()) for (const l of r.lanes) for (let i = 0; i < l.count; i += 3) { let was; for (let t = 0; t < 40; t += .05) { game.life.t = 7000 + t; const c = game.life.roads.carAt(l, i); if (was && c.s > 0 && was[2] > 0) { far = Math.max(far, Math.hypot(c.x - was[0], c.z - was[1])); const d = c.a - was[3]; turn = Math.max(turn, Math.abs(Math.atan2(Math.sin(d), Math.cos(d)))) } was = [c.x, c.z, c.s, c.a] } } return [far, turn] }); ok('cars never jump or spin', smooth[0] < 2.2 && smooth[1] < .3, smooth)
// A blast takes the cars and the road
const hit = await g(() => { go(H.x, 160, H.z + 200); run(2); const l = R().find(r => r.l.k === H.r.l.k), n = game.life.dead.size, c0 = l.gaps.length; let c; for (const L of l.lanes) for (let i = 0; i < L.count; i++) { const k = game.life.roads.carAt(L, i); if (Math.hypot(k.x - H.x, k.z - H.z) < 900 && k.s > .9) c = { x: k.x, y: k.y, z: k.z } } const near = !!game.carNear(c, 5); game.fx.explode(game.f.pos.clone().set(c.x, c.y + 1, c.z), 30); return [near, game.life.dead.size - n, l.gaps.length - c0] }); ok('a bomb takes the car and leaves a hole in the road', hit[0] && hit[1] > 0 && hit[2] > 0, hit)
await g(() => { run(80); const { x, y, z, dx, dz } = H; const l = R().find(r => r.l.k === H.r.l.k), [a, b] = l.gaps[0]; look(a - dx * 70 - dz * 30, y + 45, b - dz * 70 + dx * 30, a, y, b) }); await shot('hole')
// Bridges: over the water, under it, on it, and gone
const br = await g(() => { go(1500, 300, 1500); let q = pick(1); window.B = q; const { x, y, z, dx, dz } = q; go(x, y + 120, z + 150); window.B = q = pick(1); return [q.x, q.y, q.z, q.q.g[q.i]] }); ok('there is a bridge', !!br, br)
await g(() => { let best, m = 0; for (const [x, z] of [[1500, 5500], [600, 2200], [2600, 2900]]) { go(x, 300, z); for (const r of R()) { const q = r.l.path; for (let i = 20; i < q.n - 20; i++) if (q.kind[i] === 1) { let k = 0; while (q.g[i + k] < 0 && q.g[i - k] < 0 && k < 40) k++; if (k > m) { m = k; best = { q, i } } } } } const { q, i } = best, x = q.x[i], y = q.y[i], z = q.z[i]; go(x, 200, z); look(x - q.dx[i] * 170 - q.dz[i] * 130, y + 28, z - q.dz[i] * 170 + q.dx[i] * 130, x, y, z) }); await shot('sea')
await g(() => { go(B.x, B.y + 120, B.z + 150) })
await g(() => { const { x, y, z, dx, dz } = B; look(x - dx * 130 - dz * 120, y + 30, z - dz * 130 + dx * 120, x, y - 6, z) }); await shot('bridge')
const solid = await g(() => { const { x, y, z, q, i } = B, at = game.lifeAt, m = i - i % 4 + 2; return [!!at(x, y - 1, z), !at(x, y + 6, z), !at(q.x[m], q.y[m] - 7, q.z[m]), !at(q.x[m] - q.dz[m] * 20, q.y[m] - 1, q.z[m] + q.dx[m] * 20)] }); ok('solid deck, open above, below and beside', solid.every(Boolean), solid)
const drive = await g(() => { game.setRide(2); const { q, i } = B; let s = i; while (q.kind[s] === 1) s--; s -= 6; const f = game.f; const p = f.pos.clone().set(q.x[s] - q.dz[s] * 5, q.y[s], q.z[s] + q.dx[s] * 5); f.reset(p, Math.atan2(q.dx[s], -q.dz[s])); game.updateWorld(f.pos, 0, 999); let low = 99, k = s, wet = 99; game.keys.add('KeyW')
  for (let n = 0; n < 3000 && k < i + 5; n++) { f.yaw = Math.atan2(q.x[k + 2] - q.dz[k + 2] * 5 - f.pos.x, -(q.z[k + 2] + q.dx[k + 2] * 5 - f.pos.z)); game.step(); while (k < q.n - 3 && Math.hypot(q.x[k + 1] - f.pos.x, q.z[k + 1] - f.pos.z) < Math.hypot(q.x[k] - f.pos.x, q.z[k] - f.pos.z)) k++; low = Math.min(low, f.pos.y - q.y[k]) } game.keys.clear(); game.draw(); return [k >= i + 5, low, !!game.dead] }); ok('a tank drives across', drive[0] && drive[1] > -1.6 && !drive[2], drive); await shot('tank')
const gone = await g(() => { game.setRide(0); const { x, y, z, q, i } = B; go(x + 100, y + 150, z + 250); const at = game.f.pos.clone().set(x, y + 1, z); game.fx.explode(at, 40); const open = !game.lifeAt(x, y - 1, z); run(20); go(x + 100, y + 5000, z + 9000); go(x + 100, y + 150, z + 250); return [open, !game.lifeAt(x, y - 1, z)] }); ok('a bomb brings a bay down, and it stays down', gone[0] && gone[1], gone)
await g(() => { const { x, y, z, dx, dz } = B; look(x - dx * 100 - dz * 110, y + 35, z - dz * 100 + dx * 110, x, y - 6, z) }); await shot('broken')
await g(() => { let r; for (const [x, z] of [[-200, 2200], [0, -7000], [1500, 5500]]) { go(x, 400, z); for (const o of R()) if (o.doors.length) r = o; if (r) break } const [i, s] = r.doors[0], q = r.l.path; go(q.x[i], q.y[i] + 150, q.z[i]); look(q.x[i] - q.dx[i] * s * 60 + 14, q.y[i] + 22, q.z[i] - q.dz[i] * s * 60, q.x[i] + q.dx[i] * s * 40, q.y[i] + 4, q.z[i] + q.dz[i] * s * 40) }); await shot('tunnel')
await g(() => { game.setClock(330); go(T.x + 200, 200, T.z + 200); game.setClock(330); look(T.x + 190, T.y + 110, T.z + 230, T.x - 60, T.y, T.z - 60) }); await shot('night')
const clean = await g(() => { game.endless?.(true); return R().reduce((s, r) => s + r.gaps.length, 0) }); ok('a fresh world has whole roads', clean === 0, clean)
console.log('failures', fail); await b.close()
