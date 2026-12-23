// A friend's rocket seen by another player, against a local server. First: (cd server && npx wrangler dev), then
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
const code = await A.g(() => game.net.code); await A.check('[name=pick][value="15"]', { force: true }); await A.click('#t-play'); all.push(A)
const B = await player(home + '#' + code); await B.fill('#t-name-in', 'Bee'); await B.click('#t-join'); await B.waitForSelector('#t-pick:not([hidden])'); await B.click('#t-play'); all.push(B)
const V = `window.V = (x, y, z) => game.f.pos.clone().set(x, y, z)`; await A.g(V); await B.g(V)
// Ace flies the rocket, Bee watches: whole on the pad, then without its ship and with its legs out
await A.g(() => { game.quest.hold = true }); await together(60)
const see = () => B.g(() => { const o = game.net.others()[0], m = [...game.net.players.values()][0]; return { ride: m.ride, left: o.left, right: o.right, thr: +o.throttle.toFixed(2), y: Math.round(o.pos.y), p: o.pos.toArray() } })
let r = await see(); ok('the whole rocket stands on the pad', r.ride === 15 && !r.left && Math.abs(r.p[0] - await A.g(() => game.f.pos.x)) < 1, r)
await B.g(() => { game.setRide(0); game.f.reset(game.padAt(game.f.pos).add(V(0, 60, 230)), 0); game.dead; run(1) }); await B.shot('friend-pad')
await A.g(() => { Object.assign(game.f, { stage: 3, left: 1, right: 0, home: game.f.pos.clone(), landed: false, high: 200 }); game.f.pos.y += 330; game.f.vel.set(0, -90, 0) }); await together(70, ['KeyE'])
r = await see(); ok('then the booster comes down on its engine with its legs out', r.left === 1 && r.right > .5 && r.thr > .5, r)
await B.g(() => { game.f.reset(game.padAt(game.f.pos).add(V(0, 60, 230)), 0); run(1) }); await B.shot('friend-booster')
console.log('failures', fail); await b.close(); web.close(); process.exit(fail ? 1 : 0)
