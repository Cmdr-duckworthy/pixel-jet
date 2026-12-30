// Phone checks: real multi-touch through the browser, simulated tilt sensor, both orientations.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const S = process.env.HOME + '/shots/'
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
async function phone(w, h, init) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }), p = await c.newPage(); p.setDefaultTimeout(120000)
  p.on('pageerror', e => ok('no page error', false, e.message)); p.on('console', m => m.type() === 'error' && !/navigator.vibrate/.test(m.text()) && ok('no console error', false, m.text()))
  if (init) await p.addInitScript(init)
  await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(500); await p.evaluate(() => { game.play(); game.airborne() }); await p.waitForTimeout(400)
  const cdp = await c.newCDPSession(p), pts = new Map()
  const at = async (sel, dx = 0, dy = 0) => { const r = await p.locator(sel).boundingBox(); return { x: r.x + r.width / 2 + dx, y: r.y + r.height / 2 + dy } }
  const send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: [...pts].map(([id, q]) => ({ id, ...q })) })
  const rest = async (dx = 0, dy = 0) => { const r = await p.locator('#stick').boundingBox(); return { x: r.x + 80 + dx, y: r.y + r.height - 78 + dy } }
  return { p, at, rest, g: e => p.evaluate(e), down: async (id, q) => { pts.set(id, q); await send('touchStart') }, move: async (id, q) => { pts.set(id, q); await send('touchMove') }, up: async id => { pts.delete(id); await send(pts.size ? 'touchMove' : 'touchEnd') } }
}
const pull = async (d, dx, dy) => { await d.down(1, await d.rest()); await d.move(1, await d.rest(dx, dy)) }
const run = (d, n) => d.g(`game.auto=false; for(let i=0;i<${n};i++) game.step(); game.draw()`)

