// The small lights: wingtips, landing light, burner on the ground, the sun in the lens and on the glass, the shadow on the clouds, and that power saver turns off what costs anything. Run after npx vite build
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', e => ok('no page error', false, e.message)); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text().slice(0, 900)))
await p.addInitScript(() => { window.requestAnimationFrame = f => { window.next = f; return 1 } })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`, { timeout: 90000 }); await p.waitForTimeout(1500)
await p.evaluate(() => { game.auto = false; game.play(0); game.airborne(); game.weather.hold = 0; game.quest.hold = true; game.turnSeason(2)
  window.run = (n, k) => { k && game.keys.add(k); for (let i = 0; i < n; i++) game.step(); k && game.keys.delete(k) }
  window.at = (x, y, z, h, c, n = 20) => { const v = () => game.f.pos.clone().set(x, y, z); game.setClock(c); game.f.reset(v(), h); run(120); game.f.reset(v(), h); game.f.throttle = .6; game.setClock(c); run(n); game.draw() } })
const g = f => p.evaluate(f), shot = n => p.screenshot({ path: `${process.env.HOME}/shots/shine-${n}.png` })
ok('no lamps by day', await g(() => { at(0, 300, 0, 0, 600); return !game.shine.lit && game.lamp[3] === 0 && game.flare[11] === 0 }))
ok('lamps on the wingtips at night', await g(() => { at(0, 300, 0, 0, 340); return game.shine.lit && game.shine.points.visible })); await shot('tips')
ok('nothing on the ground from high up', await g(() => game.lamp[3] === 0 && game.flare[11] === 0))
ok('the burner lights the ground when low', await g(() => { at(300, 60, 1500, 0, 340); let w = 0; for (let i = 0; i < 90; i++) { game.f.throttle = 1; game.f.pos.y = Math.max(0, game.ground(game.f.pos.x, game.f.pos.z)) + 28; game.step(); w = Math.max(w, game.flare[11]) } game.draw(); return w > 40 })); await shot('burner')
ok('landing light with the wheels down', await g(() => { const f = game.f; at(0, 300, 700, 0, 340); f.reset(f.pos.clone().set(0, game.ground(0, 420) + 22, 620), 0); f.throttle = .2; f.vel.setLength(95); f.speed = 95; for (let i = 0; i < 30; i++) { f.wheels = true; f.gear = 1; game.step(); game.draw() } return game.lamp[3] > 0 && game.lamp[7] > 1 })); await shot('landing')
const lens = await g(() => { at(2600, 1100, 3000, 2.6, 30); const before = game.shine.glint; let most = 0, i = 0; game.f.reset(game.f.pos.clone().set(2600, 1100, 3000), -.53); game.setClock(30); for (; i < 90; i++) { game.step(); game.draw(); most = Math.max(most, game.shine.glint); if (game.shine.glint > .8) window.hit = 1; if (window.hit && game.shine.glint < .9) break } return [before, most] }); ok('the lens glints when the sun comes into the picture', lens[0] === 0 && lens[1] > .8, lens); await shot('lens')
ok('and only for a moment', await g(() => { for (let i = 0; i < 90; i++) { game.step(); game.draw() } return game.shine.glint === 0 }))
await g(() => { game.act('KeyC'); at(2600, 1100, 3000, -.45, 30, 60); for (let i = 0; i < 40; i++) { game.step(); game.draw() } }); await shot('scratches'); await g(() => game.act('KeyC'))
ok('the sun flashes off the wings at the right angle', await g(() => { at(2600, 1100, 3000, 0, 600); const f = game.f, up = f.pos.clone(), w = game.camera.position.clone().sub(f.pos).normalize().add(up.clone().set(-.62, .46, -.5).normalize()).normalize(); game.draw(); const plain = game.shine.flash; f.q.setFromUnitVectors(up.set(0, 1, 0), w); game.draw(); return plain === 0 && game.shine.flash > .3 })); await shot('flash')
const set = (id, on) => p.evaluate(([id, on]) => { const e = document.getElementById(id); e.checked = on; e.onchange({ target: e }) }, [id, on])
await set('m-saver', true); ok('power saver: lamps stay, the lit ground and the glint go', await g(() => { at(0, 40, 560, 0, 340); game.f.throttle = 1; game.f.wheels = true; game.f.gear = 1; run(10); game.draw(); const r = game.shine.lit && game.lamp[3] === 0 && game.flare[11] === 0; at(2600, 1100, 3000, -.53, 30); return r && game.shaft.w === 0 })); await set('m-saver', false)
console.log('failures', fail); await b.close()
