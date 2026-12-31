// Air races: every course can be flown from end to end, the clock, the splits, the ghost and the saved best run. Saves pictures to ~/shots. node races.mjs [0 to 5: only that course]
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const c = await b.newContext({ viewport: { width: 1280, height: 720 } }), p = await c.newPage(); p.setDefaultTimeout(110000)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const g = (f, a) => p.evaluate(f, a), shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/race-${n}.png` }) }
await g(() => {
  game.auto = false; window.run = n => { for (let i = 0; i < n; i++) game.step() }
  // A pilot on rails: carried along a smooth line through the rings, so only the course itself is tested
  window.line = i => { const P = game.track(i).at.map(([x, z, y]) => [x, y, z]), s = game.grid(i).p, q = k => [[s.x, s.y, s.z], ...P][Math.max(0, Math.min(P.length, k))]; return u => { const k = Math.floor(u), t = u - k, [a, b, c, d] = [-1, 0, 1, 2].map(j => q(k + j)); return [0, 1, 2].map(n => b[n] + .5 * t * (c[n] - a[n] + t * (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n] + t * (3 * (b[n] - c[n]) + d[n] - a[n])))) } }
  window.fly = (i, v, until = 1e9) => { // to the end, or to a ring
    const at = line(i), n = game.track(i).at.length, f = game.f; let u = window.u ?? 0
    while (u < n - .001 && !game.dead && u < until) { const a = at(u), b = at(u + .01), l = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); f.vel.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]).multiplyScalar(v / l); f.pos.set(...a); f.q.setFromRotationMatrix(new game.scene.matrix.constructor().lookAt(new f.pos.constructor(), f.vel, new f.pos.constructor(0, 1, 0))); f.landed = f.wheels = false; f.gear = 0; f.throttle = .7; u += v / 60 / (l * 100); run(1) }
    if (u >= n - .001) run(4); window.u = u; return [u, !!game.dead, f.pos.toArray().map(Math.round)]
  }
})
await p.click('#t-race'); await p.screenshot({ path: `${process.env.HOME}/shots/race-menu.png` }); await p.click('#t-jet'); ok('tanks are not offered', await p.locator('#t-pick label:visible').count() === 12); await p.click('#t-play')
ok('the jet starts in the air before the first ring', await g(() => game.race.home === 0 && !game.race.active && !game.f.landed && game.f.pos.distanceTo(game.grid(0).p) < 5))
const spots = { 0: [3, 12, 19.4], 1: [4.5, 7.5, 12], 2: [4, 10, 25], 3: [1.5, 13.5, 14.6], 4: [2.5, 8.6, 12], 5: [2, 8, 18] }
const only = process.argv[2]
for (const i of only ? [+only] : [0, 1, 2, 3, 4, 5]) {
  await g(i => { window.u = 0; game.play(0, false, i); run(1) }, i); let end
  for (const s of spots[i]) { end = await g(([i, s]) => fly(i, 170, s), [i, s]); await shot(i + '-' + s) }
  end = await g(i => fly(i, 170), i); const r = await g(() => ({ last: game.race.last, active: game.race.active, i: game.race.i }))
  ok(`course ${i}: nothing in the way and every ring counts`, !end[1] && r.last?.won && !r.active, [end, r])
}
if (only) { console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0) }
const saved = await g(() => { const b = game.bestRace(2), s = localStorage.getItem('pixel-jet-race-2'); return [b.splits.length, b.at.length / 7 / b.t, s.length, game.courses[2].at.length] }); ok('the best run is kept, ten points a second', saved[0] === saved[3] - 1 && Math.abs(saved[1] - 10) < .2 && saved[2] < 60000, saved)
await g(() => { window.u = 0; game.play(0, false, 2); run(1); fly(2, 150, 1.4) }); await shot('ghost')
const slow = await g(() => { window.u = 0; game.play(0, false, 2); run(1); fly(2, 150, 6.2); return [game.race.gap?.d, game.race.active] }); ok('slower than the best run shows as behind', slow[0] > 1 && slow[1], slow)
const kept = await g(() => { const was = game.bestRace(2).t; fly(2, 150); return [game.race.last.won, game.bestRace(2).t === was] }); ok('a slower run changes nothing', !kept[0] && kept[1], kept)
const crash = await g(() => { window.u = 0; game.play(0, false, 1); run(1); fly(1, 170, 3.5); game.crash(); run(3); const off = !game.race.active; while (game.dead) run(1); return [off, game.f.pos.distanceTo(game.grid(1).p)] }); ok('a crash ends the race and goes back to the start', crash[0] && crash[1] < 30, crash)
const miss = await g(() => { window.u = 0; run(1); fly(1, 170, 2.5); const c = game.race.i, f = game.f; window.u = 4.2; const a = line(1)(4.2); f.pos.set(...a); run(1); return [c, game.race.active] }); ok('jumping over rings does not count', miss[0] === 2 && !miss[1], miss)
const free = await g(() => { window.u = 0; game.showTitle(); game.play(0); const s = game.grid(1); game.f.reset(s.p, s.heading); game.updateWorld(s.p, 0, 999); run(2); fly(1, 170, 1.5); return [game.race.home, game.race.active] }); ok('the first ring starts a race from free flight', free[0] === -1 && free[1], free)
ok('no ghost, rings or watch in the menu', await g(() => { game.showTitle(); return !game.race.active && game.race.home === -1 }))
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
