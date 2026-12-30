import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); let bad = 0
p.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|swiftshader/i.test(m.text()))) { bad++; console.log(m.type(), m.text().slice(0, 300)) } }); p.on('pageerror', e => { bad++; console.log(e.message) })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(1000)
await p.click('#t-make'); await p.click('#t-start'); await p.click('#t-play'); await p.evaluate(() => game.airborne()); await p.waitForTimeout(500)
const g = e => p.evaluate(e), k = p.keyboard
await p.mouse.click(400, 300)
await g("document.getElementById('m-roll').click()"); await k.press('KeyD'); await p.waitForTimeout(60); await k.press('KeyD'); await p.waitForTimeout(100); console.log('barrel', await g('game.f.barrel>0'))
await p.waitForTimeout(3500)
const th = await g('game.f.throttle'); await k.down('ArrowUp'); await p.waitForTimeout(500); await k.up('ArrowUp'); console.log('throttle', th, await g('game.f.throttle'))
await k.press('KeyF'); await p.waitForTimeout(200); console.log('missiles', await g('game.fx.missileCount()'))
await p.mouse.move(300, 300); await p.mouse.down(); await p.mouse.move(500, 320, { steps: 5 }); console.log('orbit', await g('game.orbit.x')); await p.mouse.up(); await p.mouse.wheel(0, 300); await p.waitForTimeout(100); console.log('zoom', await g('game.orbit.zoom'))
const wait = async s => { const t0 = await g('game.frames'); while (await g('game.frames') < t0 + s * 60) await p.waitForTimeout(300) }
await wait(5); console.log('orbit eased', await g('game.orbit.x'))
await k.press('KeyC'); await k.down('Space'); await p.waitForTimeout(1500); await p.screenshot({ path: process.env.HOME + '/shots/live.png' }); await k.up('Space')
await k.press('KeyR'); await p.waitForTimeout(100); console.log('reset z', await g('game.f.pos.z'))
// worst case CPU cost with everything exploding
console.log(await p.evaluate(() => { game.auto = false; game.f.reset(game.f.pos.clone().set(100, 220, -2000), 0); for (let i = 0; i < 200; i++) game.step(); const T = []; let v = game.f.pos.clone(); for (let i = 0; i < 6; i++) game.fx.explode(v.clone().set(100 + i * 60, 40, -2800), 62); for (let i = 0; i < 300; i++) { const t = performance.now(); game.step(); T.push(performance.now() - t) } T.sort((a, b) => a - b); return { stepMedianMs: T[150], p99: T[297], max: T[299] } }))
console.log('console problems', bad); await b.close()
