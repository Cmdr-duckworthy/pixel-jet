// The Ag Cat and the P-51D: parked, flown, landed, and what they carry. Saves pictures to ~/shots
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(), g = (f, a) => p.evaluate(f, a); p.setDefaultTimeout(120000)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text().slice(0, 300)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/p-${n}.png` }) }
await p.click('#t-make'); await p.click('#t-start'); for (const i of [7, 8]) { await p.locator(`[name=pick][value="${i}"]`).check({ force: true }); await shot('park' + i) }
await g(() => { game.play(7); game.auto = false; game.quest.hold = true; game.weather.hold = 0
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }; window.key = c => dispatchEvent(new KeyboardEvent('keydown', { code: c }))
  window.air = (ride, y = 90) => { game.setRide(ride); game.f.reset(game.f.pos.clone().set(1800, 0, 900), -.3); game.updateWorld(game.f.pos, 0, 999); game.f.pos.y = game.floor() + y; game.fx.rearm(); run(30) }
  window.view = (a, e, z = -.8) => { game.orbit.x = a; game.orbit.y = e; game.orbit.zoom = z; game.orbit.idle = 0; run(40); game.orbit.x = a; game.orbit.y = e; game.orbit.idle = 0; run(1) } })
{ const s = await g(() => { air(7, 60); const n = game.edits.size; game.fx.swapTo(2); run(40); key('KeyF'); run(200); return [game.heat.stars, game.edits.size - n] }); ok('spraying is no crime', !s[0] && !s[1], s) }
for (const i of [7, 8]) {
  let s = await g(i => { game.setRide(i); const ground = game.f.landed; run(420, 'KeyE', 'KeyS'); const up = game.f.pos.y - game.floor(); return [ground, up, game.dead] }, i); ok('takes off from the airstrip', s[0] && s[1] > 15 && !s[2], s)
  s = await g(i => { air(i, 40); run(300); return [game.dead, game.f.speed, game.f.pos.y - game.floor()] }, i); ok('cruises low', !s[0] && s[1] < 170, s); await shot('fly' + i)
  await g(() => view(2.4, 0)); await shot('front' + i); await g(() => view(.8, .5)); await shot('side' + i); await g(() => { game.orbit.x = game.orbit.y = game.orbit.zoom = 0 })
  await g(() => { game.cockpit = true; run(60) }); await shot('seat' + i); await g(() => { game.cockpit = false; run(40) })
  s = await g(() => { const r = []; for (const k of [1, 2]) { game.fx.swapTo(k); run(40); const n = game.fx.missileCount(); key('KeyF'); run(50); r.push(n - game.fx.missileCount()) } return r }); ok('both special weapons fire', s[0] === 1 && s[1] === 1, s); await shot('special' + i)
}
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