async function touch() {
  const d = await phone(844, 390)
  await d.p.screenshot({ path: S + 'p-start.png' })
  await d.p.touchscreen.tap(400, 150); await d.p.waitForTimeout(500); const z = await d.g('game.f.pos.z'); await d.p.waitForTimeout(500); ok('flies on', await d.g('game.f.pos.z') < z)
  await d.g('game.auto=false; game.levelling.on=true; game.orbit.x=game.orbit.y=0')
  ok('starts pointing', await d.g('game.pad.point'))
  await pull(d, 45, 0); await d.down(2, await d.at('#b-guns')); await run(d, 90)
  const bank = await d.g('game.f.bank'), y0 = await d.g('game.f.pos.y'), h0 = await d.g('Math.atan2(game.f.vel.x,-game.f.vel.z)'); ok('stick banks while guns fire', bank > .6 && bank < 1.52 && await d.g("game.keys.has('Space')"), bank.toFixed(2))
  await run(d, 90); const h1 = await d.g('Math.atan2(game.f.vel.x,-game.f.vel.z)'); ok('turns right without sinking', Math.sin(h1 - h0) > .4 && Math.abs(await d.g('game.f.pos.y') - y0) < 25, [(h1 - h0).toFixed(2), (await d.g('game.f.pos.y') - y0).toFixed(0)])
  await d.p.screenshot({ path: S + 'p-play.png' })
  await d.up(1); await d.up(2); await d.p.waitForTimeout(100); ok('guns stop', !await d.g("game.keys.has('Space')")); await run(d, 120); ok('levels on release', Math.abs(await d.g('game.f.bank')) < .15 && Math.abs(await d.g('game.f.vel.y')) < 8, (await d.g('game.f.bank')).toFixed(2))
  await pull(d, 0, -30); await run(d, 90); ok('push up climbs', await d.g('game.f.vel.y/game.f.speed') > .3, (await d.g('game.f.vel.y/game.f.speed')).toFixed(2)); await d.p.screenshot({ path: S + 'p-climb.png' }); await d.up(1)
  await d.down(2, await d.at('#throttle', 0, 45)); await d.up(2); ok('the throttle slides down', await d.g('game.f.throttle') < .3); await pull(d, 0, 54); const low = await d.g(`(()=>{let l=1e9;for(let i=0;i<900;i++){game.step();l=Math.min(l,game.f.pos.y-game.floor())}return [l|0,game.dead,game.f.speed|0,game.f.landed]})()`); ok('holding down never hits the ground: it lands', !low[1], low); await d.up(1); await run(d, 300); ok('stands still when let go', await d.g('game.f.landed ? game.f.v < 1 : game.f.pos.y > game.floor()'))
  await d.down(1, await d.at('#throttle', 0, -70)); ok('throttle slides', await d.g('game.f.throttle') > .9); await d.up(1)
  await d.down(1, await d.at('#b-missile')); await d.up(1); ok('missile', await d.g('game.fx.missileCount()') === 5)
  await d.down(1, await d.at('#b-swap')); await d.up(1); ok('tap swaps', await d.g('game.fx.sel') === 1)
  await d.down(1, await d.at('#b-swap')); await d.move(1, await d.at('#b-swap', 0, -56)); await d.up(1); ok('flick ratchets twice', await d.g('game.fx.sel') === 3) // from the second of four to the last
  await d.g("game.setRide(0)"); await run(d, 20); await pull(d, 0, -50); await run(d, 330); ok('pushing up alone leaves the throttle where it is', await d.g('game.f.landed && !game.f.throttle')); await d.up(1); await d.g("game.setRide(0)"); await run(d, 20); await d.down(1, await d.at('#throttle', 0, -40)); await d.up(1); await run(d, 330); ok('sliding the throttle up takes off', await d.g('!game.f.landed && !game.dead && game.f.pos.y > 40'), await d.g('game.f.throttle.toFixed(2)')); await d.g('game.airborne()')
  await d.p.touchscreen.tap(...Object.values(await d.rest(20))); await d.p.touchscreen.tap(...Object.values(await d.rest(20))); ok('double tap does nothing by itself', !await d.g('game.f.barrel')); await run(d, 90)
  await d.g("document.getElementById('m-roll').click()"); await d.p.touchscreen.tap(...Object.values(await d.rest(20))); await d.p.touchscreen.tap(...Object.values(await d.rest(20))); ok('switched on, double tap rolls', await d.g('game.f.barrel') > 0 && await d.g('game.f.barrelDir') === 1); await run(d, 90)
  // Backflips with a real thumb: 30 degrees off, and slipping back halfway round. Let go on its back it stays there, and up goes over again
  const auto = await d.g('game.levelling.on'); await d.g('game.levelling.on = false'); const top = () => d.g('game.f.pos.clone().set(0,1,0).applyQuaternion(game.f.q).y'); await d.g('game.f.reset(game.f.pos.clone().set(1800,900,900),0)'); await d.p.waitForTimeout(300); await pull(d, 26, -45)
  await run(d, 70); await d.move(1, await d.rest(20, -32)); const on = []; for (let i = 0; i < 24; i++) { await run(d, 5); on.push(await top()); if (on.at(-1) < -.9) break }
  ok('a thumb that slips still goes over', on.at(-1) < -.9, on.at(-1)); await d.up(1); await run(d, 90); ok('let go on its back it stays there', await top() < -.8, await top())
  await pull(d, 0, -48); const again = []; for (let i = 0; i < 40; i++) { await run(d, 10); again.push(await top()) }; ok('and up goes round again', Math.max(...again) > .9 && again.slice(again.findIndex(u => u > .9)).some(u => u < -.9) && !await d.g('game.dead')); await d.up(1); await d.g(`game.levelling.on = ${auto}`)
  // A thumb never pulls perfectly straight, so loop with the stick a little off to each side
  for (const [side, n] of [[0, 'straight'], [14, 'leaning right'], [-14, 'leaning left']]) {
    await d.g('game.f.reset(game.f.pos.clone().set(1800,300,900),0)'); await d.p.waitForTimeout(300); await pull(d, side, -53)
    const u = await d.g(`(()=>{const v=game.f.pos.clone(),up=()=>v.set(0,1,0).applyQuaternion(game.f.q).y;let over=0,done=0,low=1e9,slow=1e9;for(let i=0;i<900&&!done;i++){game.step();low=Math.min(low,game.f.pos.y);slow=Math.min(slow,game.f.speed);if(up()<-.9)over=1;if(over&&up()>.95)done=i/60}return {over,done,low:low|0,slow:slow|0,x:game.f.pos.x-1800|0,dead:game.dead}})()`)
    ok('full loop ' + n, u.over && u.done && !u.dead, JSON.stringify(u)); await d.up(1) }
  await d.g('game.f.reset(game.f.pos.clone().set(1800,400,900),0)'); await d.p.locator('#b-menu').tap(); await d.p.locator('[data-tab=settings]').tap(); await d.p.locator('#s-direct').tap(); await d.p.locator('#m-close').tap(); await d.p.waitForTimeout(300); ok('direct stick picked', await d.g('!game.pad.point')); await pull(d, 0, -45); await run(d, 40); ok('direct: push up climbs too', await d.g('game.f.vel.y') > 20); await d.up(1); await run(d, 60); await pull(d, 60, 0); ok('direct: stick hard over keeps rolling', await d.g(`(()=>{let a=0,p=game.f.bank;for(let i=0;i<240;i++){game.step();a+=Math.atan2(Math.sin(game.f.bank-p),Math.cos(game.f.bank-p));p=game.f.bank}return a})()`) > 6.2); await d.up(1); await run(d, 400); ok('and levels out after', Math.abs(await d.g('game.f.bank')) < .2)
  const x0 = await d.g('game.orbit.x'); await d.down(1, { x: 420, y: 170 }); await d.move(1, { x: 480, y: 170 }); await d.up(1); ok('drag orbits', await d.g('game.orbit.x') < x0)
  const ox = await d.g('game.orbit.x'); await d.down(1, { x: 380, y: 170 }); await d.down(2, { x: 420, y: 170 }); await d.move(1, { x: 320, y: 170 }); await d.move(2, { x: 480, y: 170 }); await d.up(2); await d.up(1)
  ok('pinch out zooms in without orbiting', await d.g('game.orbit.zoom') < -.8 && Math.abs(await d.g('game.orbit.x') - ox) < .1, await d.g('game.orbit.zoom')); await run(d, 60); await d.p.screenshot({ path: S + 'p-zoom.png' }); await d.g('game.orbit.zoom=0')
  await d.p.waitForTimeout(400); await d.p.locator('#b-view').tap(); await d.p.waitForTimeout(150); ok('view button opens the cockpit', await d.g('!game.jet.visible||game.inCockpit')); await run(d, 40); await d.p.screenshot({ path: S + 'p-cockpit.png' }); await d.p.locator('#b-view').tap(); await d.p.waitForTimeout(150); ok('and closes it', !await d.g('game.inCockpit'))
  await d.p.locator('#b-menu').tap(); await d.g('game.auto=true'); await d.p.waitForTimeout(300); const a = await d.g('game.f.pos.z'); await d.p.waitForTimeout(400); ok('menu pauses', a === await d.g('game.f.pos.z'))
  await d.p.screenshot({ path: S + 'p-menu.png' })
  await d.p.locator('[data-tab=settings]').tap(); ok('flip shows on for phones', await d.p.locator('#m-flip').isChecked()); await d.p.locator('#m-flip').tap(); ok('and can be turned off', await d.g('!game.pad.up && !game.pad.flip')); await d.p.locator('#s-tilt').tap(); await d.p.waitForTimeout(8000)
  ok('no sensor falls back to stick', !await d.g('game.pad.tilting') && await d.p.locator('#s-direct').isChecked(), await d.p.locator('#note').textContent()); await d.p.locator('#m-close').tap()
}
async function tank() {
  const d = await phone(844, 390), pos = () => d.g('[game.f.pos.x,game.f.pos.z,game.f.yaw,game.f.aimYaw,game.f.aimPitch]')
  await d.p.touchscreen.tap(400, 150); await d.p.locator('#b-menu').tap(); await d.p.waitForTimeout(150); await d.p.locator('[data-tab=ride]').tap(); await d.p.locator('label:has([name=pick][value="3"])').tap(); await d.p.locator('#t-play').tap(); await d.g('game.auto=false'); await run(d, 30)
  ok('menu puts you in the light tank', await d.g('game.f.tank && game.f.spec.max === 66') && !await d.p.locator('#throttle').isVisible() )
  const a = await pos(); await pull(d, 0, -45); await d.down(2, { x: 420, y: 170 }); await d.move(2, { x: 480, y: 150 }); await run(d, 90); const c = await pos()
  ok('stick up drives forward', Math.hypot(c[0] - a[0], c[1] - a[1]) > 25, Math.hypot(c[0] - a[0], c[1] - a[1]).toFixed(0)); ok('second finger aims right and up while driving', c[3] > a[3] + .15 && c[4] > a[4] + .03); await d.p.screenshot({ path: S + 'p-tank.png' }); await d.up(2); await d.up(1); await d.p.waitForTimeout(300)
  await pull(d, 45, 0); await run(d, 60); ok('stick right turns right', (await pos())[2] > c[2] + .3, [c[2], (await pos())[2]]); await d.up(1); await run(d, 120); ok('stops when released', await d.g('game.f.speed') < 1)
  await d.down(1, await d.at('#b-swap')); await d.up(1); await run(d, 40); await d.down(1, await d.at('#b-missile')); await d.up(1); await run(d, 2); ok('swaps and fires a shell', await d.g('game.fx.sel') === 2 && await d.g('game.fx.missileCount()') < 6, await d.g('game.fx.missileCount()'))
  await d.p.locator('#b-view').tap(); await run(d, 60); await d.p.screenshot({ path: S + 'p-tank-sight.png' }); ok('sight opens', await d.g('game.inCockpit'))
  await d.p.reload(); await d.p.waitForTimeout(700); await d.g('game.play()'); ok('tank remembered after reload', await d.g('game.f.tank === true') && await d.g('game.opts.ride === 3'))
}
async function tilt() { // landscape, top of phone to the left: beta 0, gamma -60 is a comfortable hold
  const d = await phone(844, 390, () => { window.ori = { beta: 0, gamma: -60 }; Object.defineProperty(screen.orientation, 'angle', { get: () => 90 }); setInterval(() => dispatchEvent(new DeviceOrientationEvent('deviceorientation', window.ori)), 30)
    DeviceMotionEvent.requestPermission = async () => { window.asked = (window.asked || 0) + 1; return 'granted' } })
  await d.p.touchscreen.tap(400, 150); await d.p.locator('#b-menu').tap(); await d.p.locator('[data-tab=settings]').tap(); await d.p.locator('#s-tilt').tap(); await d.p.waitForFunction('game.pad.tilting', null, { timeout: 15000 }).catch(() => {})
  ok('tilt turns on', await d.g('game.pad.tilting && window.asked === 1')); await d.p.screenshot({ path: S + 'p-tilt.png' }); await d.p.locator('#m-close').tap()
  const hold = async (o, n) => { await d.g(`window.ori=${JSON.stringify(o)}; game.auto=false; game.f.reset(game.f.pos.clone().set(1800,400,900),0)`); await d.p.waitForTimeout(400); await run(d, n) }
  await hold({ beta: 0, gamma: -60 }, 60); ok('neutral flies level', Math.abs(await d.g('game.f.bank')) < .05 && Math.abs(await d.g('game.f.vel.y')) < 15)
  await hold({ beta: 25, gamma: -60 }, 90); const r = await d.g('game.f.bank'); await hold({ beta: -25, gamma: -60 }, 90); const l = await d.g('game.f.bank'); ok('tilts bank opposite ways', r * l < -.1, `${r.toFixed(2)} ${l.toFixed(2)}`)
  ok('right edge down banks right', r > 0)
  await hold({ beta: 0, gamma: -80 }, 40); ok('top towards you lifts nose', await d.g('game.f.vel.y') > 10, (await d.g('game.f.vel.y')).toFixed(0)); await hold({ beta: 0, gamma: -40 }, 40); ok('top away drops nose', await d.g('game.f.vel.y') < -10, await d.g('[game.f.vel.y, window.ori.gamma, game.input.pitch]'))
  await d.p.reload(); await d.p.waitForTimeout(900); await d.p.tap('#t-make'); await d.p.tap('#t-start'); await d.p.tap('#t-play'); await d.p.waitForTimeout(700); ok('tilt remembered after reload', await d.g('game.pad.tilting'))
}
async function notch() { // the safe areas of an iPhone 16 Pro, on its side and upright
  for (const [w, h, i] of [[874, 402, [0, 62, 21, 62]], [402, 874, [62, 0, 34, 0]], [750, 330, [0, 59, 21, 59]]]) { const d = await phone(w, h), cdp = await d.p.context().newCDPSession(d.p)
    await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: i[0], right: i[1], bottom: i[2], left: i[3] } }); await d.p.setViewportSize({ width: w, height: h - 1 }); await d.p.waitForTimeout(200); await d.p.setViewportSize({ width: w, height: h }); await d.p.waitForTimeout(200); await d.p.touchscreen.tap(w / 2, h / 3); await d.g('game.auto=false'); await run(d, 60)
    for (const ride of [0, 2, 5]) { await d.g(`game.setRide(${ride})`); await run(d, 40)
      const o = await d.g(`(()=>{const c=document.getElementById('gl').getBoundingClientRect(),bad=[];if(c.width!==innerWidth||c.height!==innerHeight||c.left||c.top)bad.push('picture '+[c.width,c.height]);for(const e of document.querySelectorAll('#pad>*')){const r=e.getBoundingClientRect();if(e.offsetWidth&&(r.left<${i[3]}||r.top<${i[0]}||r.right>innerWidth-${i[1]}||r.bottom>innerHeight-${i[2]}))bad.push(e.id)}const g=document.getElementById('gl');if(Math.abs(g.width/g.height-innerWidth/innerHeight)>.01)bad.push('stretched');return bad.join()})()`)
      ok(`fills ${w}x${h}, controls clear of the notch, ride ${ride}`, !o, o); await d.p.screenshot({ path: S + `n-${w}-${ride}.png` })
      await d.g('game.cockpit=true'); await run(d, 60); await d.p.screenshot({ path: S + `n-${w}-${ride}-in.png` }); await d.g('game.cockpit=false') } } }
