// The F-22's tilting nozzles on the keyboard, a controller and a phone. The flight itself is checked in test.js. Saves pictures to ~/shots
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
async function open(opts) {
  const p = await (await b.newContext(opts)).newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400)))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  await p.evaluate(() => { game.play(4); game.auto = false; game.quest.hold = true; game.weather.hold = 0; game.setClock(60)
    window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
    window.up = (y = 500) => { game.f.reset(game.f.pos.clone().set(1800, y, 900), 0); game.updateWorld(game.f.pos, 0, 999); run(60) }
    window.nose = () => game.f.vel.clone().set(0, 0, -1).applyQuaternion(game.f.q); window.off = () => Math.round(nose().angleTo(game.f.vel) * 57.3) })
  p.g = (f, a) => p.evaluate(f, a); p.shot = async n => { await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/n-${n}.png` }) }; return p
}
const p = await open({ viewport: { width: 960, height: 540 } }), { g, shot } = p
await g(() => { up(); game.orbit.x = 1.2; game.orbit.zoom = -.8; game.orbit.y = -.2; game.orbit.idle = -99; run(20) }); await shot('level'); await g(() => run(12, 'KeyS')); await shot('pull'); await g(() => { run(10); run(12, 'KeyW') }); await shot('push')
await g(() => { game.orbit.x = game.orbit.y = game.orbit.zoom = 0; up(); run(70, 'KeyQ') }); for (let i = 0; i < 6; i++) { await g(() => run(16, 'KeyS')); await shot('flip' + i) }
let s = await g(() => { up(); run(70, 'KeyQ'); let n = 0; while (nose().z < .8 && n++ < 200) run(1, 'KeyS'); const at = off(), v = Math.round(game.f.speed); run(200, 'KeyE'); return { n, at, v, off: off(), back: game.f.vel.z > 0, speed: Math.round(game.f.speed), dead: game.dead } }); ok('keyboard: Q, then S swings it round, E flies off the other way', s.n < 130 && s.at > 80 && s.off < 25 && s.back && !s.dead, s)
s = await g(() => { up(); let most = 0; for (let i = 0; i < 240; i++) { run(1, 'KeyS', 'KeyE'); most = Math.max(most, off()) } return most }); ok('a loop with power on stays a loop', s < 40, s)
s = await g(() => { up(60); run(70, 'KeyQ'); let most = 0; for (let i = 0; i < 120 && !game.dead; i++) { game.f.wheels = true; run(1, 'KeyS'); most = Math.max(most, off()) } return most }); ok('with the wheels out it only lands', s < 45, s)
s = await g(() => { up(); game.gp.name = 'Xbox'; game.gp.throttle = -1; run(70); game.gp.y = .96; let n = 0; while (nose().z < .8 && n++ < 200) run(1); const at = off(); game.gp.y = 0; game.gp.throttle = 1; run(200); const r = { n, at, off: off(), back: game.f.vel.z > 0 }; up(); game.gp.throttle = -1; run(70); game.gp.y = .8; let most = 0; for (let i = 0; i < 90; i++) { run(1); most = Math.max(most, off()) } game.gp.name = ''; game.gp.y = game.gp.throttle = 0; return { ...r, most } }); ok('controller: only the stick right back does it', s.n < 130 && s.at > 80 && s.off < 25 && s.back && s.most < 40, s)
const q = await open({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true })
for (const seat of [false, true]) {
  s = await q.g(seat => { game.cockpit = seat; up(); const { pad, f } = game, full = pad.flip ? -1 : 1; const lift = pad.up ? 1 : -1; pad.auto = false; f.throttle = 0; run(20); let n = 0; pad.y = -1; run(3); const sign = f.pr > 0 ? -1 : 1; pad.y = sign; while (nose().z < .8 && n++ < 200) run(1); const at = off(); pad.y = 0; run(260); return { n, at, off: off(), back: f.vel.z > 0, v: Math.round(f.speed), auto: pad.auto, bank: +f.bank.toFixed(1), dead: game.dead } }, seat)
  ok(`phone, ${seat ? 'cockpit' : 'outside'}: throttle down and thumb all the way, let go and it flies off that way`, s.n < 150 && s.at > 80 && s.off < 25 && s.back && !s.dead, s)
}
await q.shot('phone'); console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
