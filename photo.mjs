// Photo mode with keyboard and mouse, on a phone and with a controller. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { statSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), S = process.env.HOME + '/shots/'
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
async function open(o = {}) {
  const c = await b.newContext({ viewport: { width: 960, height: 540 }, acceptDownloads: true, ...o }), p = await c.newPage(); p.setDefaultTimeout(60000)
  p.on('pageerror', e => ok('no page error', false, e.message)); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
  await p.addInitScript(() => { document.hasFocus = () => true; window.G = { id: 'xbox', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.plugged = false; navigator.getGamepads = () => [plugged ? G : null] })
  await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(400); await p.evaluate(() => { game.play(0); game.airborne() }); await p.waitForTimeout(500)
  const g = f => p.evaluate(f), at = () => g(() => ({ on: game.photo.on, p: game.photo.pos.toArray().map(Math.round), yaw: +game.photo.yaw.toFixed(2), pitch: +game.photo.pitch.toFixed(2), fov: Math.round(game.photo.fov), jet: game.f.pos.toArray(), frames: game.frames }))
  return { p, g, at }
}
{ // keyboard and mouse
  const { p, g, at } = await open()
  await p.keyboard.press('KeyP'); await p.click('#m-photo'); const a = await at(); await p.waitForTimeout(300); const a2 = await at()
  ok('opens from the menu and the world stops', a.on && a.jet.join() === a2.jet.join() && !await g(() => document.getElementById('menu').open), a)
  await p.keyboard.down('KeyW'); await p.waitForTimeout(700); await p.keyboard.up('KeyW'); const c = await at(); ok('W flies the camera', Math.hypot(...c.p.map((v, i) => v - a.p[i])) > 15, c.p)
  await p.mouse.move(400, 200); await p.mouse.down(); await p.mouse.move(700, 240, { steps: 4 }); await p.mouse.up(); await p.mouse.wheel(0, -300); await p.waitForTimeout(200); const d = await at(); ok('drag looks round, wheel zooms', d.yaw > c.yaw + .5 && d.pitch > c.pitch && d.fov < c.fov, [c, d])
  ok('instruments are gone', !await p.isVisible('#hud')); await g(() => { game.photo.pos.copy(game.f.pos).add({ x: 14, y: 5, z: -14 }); game.photo.yaw = 2.36; game.photo.pitch = -.25; game.photo.fov = 45 }); await p.waitForTimeout(200); await p.screenshot({ path: S + 'photo-pc.png' })
  const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#p-save')]); await dl.saveAs(S + 'photo-saved.png'); ok('saves a picture', /^pixel-jet-\d+\.png$/.test(dl.suggestedFilename()) && statSync(S + 'photo-saved.png').size > 20000, dl.suggestedFilename())
  await g(() => game.photo.pos.set(1800, -500, 900)); await p.waitForTimeout(200); ok('never under the ground', (await at()).p[1] >= 1)
  await p.keyboard.press('Escape'); await p.waitForTimeout(400); const e = await at(); ok('Esc goes back to flying', !e.on && e.jet.join() !== a.jet.join() && await p.isVisible('#hud')); await p.close()
}
{ // right button: turns the view and never opens the browser's menu, wherever it is let go
  const { p, g, at } = await open(); await g(() => { window.menus = []; addEventListener('contextmenu', e => menus.push(e.defaultPrevented)) })
  const drag = async () => { await p.mouse.move(400, 200); await p.mouse.down({ button: 'right' }); await p.mouse.move(700, 240, { steps: 4 }); await p.mouse.up({ button: 'right' }) }
  const view = () => g(() => game.camera.position.clone().sub(game.f.pos).normalize().toArray())
  const v = await view(); await drag(); await p.waitForTimeout(200); const w = await view(); ok('right drag turns the outside view', Math.hypot(...w.map((n, i) => n - v[i])) > .3, [v, w])
  await p.keyboard.press('KeyP'); await p.click('#m-photo'); const a = await at(); await drag(); await p.waitForTimeout(200); ok('right drag looks round in photo mode', (await at()).yaw > a.yaw + .5)
  const seen = await g(() => menus.slice()); ok('right drag opens no menu', seen.length >= 2 && seen.every(Boolean), seen)
  const open_ = await g(() => [document.documentElement, ...document.body.querySelectorAll('*')].filter(e => e.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }))).map(e => e.id || e.tagName))
  ok('only links and text boxes keep the menu', open_.sort().join() === 'A,A,A,A,t-code,t-name-in', open_); await p.close()
}
{ // phone
  const { p, g, at } = await open({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 })
  await g(() => { navigator.canShare = () => true; navigator.share = async x => { window.shared = x.files[0].name } })
  await p.locator('#b-menu').tap(); await p.waitForTimeout(300); await p.screenshot({ path: S + 'photo-menu.png' }); await p.locator('[data-tab=settings]').tap(); await p.locator('#m-photo').tap(); await p.waitForTimeout(300); const a = await at(); ok('phone: opens', a.on); ok('phone: only the stick is left of the buttons', !await p.isVisible('#b-guns') && await p.isVisible('#stick') && !await p.isVisible('#b-menu'))
  const cdp = await p.context().newCDPSession(p), t = (type, ...q) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: q.map(([x, y], id) => ({ x, y, id })) })
  await t('touchStart', [90, 300]); await t('touchMove', [90, 250]); await p.waitForTimeout(700); await t('touchEnd'); const c = await at(); ok('phone: the left thumb flies the camera', Math.hypot(...c.p.map((v, i) => v - a.p[i])) > 8, [a.p, c.p])
  await t('touchStart', [600, 150]); await t('touchMove', [500, 150]); await t('touchEnd'); const d = await at(); ok('phone: the right thumb looks round', d.yaw < c.yaw - .1, [c.yaw, d.yaw])
  await t('touchStart', [500, 150], [600, 150]); await t('touchMove', [450, 150], [650, 150]); await t('touchEnd'); const z = await at(); ok('phone: pinch zooms', z.fov < d.fov, [d.fov, z.fov])
  await p.screenshot({ path: S + 'photo-phone.png' }); await p.locator('#p-save').tap(); await p.waitForFunction('window.shared'); ok('phone: hands the picture to the share sheet', /png$/.test(await g(() => shared)))
  await p.locator('#p-done').tap(); await p.waitForTimeout(200); ok('phone: done', !(await at()).on && await p.isVisible('#b-guns')); await p.close()
}
{ // controller
  const { p, g, at } = await open(); await g(() => { plugged = true }); await p.waitForTimeout(200); const press = async i => { await g(`G.buttons[${i}]={pressed:true,value:1}`); await p.waitForTimeout(150); await g(`G.buttons[${i}]={pressed:false,value:0}`); await p.waitForTimeout(150) }
  await press(9); await g(() => document.getElementById('m-photo').focus()); await press(0); const a = await at(); ok('controller: opens', a.on)
  await g(() => { G.axes = [0, -1, 1, 0] }); await p.waitForTimeout(600); await g(() => { G.axes = [0, 0, 0, 0] }); const c = await at(); ok('controller: sticks fly and look', c.yaw < a.yaw - .2 && Math.hypot(...c.p.map((v, i) => v - a.p[i])) > 10, [a, c])
  const [dl] = await Promise.all([p.waitForEvent('download'), press(0)]); ok('controller: A saves', !!dl); await press(1); ok('controller: B goes back', !(await at()).on); await p.close()
}
{ // in a room the game goes on, and the jet looks after itself
  const { g } = await open(); const r = await g(() => { game.auto = false; game.net.on = true; document.getElementById('m-photo').onclick(); let low = 1e9; const z = game.f.pos.clone(); for (let i = 0; i < 2400; i++) { game.step(); if (i % 60 === 0) game.draw(); low = Math.min(low, game.f.pos.y - game.floor()) } const d = game.f.pos.distanceTo(z); game.net.on = false; return [!!game.dead, Math.round(low), Math.round(d), game.f.speed | 0] })
  ok('room: circles safely for 40 seconds', !r[0] && r[1] > 20 && r[3] > 80, r)
}
console.log('failures', fail); await b.close()
