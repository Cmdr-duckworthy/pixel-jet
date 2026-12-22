// Phone checks: real multi-touch through the browser, simulated tilt sensor, both orientations.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const S = process.env.HOME + '/shots/'
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
async function phone(w, h, init) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage()
  p.on('pageerror', e => ok('no page error', false, e.message)); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
  if (init) await p.addInitScript(init)
  await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(900)
  const cdp = await c.newCDPSession(p), pts = new Map()
  const at = async (sel, dx = 0, dy = 0) => { const r = await p.locator(sel).boundingBox(); return { x: r.x + r.width / 2 + dx, y: r.y + r.height / 2 + dy } }
  const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...pts].map(([id, q]) => ({ id, ...q })) })
  return { p, at, g: e => p.evaluate(e), down: async (id, q) => { pts.set(id, q); await send('touchStart') }, move: async (id, q) => { pts.set(id, q); await send('touchMove') }, up: async id => { pts.delete(id); await send(pts.size ? 'touchMove' : 'touchEnd') } }
}
const run = (d, n) => d.g(`game.auto=false; for(let i=0;i<${n};i++) game.step(); game.draw()`)

async function touch() {
  const d = await phone(844, 390)
  ok('waits for a tap', await d.g('game.f.pos.z') > 890, await d.g('game.f.pos.z'))
  await d.p.screenshot({ path: S + 'p-start.png' })
  await d.p.touchscreen.tap(400, 150); await d.p.waitForTimeout(500); const z = await d.g('game.f.pos.z'); await d.p.waitForTimeout(500); ok('tap starts it', await d.g('game.f.pos.z') < z)
  await d.g('game.auto=false; game.orbit.x=game.orbit.y=0')
  await d.down(1, await d.at('#stick')); await d.move(1, await d.at('#stick', 45, 0)); await d.down(2, await d.at('#b-guns')); await run(d, 90)
  const bank = await d.g('game.f.bank'), h0 = await d.g('Math.atan2(game.f.vel.x,-game.f.vel.z)'); ok('stick banks while guns fire', bank > .6 && bank < 1.4 && await d.g("game.keys.has('Space')"), bank.toFixed(2))
  await run(d, 90); ok('turns right', await d.g('Math.atan2(game.f.vel.x,-game.f.vel.z)') > h0 + .1)
  await d.p.screenshot({ path: S + 'p-play.png' })
  await d.up(1); await d.up(2); await d.p.waitForTimeout(100); ok('guns stop', !await d.g("game.keys.has('Space')")); await run(d, 420); ok('levels on release', Math.abs(await d.g('game.f.bank')) < .15, (await d.g('game.f.bank')).toFixed(2))
  await d.down(1, await d.at('#stick', 0, 45)); await run(d, 40); ok('pull lifts nose', await d.g('game.f.vel.y') > 20); await d.up(1)
  await d.down(1, await d.at('#throttle', 0, -70)); ok('throttle slides', await d.g('game.f.throttle') > .9); await d.up(1)
  await d.down(1, await d.at('#b-missile')); await d.up(1); ok('missile', await d.g('game.fx.missileCount()') === 5)
  await d.down(1, await d.at('#b-swap')); await d.up(1); ok('tap swaps', await d.g('game.fx.sel') === 1)
  await d.down(1, await d.at('#b-swap')); await d.move(1, await d.at('#b-swap', 0, -56)); await d.up(1); ok('flick ratchets twice', await d.g('game.fx.sel') === 0)
  await d.down(1, await d.at('#b-roll')); await d.up(1); ok('barrel roll', await d.g('game.f.barrel') > 0)
  const x0 = await d.g('game.orbit.x'); await d.down(1, { x: 420, y: 170 }); await d.move(1, { x: 480, y: 170 }); await d.up(1); ok('drag orbits', await d.g('game.orbit.x') < x0)
  const ox = await d.g('game.orbit.x'); await d.down(1, { x: 380, y: 170 }); await d.down(2, { x: 420, y: 170 }); await d.move(1, { x: 320, y: 170 }); await d.move(2, { x: 480, y: 170 }); await d.up(2); await d.up(1)
  ok('pinch out zooms in without orbiting', await d.g('game.orbit.zoom') < -.8 && Math.abs(await d.g('game.orbit.x') - ox) < .1, await d.g('game.orbit.zoom')); await run(d, 60); await d.p.screenshot({ path: S + 'p-zoom.png' }); await d.g('game.orbit.zoom=0')
  await d.p.waitForTimeout(400); await d.p.locator('#b-view').tap(); await d.p.waitForTimeout(150); ok('view button opens the cockpit', await d.g('!game.jet.visible||game.inCockpit')); await run(d, 40); await d.p.screenshot({ path: S + 'p-cockpit.png' }); await d.p.locator('#b-view').tap(); await d.p.waitForTimeout(150); ok('and closes it', !await d.g('game.inCockpit'))
  await d.p.locator('#b-menu').tap(); await d.g('game.auto=true'); await d.p.waitForTimeout(300); const a = await d.g('game.f.pos.z'); await d.p.waitForTimeout(400); ok('menu pauses', a === await d.g('game.f.pos.z'))
  await d.p.screenshot({ path: S + 'p-menu.png' })
  await d.p.locator('#m-flip').tap(); ok('flip', await d.g('game.pad.flip')); await d.p.locator('#s-tilt').tap(); await d.p.waitForTimeout(8000)
  ok('no sensor falls back to stick', !await d.g('game.pad.tilting') && await d.p.locator('#s-stick').isChecked(), await d.p.locator('#note').textContent()); await d.p.locator('#m-close').tap()
}
async function tilt() { // landscape, top of phone to the left: beta 0, gamma -60 is a comfortable hold
  const d = await phone(844, 390, () => { window.ori = { beta: 0, gamma: -60 }; Object.defineProperty(screen.orientation, 'angle', { get: () => 90 }); setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientation', window.ori)), 30)
    DeviceMotionEvent.requestPermission = async () => { window.asked = (window.asked || 0) + 1; return 'granted' } })
  await d.p.touchscreen.tap(400, 150); await d.p.locator('#b-menu').tap(); await d.p.locator('#s-tilt').tap(); await d.p.waitForTimeout(700)
  ok('tilt turns on', await d.g('game.pad.tilting && window.asked === 1')); await d.p.screenshot({ path: S + 'p-tilt.png' }); await d.p.locator('#m-close').tap()
  const hold = async (o, n) => { await d.g(`window.ori=${JSON.stringify(o)}; game.auto=false; game.f.reset(game.f.pos.clone().set(1800,400,900),0)`); await d.p.waitForTimeout(150); await run(d, n) }
  await hold({ beta: 0, gamma: -60 }, 60); ok('neutral flies level', Math.abs(await d.g('game.f.bank')) < .05 && Math.abs(await d.g('game.f.vel.y')) < 15)
  await hold({ beta: 25, gamma: -60 }, 90); const r = await d.g('game.f.bank'); await hold({ beta: -25, gamma: -60 }, 90); const l = await d.g('game.f.bank'); ok('tilts bank opposite ways', r * l < -.1, `${r.toFixed(2)} ${l.toFixed(2)}`)
  ok('right edge down banks right', r > 0)
  await hold({ beta: 0, gamma: -80 }, 40); ok('top towards you lifts nose', await d.g('game.f.vel.y') > 10, (await d.g('game.f.vel.y')).toFixed(0)); await hold({ beta: 0, gamma: -40 }, 40); ok('top away drops nose', await d.g('game.f.vel.y') < -10)
  await d.p.reload(); await d.p.waitForTimeout(900); await d.p.touchscreen.tap(400, 150); await d.p.waitForTimeout(700); ok('tilt remembered after reload', await d.g('game.pad.tilting'))
}
async function portrait() { for (const [w, h] of [[390, 844], [360, 640], [667, 320]]) { const d = await phone(w, h); await d.p.touchscreen.tap(w / 3, 150); await d.g('game.auto=false'); await run(d, 60)
  const o = await d.g(`(()=>{const r=[...document.querySelectorAll('#pad>*')].map(e=>[e.id,e.getBoundingClientRect()]),bad=[];r.forEach(([i,a],k)=>{if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)bad.push(i+' off');r.slice(k+1).forEach(([j,b])=>{if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)bad.push(i+'/'+j)})});return bad.join()})()`)
  ok(`layout ${w}x${h}`, !o, o); await d.p.screenshot({ path: S + `p-${w}.png` }) } }
await Promise.all([touch(), tilt(), portrait()])
console.log('failures', fail); await b.close()
