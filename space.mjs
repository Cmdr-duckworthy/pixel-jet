// Checks for the edge of space: the climb, Mach 6 and Mach 10, the way back down, and the world being there again. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => writeFileSync(`${process.env.HOME}/shots/s-${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) x.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL().split(',')[1] })), 'base64'))
await g(() => { game.play(6); game.auto = false; game.setHeat(0); game.weather.hold = 0; game.quest.hold = true; game.turnSeason(3)
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.put = (x, y, z, v, dive = 0) => { game.f.reset(game.f.pos.clone().set(x, y, z), 0); game.f.q.setFromAxisAngle(game.f.pos.clone().set(1, 0, 0), dive); game.f.vel.set(0, 0, -v).applyQuaternion(game.f.q); game.f.speed = v }
  window.at = () => { const f = game.f; return { ft: Math.round(f.pos.y * 3), mach: +(f.speed / 222).toFixed(2), dead: !!game.dead, chunks: game.chunks.size } } })
const looks = process.argv.includes('looks')
for (const [n, y, v, d, th] of [['1500', 1500, 700, 0], ['2400', 2400, 800, -.3], ['5000', 5000, 900, 0], ['12000', 12000, 1200, 0], ['28000', 28000, 1332, 0], ['down', 28000, 1500, -.5], ['110000', 110000, 2000, -.2], ['burn', 15000, 2100, -.35]]) { await g(([y, v, d]) => { put(1500, y, 1500, v, d); game.updateWorld(game.f.pos, 0, 999); run(40) }, [y, v, d]); await shot(n) }
if (looks) { for (const t of [150, 250, 560]) { await g(t => { game.setClock(t); put(1500, 28000, 1500, 1332); run(40) }, t); await shot('t' + t) } for (const n of [4, 5]) { await g(n => { game.setClock(0); game.turnSeason(n); put(1500, 28000, 1500, 1332); run(40) }, n); await shot('season' + n) } await g(() => { game.turnSeason(3); game.orbit.zoom = -1; game.setClock(560); put(1500, 12000, 1500, 2100, -.3); run(60) }); await shot('hot'); await g(() => { game.cockpit = true; put(1500, 28000, 1500, 1332); run(60) }); await shot('seat'); await b.close(); process.exit() }
// The way up from low down, flat out in a steep climb, then level at cruise and flat out
let s = await g(() => { game.setClock(0); game.turnSeason(3); put(1500, 400, 1500, 420); game.f.throttle = 1; const f = game.f, e = f.q.clone(), a = f.pos.clone().set(1, 0, 0); let n = 0; e.setFromAxisAngle(a, .7); while (f.pos.y < 27000 && n++ < 7200) { f.q.slerp(e, .02); game.keys.add('KeyE'); run(1) } game.keys.delete('KeyE'); return { n, ...at() } })
ok('climbs to 80,000 ft within two minutes', s.ft > 80000 && !s.dead, s); ok('no land is laid out up there', s.chunks < 200, s)
for (const [n, th, lo, hi] of [['cruises at Mach 6', .43, 5.4, 6.6], ['reaches Mach 10', 1, 9.4, 10.6]]) { s = await g(th => { put(1500, 24000, 1500, 1300); const f = game.f; for (let i = 0; i < 5400; i++) { f.throttle = th; f.pos.y = 24000; run(1) } return at() }, th); ok(n, s.mach > lo && s.mach < hi && !s.dead, s) }
// Down again: it glows, and the world is back
s = await g(() => { put(1500, 24000, 1500, 2200, -.6); const f = game.f; let n = 0, hot = 0; while (f.pos.y > 1500 && n++ < 5000) { f.throttle = .1; f.q.setFromAxisAngle(f.pos.clone().set(1, 0, 0), f.pos.y > 4000 ? -.6 : -.25); run(1); hot = Math.max(hot, game.fx.shake) } f.q.identity(); run(600); return { n, hot, ...at() } })
ok('burns on the way down', s.hot > .02, s); ok('and the world is there again', s.chunks > 90 && !s.dead, s); await shot('back')
s = await g(() => { game.showTitle(); game.play(4); put(1500, 9000, 1500, 400); const f = game.f; for (let i = 0; i < 5400; i++) { f.q.setFromAxisAngle(f.pos.clone().set(1, 0, 0), .3); f.throttle = 1; run(1) } return at() }); ok('an F-22 cannot follow', s.ft < 75000, s)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
