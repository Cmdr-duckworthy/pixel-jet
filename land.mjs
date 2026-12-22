// Checks for starting at the airstrip, taking off, landing, repairs and the marker. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => writeFileSync(`${process.env.HOME}/shots/${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) g.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL() })).split(',')[1], 'base64'))
await g(() => {
  game.play(0); game.auto = false
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.at = () => { const f = game.f; return { x: Math.round(f.pos.x), y: +f.pos.y.toFixed(1), z: Math.round(f.pos.z), v: Math.round(f.speed), landed: f.landed, gear: f.gear, hp: Math.round(game.fx.player.hp), dead: !!game.dead } }
  // Comes in towards north over x, z and holds the glide with the same keys a player has
  window.approach = (x, z, y) => { const f = game.f; while (game.dead) run(1); f.reset(f.pos.clone().set(x, y, z), 0); f.throttle = .3; game.fx.player.hp = 40; let n = 0
    while (!f.landed && !game.dead && n++ < 2400) { game.keys.clear(); if (f.speed > 85) game.keys.add('ArrowDown'); else if (f.throttle < .3) game.keys.add('ArrowUp'); if (f.vel.y > -10) game.keys.add('KeyW'); if (f.vel.y < -16) game.keys.add('KeyS'); window.last = [f.pos.y, f.vel.y, f.speed].map(Math.round); game.step() } game.keys.clear() }
})
for (const i of [0, 1]) {
  await g(i => { game.setRide(i); run(60) }, i); let s = await g(() => at()); ok('jet waits on the runway', s.landed && s.v === 0 && s.x === 0 && s.z === -70 && !s.dead, s); await shot('l-start' + i)
  await g(() => run(240, 'ArrowUp')); s = await g(() => at()); ok('throttle alone takes off', !s.landed && !s.dead && s.y > 20, s); await shot('l-off' + i)
  await g(() => run(240)); s = await g(() => at()); ok('climbs away with the wheels up', !s.dead && s.gear === 0 && s.y > 90, s)
}
await g(() => { game.setRide(0); game.cockpit = true; run(90) }); await shot('l-cockpit'); await g(() => { game.cockpit = false })
await g(() => { game.f.reset(game.f.pos.clone().set(700, 260, 900), .3); game.fx.rearm(); run(120); game.fx.hurt(55); run(400) }); let s = await g(() => at()); ok('hull stays damaged in the air', s.hp === 45, s); await shot('l-marker')
await g(() => { game.f.reset(game.f.pos.clone().set(700, 260, 900), -.7); run(60) }); await shot('l-marker2')
await g(() => approach(0, 500, 110)); s = await g(() => at()); ok('lands on the runway', s.landed && !s.dead && s.hp === 40, s); await shot('l-touch')
await g(() => run(60, 'ArrowDown')); await shot('l-roll'); await g(() => run(300)); s = await g(() => at()); ok('stops and repairs', s.v === 0 && s.hp > 40, s); await shot('l-repair')
await g(() => run(300)); s = await g(() => at()); ok('fully repaired', s.hp === 100, s)
await g(() => { run(60, 'ArrowUp'); run(400) }); s = await g(() => at()); ok('flies off again', !s.landed && !s.dead, s)
const wall = await g(() => { const f = game.f; game.setRide(0); f.reset(f.pos.clone().set(100, 18.1, -670), Math.PI / 2); f.settle(Math.PI / 2); let hit = 0, last = 0; for (let i = 0; i < 2400; i++) { if (f.v < 0 && last >= 0) hit++; last = f.v; if (f.throttle < .16) game.keys.add('ArrowUp'); else game.keys.delete('ArrowUp'); if (hit) game.keys.add('KeyD'); game.step() } game.keys.clear(); return { hit, dead: !!game.dead, x: Math.round(f.pos.x), z: Math.round(f.pos.z) } })
ok('bumps a hangar at taxi speed and gets away', wall.hit > 0 && wall.hit < 12 && !wall.dead, wall)
const spots = await g(() => { const r = []; for (let i = 0; i < 24; i++) { const x = -2600 + (i % 6) * 700, z = 1100 + (i / 6 | 0) * 900; approach(x, z, 200); const c = at(), f = game.f; const why = [Math.round(f.pos.x), Math.round(f.pos.z), Math.round(f.speed), +f.gear.toFixed(1), Math.round(f.bank*57), window.last]; if (c.landed) { run(500, 'ArrowDown') } r.push([c.landed, game.dead ? 'crash' : Math.round(game.fx.player.hp), ...c.landed ? [] : why]) } return r })
const wild = spots.filter(s => s[0]); ok("lands on open ground away from the strip, without repairs", wild.length > 4 && wild.filter(s => s[1] === 40).length >= wild.length - 1, spots)
await g(() => { game.setRide(0); game.f.reset(game.f.pos.clone().set(5200, 300, 5000), 0); run(30); game.fx.hurt(60); run(60) }); await shot('l-far')
await g(() => { game.f.reset(game.f.pos.clone().set(5200, 10, 5000), 0); run(400) }); s = await g(() => at()); ok('a crash restarts at the nearest strip', s.x === 6000 && s.z === 5930 && s.landed && s.hp === 100, s); await shot('l-strip2')
await g(() => { game.f.reset(game.f.pos.clone().set(6000, 500, 7400), 0); run(20) }); await shot('l-strip2air')
for (const i of [2, 3]) { await g(i => { game.setRide(i); run(60) }, i); s = await g(() => at()); ok('tank starts beside the airstrip', !s.dead && s.x === 5940, s); await shot('l-tank' + i); await g(() => { game.fx.player.hp = 30; run(120) }); s = await g(() => at()); ok('tank repairs there', s.hp > 60, s) }
console.log('failures', fail); await b.close()
