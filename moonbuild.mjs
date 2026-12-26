// The moon railgun in career mode: six loads in order, the spacewalk by touch, controller and keys, the line, the first shot. node moonbuild.mjs [0-3] for one part
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let bad = 0; const ok = (name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', name, yes ? '' : more) }
const open = async (o = {}) => {
  const p = await (await b.newContext({ viewport: { width: 800, height: 450 }, ...o })).newPage(); p.on('pageerror', e => ok('no errors', false, e.stack.slice(0, 400)))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto('file:///root/jet/dist/index.html', { timeout: 90000 }); await enter(p); return p
}
const enter = p => p.evaluate(async () => {
  game.auto = false; game.saved.career ? game.logbook() : document.getElementById('t-career').click(); const go = document.querySelector('[data-do=start]') ?? [...document.querySelectorAll('button')].find(e => /continue/i.test(e.textContent)); go?.click()
  for (let i = 0; i < 90 && game.story.open; i++) { document.getElementById('c-a').click(); await new Promise(r => setTimeout(r, 190)) } document.getElementById('office').close()
  window.steps = n => { for (let i = 0; i < n; i++) game.step() }
  window.up = (x = 100, z = 300) => { const f = game.f; f.landed = false; f.reset(f.pos.clone().set(x, 400000 + 420 + game.lunar(x, z), z), 0); f.vel.set(0, 0, -100); f.speed = 100; f.throttle = .1; steps(6) }
  window.rich = moon => { const c = game.career.data; Object.assign(c, { day: 13, flights: 60, own: [7, 8, 12, 13, 10, 1, 15, 14, 18], at: 14, ch: 4, up: 6, moon }); c.met.vale = 1; c.seen.push('vale') }
  window.job = ride => { game.flyJob({ kind: 'moon', at: {}, ride, pay: 1000, title: 'x', who: 'vale' }); steps(150) }
  window.scene = () => { let i = 0; while (game.raise.n && i++ < 6000) game.step(); steps(5) }
})
const walkTo = async (p, drive) => { // steer at the goal until the walk is over
  for (let i = 0; i < 400; i++) {
    const s = await p.evaluate(() => { const w = game.walk; if (!w.on) return null; const x = w.goal.x - w.p.x, y = w.goal.y - w.p.y, z = w.goal.z - w.p.z, yaw = Math.atan2(-x, -z), turn = Math.atan2(Math.sin(yaw - w.yaw), Math.cos(yaw - w.yaw)); return { x: Math.max(-1, Math.min(1, -turn * 2)), y: Math.max(-1, Math.min(1, (Math.atan2(y, Math.hypot(x, z)) - w.pitch) * 2)), step: w.step } })
    if (!s) return i; await drive(s); await p.evaluate(() => steps(12))
  } return 0
}
const only = process.argv[2], parts = [async () => {
  const p = await open(), g = (f, a) => p.evaluate(f, a)
  ok('a new career has no base and no gun', await g(() => game.site.built === 0 && !game.gun.free)); await g(() => rich(0))
  for (let n = 1; n <= 6; n++) {
    await g(n => job(n % 2 ? 14 : 18), n); if (n % 2 === 0) ok(`load ${n}: the Mule starts with it in its arms`, await g(() => game.tow.held))
    ok(`load ${n}: no dropping on the way`, await g(() => !game.tow.ready)); await g(n => up(n === 1 ? 5200 : 100, n === 1 ? -3100 : 300), n)
    ok(`load ${n}: may be dropped over the moon`, await g(() => game.tow.ready), await g(() => game.quest.mark.tag)); await g(() => { game.act('KeyH'); steps(3) })
    ok(`load ${n}: its own scene`, await g(() => game.raise.n) === n + 6); await g(() => scene())
    if (n < 6) { ok(`load ${n}: is there and saved`, await g(n => game.site.built === n && game.career.data.moon === n && !game.gun.free && !game.canRail(game.f), n), JSON.stringify(await g(() => [game.site.built, game.career.data.moon, game.gun.free])))
      if (n === 1) ok('the base is where it came down', await g(() => { const [x, z] = game.career.data.spot; return Math.hypot(x - 5530, z + 3360) < 900 && game.landing.x === x }), JSON.stringify(await g(() => game.career.data.spot)))
      if (n > 1) await g(() => steps(400)) }
    if (n === 3) { const spot = await g(() => game.career.data.spot.join()); await p.reload(); await enter(p); await g(() => up()); ok('half built and where it was after a reload', await g(s => game.site.built === 3 && !game.gun.free && game.career.data.spot.join() === s, spot), JSON.stringify(await g(() => [game.site.built, game.career.data.spot]))) }
  }
  ok('no gun before the cable is in', await g(() => game.walk.on && !game.gun.free && game.career.data.moon === 5)); await g(() => { game.walk.p.copy(game.walk.goal); steps(5); game.walk.p.copy(game.walk.goal); steps(200) })
  ok('then the coils light up', await g(() => game.raise.n) === 13); await g(() => scene()); ok('the gun works', await g(() => game.gun.free && game.career.data.moon === 6 && !game.walk.on))
  ok('and the job is paid', await g(() => game.career.paid === 1000))
  ok('the first shot', await g(() => { const f = game.f; steps(600); f.reset(f.pos.clone().set(0, 400000 + 2, 0), 0); f.landed = true; f.speed = 0; f.vel.set(0, 0, 0); f.throttle = 0; steps(5); if (!game.canRail(f)) return false; game.act('KeyH'); steps(20); return game.gun.on }))
}, async () => { // keys, and the line
  const p = await open(), g = (f, a) => p.evaluate(f, a); await g(() => { rich(5); job(14); up(); game.act('KeyH'); steps(3); scene() }); ok('out of the hatch', await g(() => game.walk.on))
  ok('the line holds', await g(() => { let far = 0; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE' })); const { walk: w, f } = game; w.yaw = -Math.PI / 2; w.p.y += 30; for (let i = 0; i < 3000; i++) { game.step(); w.yaw = -Math.PI / 2; far = Math.max(far, w.p.distanceTo(f.pos)) } dispatchEvent(new KeyboardEvent('keyup', { code: 'KeyE' })); window.far = far; return far > 60 && far < 84 }), await g(() => far))
  ok('H reels in', await g(() => { game.act('KeyH'); steps(300); return game.walk.p.distanceTo(game.f.pos) < 40 && !game.walk.reel && game.walk.on })); ok('nothing hurts', await g(() => !game.dead))
  const key = (code, on) => g(([code, on]) => dispatchEvent(new KeyboardEvent(on ? 'keydown' : 'keyup', { code })), [code, on])
  ok('by keys', await walkTo(p, async s => { await key('KeyD', s.x > .2); await key('KeyA', s.x < -.2); await key('KeyS', s.y > .2); await key('KeyW', s.y < -.2) }) > 0)
}, async () => { // a controller
  const p = await open(), g = (f, a) => p.evaluate(f, a); await g(() => { window.pad = { index: 0, id: 'Xbox Wireless Controller', connected: true, mapping: 'standard', rumbles: 0, vibrationActuator: { playEffect: async () => {} }, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [pad] })
  await g(() => { rich(5); job(18); up(); game.poll(); pad.buttons[13] = { pressed: true, value: 1 }; game.poll(); steps(2); pad.buttons[13] = { pressed: false, value: 0 }; steps(2) }); ok('d-pad down drops the load', await g(() => game.raise.n) === 12, await g(() => game.raise.n)); await g(() => scene())
  ok('by controller', await walkTo(p, s => g(s => { pad.axes[0] = s.x; pad.axes[1] = s.y; game.poll() }, s)) > 0)
}, async () => { // a phone, both ways up
  for (const [w, h] of [[844, 390], [390, 844]]) {
    const p = await open({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true }), g = (f, a) => p.evaluate(f, a), name = w > h ? 'on its side' : 'upright'; await g(() => { rich(5); job(14); up(); game.draw() })
    await p.screenshot({ path: `/root/shots/c-w-${name[0]}drop.png` }); await g(() => { game.act('KeyH'); steps(3); scene(); game.draw() }); await p.screenshot({ path: `/root/shots/c-w-${name[0]}out.png` })
    const c = await p.context().newCDPSession(p), x = w * .2, y = h * .7, touch = (type, dx = 0, dy = 0) => c.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: x + dx, y: y + dy, id: 1 }] }); await touch('touchStart')
    ok('by touch ' + name, await walkTo(p, s => touch('touchMove', s.x * 45, -s.y * 45 * (s.flip ? -1 : 1))) > 0, JSON.stringify(await g(() => [game.walk.p, game.walk.goal, game.walk.yaw, game.walk.pitch]))); await touch('touchEnd')
    await g(() => { steps(100); game.draw() }); await p.screenshot({ path: `/root/shots/c-w-${name[0]}lit.png` }); await p.close()
  }
}]
await Promise.all(parts.filter((_, i) => only === undefined || +only === i).map(f => f())); await b.close(); console.log('failures', bad)
