// Homing missiles after the player: warning first, a hit if ignored, chaff or smoke beats it, reload in between. Screenshots of every warning.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), S = process.env.HOME + '/shots/'
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
async function open(o) { const p = await (await b.newContext(o)).newPage(); p.on('pageerror', e => ok('no page error', false, e.message)); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(500)
  await p.evaluate(() => { window.key = k => { dispatchEvent(new KeyboardEvent('keydown', { code: k })); dispatchEvent(new KeyboardEvent('keyup', { code: k })) }
    window.start = (ride, dist = 700, dx = .3) => { game.play(ride); game.auto = false; if (ride < 2) game.airborne(); else game.f.pos.z += 900; for (const e of game.fx.flying) { e.life = 0; e.o.visible = false } for (let i = 0; i < 20; i++) game.step(); const f = game.f, d = f.pos.clone().set(dx, .15, 1).normalize(); game.fx.foeMissile(f.pos.clone().addScaledVector(d, dist), d.clone().negate(), 'me') }
    window.go = (n, each) => { for (let i = 0; i < n; i++) { game.step(); if (each?.(i)) return i } return -1 } }); return p }
const p = await open({ viewport: { width: 1280, height: 720 } }), g = (f, a) => p.evaluate(f, a)
for (const ride of [0, 1, 2, 3]) {
  const r = await g(ride => { start(ride); const at = go(500, () => game.fx.player.hp < 100); return [at, game.fx.player.hp] }, ride); ok(`ride ${ride}: ignored, it hits`, r[0] > 30 && r[1] < 90, r)
  const c = await g(ride => { start(ride); let near = 1e9; go(500, () => { near = Math.min(near, game.threat.dist); return near < 300 }); key('KeyV'); go(3); const gone = !game.threat.missile, said = game.fx.news.text; go(400); return [gone, said, game.fx.player.hp] }, ride); ok(`ride ${ride}: V beats it`, c[0] && c[1] === 'MISSILE FOOLED' && c[2] === 100, c)
}
ok('it cannot be spammed', await g(() => { start(0); key('KeyV'); go(150); const f = game.f; game.fx.foeMissile(f.pos.clone().add(f.pos.clone().set(100, 20, 500)), f.pos.clone().set(0, 0, -1), 'me'); key('KeyV'); go(3); return !!game.threat.missile && game.fx.chaff.ready < .6 }))
ok('beeps speed up as it closes', await g(() => { const f = game.f; start(0, 1000); let beats = [], was = 0; go(500, i => { if (game.threat.beat > was) beats.push(i); was = game.threat.beat; return game.threat.dist < 60 }); const a = beats[2] - beats[1], z = beats.at(-1) - beats.at(-2); return a > z * 1.8 }))
ok('hard turning can shake one off', await g(() => { let safe = 0; for (const [d, k] of [[700, 'KeyA'], [600, 'KeyD'], [500, 'KeyA'], [800, 'KeyD']]) { start(0, d, .1); go(500, i => { if (game.threat.dist < 260) { game.keys.add(k); game.keys.add('KeyS'); game.f.throttle = 1 } }); game.keys.clear(); if (game.fx.player.hp === 100) safe++ } return safe }) >= 1)
const e = await g(() => { game.play(0); game.airborne(); game.setHeat(3); let lock = 0, shot = 0, warned = 0, n = 0; for (let i = 0; i < 60 * 150; i++) { game.step(); if (!game.heat.stars) game.setHeat(3); game.fx.player.hp = 100; const f = game.f; if (f.pos.y < 160) f.reset(f.pos.clone().setY(260), 0); if (game.threat.lock > 0) { lock++; warned = i } if (game.threat.missile && !shot) { shot = i; n = i - warned } } return [lock, shot, n] }); ok('police lock on, then fire', e[0] > 60 && e[1] > 0 && e[2] < 90, e)
await g(() => { game.setHeat(0); start(0, 500); go(12, () => game.threat.beat > .8); game.draw() }); await p.screenshot({ path: S + 'c-missile.png' })
await g(() => { key('KeyV'); go(8); game.draw() }); await p.screenshot({ path: S + 'c-chaff.png' })
await g(() => { start(0, 500, -2); game.setClock(300); game.cockpit = true; go(50); go(30, () => game.threat.beat > .8); game.draw() }); await p.screenshot({ path: S + 'c-cockpit.png' })
await g(() => { game.cockpit = false; start(2, 500); go(40); key('KeyV'); go(25); game.draw() }); await p.screenshot({ path: S + 'c-smoke.png' })
const q = await open({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
await q.evaluate(() => { start(0, 620); game.setClock(300); go(20, () => game.threat.beat > .8); game.draw() }); ok('phone button turns up with a missile', await q.locator('#b-chaff').isVisible()); await q.screenshot({ path: S + 'c-phone.png' })
await q.locator('#b-chaff').tap(); ok('and works', await q.evaluate(() => { go(3); game.draw(); return !game.threat.missile && game.fx.chaff.ready < .1 })); ok('then goes away', !await q.locator('#b-chaff').isVisible())
await q.evaluate(() => { game.fx.rearm(); }); console.log('failures', fail); await b.close()
