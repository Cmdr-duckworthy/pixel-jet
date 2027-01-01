// Radio chatter, fireworks and fairs. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
async function open(opt) {
  const p = await (await b.newContext(opt)).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text().slice(0, 600)))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  await p.evaluate(() => { game.play(0); game.auto = false; game.weather.hold = 0; game.weather.odds = 0; window.R = game.radio; window.F = game.fairs; game.quest.hold = true
    window.run = n => { for (let i = 0; i < n; i++) game.step() }
    window.go = (x, y, z, h = 0) => { while (game.dead) run(1); game.f.reset(game.f.pos.clone().set(x, y, z), h); game.f.throttle = .6; game.updateWorld(game.f.pos, 0, 999); run(1) }
    window.hold = (x, y, z, n) => { for (let i = 0; i < n; i++) { game.f.pos.set(x, y, z); game.f.vel.set(0, 0, -100); game.step() } }
    window.kind = () => Object.keys(R.LINES).find(k => R.LINES[k].includes(R.text)) ?? ''
    window.quiet = () => { go(100, 900, 900); for (let i = 0; i < 65; i++) { if (i % 5 === 0) go(100, 900, 900); game.quest.stage = null; run(60) } R.text = '' } // long enough for the next remark
    window.look = (x, y, z, X, Y, Z, fov = 45) => { const P = game.photo; P.on = true; P.pos.set(x, y, z); const d = [X - x, Y - y, Z - z], l = Math.hypot(...d); P.yaw = Math.atan2(-d[0], -d[2]); P.pitch = Math.asin(d[1] / l); P.fov = fov; game.draw(); P.on = false } })
  return { g: (f, a) => p.evaluate(f, a), shot: async (n, draw = true) => { if (draw) await p.evaluate(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/ev-${n}.png` }) } }
}
const { g, shot } = await open({ viewport: { width: 1280, height: 720 } })
ok('a quiet flight hears nothing', await g(() => { quiet(); return R.text === '' && R.rise < .01 }))
const bridge = await g(() => { // every highway bridge near by: the first one with room under it
  for (const [x, z] of [[-1500, 1500], [-3000, -3500], [-4500, 2500], [1000, 3000], [-6000, 3000]]) { go(x, 700, z); for (let i = 0; i < 60; i++) game.life.roads.load(game.f.pos, 2)
    for (const r of game.life.roads.shown.values()) { const p = r.l.path; for (let i = 0; i < p.n; i++) if (p.kind[i] === 1) { const y = p.y[i], s = game.surface(p.x[i], p.z[i]); if (y - s > 24) { hold(p.x[i], (y + s) / 2, p.z[i], 3); return [kind(), R.who, Math.round(y - s)] } } } } return null }); ok('flying under a bridge gets a telling off', bridge?.[0] === 'bridge' && /TOWER/.test(bridge[1]), bridge); await g(() => run(150)); await shot('bridge')
const rail = await g(() => { quiet(); for (const [x, y, z] of game.stops.length ? Array.from({ length: 900 }, (_, i) => game.railAt(i)) : []) if (y - game.surface(x, z) > 20) { go(x, y - 10, z); hold(x, y - 10, z, 3); return kind() } }); ok('and so does the railway', rail === 'rail', rail)
const city = await g(() => { quiet(); go(126.5, 50, -2600); hold(126.5, 50, -2600, 120); return [kind(), R.who] }); ok('below the rooftops', city[0] === 'city' && city[1] === 'HARBOUR TOWER', city)
const cops = await g(() => { quiet(); game.setHeat(1); run(2); const a = kind(); R.left = 0; for (let i = 0; i < 22; i++) { game.setHeat(1); go(100, 900, 900); run(60) } game.setHeat(5); run(2); const b = kind(); game.setHeat(0); return [a, b] }); ok('the police talk', cops[0] === 'one' && cops[1] === 'many', cops)
const near = await g(() => { quiet(); let c = null; for (let i = -6; i < 7 && !c; i++) for (let j = -6; j < 7 && !c; j++) c = game.skies.circle(i, j); go(c.x, c.y + 80, c.z); run(3); const q = game.skies.flying.find(q => q.o === c); for (let i = 0; i < 9; i++) hold(q.p.x, q.p.y + 22, q.p.z, 1); return [kind(), R.who] }); ok('a pilot who gets a fright', near[0] === 'plane' && /^PILOT \d\d$/.test(near[1]), near)
ok('never in endless mode', await g(() => { game.endless(); run(5); game.hear('city'); const a = R.left > 0; run(2); const b = R.left > 0; game.showTitle(); game.play(0); return !b }))
ok('every line fits the letters', await g(() => Object.values(R.LINES).flat().every(l => /^[A-Z0-9 .,:?!'-]+$/.test(l) && l.length < 60)))

// Town events
const fair = await g(() => { game.setClock(0); for (const [x, z] of [[-1500, 1500], [-3000, -3500], [-4500, 2500], [1000, 3000], [-6000, 3000], [-5000, -5500], [-9000, 4000]]) { go(x, 600, z); run(70); if (F.at) break } const f = F.at; if (!f) return null; go(f.x, f.y + 160, f.z + 200); hold(f.x, f.y + 160, f.z + 200, 70)
  look(f.x + 62, f.y + 30, f.z + 70, f.x, f.y + 11, f.z, 60); const [m, p, l, y] = F.all; return { posts: p.count, lamps: l.count, balloons: y.count, folk: [...game.folk.groups].filter(([k]) => k[0] === 'f').map(([, v]) => v.list.length), at: f } }); await shot('fair', false); ok('a town has a fair, with lamps, balloons and visitors', fair && fair.posts >= 4 && fair.lamps === fair.posts * 9 && fair.balloons > 20 && fair.folk[0] > 30, fair && { ...fair, at: 0 })
const clear = await g(() => { const f = F.at, bad = f.posts.filter(q => game.solid(q.x, q.y + 4, q.z)); return bad.length }); ok('no post stands in a house', clear === 0, clear)
await g(() => { const f = F.at; game.setClock(330); hold(f.x, f.y + 160, f.z + 200, 5); look(f.x + 62, f.y + 30, f.z + 70, f.x, f.y + 11, f.z, 60) }); await shot('fair-night', false)
await g(() => { const f = F.at; for (let i = 0; i < 50; i++) { hold(f.x, f.y + 300, f.z + 300, 60); R.text = '' } hold(f.x, f.y + 30, f.z, 40) }); ok('the fair has something to say', await g(() => kind()) === 'fair', await g(() => [R.who, R.text]))
const show = await g(() => { let seen = 0, n = 0, burst = null; const nights = []; for (let d = 0; d < 12; d++) { game.setClock(320); game.stepFairs(5e4 + d * 720 + 320, game.f.pos.clone().set(100, 300, -1500)); if (F.show) { seen++; nights.push(d) } } return [seen, nights] }); ok('fireworks on some nights only', show[0] > 1 && show[0] < 11, show)
const same = await g(d => { const at = 5e4 + d * 720 + 320.4, p = game.f.pos.clone().set(100, 300, -1500), snap = () => F.shells.map(s => s.toArray().map(v => +v.toFixed(3))).join(); game.setClock(320); game.stepFairs(at, p); const a = snap(); game.stepFairs(1, p); game.stepFairs(at, p); return a === snap() }, show[1][0]); ok('everyone in a room sees the same ones', same)
await g(d => { go(100, 230, -1700); for (let i = 0; i < 4; i++) run(1); game.setClock(322); for (let i = 0; i < 30; i++) game.stepFairs(5e4 + d * 720 + 322 + i / 60, game.f.pos); look(60, 110, -1750, 100, 270, -2900, 62) }, show[1][0]); await shot('works', false)
ok('none in the daytime or a storm', await g(d => { const p = game.f.pos.clone().set(100, 300, -1500); game.setClock(600); game.stepFairs(5e4 + d * 720 + 600, p); const a = !F.show; game.setClock(320); game.clock.storm = 1; game.stepFairs(5e4 + d * 720 + 320, p); const b = !F.show; game.clock.storm = 0; return a && b }, show[1][0]))
for (const [n, w, h] of [['phone', 874, 402], ['small', 667, 375], ['upright', 402, 874]]) {
  const d = await open({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await d.g(() => { go(100, 420, -1300); game.hear('city', 'HARBOUR TOWER'); run(150) }); await d.shot(n); await d.g(() => { game.cockpit = true; go(100, 420, -1300); run(70); R.left = 3 }); await d.shot(n + '-seat')
}
await g(() => { game.setClock(0); quiet(); go(100, 420, -1300); game.cockpit = true; run(60); game.hear('airliner', 'FLIGHT 204'); run(120) }); await shot('seat')
console.log('failures', fail); await b.close()
