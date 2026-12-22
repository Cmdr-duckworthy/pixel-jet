// Signals between two players in a room, one of them on a phone. Needs the local room server and dist-rooms, like rooms.mjs. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { createServer } from 'http'
import { readFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(readFileSync('dist-rooms/index.html')) }).listen(0)
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
async function player(name, code, o) {
  const c = await b.newContext({ viewport: { width: 960, height: 540 }, ...o }), p = await c.newPage(); p.setDefaultTimeout(20000)
  p.on('pageerror', e => ok('no page error', false, e.message)); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; window.run = n => { for (let i = 0; i < n; i++) game.step() } })
  await p.goto(`http://127.0.0.1:${web.address().port}/`); await p.waitForTimeout(300)
  p.g = (f, a) => p.evaluate(f, a); await p.click('#t-together'); await p.fill('#t-name-in', name); if (code) { await p.fill('#t-code', code); await p.click('#t-join') } else await p.click('#t-create')
  await p.click('#t-play'); await p.g(() => { game.auto = false }); p.shot = async n => { await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/s-${n}.png` }) }; return p
}
const A = await player('ANNA'), code = await A.g(() => game.net.code), B = await player('BEN', code, { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }), all = [A, B]
const together = async n => { for (let i = 0; i < n; i += 5) { await Promise.all(all.map(p => p.g(() => run(5)))); await new Promise(r => setTimeout(r, 36)) } }
const side = async () => { await A.g(() => game.f.reset(game.f.pos.clone().set(1500, 260, 900), 0)); await B.g(() => game.f.reset(game.f.pos.clone().set(1522, 262, 935), 0)); await together(40) }
await side(); await B.shot('phone')
ok('the phone has one extra button, in rooms only', await B.isVisible('#b-signal') && !await A.isVisible('#b-signal'))
await A.keyboard.press('Digit4'); await together(35); await B.shot('flares'); const n = await B.g(() => game.fx.news.text); ok('flares only show', n !== 'MISSILE FOOLED', n)
await together(60); await side(); await A.keyboard.press('Digit5'); await together(70); await B.shot('smoke'); await together(300); await side()
await A.keyboard.press('Digit6'); let most = 0, news = ''; for (let i = 0; i < 24; i++) { await together(5); const r = await B.g(() => { const o = [...game.net.players.values()][0], q = o.rides.find(Boolean).o.quaternion; return [2 * Math.acos(Math.min(1, Math.abs(q.dot(o.f.q)))), game.fx.news.text] }); if (r[0] > most) { most = r[0]; await B.shot('wave') } news ||= /WAVES/.test(r[1]) ? r[1] : '' }
ok('the wings rock for the friend', most > .5, most); ok('and it says who', news === 'ANNA WAVES', news)
await B.locator('#b-signal').tap(); ok('the phone button opens the panel', await B.isVisible('#signals')); await B.shot('panel'); await B.locator('#signals button').nth(1).tap(); ok('and closes once chosen', !await B.isVisible('#signals')); await together(60); await A.shot('from-phone')
console.log('failures', fail); await b.close(); web.close()
