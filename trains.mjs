// Checks the railway: clear of land, roads, houses and airstrips, trains that call at every city, and the viaduct. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { height, baseDist, cityDist, cityAt, CITIES } from './src/height.js'
import { links, roadsNear, pathOf, hamlet, town } from './src/roads.js'
import { POSTS, WAGONS, TRAINS, STOPS, post, at, slope, wagon, railNear } from './src/rail.js'
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
{
  let low = 99, steep = 0, bend = 1e9, strip = 1e9, town2 = 1e9, road = 99, house = 99; const R = new Set(), H = []
  for (const [i, p] of post.entries()) {
    low = Math.min(low, p[1] - Math.max(0, height(p[0], p[2]))); steep = Math.max(steep, Math.abs(slope(i)[2])); strip = Math.min(strip, baseDist(p[0], p[2])); town2 = Math.min(town2, cityDist(p[0], p[2]))
    const a = slope(i - 1), b = slope(i + 1), t = Math.acos(Math.min(1, a[0] * b[0] + a[1] * b[1])); if (t > .001) bend = Math.min(bend, 48 / t)
    for (const l of roadsNear(Math.floor(p[0] / 480), Math.floor(p[2] / 480))) R.add(l); H.push(...hamlet(Math.floor(p[0] / 480), Math.floor(p[2] / 480))?.houses ?? [])
  }
  for (const l of R) { const p = pathOf(l); for (let i = 0; i < p.n; i++) { const r = railNear(p.x[i], p.z[i]); if (r && r.d < 20) road = Math.min(road, r.y - p.y[i]) } }
  for (const h of H) house = Math.min(house, railNear(h.x + 7, h.z + 7)?.d ?? 99)
  ok('the viaduct stands clear of the land', low > 8, low); ok('gentle climbs and bends', steep < .06 && bend > 180, [steep, bend]); ok('no airstrip, city block or house in the way', strip > 140 && town2 > 680 && house > 22, [strip, town2, house]); ok('trucks fit under it', road > 14, road)
  const roads = CITIES.map(c => links(Math.floor(c.x / 480), Math.floor(c.z / 480)).length); ok('highways reach every city', roads.every(Boolean), roads)
  const calls = new Set(), o = {}, q = {}; let jump = 0, gap = 1e9, pull = 0
  for (let t = 0; t < 800; t += .25) for (let n = 0; n < 2; n++) { wagon(t, n, 0, o); const x = o.x, z = o.z, a = o.a; wagon(t + .25, n, 0, o); const d = Math.hypot(o.x - x, o.z - z); jump = Math.max(jump, d); if (d < .001) { const c = cityAt(x, z); if (cityDist(x, z) < 950) calls.add(n + ':' + CITIES.indexOf(c)) } else pull = Math.max(pull, Math.abs(Math.atan2(Math.sin(o.a - a), Math.cos(o.a - a)))) }
  ok('both ways call at every city', calls.size === CITIES.length * 2, [...calls]); ok('trains never jump', jump < 17 && pull < .12, [jump, pull])
  for (let t = 0; t < 800; t += 2) for (let n = 0; n < TRAINS; n++) for (let m = n + 2; m < TRAINS; m += 2) { wagon(t, n, 0, o); wagon(t, m, 0, q); gap = Math.min(gap, Math.hypot(o.x - q.x, o.z - q.z)) }
  ok('trains on one track keep apart', gap > 400, gap)
}
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = n => p.locator('#gl').screenshot({ path: `${process.env.HOME}/shots/t-${n}.png` })
await g(() => { game.play(0); game.auto = false; window.run = n => { for (let i = 0; i < n; i++) game.step() }
  window.go = (x, y, z) => { while (game.dead) run(1); game.f.reset(game.f.pos.clone().set(x, y, z), 0); game.updateWorld(game.f.pos, 0, 999); for (let i = 0; i < 16; i++) game.stepLife(game.life.t, game.f.pos) }
  window.look = (x, y, z, X, Y, Z) => { const P = game.photo; P.on = true; P.pos.set(x, y, z); const d = [X - x, Y - y, Z - z], l = Math.hypot(...d); P.yaw = Math.atan2(-d[0], -d[2]); P.pitch = Math.asin(d[1] / l); P.fov = 50; game.draw(); P.on = false } })
