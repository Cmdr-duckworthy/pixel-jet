// Controller checks with simulated Xbox and PS5 pads.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
async function check(id, label, old) {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } })
  p.on('pageerror', e => ok('no page error', false, e.message)); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
  await p.addInitScript(id => {
    window.requestAnimationFrame = () => 1; document.hasFocus = () => true
    window.G = { id, connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), rumbles: 0, vibrationActuator: { playEffect: async () => { G.rumbles++ } } }
    window.plugged = false; navigator.getGamepads = () => [null, plugged ? G : null]
    window.hold = (i, v = 1) => { G.buttons[i] = { pressed: v > .1, value: v } }
    window.run = n => { for (let i = 0; i < n; i++) { game.poll(); game.step() } game.draw() }
    window.tap = i => { hold(i); run(1); hold(i, 0); run(1) }
  }, id)
  if (old) await p.addInitScript(() => { const F = HTMLElement.prototype.focus; HTMLElement.prototype.focus = function () { F.call(this) } }) // Chrome before 145 ignores focusVisible
  await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  if (old) { // started with the mouse, then picked up the controller
    await p.click('#t-make'); await p.click('#t-start'); await p.click('#t-play')
    const r = await p.evaluate(() => { plugged = true; run(2); tap(9); const seen = () => { const e = document.activeElement; return getComputedStyle(e.closest('label') ?? e).outlineStyle === 'solid' }, r = [seen()]; for (let i = 0; i < 9; i++) { tap(13); r.push(seen()) } return [menu.open && !document.activeElement.matches(':focus-visible'), ...r] })
    ok(label + ' highlight shows in the pause menu', r.every(Boolean), r.join()); return p.close()
  }
  await p.evaluate(() => { game.play(); game.airborne() })
  const g = f => p.evaluate(f), T = async (n, f) => { const r = await g(f); ok(`${label} ${n}`, r === true || r?.[0] === true, Array.isArray(r) ? r.slice(1).join(' ') : '') }
  await T('ignored until plugged in', () => { game.auto = false; run(5); return game.gp.name === '' })
  const name = await g(() => { plugged = true; run(2); return [game.gp.name, game.fx.news.text] }); ok(`${label} recognised`, name[0] === label, name.join(' / '))
  await p.screenshot({ path: `${process.env.HOME}/shots/g-${label}.png` })
  await T('right trigger speeds up, left slows down', () => { game.f.throttle = .5; hold(7); run(30); const a = game.f.throttle; hold(7, 0); hold(6); run(60); hold(6, 0); return [a > .7 && game.f.throttle < a - .4, a.toFixed(2), game.f.throttle.toFixed(2)] })
  await T('quick double tap: right is full throttle, left shuts it', () => { const r = [], two = (i, gap) => { game.f.throttle = .5; tap(i); run(gap); tap(i); r.push(+game.f.throttle.toFixed(2)) }; two(7, 6); run(30); two(6, 6); run(30); two(7, 30); run(30); game.f.throttle = .5; tap(7); tap(6); r.push(+game.f.throttle.toFixed(2)); run(30); return [r[0] === 1 && r[1] === 0 && r[2] < .6 && Math.abs(r[3] - .5) < .05, r] })
  await T('double tap after lightning waits for the engine, and does nothing in a hover', () => { game.f.throttle = .5; game.f.strike(1); tap(7); tap(7); const off = game.f.throttle; run(70); const back = game.f.throttle; game.setRide(5); game.airborne(); game.f.hover = true; game.f.fan = 1; run(30); const was = game.f.throttle; tap(6); tap(6); const hover = game.f.throttle; game.setRide(0); game.airborne(); run(30); return [off === 0 && back === 1 && was > .3 && hover > .1, off, back, was.toFixed(2), hover.toFixed(2)] })
  await T('F-22: double tap left and hold the nose up, it falls; double tap right kicks it away', () => {
    game.quest.hold = true; game.setRide(4); game.airborne(); const { f } = game, go = n => { for (let i = 0; i < n; i++) { game.poll(); game.step() } }, nose = f.vel.clone(), up = v => { G.axes[1] = v }
    f.reset(f.pos.clone().set(1800, 900, 900), 0); go(30); tap(6); go(5); tap(6); const shut = f.throttle; up(1); go(48); const y = f.pos.y; let slowest = 99
    for (let i = 0; i < 660; i++) { up(Math.max(-1, Math.min(1, (.9 - nose.set(0, 0, -1).applyQuaternion(f.q).y) * 3))); go(1); if (i > 480) slowest = Math.min(slowest, -f.vel.y) }
    const fell = y - f.pos.y; up(0); tap(7); go(5); tap(7); let lit = 0; for (let i = 0; i < 90; i++) { go(1); lit += f.kick > 0 } go(90)
    const r = [shut === 0 && fell > 60 && slowest > 12 && lit > 40 && f.vel.y > -10 && !game.dead, 'fell', fell | 0, 'slowest', slowest | 0, 'kick', lit, 'then climbs', f.vel.y | 0]; game.quest.hold = false; game.setRide(0); game.airborne(); run(30); return r })
  await T('half trigger is gentler', () => { game.f.throttle = .2; hold(7, .5); run(30); hold(7, 0); return [Math.abs(game.f.throttle - .35) < .02, game.f.throttle.toFixed(2)] })
  await T('R1 next, L1 back', () => { const r = []; tap(5); r.push(game.fx.sel); tap(5); r.push(game.fx.sel); tap(4); r.push(game.fx.sel); tap(4); r.push(game.fx.sel); return [r.join() === '1,2,1,0', r] })
  await T('swap rumbles', () => G.rumbles > 0)
  await T('trigger alone takes off', () => { game.setRide(0); G.buttons[7].value = 1; G.buttons[7].pressed = true; run(300); G.buttons[7].value = 0; G.buttons[7].pressed = false; const r = [!game.f.landed && !game.dead && game.f.pos.y > 40, game.f.pos.y | 0]; game.airborne(); run(1); return r })
  await T('stick right banks right, back lifts the nose', () => { G.axes[0] = .8; run(25); G.axes[0] = 0; const bank = game.f.bank; run(200); game.f.reset(game.f.pos.clone().setY(500), 0); G.axes[1] = .9; run(30); G.axes[1] = 0; return [bank * 1 !== 0 && game.f.vel.y > 10, bank.toFixed(2), game.f.vel.y | 0] })
  await T('same way as the D key', () => { game.f.reset(game.f.pos.clone().setY(500), 0); G.axes[0] = 1; run(20); G.axes[0] = 0; const a = game.f.bank; game.f.reset(game.f.pos.clone(), 0); game.keys.add('KeyD'); run(20); game.keys.delete('KeyD'); return [Math.abs(a - game.f.bank) < .02 && Math.abs(a) > .2, a.toFixed(2), game.f.bank.toFixed(2)] })
  await T('drift inside the dead zone does nothing', () => { G.axes = [.1, -.1, .1, .1]; run(3); const i = game.input; const r = !i.roll && !i.pitch && !game.gp.lookX; G.axes = [0, 0, 0, 0]; return r })
  await T('fire button launches, guns hold', () => { run(40); game.fx.rearm(); tap(2); const m = game.fx.missileCount(); hold(0); run(3); const s = game.gp.fire; hold(0, 0); run(1); return [m === 5 && s && !game.gp.fire, m] })
  await T('barrel roll', () => { tap(1); const r = game.f.barrel > 0; run(90); return r })
  await T('view button', () => { tap(3); const r = game.inCockpit; tap(3); return r && !game.inCockpit })
  await T('right stick looks around, pressing it steps the zoom', () => { G.axes[2] = 1; run(15); G.axes[2] = 0; const x = game.orbit.x; tap(11); tap(11); const z = game.orbit.zoom; game.orbit.zoom = 0; return [Math.abs(x) > .3 && z < -.3, x.toFixed(2), z.toFixed(2)] })
  await T('pressing the right stick does what the plane can do, d-pad down has the zoom then', () => { const r = []; for (const [i, of] of [[46, () => game.f.fold], [62, () => game.f.fold], [5, () => +game.f.hover], [50, () => +game.f.hover]]) { game.setRide(i); game.airborne(); run(5); const z = game.orbit.zoom; tap(11); r.push(of() === 1 && game.orbit.zoom === z); tap(13); r.push(of() === 1 && game.orbit.zoom !== z); game.orbit.zoom = 0; tap(11); r.push(of() !== 1) } game.setRide(20); game.f.reset(game.f.pos.clone().setY(150000), 0); game.f.wheels = game.f.landed = false; run(5); hold(11); run(3); r.push(game.f.drifting); hold(11, 0); run(2); r.push(!game.f.drifting); game.setRide(0); game.airborne(); run(5); return [r.every(Boolean), ...r] })
  await T('d-pad up fires chaff once, then reloads', () => { tap(12); const a = game.fx.chaff.ready; run(20); tap(12); const b = game.fx.chaff.ready; return [a < .1 && b > a, a, b] })
  await T('menu opens, d-pad and bottom button tick a box, right button closes', () => { tap(9); const o = menu.open; document.querySelector('[data-tab=settings]').click(); document.getElementById('m-flip').focus(); tap(15); const id = document.activeElement.id, was = document.activeElement.checked; tap(0); const changed = document.activeElement.checked !== was; tap(0); tap(1); return [o && id === 'm-sound' && changed && !menu.open, id, changed] })
  await T('closing the menu does not fire', () => !game.gp.fire && !(game.f.barrel > 0))
  await T('pause menu: down and up go one row at a time, sideways moves along it', () => {
    const at = () => document.activeElement.id || (document.activeElement.name ?? '') + (document.activeElement.value ?? ''), r = []; tap(9); document.querySelector('[data-tab=settings]').click(); document.getElementById('m-engine').focus()
for (const i of [13, 13, 13, 13, 13, 13, 12, 12, 12, 12, 12, 12]) { tap(i); r.push(at()) }
    document.querySelector('[data-tab=ride]').click(); document.querySelector('[name=pick]').focus(); for (const i of [13, 15, 15, 12, 14]) { tap(i); r.push(at()) } tap(1); tap(1)
    return [r.join().replaceAll('m-box', 'm-restart') === 'm-auto,m-full,seasonwinter,m-cheats,,m-close,,m-log,seasondate,m-roll,m-effects,m-flip,pick6,pick10,pick46,pick4,pick1' && !menu.open, r] })
  await T('the bumpers turn the pause pages, also from the vehicles, and leave the kinds of vehicle alone', async () => { const wait = () => new Promise(r => setTimeout(r, 300)), page = () => document.querySelector('#m-tabs .on').textContent, kind = () => document.querySelector('#g-tabs .on').textContent, r = []; tap(9); await wait(); const k = kind(); r.push(page()); tap(5); await wait(); r.push(page()); tap(5); await wait(); r.push(page()); tap(4); await wait(); r.push(page()); tap(4); await wait(); r.push(page()); tap(5); await wait(); tap(7); await wait(); r.push(page(), kind() === k); tap(1); await wait(); if (menu.open) tap(1); await wait(); return [r.join() === 'Map,Vehicle,Settings,Vehicle,Map,Vehicle,true', r] })
  await T('the d-pad reaches the kinds of vehicle, and picks a tank', () => { tap(9); tap(5); const on = () => document.activeElement; let n = 0; while (!on().closest('#g-tabs') && n++ < 40) tap(12); while (on().textContent !== 'Ground, sea' && n++ < 60) tap(15); tap(0); const tab = document.querySelector('#g-tabs .on').textContent; n = 0; while (on().name !== 'pick' && n++ < 20) tap(13); tap(0); run(10); return [tab === 'Ground, sea' && !!game.f.tank && !menu.open, tab, n, on().id || on().name] })
  await T('tank: stick or trigger drives, stick turns', () => { const at = () => game.f.pos.clone(); let a = at(); G.axes[1] = -1; run(60); G.axes[1] = 0; const d1 = at().distanceTo(a); run(90); a = at(); hold(6); run(60); hold(6, 0); const back = game.f.v; run(90); const y = game.f.yaw; G.axes[0] = 1; run(40); G.axes[0] = 0; return [d1 > 8 && back < -5 && game.f.yaw > y + .15, d1.toFixed(1), back.toFixed(1), (game.f.yaw - y).toFixed(2)] })
  await T('tank: right stick aims, R1 swaps, square fires', () => { const y = game.f.aimYaw, p = game.f.aimPitch; G.axes[2] = 1; G.axes[3] = -.7; run(20); G.axes[2] = G.axes[3] = 0; const r = [game.f.aimYaw - y, game.f.aimPitch - p]; tap(5); run(40); tap(2); const n = game.fx.missileCount(); tap(1); return [r[0] > .3 && r[1] > .05 && game.fx.sel === 2 && n < 6, r.map(v => v.toFixed(2)), n] })
  await T('d-pad left answers a call, and only turns the nose otherwise', () => { game.setRide(0); game.airborne(); game.quest.hold = true; game.quest.stage = null; run(2); hold(14); run(5); const yaw = game.input.yaw; hold(14, 0); run(2); const none = game.quest.stage; for (let i = 0; i < 9 && !game.offer(game.f); i++); run(30); const z = game.f.pos.z; tap(14); const s = game.quest.stage; run(200); const open = game.quest.open; tap(14); return [yaw === -1 && none === null && s === 'go', yaw, none, s, open] })
  await p.evaluate(() => { game.quest.stage = null; while (!game.offer(game.f)); run(30) }); await p.screenshot({ path: process.env.HOME + '/shots/g-call.png' })
  await T('unplugging lets go of everything', () => { G.axes[0] = 1; hold(0); run(3); plugged = false; run(2); return !game.gp.name && !game.gp.fire && !game.gp.x })
  await p.close()
}
await Promise.all([check('Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'XBOX'), check('DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)', 'PS5'), check('Xbox 360 Controller (XInput STANDARD GAMEPAD)', 'XBOX in an older browser after the mouse:', true)])
// Space, from behind and from the seat, on a controller and on keys: loops and rolls all the way round, stays the way it is left, comes upright near the ground
{
  const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', e => ok('no page error', false, e.message))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; window.G = { id: 'Xbox 045e', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.plugged = true; navigator.getGamepads = () => [plugged ? G : null] })
  await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  for (const how of ['controller', 'keys']) for (const seat of [false, true]) {
    const r = await p.evaluate(([how, seat]) => {
      plugged = how === 'controller'; game.showTitle(); game.poll(); game.play(14); game.auto = false; game.quest.hold = true; const f = game.f, V = (x, y, z) => f.pos.clone().set(x, y, z), up = () => +V(0, 1, 0).applyQuaternion(f.q).y.toFixed(2)
      const go = (x, y, n) => { let low = 1, nose = 1; G.axes = plugged ? [x, y, 0, 0] : [0, 0, 0, 0]; if (!plugged) { game.keys.clear(); if (x) game.keys.add(x > 0 ? 'KeyD' : 'KeyA'); if (y) game.keys.add(y > 0 ? 'KeyS' : 'KeyW') } const was = V(0, 0, -1).applyQuaternion(f.q); for (let i = 0; i < n; i++) { game.poll(); game.step(); low = Math.min(low, up()); nose = Math.min(nose, V(0, 0, -1).applyQuaternion(f.q).dot(was)) } game.draw(); return [low, +nose.toFixed(2)] }
      const fresh = () => { game.airborne(); f.wheels = f.landed = false; f.reset(V(60000, 90000, 60000), 0); f.throttle = .5; go(0, 0, 40) }
      fresh(); game.cockpit = seat; const pull = go(0, 1, 420), l = { pull }; fresh(); l.roll = go(1, 0, 150); fresh(); go(1, 0, 63); const a = up(); go(0, 0, 200); l.left = [a, up()]
      f.pos.set(20000, 400400, 20000); game.levelling.on = true; go(0, 0, 200); l.back = up(); game.levelling.on = game.cockpit = false; return l
    }, [how, seat]), n = `space, ${how}${seat ? ', from the seat' : ''}: `
    ok(n + 'pulled back it loops right over', r.pull[0] < -.9 && r.pull[1] < -.9, JSON.stringify(r)); ok(n + 'sideways it rolls, nose where it was', r.roll[0] < -.9 && r.roll[1] > .9); ok(n + 'let go on its back it stays there', r.left[0] < -.5 && r.left[1] < -.5); ok(n + 'near the ground it comes upright', r.back > .5)
  }
  await p.close()
}
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
