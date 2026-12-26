// The A-10: far and away the strongest gun, with the B-25 second, both hard to bring down, and it takes off, lands and flies. Saves pictures to ~/shots
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(), g = (f, a) => p.evaluate(f, a); p.setDefaultTimeout(120000)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text().slice(0, 300)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/a10-${n}.png` }) }
await p.click('#t-make'); await p.click('#t-start'); await p.locator('[name=pick][value="10"]').check({ force: true }); await shot('park')
await g(() => { game.play(10); game.auto = false; game.quest.hold = true; game.weather.hold = 0
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.air = (ride, y = 200) => { game.setRide(ride); game.f.reset(game.f.pos.clone().set(1800, 0, 900), -.3); game.updateWorld(game.f.pos, 0, 999); game.f.pos.y = game.floor() + y; game.fx.rearm(); run(30) }
  window.view = (a, e, z = -1) => { game.orbit.x = a; game.orbit.y = e; game.orbit.zoom = z; game.orbit.idle = 0; run(40); game.orbit.x = a; game.orbit.y = e; game.orbit.idle = 0; run(1) }
  // Steps of steady fire until something with this much hull, dead ahead, is gone
  window.kill = (ride, hp) => { air(ride); const off = game.f.pos.clone().set(0, 0, -200), e = { p: off.clone(), v: game.f.vel.clone(), hp, foe: true, o: { quaternion: game.f.q.clone(), visible: true } }; game.fx.foes.push(e); let n = 0; for (; n < 600 && e.hp > 0; n++) { e.p.copy(off).applyQuaternion(game.f.q).add(game.f.pos); run(1, 'Space') } game.fx.foes.splice(game.fx.foes.indexOf(e), 1); run(120); return n }
  window.hull = ride => { air(ride); const was = game.fx.player.hp; game.fx.hurt(20); return was - game.fx.player.hp } })
let s = await g(() => { const ground = game.f.landed; run(480, 'KeyE', 'KeyS'); return [ground, game.f.pos.y - game.floor(), game.dead] }); ok('takes off from the airstrip', s[0] && s[1] > 15 && !s[2], s)
await g(() => air(10)); await shot('fly'); await g(() => view(2.5, 0)); await shot('front'); await g(() => view(.7, .35)); await shot('side'); await g(() => { game.orbit.x = game.orbit.y = game.orbit.zoom = 0; run(60) })
s = await g(() => [0, 1, 4, 5, 6, 7, 8, 9, 10].map(i => [i, kill(i, 60), hull(i)])); const most = Math.min(...s.slice(0, 7).map(r => r[1])), bomber = s[7], hog = s[8]
ok('the A-10 shoots hardest, then the B-25', hog[1] < bomber[1] * .6 && bomber[1] < most * .8, s); ok('and both take less damage than any other plane', Math.max(hog[2], bomber[2]) < Math.min(...s.slice(0, 7).map(r => r[2])), s.map(r => r[2]))
// Steps of fire from the same spot until six blocks of the same building are gone
s = await g(() => [0, 10].map(ride => { game.setRide(ride); const f = game.f, p = f.pos.clone().set(100, 0, -1300); game.resetWorld(); game.updateWorld(p, 0, 999)
  const B = [...game.chunks.values()].flatMap(c => c.buildings).sort((a, b) => b.alive - a.alive).find(B => { for (let z = 6; z < 180; z += 6) for (const x of [-8, 0, 8]) if (game.solid((B.x + B.x1) / 2 + x, B.y + B.ny * 6 - 6, B.z1 + z)) return false; return true }), gone = () => [...game.edits.values()].reduce((n, e) => n + e.blocks.size, 0)
  f.landed = false; let n = 0; for (; n < 300 && gone() < 6; n++) { f.pos.set((B.x + B.x1) / 2, B.y + B.ny * 6, B.z1 + 160); f.q.set(0, 0, 0, 1); f.vel.set(0, 0, -100); f.throttle = .5; game.keys.add('Space'); game.step() } game.keys.delete('Space'); return n })); ok('and tears buildings apart faster', s[1] < s[0] * .7, s)
await g(() => { air(10, 60); game.f.q.multiply(game.f.q.clone().set(-.12, 0, 0, .99)).normalize(); view(.35, .12, -.6); for (let i = 0; i < 30; i++) { run(1, 'Space'); game.orbit.idle = 0 } game.keys.add('Space'); run(1) }); await shot('firing'); await g(() => { game.keys.delete('Space'); game.orbit.x = game.orbit.y = game.orbit.zoom = 0; run(200) })
await g(() => { air(10); game.cockpit = true; run(60) }); await shot('seat'); await g(() => { game.keys.add('Space'); run(20) }); await shot('seat-firing'); await g(() => { game.keys.delete('Space'); game.cockpit = false; run(40) })
s = await g(() => game.fx.AMMO.map(a => a.name).join()); ok('homing, strike and carpet', s === 'HOMING,STRIKE,CARPET', s)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