async function portrait() { for (const [w, h] of [[844, 390], [390, 844], [360, 640], [667, 320]]) { const d = await phone(w, h); await d.p.touchscreen.tap(w / 3, 150); await d.g('game.auto=false'); await run(d, 60)
  const clash = () => d.g(`(()=>{const r=[...document.querySelectorAll('#pad>*')].filter(e=>e.offsetWidth&&e.id!=='hint').map(e=>[e.id,e.getBoundingClientRect()]),bad=[];r.forEach(([i,a],k)=>{if(a.left<0||a.top<0||a.right>innerWidth||a.bottom>innerHeight)bad.push(i+' off');r.slice(k+1).forEach(([j,b])=>{if(a.left<b.right&&b.left<a.right&&a.top<b.bottom&&b.top<a.bottom)bad.push(i+'/'+j)})});return bad.join()})()`)
  let o = await clash(); ok(`layout ${w}x${h}`, !o, o); await d.p.screenshot({ path: S + `p-${w}.png` })
  await d.g('game.setRide(2)'); await run(d, 30); o = await clash(); ok(`tank layout ${w}x${h}`, !o, o); await d.p.screenshot({ path: S + `p-${w}-tank.png` })
  await d.p.locator('#b-menu').tap(); await d.p.waitForTimeout(150); const m = await d.g('[menu.scrollWidth - menu.clientWidth, menu.getBoundingClientRect().width <= innerWidth, menu.scrollHeight - menu.clientHeight, document.getElementById("m-close").getBoundingClientRect().bottom < menu.getBoundingClientRect().bottom]')
  ok(`menu fits ${w}x${h}`, m[0] <= 0 && m[1] && m[3], 'scrolls ' + m[2]); await d.p.screenshot({ path: S + `p-${w}-menu.png` }) } }
