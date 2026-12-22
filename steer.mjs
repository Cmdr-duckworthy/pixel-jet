// Point to fly: whichever way the thumb points, the path across the screen must bend that way, from level flight and from a bank.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => ok('no page error', false, e.message))
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(500)
await p.evaluate(() => {
  game.play(0); game.auto = false
  // Fly for a while with the thumb held and see where the jet moved to on a camera that stays where it was
  window.fly = (ride, x, y, bank, secs, h = 900) => {
    if (game.f.spec !== window.last) { game.setRide(ride); window.last = game.f.spec }
    game.airborne(); const f = game.f; f.reset(f.pos.clone().set(1800, h, 900), 0); game.pad.auto = true; game.pad.x = game.pad.y = 0
    if (bank) { game.pad.x = bank; for (let i = 0; i < 90; i++) game.step() } else for (let i = 0; i < 20; i++) game.step()
    const v = f.vel.clone().normalize(), side = v.clone().set(-v.z, 0, v.x).normalize(), over = side.clone().cross(v); let push = 0, most = 0, low = 1e9
    game.pad.x = x; game.pad.y = -y
    for (let i = 0; i < secs * 60; i++) { game.step(); push = Math.min(push, f.g); most = Math.max(most, Math.abs(f.bank)); low = Math.min(low, f.pos.y); if (game.dead) break }
    const w = f.vel.clone().normalize(); game.pad.x = game.pad.y = 0
    return { x: w.dot(side), y: w.dot(over), push, most, low, dead: !!game.dead }
  }
})
const s = Math.SQRT1_2, WAYS = { up: [0, .85], 'up right': [s, s], right: [1, 0], 'down right': [s, -s], down: [0, -1], 'down left': [-s, -s], left: [-1, 0], 'up left': [-s, s] }
for (const ride of [0, 1]) for (const [from, bank] of [['level', 0], ['banked right', .8], ['banked left', -.8]]) for (const [n, [x, y]] of Object.entries(WAYS)) {
  const r = await p.evaluate(a => fly(...a), [ride, x, y, bank, 1.5]), off = Math.abs(Math.atan2(r.x * y - r.y * x, r.x * x + r.y * y)) * 57.3
  ok(`jet ${ride} ${from}: ${n}`, off < 32 && Math.hypot(r.x, r.y) > .2, `off by ${off.toFixed(0)} deg, moved ${Math.hypot(r.x, r.y).toFixed(2)}, bank to ${(r.most * 57.3).toFixed(0)}, least g ${r.push.toFixed(1)}`)
  if (n.startsWith('down ')) ok('  goes past the vertical and never pushes', r.most > 1.6 && r.push > -.3)
}
for (const h of [40, 80, 120, 150, 200, 300]) for (const [n, [x, y]] of Object.entries(WAYS)) if (y < 0 || !y) { const r = await p.evaluate(a => fly(...a), [0, x, y, 0, 8, h]); if (r.dead || r.low < 4) ok(`from ${h} up, ${n} stays off the sea`, false, JSON.stringify(r)) }
ok('ground protection checked', true)
console.log('failures', fail); await b.close()
