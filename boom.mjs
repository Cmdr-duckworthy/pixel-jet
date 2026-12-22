// The sound barrier, broken windows and the two volume sliders
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text().slice(0, 600)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/b-${n}.png` }) }
await g(() => { game.play(0); game.auto = false; window.run = n => { for (let i = 0; i < n; i++) game.step() }; window.go = (x, y, z, h, v) => { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.updateWorld(game.f.pos, 0, 999); game.f.vel.setLength(v); game.f.throttle = 1 }
  window.broken = () => [...game.chunks.values()].reduce((n, c) => n + c.buildings.filter(b => b.smashed).length, 0) })
const top = await g(() => [0, 1, 4, 5, 6].map(i => { game.setRide(i); go(0, 500, 1000, 0, 180); let n = 0; while (game.f.speed < 222 && n++ < 3000) { game.f.throttle = 1; run(1) } return Math.round(n / 60) })); ok('every jet can break the sound barrier', top.every(n => n < 45), top)
await g(() => { game.setRide(0); go(0, 400, 1000, 0, 216); run(50); while (game.f.speed <= 222) { game.f.vel.multiplyScalar(1.01); run(1) } run(12) }); await shot('cone')
const slow = await g(() => { go(100, 95, -2150, 0, 170); game.f.throttle = .5; run(200); return broken() }); ok('nothing breaks below it', slow === 0, slow)
const fast = await g(() => { go(100, 110, -2150, 0, 240); for (let i = 0; i < 90 && !game.dead; i++) { game.f.vel.setLength(240); run(1) } return [broken(), !!game.dead, [...game.edits.values()].reduce((a, e) => a + e.blocks.size, 0)] }); ok('a low pass shatters windows, not walls', fast[0] > 5 && !fast[1] && fast[2] === 0, fast); await shot('glass'); await g(() => { game.setClock(300); go(100, 60, -2400, 0, 90); run(2); game.setClock(300) }); await shot('glass-night'); await g(() => game.setClock(0)); await g(() => { go(100, 60, -2450, 0, 90); run(2) }); await shot('glass-close')
const high = await g(() => { game.resetWorld(); go(100, 420, -2150, 0, 240); for (let i = 0; i < 90; i++) { game.f.vel.setLength(240); run(1) } return broken() }); ok('a high one does not', high === 0, high)
await g(() => { document.getElementById('b-menu'); game.keys.clear() }); await p.keyboard.press('KeyP'); await p.screenshot({ path: `${process.env.HOME}/shots/b-menu.png` })
await p.close()
const ph = await b.newPage({ viewport: { width: 667, height: 375 }, hasTouch: true, isMobile: true }); await ph.goto(`file://${process.env.HOME}/jet/dist/index.html`); await ph.waitForTimeout(500); await ph.tap('#t-settings'); await ph.screenshot({ path: `${process.env.HOME}/shots/b-menu-phone.png` }); await ph.close()
for (const [n, e, x, act] of [['engine', 0, 10, ''], ['effects', 10, 0, 'game.keys.add("Space")']]) {
  const r = []
  for (const off of [false, true]) { const q = await b.newPage(); await q.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await q.goto(`file://${process.env.HOME}/jet/dist/index.html`)
    await q.evaluate(([e, x]) => { for (const [k, v] of [['engine', e], ['effects', x]]) { const i = document.getElementById('m-' + k); i.value = v * 10; i.oninput() } }, off ? [e, x] : [10, 10])
    r.push(await q.evaluate(`(async () => { game.play(); game.airborne(); game.auto = false; game.f.throttle = 1; const c = new OfflineAudioContext(2, 88200, 44100); game.sfx.start(c); ${act}; for (let i = 0; i < 119; i++) c.suspend(i / 60).then(() => { game.step(); c.resume() }); const a = (await c.startRendering()).getChannelData(0); let s = 0; for (const v of a) s += v * v; return 10 * Math.log10(s / a.length + 1e-9) })()`)); await q.close() }
  ok(`the ${n} slider turns it down`, r[1] < r[0] - (n === 'engine' ? 20 : 1), r)
}
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
