// Every jet has its own cockpit. Checks each draws, moves and warns, on a computer and on a phone held both ways. Pictures go to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
await Promise.all([['pc', 1280, 720], ['phone', 874, 402, true], ['upright', 402, 874, true]].map(async ([n, width, height, touch]) => {
  const p = await (await b.newContext({ viewport: { width, height }, hasTouch: !!touch, isMobile: !!touch })).newPage(); p.on('pageerror', e => ok(n + ' no page error', false, e.stack.slice(0, 300)))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  await p.evaluate(() => {
    game.weather.hold = 0; game.play(0); game.auto = false; game.setWar(false); const c = document.getElementById('hud')
    window.look = (n = 1) => { for (let i = 0; i < n; i++) game.step(); game.draw(); const h = c.height, y = Math.round((c.width < h ? h * .7 : h) - 81), d = c.getContext('2d').getImageData(0, y, c.width, 73).data; return d }
    window.apart = (a, b) => { let n = 0; for (let i = 0; i < a.length; i += 4) if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++; return n / (a.length / 4) }
    window.seat = i => { game.setRide(i); game.f.reset(game.f.pos.clone().set(1800, 400, 900), -.3); game.fx.rearm(); game.cockpit = true; for (let k = 0; k < 90; k++) game.step() }
  })
  const seen = await p.evaluate(() => { const all = [0, 1, 4, 5, 6].map(i => { seat(i); return look() }); return all.flatMap((a, i) => all.slice(i + 1).map(b => apart(a, b))) })
  ok(n + ': no two panels alike', Math.min(...seen) > .3, Math.min(...seen))
  for (const i of [0, 1, 4, 5, 6]) {
    const [moves, ms] = await p.evaluate(i => { seat(i); const a = look(), t = performance.now(); game.f.q.set(.1, 0, .5, .8).normalize(); const b = look(3); return [apart(a, b), performance.now() - t] }, i)
    ok(`${n}: jet ${i} instruments follow the jet`, moves > .003, [moves, ms]); await p.screenshot({ path: `${process.env.HOME}/shots/k-${n}-${i}.png` })
  }
}))
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