for (const [i, s] of STOPS.entries()) { const [x, y, z] = at(s), c = CITIES[i], u = [(x - c.x) / 800, (z - c.z) / 800]
  await g(([x, y, z, u, c, i]) => { go(x + u[0] * 300, y + 200, z + u[1] * 300); if (i === 3) { game.setClock(330); run(2); game.draw() } let t = 0; for (; t < 800; t++) { const w = game.wagon(t, 0, 0, {}), v = game.wagon(t + 1, 0, 0, {}); if (Math.hypot(w.x - x, w.z - z) < 90 && w.x === v.x) break } game.stepLife(t, game.f.pos); look(x + u[0] * 190 - u[1] * 150, y + 75, z + u[1] * 190 + u[0] * 150, x - u[0] * 60, y, z - u[1] * 60) }, [x, y, z, u, c, i]); await shot('station' + i)
  if (!i) continue; await g(([x, y, z, u, c]) => look(x + u[0] * 500, y + 260, z + u[1] * 500, c.x, c.h, c.z), [x, y, z, u, c]); await shot('city' + i) }
await g(() => game.setClock(0))
const cross = post.findIndex((q, i) => i > 60 && [...roadsNear(Math.floor(q[0] / 480), Math.floor(q[2] / 480))].some(l => { const r = pathOf(l); for (let k = 0; k < r.n; k++) if (Math.hypot(r.x[k] - q[0], r.z[k] - q[2]) < 9) return true })), tall = post.reduce((m, q, i) => q[1] - height(q[0], q[2]) > post[m][1] - height(post[m][0], post[m][2]) ? i : m, 0)
for (const [n, i] of [['crossing', cross], ['tall', tall]]) { const q = at(i), d = slope(i); await g(([q, d]) => { go(q[0], q[1] + 200, q[2] + 200); let t = 0; for (; t < 800; t += .5) { const w = game.wagon(t, 0, 2, {}); if (Math.hypot(w.x - q[0], w.z - q[2]) < 25) break } game.stepLife(t, game.f.pos); look(q[0] - d[0] * 130 - d[1] * 130, q[1] + 40, q[2] - d[1] * 130 + d[0] * 130, q[0], q[1] - 12, q[2]) }, [q, d]); await shot(n) }
const hit = await g(([q]) => { const y = q[1], at = game.lifeAt; const track = at(q[0], y - 1, q[2])?.kind, under = at(q[0], y - 8, q[2]); game.life.dead.clear(); let w, t = 5000; for (; t < 5800; t += .5) { w = game.wagon(t, 0, 3, {}); if (Math.hypot(w.x - q[0], w.z - q[2]) < 25) break } game.stepLife(t, game.f.pos); w = game.wagon(t, 0, 3, {}); const kind = at(w.x, w.y + 4, w.z)?.kind; game.fx.explode(game.f.pos.clone().set(w.x, w.y + 4, w.z), 54, false); return [track, under, kind, at(w.x, w.y + 4, w.z), [...game.life.dead.keys()]] }, [at(tall)])
ok('solid track, open below, and a train that can be destroyed', hit[0] === 'track' && !hit[1] && hit[2] === 'train' && !hit[3] && hit[4].includes('t0'), hit)
const cars = await g(c => { go(c.x, 160, c.z); game.stepLife(100, game.f.pos); for (let x = -400; x < 600; x += 4) { const k = game.carNear({ x: c.x + x, y: c.h, z: c.z + 26.5 }, 5); if (k) { const n = game.life.dead.size; game.fx.explode(game.f.pos.clone().set(k.x, k.y + 1, k.z), 30, false); return [k.y, game.life.dead.size - n] } } }, CITIES[2]); ok('traffic in the other cities, and it can be hit', cars?.[0] === CITIES[2].h && cars[1] > 0, cars)
console.log('failures', fail); await b.close()
