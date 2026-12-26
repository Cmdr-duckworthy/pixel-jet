// Checks for the F-22, the F-35B and the SR-72 in the built game. Saves staged pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const c = await b.newContext({ viewport: { width: 960, height: 540 } }), p = await c.newPage(), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => writeFileSync(`${process.env.HOME}/shots/j-${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) x.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL().split(',')[1] })), 'base64'))
for (const i of [4, 5, 6]) { if (i === 4) await p.click('#t-make'); await p.click(i === 4 ? '#t-start' : 'body', { force: true }).catch(() => {}); await p.locator(`[name=pick][value="${i}"]`).check({ force: true }); await shot('park' + i) }
await g(() => { game.weather.hold = 0; game.play(4); game.auto = false; game.setHeat(0)
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.key = c => { dispatchEvent(new KeyboardEvent('keydown', { code: c, cancelable: true })); dispatchEvent(new KeyboardEvent('keyup', { code: c })) }
  window.air = (ride, x, y, z, h = 0) => { game.setRide(ride); game.f.reset(game.f.pos.clone().set(x, y, z), h); game.fx.rearm(); run(30) }
  window.view = (a, e, z = -.7) => { game.orbit.x = a; game.orbit.y = e; game.orbit.zoom = z; game.orbit.idle = 0; run(1); game.orbit.idle = 0 } })
