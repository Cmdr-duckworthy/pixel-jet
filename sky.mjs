// The day: pictures of each time from the air, at the airstrip and over the city, and that the clock runs and comes round.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); let failures = 0
const ok = (n, v, x = '') => { if (!v) failures++; console.log(v ? 'ok  ' : 'FAIL', n, x) }
p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && (failures++, console.log('CONSOLE', m.text().slice(0, 900))))
p.on('pageerror', e => { failures++; console.log('PAGEERROR', e.message) })
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
await p.evaluate(() => { game.play(0); game.auto = false; window.run = n => { for (let i = 0; i < n; i++) game.step() }
  window.at = (x, y, z, h = 0) => { for (let i = 0; i < 2; i++) { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.f.throttle = .6; run(i ? 40 : 150) } } })
const only = process.argv.slice(2), times = { golden: 60, sunset: 150, dusk: 200, night: 350, dawn: 505, day: 600 }
const light = async () => p.evaluate(() => { game.draw(); const c = document.createElement('canvas'); c.width = 64; c.height = 36; const g = c.getContext('2d'); g.drawImage(document.getElementById('gl'), 0, 0, 64, 36); const d = g.getImageData(0, 0, 64, 36).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / (64 * 36 * 3) })
const seen = {}
for (const [name, at] of Object.entries({ air: [0, 230, 1000], strip: [0, 130, 700], city: [100, 190, -1900], sea: [1800, 190, 900] })) {
  await p.evaluate(a => window.at(...a), at)
  for (const [n, t] of Object.entries(times)) {
    if (only.length && !only.includes(n)) continue
    await p.evaluate(t => { game.setClock(t); run(1) }, t); seen[name + n] = await light(); await p.screenshot({ path: `${process.env.HOME}/shots/sky-${name}-${n}.png` })
  }
}
if (!only.length) {
  ok('night is darker than sunset, but not black', seen.airnight < seen.airsunset * .6 && seen.airnight > 18, [seen.airsunset, seen.airnight, seen.airday].map(Math.round))
  ok('time passes while you play', await p.evaluate(() => { game.setClock(100); run(120); return Math.abs(game.clock.t - 102) < .01 }))
  ok('a day comes round to golden hour', await p.evaluate(() => { game.setClock(719.99); run(2); return game.clock.t < 1 && game.clock.dark === 0 }))
}
console.log('failures', failures); await b.close()
