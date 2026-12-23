// Two friends on the moon, against a local server. First: (cd server && npx wrangler dev), then
// VITE_ROOMS=ws://127.0.0.1:8787 npx vite build --outDir dist-rooms
import { createRequire } from 'module'
import { createServer } from 'http'
import { readFileSync, writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(readFileSync('dist-rooms/index.html')) }).listen(0); const home = `http://127.0.0.1:${web.address().port}/`
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, typeof x === 'string' ? x : JSON.stringify(x)); if (!v) fail++ }
async function player(url = home, size = [960, 540], touch) {
  const p = await (await b.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: !!touch, isMobile: !!touch })).newPage()
  p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
    window.cut = () => [...game.edits].filter(([, e]) => e.blocks.size).map(([k, e]) => k + ':' + [...e.blocks.keys()].sort((a, b) => a - b)).sort().join('|'); window.pit = () => [...game.chunks.values()].reduce((a, c) => a + (c.edit?.craters.length ?? 0), 0) })
  await p.goto(url); await p.waitForTimeout(200)
  p.g = (f, a) => p.evaluate(f, a); p.shot = async n => { await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/r-${n}.png` }) }
  return p
}
const all = []
const together = async (n, ...k) => { for (let i = 0; i < n; i += 5) { await Promise.all(all.map((p, j) => p.g(([k]) => run(5, ...k), [k[j] ?? []]))); await new Promise(r => setTimeout(r, 36)) } await new Promise(r => setTimeout(r, 60)) }


const A = await player(); await A.click('#t-together'); await A.fill('#t-name-in', 'Ace'); await A.uncheck('#t-police'); await A.click('#t-create'); await A.waitForSelector('#t-pick:not([hidden])')
const code = await A.g(() => game.net.code); await A.check('[name=pick][value="14"]', { force: true }); await A.click('#t-play'); all.push(A)
const B = await player(home + '#' + code); await B.fill('#t-name-in', 'Bee'); await B.click('#t-join'); await B.waitForSelector('#t-pick:not([hidden])'); await B.click('#t-play'); all.push(B)
const V = `window.V = (x, y, z) => game.f.pos.clone().set(x, y, z)`; await A.g(V); await B.g(V)
// One rides the railgun, the other is already up there; each sees the other where they are
await A.g(() => { game.quest.hold = true }); await together(30)
await B.g(() => { game.setRide(14); const f = game.f; f.reset(V(20, 400001.75, 300), 0); f.settle(0) }); await A.g(() => { const f = game.f, { place, station } = game.halo; f.reset(place(0, f.spec.stand, 300), station.a); f.settle(station.a); run(3); game.act('KeyH') }); await together(1700)
const seen = p => p.g(() => { const o = game.net.others()[0], f = game.f; return { me: f.pos.toArray().map(Math.round), them: o?.pos.toArray().map(Math.round), on: game.gun.on, dead: !!game.dead } })
await A.g(() => { const f = game.f; f.reset(V(-20, 400001.75, 300), 0); f.settle(0) }); await together(120)
let r = [await seen(A), await seen(B)]; ok('both on the moon, and each where the other sees them', !r[0].on && !r[0].dead && !r[1].dead && r[0].me.every((x, i) => Math.abs(x - r[1].them[i]) < 3) && r[1].me.every((x, i) => Math.abs(x - r[0].them[i]) < 3), r); await A.shot('moon')
await A.g(() => game.fx.explode(V(4000, 400000 + game.lunar(4000, 4000) + 3, 4000), 76)); await together(60); r = [await A.g(() => game.lunar(4000, 4000)), await B.g(() => game.lunar(4000, 4000))]; ok('and the same new crater', Math.abs(r[0] - r[1]) < .1 && r[0] < 12, r)
console.log('failures', fail); await b.close(); web.close(); process.exit(fail ? 1 : 0)