for (const i of [4, 5, 6]) { await g(i => { air(i, 1800, 260, 900, -.3); game.orbit.zoom = -.9; run(40) }, i); await shot('fly' + i); await g(() => view(2.4, .1, -.9)); await shot('front' + i); await g(() => view(1, .9, -.9)); await shot('top' + i) }
await g(() => { air(6, 1800, 260, 900, -.3); game.f.throttle = 1; game.orbit.zoom = -1; run(20); view(2.5, -.75, -1) }); await shot('belly6'); await g(() => view(.5, .1, -1)); await shot('back6')
// Raptor: four missiles, four enemies
await g(() => { air(4, 1800, 400, 900); for (let i = 0; i < 6; i++) game.spawn(game.f, 700); window.place = () => game.fx.foes.forEach((e, i) => e.p.copy(game.f.pos).add({ x: (i - 2) * 90, y: 30, z: i < 5 ? -500 : 500 })); game.fx.swapTo(2); run(40); place() }); await shot('marks')
ok('marks four at most, none behind, none for other weapons', ...await g(() => { const S = game.fx.salvoTargets(game.f.mount), n = S.length === 4 && !S.includes(game.fx.foes[5]); game.fx.swapTo(0); run(40); const o = game.fx.salvoTargets(game.f.mount).length; game.setHeat(0); return [n && !o, [S.length, o]] }))
ok('salvo picks different enemies, the marked ones', ...await g(() => { air(4, 1800, 400, 900); for (let i = 0; i < 3; i++) { const e = game.spawn(game.f, 700); e.p.copy(game.f.pos).add({ x: (i - 1) * 90, y: 0, z: -600 }) } game.fx.swapTo(2); run(40); game.fx.foes.forEach((e, i) => e.p.copy(game.f.pos).add({ x: (i - 1) * 90, y: 0, z: -600 })); const S = game.fx.salvoTargets(game.f.mount); key('KeyF'); const l = game.fx.flying.filter(m => m.life > 0 && m.lock); return [l.length === 4 && new Set(l.map(m => m.lock)).size === 3 && S.length === 3 && l.every(m => S.includes(m.lock)), l.length] }))
await g(() => run(35)); await shot('salvo'); ok('salvo brings enemies down', ...await g(() => { run(300); return [game.fx.foes.length < 3, game.fx.foes.length] })); await g(() => { game.setHeat(0) })
// F-35B over the city
await g(() => { air(5, 67, 150, -1500); key('KeyH'); run(420) }); ok('hovers', ...await g(() => [game.f.hover && game.f.speed < 2 && !game.dead, [game.f.speed, game.f.pos.y]])); await g(() => { run(30); view(.9, -.1, -.9) }); await shot('hover')
await g(() => { game.orbit.x = game.orbit.y = 0; game.fx.swapTo(2); run(60, 'KeyW'); key('KeyF'); run(24, 'KeyW') }); await shot('rockets'); const cut = await g(() => { run(200); return [...game.edits.values()].reduce((a, e) => a + e.blocks.size, 0) }); ok('rockets break things', cut > 0, cut)
await g(() => { game.f.pos.set(1800, 120, 900); game.f.vel.set(0, 0, 0); run(700, 'KeyQ') }); ok('sets down on open ground', ...await g(() => [game.f.landed && !game.dead, [game.f.pos.y, game.floor()]])); await g(() => { key('KeyH'); run(100); view(.8, -.1, -.9) }); await shot('liftoff'); ok('lifts straight up', ...await g(() => [!game.f.landed && game.f.pos.y - game.floor() > 12, game.f.pos.y - game.floor()]))
await g(() => { game.orbit.x = game.orbit.y = 0; key('KeyH'); run(400) }); ok('flies off again', ...await g(() => [!game.dead && !game.f.hovering && game.f.speed > 110, game.f.speed]))
ok('holds a hover in a full storm', ...await g(() => { game.weather.hold = 1; air(5, 1800, 500, 900); key('KeyH'); run(500); const y = game.f.pos.y; let off = 0; for (let i = 0; i < 600; i++) { run(1); off = Math.max(off, Math.abs(game.f.pos.y - y)) } const v = game.f.speed; game.weather.hold = 0; return [!game.dead && game.f.hover && off < 15 && v < 15, [off, v]] }))
// SR-72 flat out
ok('one weapon, and it stays put', await g(() => { air(6, 1800, 700, 900); key('KeyX'); key('Digit3'); run(30); return game.fx.sel === 0 && game.fx.AMMO.length === 1 }))
const T = await g(() => { const s = performance.now(); let worst = 0; for (let i = 0; i < 1500; i++) { const a = performance.now(); run(1, 'KeyE'); worst = Math.max(worst, performance.now() - a) } return { kt: game.f.speed * 3, dead: game.dead, ms: (performance.now() - s) / 1500, worst, ground: game.chunks.size } }); ok('Comet passes 2,300 knots with the world keeping up', T.kt > 2250 && !T.dead && T.ground > 90, T); await shot('fast')
ok('its missile gets ahead of it', ...await g(() => { key('KeyF'); run(60); const m = game.fx.flying.find(m => m.life > 0); return [!!m && m.o.position.distanceTo(game.f.pos) > 40 && m.v.length() > game.f.speed, m && [m.v.length(), game.f.speed]] }))
await g(() => { game.cockpit = true; run(60) }); await shot('fastseat')
// Phone: the hover button, and the stick while hovering
{
  const c = await b.newContext({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true }), q = await c.newPage(); q.on('pageerror', e => ok('no page error', false, e.message)); await q.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await q.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  await q.tap('#t-make'); await q.tap('#t-start'); await q.screenshot({ path: process.env.HOME + '/shots/j-phonepick.png' }); await q.locator('[name=pick][value="5"]').scrollIntoViewIfNeeded(); await q.locator('#t-pick label:has([value="5"])').tap(); await q.tap('#t-play'); await q.evaluate(() => { game.auto = false; for (let i = 0; i < 5; i++) game.step(); game.draw() })
  ok('Lift off button', (await q.textContent('#b-hover')) === 'Lift off'); await q.tap('#b-hover'); await q.evaluate(() => { for (let i = 0; i < 180; i++) game.step(); game.draw() }); ok('phone lifts off', ...await q.evaluate(() => [game.f.hover && game.f.pos.y - game.floor() > 12, game.f.pos.y - game.floor()])); await q.screenshot({ path: process.env.HOME + '/shots/j-phone.png' })
  ok('stick up goes forwards', ...await q.evaluate(() => { game.pad.y = -1; for (let i = 0; i < 90; i++) game.step(); const s = game.f.speed; game.pad.y = 0; return [s > 25 && !game.dead, s] })); await q.tap('#b-hover'); ok('flies on by itself', ...await q.evaluate(() => { for (let i = 0; i < 500; i++) game.step(); return [!game.dead && !game.f.hovering && game.f.speed > 100, game.f.speed] }))
  // The same button for every plane with something of its own to do
  for (const [ride, says, then] of [[46, 'Sweep', 'Spread'], [62, 'Tail up', 'Tail down'], [40 + 10, 'Lift off', 'Fly'], [12, 'Winch', 'Winch']]) {
    const was = await q.evaluate(i => { game.setRide(i); for (let n = 0; n < 5; n++) game.step(); game.draw(); return document.getElementById('b-hover').textContent }, ride); await q.tap('#b-hover')
    const [now, fits, wings] = await q.evaluate(() => { for (let n = 0; n < 90; n++) game.step(); game.draw(); const e = document.getElementById('b-hover'); return [e.textContent, e.scrollWidth <= e.clientWidth && e.scrollHeight <= e.clientHeight, game.f.wings] }); await q.screenshot({ path: process.env.HOME + `/shots/j-act${ride}.png` })
    ok('action button on ' + ride, was === says && (ride === 12 || now === then) && fits && (wings === undefined || wings > .9), [was, now, fits, wings])
  }
  ok('and none for a plane without', await q.evaluate(() => { game.setRide(0); game.step(); game.draw(); return document.getElementById('b-hover').hidden }))
}
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
