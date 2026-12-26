// Main menu checks: layout at real screen sizes, then the whole way in by mouse, keys, touch and controller.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const S = process.env.HOME + '/shots/m-'
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
async function open(w, h, touch, insets) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch }), p = await c.newPage(); p.setDefaultTimeout(120000)
  p.on('pageerror', e => ok('no page error', false, e.message)); p.on('console', m => m.type() === 'error' && !/navigator.vibrate/.test(m.text()) && ok('no console error', false, m.text()))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; const G = WebGL2RenderingContext.prototype, read = G.readPixels; G.readPixels = function (...a) { read.apply(this, a); const d = a[6]; if (d) for (let i = 3; i < d.length; i += 4) if (d[i] === 128) d[i] = 127 } }) // some graphics cards round a half down
  if (insets) await (await c.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride', { insets })
  await p.route('https://accounts.google.com/**', r => r.fulfill({ contentType: 'text/javascript', body: '' })) // no network in here
  await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(200)
  return p
}
// Where the parked vehicle lands on the screen, from its bounding box
const spot = p => p.evaluate(() => { game.draw(); const V = game.f.pos.constructor, o = game.jet; let l = 9, r = -9, t = -9, m = 9; o.traverse(q => { const a = q.geometry?.attributes.color && q.visible && q.geometry.attributes.position; if (a) for (let i = 0; i < a.count; i += 3) { const v = new V().fromBufferAttribute(a, i).applyMatrix4(q.matrixWorld).project(game.camera); l = Math.min(l, v.x); r = Math.max(r, v.x); t = Math.max(t, v.y); m = Math.min(m, v.y) } }); return { l: (l + 1) / 2 * innerWidth, r: (r + 1) / 2 * innerWidth, t: (1 - t) / 2 * innerHeight, b: (1 - m) / 2 * innerHeight, w: innerWidth, h: innerHeight } })
const clear = async (p, sel, n, i) => {
  const s = await spot(p), u = await p.evaluate(sel => { const r = [...document.querySelectorAll(sel)].filter(e => e.offsetWidth).map(e => e.getBoundingClientRect()); return { l: Math.min(...r.map(q => q.left)), r: Math.max(...r.map(q => q.right)), t: Math.min(...r.map(q => q.top)), b: Math.max(...r.map(q => q.bottom)) } }, sel)
  const apart = s.l >= u.r || s.b <= u.t, seen = s.l > 0 && s.r < s.w && s.t > 0 && s.b < s.h, inside = u.l >= i.left && u.t >= i.top && u.b <= s.h - i.bottom
  ok(n, apart && seen && inside, apart && seen && inside ? '' : JSON.stringify({ s, u }))
}
const none = { top: 0, left: 0, right: 0, bottom: 0 }
async function layout([w, h, touch, i = none]) {
  const p = await open(w, h, touch, i !== none && i), n = `${w}x${h}`
  await clear(p, '#t-name,#t-home button', `start clear of the jet ${n}`, i); await p.screenshot({ path: `${S}${w}.png` })
  await p.click('#t-make'); await p.click('#t-start')
  for (let k = 0; k < 7; k++) { await p.locator(`#t-pick label:has([value="${k}"])`).click(); ok(`the page fits and shows ride ${k} ${n}`, await p.evaluate(() => { game.draw(); const c = document.getElementById('g-live'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let j = 3; j < d.length; j += 4) n += d[j] > 0; const out = [...document.querySelectorAll('#garage button,#garage fieldset,#g-live')].filter(e => e.offsetParent).filter(e => { const r = e.getBoundingClientRect(); return r.left < 0 || r.top < 0 || r.right > innerWidth + 1 || r.bottom > innerHeight + 1 || r.width < 30 }); return n > c.width * c.height * .03 && !out.length })); await p.screenshot({ path: `${S}${w}-${k}.png` }) }
}
async function keys() {
  const p = await open(1280, 720), g = f => p.evaluate(f)
  ok('nothing flies behind the menu', await g(() => { const z = game.f.pos.z; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })); return game.title && game.f.pos.z === z && game.fx.missileCount() === 6 }))
  await p.keyboard.press('ArrowDown'); await p.keyboard.press('ArrowUp'); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter'); ok('Enter opens the picker', await p.locator('#t-pick').isVisible())
  await p.keyboard.press('Escape'); ok('Escape goes back', await p.locator('#t-make').isVisible()); await p.keyboard.press('Enter'); await p.keyboard.press('ArrowDown'); await p.keyboard.press('Enter')
  for (let i = 0; i < 51; i++) await p.keyboard.press("ArrowDown"); ok('arrows choose and show the vehicle', await g(() => game.f.tank && game.f.spec.max === 40))
  await p.keyboard.press('Enter'); ok('Enter starts in the heavy tank', await g(() => !game.title && game.f.tank && Math.abs(game.f.pos.x + 60) < 5 && game.opts.ride === 2)); ok('hangar page gone', !await p.locator('#title').isVisible())
  await g(() => { game.auto = false; for (let i = 0; i < 30; i++) game.step(); game.draw() }); await p.keyboard.press('KeyP'); ok('pause menu shows the ride in use', await g(() => { document.getElementById('m-ride').click(); const r = document.querySelector('[name=pick]:checked').value; document.getElementById('t-back').click(); return r === '2' && !garage.open && menu.open }))
  ok('no page tab is covered on the vehicle page', await g(() => { document.querySelector('[data-tab=ride]').click(); game.draw(); return [...document.querySelectorAll('#m-tabs button,#g-tabs button')].filter(e => e.offsetParent).every(e => { const r = e.getBoundingClientRect(); return [r.left + 5, r.right - 5].every(x => e.contains(document.elementFromPoint(x, r.top + r.height / 2))) }) }))
  await p.click('#t-back'); await p.waitForTimeout(300) // the other page with a model on it has a canvas of another size
  ok('the model is whole after another page drew one', await g(() => { const m = document.getElementById('menu'), at = m.dataset.at, s = m.querySelector('[data-page=ride]'); m.dataset.at = 'ride'; s.hidden = false; game.draw(); const other = document.getElementById('r-live').width; s.hidden = true; m.dataset.at = at; document.querySelector('[data-tab=ride]').click(); game.draw(); const c = document.getElementById('g-live'), w = c.width, h = c.height, d = c.getContext('2d').getImageData(0, 0, w, h).data; let n = 0, edge = 0; for (let i = 0; i < w * h; i++) if (d[i * 4 + 3]) { n++; const x = i % w, y = i / w | 0; if (!x || !y || x === w - 1 || y === h - 1) edge++ } return other !== w && n > 200 && !edge }))
  await p.click('#t-back'); await p.waitForTimeout(300); ok('pages fade out and are gone', await g(() => getComputedStyle(document.getElementById('garage')).display === 'none' && document.getElementById('menu').contains(document.getElementById('m-tabs'))))
  await p.click('#m-main'); ok('Main menu goes back', await g(() => game.title && !menu.open && game.jet.visible))
  await p.click('#t-settings'); ok('settings open without in-game items', await p.locator('#m-sound').isVisible() && !await p.locator('#m-restart').isVisible() && !await p.locator('#m-ride').isVisible()); await p.screenshot({ path: S + 'settings.png' })
  await p.click('#m-close'); await p.click('#t-make'); await p.click('#t-start'); await p.locator('#t-pick label').nth(0).click(); await p.click('#t-play')
  ok('mouse starts the twin jet', await g(() => !game.title && !game.f.tank && game.f.landed && game.f.speed === 0))
  ok('engines lit, standing on the wheels', await g(() => { game.step(); let gear = 0, cold = 0; game.jet.traverse(o => { if (o.userData.gear && o.visible) gear++; if (o.material?.isShaderMaterial && !o.material.uniforms.k && !o.visible) cold++ /* k: the vapour, unseen until a hard turn */ }); return gear === 1 && !cold }))
  await p.reload(); ok('last vehicle is picked next time', await p.locator('[name=pick]').nth(0).isChecked())
}
async function pad() {
  const p = await open(960, 540), T = async (n, f) => ok('controller ' + n, await p.evaluate(f))
  await p.evaluate(() => { window.G = { id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [G]; window.tap = i => { G.buttons[i] = { pressed: true, value: 1 }; game.poll(); G.buttons[i] = { pressed: false, value: 0 }; game.poll() }; game.poll() })
  await T('opens settings and closes them', () => { for (let i = 0; i < 8 && document.activeElement.id !== 't-account'; i++) tap(13); tap(0); const page = document.getElementById('account'), acc = page.open; tap(1); if (!acc || page.open) return false; tap(15); const at = document.activeElement.id === 't-settings'; tap(0); const o = menu.open; tap(1); return at && o && !menu.open })
  await T('opens the picker', () => { while (document.activeElement.id !== 't-make') tap(14); tap(0); while (document.activeElement.id !== 't-start') tap(14); tap(0); return document.activeElement.name === 'pick' })
  await T('goes back', () => { tap(1); const h = !document.getElementById('t-home').hidden; tap(0); while (document.activeElement.id !== 't-start') tap(14); tap(0); return h })
  await T('stick chooses the delta', () => { G.axes[0] = 1; game.poll(); game.poll(); G.axes[0] = 0; game.poll(); return game.opts.ride === 1 })
  await T('starts without firing', () => { tap(0); return !game.title && !game.gp.fire && game.f.spec.thrust === 1.3 && game.fx.missileCount() === 6 })
}
async function finger() {
  const p = await open(874, 402, true); await p.tap('#t-make'); await p.tap('#t-start'); await p.locator('#t-pick label:has([value="3"])').tap(); await p.tap('#t-play')
  ok('taps start the light tank with the pad showing', await p.evaluate(() => !game.title && game.f.spec.max === 66) && await p.locator('#stick').isVisible())
}
await Promise.all([keys(), pad(), finger(), ...[[1280, 720], [1024, 768], [874, 402, true, { top: 0, left: 62, right: 62, bottom: 21 }], [402, 874, true, { top: 62, left: 0, right: 0, bottom: 34 }], [667, 320, true], [360, 640, true]].map(layout)])
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
