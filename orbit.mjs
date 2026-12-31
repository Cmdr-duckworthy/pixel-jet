// Straight up (and down), the camera dragged all round: the ride must stay on screen
import { createRequire } from 'node:module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 390, height: 844 } }), errs = []; p.on('pageerror', e => errs.push(e.message))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
await p.evaluate(() => { game.play(0); game.auto = false; game.real.on = false; game.renderer.render = () => {} })
for (const ride of [0, 1, 66, 67]) for (const dir of [1, -1]) {
  const r = await p.evaluate(([ride, dir]) => {
    game.setRide(ride); const f = game.f; const worst = { out: 0, at: null }
    for (const x of [0, 1.6, 3.14, -1.6]) for (const y of [-3, -2.2, -1.5, -.8, -.2, 0, .6, 1.1, 1.8, 2.6]) {
      f.reset(f.pos.clone().set(1800, dir > 0 ? 600 : 4000, 900), 0); f.q.setFromAxisAngle(f.pos.clone().set(1, 0, 0).set(1, 0, 0), dir * Math.PI / 2); f.pos.set(1800, dir > 0 ? 600 : 4000, 900); f.vel.set(0, dir * 200, 0); f.speed = 200; f.sit = false
      game.orbit.x = x; game.orbit.y = y; game.orbit.drag = true
      for (let n = 0; n < 90; n++) { f.q.setFromAxisAngle(f.vel.clone().set(1, 0, 0), dir * Math.PI / 2); f.vel.set(0, dir * 200, 0); f.pos.set(1800, dir > 0 ? 600 : 4000, 900); game.step(); game.draw() }
      const c = game.camera, v = f.pos.clone().project(c), out = Math.max(Math.abs(v.x), Math.abs(v.y), v.z > 1 ? 9 : 0)
      if (out > worst.out) Object.assign(worst, { out: +out.toFixed(2), at: [x, y] })
    }
    game.orbit.drag = false; return worst
  }, [ride, dir])
  ok(`ride ${ride} flying ${dir > 0 ? 'up' : 'down'} stays on screen`, r.out < .9, r)
}
// Phone stick held right back from level: the car goes over the top, the Xtreme too
for (const ride of [66, 67]) ok(`ride ${ride} loops on the phone's stick`, await p.evaluate(ride => {
  game.setRide(ride); const f = game.f, pad = game.pad; pad.on = true; pad.hands = false; pad.x = 0; pad.y = -1
  f.reset(f.pos.clone().set(1800, 900, 900), 0); f.slowly = false; f.speed = 140; f.vel.set(0, 0, -140); f.throttle = f.lever = .8
  let over = false; for (let n = 0; n < 600; n++) { game.step(); over ||= f.pos.clone().set(0, 1, 0).applyQuaternion(f.q).y < -.5 }
  pad.y = 0; pad.on = false; return over
}, ride))
ok('no errors', !errs.length, errs)
console.log('failures', fail); await b.close()
