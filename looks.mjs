// Paint jobs and trails: earning, wearing, the picker on every screen size. Pictures go to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
async function open(w, h, touch, save) {
  const p = await (await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch })).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text().slice(0, 600)))
  await p.addInitScript(s => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; if (s && !localStorage['pixel-jet']) localStorage['pixel-jet'] = s; window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) } }, save && JSON.stringify(save))
  await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(200); p.g = (f, a) => p.evaluate(f, a); p.shot = async n => { await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/l-${n}.png` }) }
  p.shop = async () => { await p.click('#t-start'); await p.click('#t-paint') }; return p
}
const all = { tally: { kill: 99, tank: 99, deck: 9, ship: 9, block: 9e4, roll: 99, mult: 25, boss: 9, score: 9e6, land: 9, train: 9, wave: 20 } }
const kind = p => p.g(() => game.model.material.coat.kind.value)
{ const p = await open(1280, 720); await p.shop(); await p.shot('shop'); ok('three paints and three trails to start with... ', await p.locator('#t-paints .locked').count() === 9 && await p.locator('#t-trails .locked').count() === 5, [await p.locator('#t-paints .locked').count(), await p.locator('#t-trails .locked').count()])
  await p.locator('[name=paint]').nth(8).click({ force: true }); ok('a locked one can be tried on', await kind(p) === 3 && (await p.textContent('#t-look')).includes('x10'), await p.textContent('#t-look')); await p.shot('locked'); await p.click('#t-done'); ok('but does not stay on', await kind(p) === -1)
  await p.click('#t-paint'); await p.locator('[name=paint]').nth(1).click({ force: true }); await p.locator('[name=trail]').nth(1).click({ force: true }); await p.click('#t-done'); await p.click('#t-play'); ok('worn in free flight', await kind(p) === 7 && await p.g(() => game.fx.wearing.trail.name === 'Coral' && !game.rush.on))
  { const v = await p.g(() => { game.auto = false; game.weather.hold = 0; game.airborne(); const seen = () => { let n = 0; game.scene.traverse(o => { if (o.isMesh && o.visible && o.geometry.attributes.color?.itemSize === 4) { const a = o.geometry.attributes.color; for (let i = 0; i < 40; i++) n = Math.max(n, a.getW(i)) } }); return n }; run(180); const level = seen(); run(50, 'KeyD', 'KeyS'); return [level, seen()] }); ok('a trail shows in hard turns, not in level flight', v[0] < .02 && v[1] > .3, v) }
  await p.g(() => { game.auto = false; game.airborne(); run(100) }); await p.shot('fly')
  await p.g(() => { game.f.reset(game.f.pos.clone().set(0, 900, 2000), 0); for (let i = 0; i < 25; i++) { game.f.pos.y = 900; game.f.startBarrel(1); run(75) } run(200) }); ok('25 rolls earn a paint job', await p.g(() => JSON.parse(localStorage["pixel-jet"]).tally?.roll === 25), await p.g(() => [game.fx.news.text, localStorage['pixel-jet']]))
  const ship = await p.g(() => { const L = game.life; let n = 0; for (let x = -4000; x < 5000 && !n; x += 40) for (let z = -5000; z < 5000 && !n; z += 40) if (game.lifeAt(x, 5, z)?.kind === 'ship') { for (let i = 0; i < 4; i++) game.fx.explode(game.f.pos.clone().set(x, 6, z), 60); n = 1 } run(5); return [n, JSON.parse(localStorage['pixel-jet']).tally?.ship] }); ok('sinking a ship counts once', ship[1] === 1, ship)
  await p.reload(); await p.waitForTimeout(200); ok('still on next time', await kind(p) === 7); await p.close() }
{ const p = await open(1280, 720, false, all); await p.shop(); ok('everything earned is open', await p.locator('.locked').count() === 0)
  for (let i = 0; i < 12; i++) { await p.locator('[name=paint]').nth(i).click({ force: true }); await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/l-p${i}.png`, clip: { x: 520, y: 220, width: 760, height: 420 } }) }
  await p.click('#t-done'); for (const r of [1, 2, 3, 4, 5, 6]) { await p.locator(`#t-pick label:has([value="${r}"])`).click(); await p.click('#t-paint'); for (const i of [3, 8, 10]) { await p.locator('[name=paint]').nth(i).click({ force: true }); await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/l-r${r}p${i}.png`, clip: { x: 520, y: 220, width: 760, height: 420 } }) } await p.click('#t-done') }
  await p.locator('#t-pick label').nth(0).click(); await p.click('#t-play'); await p.g(() => { game.auto = false })
  await p.close() }
for (let i = 3; i < 8; i++) { const p = await open(960, 540, false, { ...all, trail: i, paint: [0, 0, 0, 3, 11, 5, 10, 2][i] }); await p.click('#t-start'); await p.click('#t-play'); await p.g(() => { game.auto = false; game.airborne(); run(60); run(50, 'KeyD', 'KeyS') }); await p.shot('t' + i); await p.close() }
for (const [w, h] of [[667, 320], [874, 402], [402, 874], [360, 640], [1024, 768]]) { const p = await open(w, h, true); await p.shop(); await p.shot(`shop-${w}x${h}`)
  const r = await p.g(() => ({ sheet: document.querySelector('#t-shop').getBoundingClientRect().toJSON(), h: innerHeight, w: innerWidth })); ok(`shop fits ${w}x${h}`, r.sheet.top >= 0 && r.sheet.bottom <= r.h && r.sheet.right <= r.w, [r.sheet.top, r.sheet.bottom, r.h]); await p.click('#t-done'); await p.shot(`pick-${w}x${h}`); await p.close() }
console.log('failures', fail); await b.close()
