// Checks for the space plane and the station: Mach 4, the thruster, Mach 30, stopping, the way up, landing, leaving, crashing and coming home. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => writeFileSync(`${process.env.HOME}/shots/h-${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) x.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL().split(',')[1] })), 'base64'))
await g(() => {
  game.play(14); game.auto = false; game.setHeat(0); game.weather.hold = 0; game.quest.hold = true; game.turnSeason(3)
  window.V = (x, y, z) => game.f.pos.clone().set(x, y, z)
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.put = (x, y, z, v, dive = 0) => { game.f.reset(V(x, y, z), 0); game.f.q.setFromAxisAngle(V(1, 0, 0), dive); game.f.vel.set(0, 0, -v).applyQuaternion(game.f.q); game.f.speed = v }
  // Somewhere by the station, in its own axes, flying along its strip
  window.by = (x, y, z, v, th = 0) => { const { place, station } = game.halo, f = game.f; f.reset(place(x, y, z), station.a); f.vel.set(0, 0, -v).applyQuaternion(f.q); f.speed = v; f.throttle = th }
  window.here = () => game.halo.local(game.f.pos, V(0, 0, 0))
  window.at = () => { const f = game.f, l = here(); return { ft: Math.round(f.pos.y * 3), mach: +(f.speed / 222).toFixed(2), dead: !!game.dead, landed: f.landed, x: +l.x.toFixed(1), y: +l.y.toFixed(1), z: +l.z.toFixed(1) } }
  // Points the nose at a place and flies there
  window.steer = to => { const f = game.f, m = V(0, 0, 0).subVectors(to, f.pos).normalize(); f.q.slerp(f.q.clone().setFromUnitVectors(V(0, 0, -1), m), .06) }
})
if (process.argv.includes('looks')) {
  for (const [n, x, y, z, t] of [['front', 0, 130, 1500, 0], ['in', 0, 22, 760, 0], ['side', -900, 260, 700, 560], ['below', 300, -350, 900, 0], ['night', 200, 120, 1100, 350], ['far', 0, 900, 9000, 0]]) { await g(([x, y, z, t]) => { game.setClock(t); by(x, y, z, 0); const f = game.f; f.q.setFromRotationMatrix(game.camera.matrixWorld.clone().lookAt(f.pos, game.halo.place(0, 0, 0), V(0, 1, 0))); f.vel.set(0, 0, 0); run(50) }, [x, y, z, t]); await shot(n) }
  await g(() => { game.setClock(0); put(1500, 300, 900, 500); game.f.throttle = 1; run(40) }); await shot('low'); await g(() => { game.orbit.zoom = -1; game.orbit.x = .7; game.orbit.idle = -99; put(1500, 60000, 900, 3000); game.f.throttle = 1; run(60) }); await shot('thruster'); await g(() => { game.f.throttle = 0; game.orbit.x = 2.6; run(40) }); await shot('brakes')
  await g(() => { game.orbit.x = game.orbit.zoom = 0; game.cockpit = true; by(0, 24, 1000, 90, .12); run(70) }); await shot('seat'); await b.close(); process.exit()
}
if (process.argv.includes('phone')) { // an iPhone on its side: only a thumb saying where to go, the throttle does itself
  const c = await b.newContext({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 }), d = await c.newPage(); d.on('pageerror', e => ok('no page error', false, e.message)); await d.goto(`file://${process.env.HOME}/jet/dist/index.html`); await d.waitForTimeout(800)
  const snap = async n => { await d.evaluate(() => game.draw()); await d.screenshot({ path: `${process.env.HOME}/shots/h-p-${n}.png` }) }
  await d.evaluate(() => {
    game.play(14); game.auto = false; game.quest.hold = true; const V = (x, y, z) => game.f.pos.clone().set(x, y, z), clamp = x => Math.max(-1, Math.min(1, x)); window.n = 0
    window.tick = (x, y) => { game.pad.x = x; game.pad.y = -y; game.f.throttle = lever; game.step(); n++ }; window.lever = 1 // the other thumb: nothing works the throttle by itself
    window.thumb = to => { const f = game.f, m = V(0, 0, 0).subVectors(to, f.pos).normalize(), h = Math.atan2(m.x, -m.z) - Math.atan2(f.vel.x, -f.vel.z), up = Math.asin(m.y) - Math.asin(Math.max(-1, Math.min(1, f.vel.y / Math.max(f.speed, 1)))); tick(clamp(Math.atan2(Math.sin(h), Math.cos(h)) * 3), clamp(up * 3)) }
    window.at = () => { const f = game.f, l = game.halo.local(f.pos, V(0, 0, 0)); return { point: game.pad.point, sec: n / 60, ft: Math.round(f.pos.y * 3), v: Math.round(f.speed), dead: !!game.dead, landed: f.landed, x: +l.x.toFixed(1), y: +l.y.toFixed(1), z: +l.z.toFixed(1) } }
  })
  let r = await d.evaluate(() => { while (!game.f.space && !game.dead && n < 9000) tick(0, .85); for (let i = 0; i < 60; i++) tick(0, .85); return at() }); ok('a thumb held up climbs into space', !r.dead && r.ft > 60000, r); await snap('space')
  r = await d.evaluate(() => { const { place } = game.halo; let to; while (!game.dead && n < 16000 && game.f.pos.distanceTo(to = place(0, 90, 1700)) > 150) thumb(to); return at() }); ok('and flies to the station', !r.dead && r.z > 1400, r)
  const down = until => d.evaluate(until => { const { place, local } = game.halo, f = game.f; const V = f.pos.clone(); while (!game.dead && !f.landed && n < 22000 && local(f.pos, V).z > until) { const z = local(f.pos, V).z; thumb(place(0, z > 700 ? 14 : -2, z - 250)) } return at() }, until); await down(1150); await snap('near'); r = await down(-600); ok('and lands on the strip', r.landed && !r.dead, r)
  r = await d.evaluate(() => { lever = 0; for (let i = 0; i < 500; i++) tick(0, 0); return at() }); ok('and stops there', r.landed && r.v === 0 && !r.dead, r); await snap('landed')
  r = await d.evaluate(() => { lever = 1; const f = game.f; let i = 0; while (i++ < 1500 && !game.dead && (f.landed || f.pos.distanceTo(game.halo.station.p) < 1200)) tick(0, f.landed ? 1 : 0); return at() }); ok('and leaves again', !r.landed && !r.dead, r)
  console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
}
let s = await g(() => { const r = {}; for (const [n, y] of [['low', 300], ['high', 9000]]) { put(1500, y, 1500, 700); const f = game.f; for (let i = 0; i < 2400; i++) { f.throttle = 1; f.pos.y = y; f.q.identity(); game.fx.player.hp = 100; run(1) } r[n] = at().mach } return r })
ok('about Mach 4 in the air', s.low > 3.3 && s.low < 4.4 && s.high > 3.6 && s.high < 4.5, s)
// Runway to the station: up, over to it, down to its speed, onto the strip
s = await g(() => {
  game.showTitle(); game.play(14); game.auto = false; game.quest.hold = true; const f = game.f, { place, station } = game.halo; let n = 0, lit = 0, top = 0, log = []
  const on = f.landed; while (f.landed && n++ < 900) { f.throttle = 1; run(1) } const up = n; f.pos.y += 40; while (!f.space && n++ < 9000) { f.throttle = 1; f.q.slerp(f.q.clone().setFromAxisAngle(V(1, 0, 0), 1), .05); run(1) } lit = n
  while (n++ < 20000) { const to = place(0, 60, 1500), d = f.pos.distanceTo(to); if (d < 120) break; steer(to); f.throttle = Math.sqrt(Math.min(1, Math.max(d * .5, 60) / 6700)); run(1); top = Math.max(top, f.speed) }
  return { on, up: up / 60, lit: lit / 60, there: n / 60, top: top / 222, ...at() }
})
ok('from the runway to the station in about a minute', s.on && s.there < 110 && !s.dead && s.z > 1200, s); ok('the thruster gets close to Mach 30 on the way', s.top > 20, s.top)
s = await g(() => { put(0, 60000, 0, 1000); const f = game.f; for (let i = 0; i < 600; i++) { f.throttle = 1; f.pos.y = 60000; run(1) } const fast = f.speed / 222; let n = 0; const from = f.pos.clone(); f.throttle = 0; while (f.speed > 3 && n++ < 3000) { f.throttle = 0; run(1) } return { fast, stop: n / 60, over: from.distanceTo(f.pos) } })
ok('Mach 30, and reverse thrust stops it', s.fast > 29.5 && s.fast < 30.5 && s.stop < 8, s)
// Landing: down onto the strip through the rings, stop, repaired, and the strip carries it along
const land = () => g(() => { by(0, 24, 1000, 110, .125); const f = game.f; let n = 0; f.wheels = false; while (!f.landed && !game.dead && n++ < 1500) { steer(game.halo.place(0, -1, Math.min(560, here().z - 260))); f.throttle = .125; run(1) } const touch = at(); f.q.normalize(); for (let i = 0; i < 900; i++) { f.throttle = 0; run(1) } return { n, touch, ...at() } })
s = await land(); ok('lands on the strip', s.landed && !s.dead && s.mach === 0 && Math.abs(s.x) < 40, s); await shot('landed')
s = await g(() => { const a = here().clone(), w = game.f.pos.clone(); game.fx.player.hp = 40; run(600); const b = here().clone(); return { slid: a.distanceTo(b), moved: w.distanceTo(game.f.pos), hp: game.fx.player.hp, ...at() } })
ok('stays put while the station flies on, and is repaired', s.slid < .5 && s.moved > 2000 && s.hp > 99, s)
s = await g(() => { const f = game.f; let n = 0; while (n++ < 900 && (f.landed || here().z > -900)) { f.throttle = f.landed ? 1 : .2; run(1) } return { n, ...at() } }); ok('takes off out through the rings', !s.landed && !s.dead && s.z < -850, s)
// Nothing goes through it, however fast
for (const [n, x, y] of [['the outer ring', 430, 0], ['the inner ring', 0, 245]]) { s = await g(([x, y]) => { run(200); game.cockpit = true; by(x, y, 2600, 6000, 1); let n = 0; while (!game.dead && n++ < 90) run(1); game.cockpit = false; return { n, ...at() } }, [x, y]); ok('at Mach 27 it hits ' + n, s.dead, s) }
s = await g(() => { run(200); return at() }); ok('and starts again on the station', !s.dead && s.landed && s.ft > 300000 && Math.abs(s.x) < 40, s)
s = await g(() => { game.cockpit = true; by(130, 120, 2600, 6000, 1); let n = 0; while (!game.dead && n++ < 60) run(1); game.cockpit = false; return at() }); ok('between the rings there is room', !s.dead, s)
// Home again, much too fast
s = await g(() => { put(1500, 90000, 1500, 6000, -1.2); const f = game.f; let n = 0, hot = 0; f.throttle = .8; while (f.pos.y > 1800 && n++ < 9000) { f.throttle = f.pos.y > 30000 ? .6 : .3; f.q.setFromAxisAngle(V(1, 0, 0), f.pos.y > 6000 ? -1 : -.3); run(1); hot = Math.max(hot, game.fx.shake) } const down = at(); f.q.identity(); run(600); return { n: n / 60, hot, down, ...at(), chunks: game.chunks.size } })
ok('comes home glowing, at Mach 5 or less', s.hot > .02 && s.down.mach < 5 && !s.dead && s.chunks > 90, s)
s = await g(() => { game.showTitle(); game.play(6); game.auto = false; put(1500, 24000, 1500, 2200, .9); const f = game.f; let top = 0; for (let i = 0; i < 9000; i++) { f.throttle = 1; f.q.setFromAxisAngle(V(1, 0, 0), .9); run(1); top = Math.max(top, f.pos.y * 3) } return { top, end: f.pos.y * 3 } }); ok('the SR-72 can be thrown that high but not stay', s.end < s.top - 500, s)
// Turning against the F-22: seconds for half a circle, and the size of it
s = await g(() => { const r = {}; for (const i of [4, 14]) { game.showTitle(); game.play(i); game.auto = false; for (const v of [150, 400]) { put(1500, 1500, 1500, v); const f = game.f; f.q.setFromAxisAngle(V(0, 0, 1), -1.4); f.throttle = 1; let n = 0; const a = V(0, 0, 0).copy(f.vel).normalize(), at = f.pos.clone(); while (n++ < 1500 && a.dot(V(0, 0, 0).copy(f.vel).setY(0).normalize()) > -.95) { f.throttle = 1; run(1, 'KeyS') } r[i + '@' + v] = [+(n / 60).toFixed(1), Math.round(at.distanceTo(f.pos))] } } return r })
ok('turns tighter than the F-22', s['14@150'][0] <= s['4@150'][0] && s['14@400'][0] < s['4@400'][0], s)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
