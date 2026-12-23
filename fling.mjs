// Cars thrown by a rocket: how high and far, that they come down and blow up, that they still count, and what it costs. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text().slice(0, 300)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const g = (f, a) => p.evaluate(f, a)
await g(() => {
  game.weather.hold = 0; game.setClock(60); game.play(0); game.auto = false; window.run = n => { for (let i = 0; i < n; i++) game.step() }
  window.put = (x, y, z) => { game.f.reset(game.f.pos.clone().set(x, y, z), 0); game.updateWorld(game.f.pos, 0, 999) }
  window.V = (x, y, z) => game.f.pos.clone().set(x, y, z)
  window.street = () => { put(100, 300, -1300); run(2); for (let i = 0; i < 400; i++) { const x = 100 + (i % 20 - 10) * 60, z = -1300 + (Math.floor(i / 20) - 10) * 60, c = game.carNear(V(x, game.surface(x, z), z), 40); if (c) return c } }
  window.follow = () => { let high = 0, far = 0, t = 0; const from = new Map(game.flung.map(e => [e, e.p.clone()])), n = from.size, turns = Math.max(...game.flung.map(e => e.w)); while (game.flung.length && t++ < 900) { run(1); for (const e of game.flung) { const o = from.get(e); if (!o) continue; high = Math.max(high, e.p.y - o.y); far = Math.max(far, Math.hypot(e.p.x - o.x, e.p.z - o.z)) } } return { n, high: Math.round(high), far: Math.round(far), s: +(t / 60).toFixed(1), turns: +turns.toFixed(1) } }
})
const hit = await g(() => { const c = street(), was = game.tally().car ?? 0; game.setHeat(0); game.fx.explode(V(c.x, c.y + 1, c.z), 54); const now = [game.flung.length, (game.tally().car ?? 0) - was, game.heat.stars]; return { now, ...follow() } })
ok('a rocket on a street throws the cars, and each still counts', hit.now[0] > 0 && hit.now[1] === hit.now[0] && hit.now[2] > 0, hit)
ok('a little goofy, not comically far', hit.high > 8 && hit.high < 26 && hit.far < 70 && hit.s < 6, hit)
const near = await g(() => { const r = []; for (const d of [2, 38]) { const c = street(); game.resetLife(); run(1); const q = game.carNear(V(c.x, c.y, c.z), 40); game.fx.explode(V(q.x + d, q.y + 1, q.z), 54); const e = game.flung.find(e => Math.hypot(e.p.x - q.x, e.p.z - q.z) < 1); r.push(e?.v.y ?? 0); follow() } return r }); ok('closer goes higher', near[0] > near[1] * 1.1 && near[1] > 5, near)
ok('guns still blow them up on the spot', await g(() => { game.resetLife(); const c = street(); game.fx.explode(V(c.x, c.y + 1, c.z), 9, false); return game.flung.length === 0 }))
ok('a friend’s rocket throws them too, without counting for you', await g(() => { game.resetLife(); const c = street(), was = game.tally().car, h = game.heat.points; game.fx.explode(V(c.x, c.y + 1, c.z), 54, true, 'net'); const n = game.flung.length; follow(); return n > 0 && game.tally().car === was && game.heat.points <= h }))
const road = await g(() => { put(1800, 500, 900); run(5); for (const o of game.life.roads.shown.values()) for (const l of o.lanes) for (let i = 0; i < l.count; i++) { const c = game.life.roads.carAt(l, i); if (game.life.roads.free(o, c) > .9) { const at = [c.x, c.y, c.z]; put(at[0], at[1] + 250, at[2] + 200); run(1); const q = game.life.roads.near(V(...at), 30); if (!q) continue; game.setHeat(0); game.fx.explode(V(q.x, q.y + 1, q.z), 54); return { n: game.flung.length, stars: game.heat.stars, ...follow() } } } })
ok('the same on a highway, with a star', road?.n > 0 && road.stars > 0, road)
const cost = await g(() => { put(100, 300, -1300); run(30); const time = () => { const t = performance.now(); for (let i = 0; i < 60; i++) game.step(); return (performance.now() - t) / 60 }; for (let k = 0; k < 6; k++) { const c = street(); game.fx.explode(V(c.x, c.y + 1, c.z), 60) } return [game.flung.length, game.flung.length <= 24, +time().toFixed(2)] }); ok('never more than 24 in the air', cost[1], cost)
await g(() => { game.fx.chunksPool.v.forEach(e => { e.life = 0 }); game.resetWorld(); game.resetLife(); game.setHeat(0); for (let i = 0; i < 8; i++) { put(1800, 500, 900); run(30) } let best = null, most = 0 // the busiest stretch of highway near by, seen from as far as a player fires
  for (const o of game.life.roads.shown.values()) for (const l of o.lanes) for (let i = 0; i < l.count; i++) { const c = { ...game.life.roads.carAt(l, i) }; let n = 0; for (const m of o.lanes) for (let k = 0; k < m.count; k++) { const d = game.life.roads.carAt(m, k); n += Math.hypot(d.x - c.x, d.z - c.z) < 38 } if (n > most && Math.hypot(c.x - 1800, c.z - 900) < 2500) { most = n; best = c } }
  window.spot = best; game.fx.explode(V(best.x, best.y + 1, best.z), 54); window.look = d => { const o = game.camera; o.position.set(best.x + d * .5, best.y + d * .4, best.z + d * .8); o.clearViewOffset(); o.fov = 55; o.lookAt(best.x, best.y + 8, best.z); o.updateProjectionMatrix(); o.updateMatrixWorld(); game.draw() } })
for (const n of [1, 2, 3, 4, 5, 6]) { await g(() => { run(22); look(130) }); await p.screenshot({ path: `${process.env.HOME}/shots/fling-${n}.png` }) }
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
