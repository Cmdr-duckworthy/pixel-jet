// Two players in one room see the same town come back, and so does somebody who joins later. Server and build as in rooms.mjs
import { createRequire } from 'module'
import { createServer } from 'http'
import { readFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(readFileSync('dist-rooms/index.html')) }).listen(0), home = `http://127.0.0.1:${web.address().port}/`
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }, all = []
async function player(code) {
  const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400)))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true
    window.world = () => JSON.stringify([...game.edits].filter(([, e]) => e.blocks.size || e.craters.length).map(([k, e]) => [k, [...e.blocks.keys()].sort((a, b) => a - b), e.craters.length]).sort()); window.gone = () => [...game.edits.values()].reduce((n, e) => n + e.blocks.size, 0) })
  await p.goto(home + (code ? '#' + code : '')); await p.waitForTimeout(200); if (!code) { await p.click('#t-together'); await p.uncheck('#t-police'); await p.click('#t-create') } else await p.click('#t-join')
  await p.waitForSelector('#t-pick:not([hidden])'); await p.click('#t-play'); await p.evaluate(x => { game.rebuild.WAIT = 6; game.rebuild.STEP = .3; const V = game.f.pos.constructor; window.V = V; window.hold = n => { for (let i = 0; i < n; i++) { game.f.reset(new V(100 + x * 60, 330 + x * 30, -2500), 0); game.fx.player.hp = 100; game.step() } } }, all.length); all.push(p); return p
}
const together = async n => { for (let i = 0; i < n; i += 5) { await Promise.all(all.map(p => p.evaluate(() => hold(5)))); await new Promise(r => setTimeout(r, 40)) } await new Promise(r => setTimeout(r, 200)) }, look = f => Promise.all(all.map(p => p.evaluate(f)))
const A = await player(), code = await A.evaluate(() => game.net.code), B = await player(code); await together(60)
await A.evaluate(() => { game.fx.explode(new V(100, 30, -2900), 60); game.fx.explode(new V(220, 14, -2800), 50) }); await together(240)
const a = await look(() => [gone(), world()]); ok('both see the same ruins', a[0][0] > 20 && a[0][1] === a[1][1], a.map(x => x[0]))
await together(500); const still = async s => { await look('game.rebuild.STEP = ' + s); await together(20) }; await still(1e9); const c = await look(() => [gone(), world()]); ok('part of it is up again, the same for both', c[0][0] < a[0][0] && c[0][0] > 0 && c[0][1] === c[1][1], c.map(x => x[0]))
await still(.3); await player(code); const d = await look(() => [gone(), world()]); await together(30); const e = await look(() => [gone(), world()]); ok('and for someone who joins half way', e[2][1] === e[0][1] && e[2][0] < a[0][0], [d, e].map(l => l.map(x => x[0])))
await A.context().close(); all.shift(); await together(300); const h = await look(() => [gone(), world()]); ok('the others go on when that player leaves', h[0][0] < e[0][0] && h[0][1] === h[1][1], h.map(x => x[0]))
// Whoever goes down gets their airstrip back, and so does everyone else
await look('game.rebuild.WAIT = 1e9'); const pits = () => { let n = 0, d = 0; for (const e of game.edits.values()) n += e.craters.filter(q => Math.abs(q.x) < 60 && Math.abs(q.z + 500) < 500).length; for (let z = -900; z < -80; z += 8) d = Math.max(d, Math.abs(game.surface(0, z) - 16)); return [n, +d.toFixed(2)] }
await all[0].evaluate(() => { for (let i = 0; i < 40; i++) game.fx.explode(new V(i % 3 * 9, 16, -120 - i * 18), 40) }); await together(60); const i = await look(pits)
await all[1].evaluate(() => game.crash()); await together(220); await player(code); await together(60); const j = await look(pits); ok('one player goes down and the runway is whole for all, also for who joins later', i.every(x => x[0] > 39 && x[1] > 2) && j.length === 3 && j.every(x => !x[0] && !x[1]), [i, j])
console.log('failures', fail); await b.close(); web.close()
