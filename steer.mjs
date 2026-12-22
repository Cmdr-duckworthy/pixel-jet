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
// A small push already turns, and letting go keeps the climb or dive for a moment before it drifts back to level
{ const r = await p.evaluate(() => fly(0, .3, 0, 0, 3)); ok('a small push turns', Math.asin(r.x) > .35, (Math.asin(r.x) * 57.3 | 0) + ' deg in 3 s') }
for (const y of [.45, -.45]) {
  const r = await p.evaluate(y => { fly(0, 0, y, 0, 2); const a = [], f = game.f; for (const n of [0, 60, 540]) { for (let i = 0; i < n; i++) game.step(); a.push(+(f.vel.y / f.speed).toFixed(2)) } return a }, y)
  ok(`let go at ${y}: holds, then levels`, r[1] / r[0] > .55 && Math.abs(r[2]) < .06, r.join(' '))
}
// The carrier: hold the thumb down towards it, then let go or keep holding
for (const [y, z, h] of [[.5, 400, 110], [.8, 300, 120], [1, 300, 120], [.35, 500, 100], [.6, 700, 200]]) {
  const r = await p.evaluate(([y, z, h]) => { const f = game.f; game.airborne(); f.reset(f.pos.clone().set(1844, h, z), 0); game.updateWorld(f.pos, 0, 999); game.fx.player.hp = 40; game.pad.auto = true; game.pad.x = 0; game.pad.y = y; let n = 0; while (!f.landed && !game.dead && n++ < 1500) game.step(); const at = [Math.round(f.pos.z), +f.pos.y.toFixed(1), Math.round(f.speed)]; game.pad.y = 0; for (let i = 0; i < 260; i++) game.step(); const stood = [f.landed, f.v, Math.round(game.fx.player.hp)]; game.pad.y = -.8; for (let i = 0; i < 300; i++) game.step(); game.pad.y = 0; return { at, stood, dead: !!game.dead, up: !f.landed && f.pos.y > 60 } }, [y, z, h])
  ok(`carrier with the thumb at ${y} from ${h} up`, r.stood[0] && !r.stood[1] && r.stood[2] > 90 && r.up && !r.dead, JSON.stringify(r))
}
console.log('failures', fail); await b.close()
