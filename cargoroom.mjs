// Several players in one room against a local server. First: (cd server && npx wrangler dev), then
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
const code = await A.g(() => game.net.code); await A.check('[name=pick][value="13"]', { force: true }); await A.click('#t-play'); all.push(A)
const B = await player(home + '#' + code); await B.fill('#t-name-in', 'Bee'); await B.click('#t-join'); await B.waitForSelector('#t-pick:not([hidden])'); await B.click('#t-play'); all.push(B)
await A.g(() => { game.quest.hold = true; game.f.reset(game.f.pos.clone().set(300, 260, 700), 0); game.f.vel.set(0, 0, -95) }); await B.g(() => { game.f.reset(game.f.pos.clone().set(330, 270, 820), 0); game.f.vel.set(0, 0, -140) }); await together(40)
await A.g(() => game.act('KeyF')); await together(60)
let r = await B.g(() => { const o = game.net.others()[0]; return { ride: o.ride ?? o.spec?.tip, ramp: o.ramp, cargo: game.cargo.map(c => [c.kind, c.state, c.ghost]) } }); ok('a friend sees the ramp open and the tank fall', r.cargo.length === 1 && r.cargo[0][2] === true, r); await B.shot('cargo')
await together(750); r = [await A.g(() => game.cargo.map(c => [c.state, c.hp])), await B.g(() => [game.cargo.map(c => [c.state, c.hp]), game.minimap.marks])]; ok('it lands for both, and fights for one', r[0][0][1] > 0 && !r[1][0][0]?.[1], r)
console.log('failures', fail); await b.close(); web.close(); process.exit(0)