async function lost() { // iPhones can take a finger over and never say it lifted; deaf: which events go missing
  const d = await phone(844, 390, () => { window.deaf = []; for (const n of ['pointerup', 'pointercancel', 'lostpointercapture', 'touchend', 'touchcancel']) addEventListener(n, e => { if (deaf.includes(n)) e.stopImmediatePropagation() }, true)
    window.stopped = []; addEventListener('touchend', e => stopped.push(e.defaultPrevented)) })
  const P = "deaf=['pointerup','pointercancel','lostpointercapture'", x = () => d.g('game.pad.x'); await d.g('game.auto=false')
  await d.g(P + ']'); await pull(d, 45, 0); const x1 = await x(); await d.up(1); ok('stick lets go without a pointerup', x1 > .5 && await x() === 0)
  await d.down(1, await d.at('#b-guns')); await d.up(1); ok('guns too', !await d.g("game.keys.has('Space')"))
  await d.g(P + ",'touchend','touchcancel']"); await pull(d, 45, 0); await d.up(1); const x2 = await x(); await d.g('deaf=[]'); await pull(d, -45, 0); const x3 = await x(); await d.up(1); ok('next thumb gets a stuck stick back', x2 > .5 && x3 < -.5 && await x() === 0, [x2, x3])
  await d.g(P + ",'touchend','touchcancel']"); await d.down(1, { x: 420, y: 170 }); await d.up(1); await d.g('deaf=[]'); const [z, o] = await d.g('[game.orbit.zoom, game.orbit.x]')
  await d.down(1, { x: 380, y: 170 }); await d.move(1, { x: 480, y: 170 }); await d.up(1); ok('a lost finger does not turn a drag into a pinch', await d.g('game.orbit.zoom') === z && await d.g('game.orbit.x') < o - .3)
  await d.p.waitForTimeout(600); await d.g('stopped=[]'); for (let i = 0; i < 2; i++) { await d.down(1, await d.at('#b-missile')); await d.up(1) }
  const s = await d.g('stopped'); ok('second tap cannot zoom the page, first still clicks', s.length === 2 && !s[0] && s[1], s)
}
await Promise.all([touch(), lost(), tank(), tilt(), portrait(), notch()])
console.log('failures', fail); await b.close()
