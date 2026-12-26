// Checks for the rocket: launch, dropping the ship, bringing the booster home, landing, crashing and the station it puts in orbit. Saves pictures to ~/shots. `node rocket.mjs phone` flies it with a thumb.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const phone = process.argv.includes('phone'), c = await b.newContext(phone ? { viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 } : { viewport: { width: 960, height: 540 } })
const p = await c.newPage(), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => { if (phone) { await g(() => game.draw()); return p.screenshot({ path: `${process.env.HOME}/shots/r-p-${n}.png` }) } writeFileSync(`${process.env.HOME}/shots/r-${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) x.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL().split(',')[1] })), 'base64')) }
if (!phone) { await p.click('#t-make'); await p.click('#t-start'); await p.click('#t-pick label:has([value="15"])'); await shot('menu'); await p.click('#t-back') }
await g(phone => {
  game.play(15); game.auto = false; game.setHeat(0); game.weather.hold = 0; game.quest.hold = true; game.turnSeason(3)
  const clamp = (x, m = 1) => Math.max(-m, Math.min(m, x))
  window.hold = (x, y, burn) => { if (phone) { game.pad.x = x; game.pad.y = -y } else for (const [k, on] of [['KeyD', x > .3], ['KeyA', x < -.3], ['KeyW', y > .3], ['KeyS', y < -.3]]) on ? game.keys.add(k) : game.keys.delete(k); game.keys[burn ? 'add' : 'delete'](phone ? 'Space' : 'KeyE') } // phone: the big button is the engine
  window.run = (n, x = 0, y = 0, burn = false) => { for (let i = 0; i < n; i++) { hold(x, y, burn); game.step() } hold(0, 0, false) }
  window.at = () => { const f = game.f; return { stage: f.stage, y: Math.round(f.pos.y), vy: Math.round(f.vel.y), dead: !!game.dead, landed: f.landed, off: f.home && Math.round(Math.hypot(f.pos.x - f.home.x, f.pos.z - f.home.z)), fuel: +f.fuel.toFixed(2) } }
  // What a player does on the way down: lean towards the pad, then light the engine late
  window.pilot = (until, aim = true) => { const f = game.f; let n = 0; while (!game.dead && f.stage < 4 && n++ < 9000 && !until?.(f)) {
    const dx = f.home.x - f.pos.x - f.vel.x * 1.6, dz = f.home.z - f.pos.z - f.vel.z * 1.6, up = f.pos.y - f.home.y; hold(aim ? clamp(dx / 25) : 0, aim ? clamp(-dz / 25) : 0, f.stage === 3 && -f.vel.y > Math.max(9, Math.sqrt(2 * 32 * Math.max(up - 8, 0)))); game.step() } hold(0, 0, false); return n / 60 }
}, phone)
await g(() => run(60)); await shot('pad')
let s = await g(() => at()); ok('stands on the pad', s.stage === 0 && s.landed && !s.dead && s.off === null | s.off === 0, s)
await g(() => run(130, 0, 0, true)); await shot('liftoff'); s = await g(() => at()); ok('lifts off', s.stage === 1 && s.y > 40 && !s.dead, s)
await g(() => run(300)); await shot('climb'); await g(() => { for (let i = 0; i < 2000 && game.f.stage === 1; i++) run(1, .4) }); s = await g(() => at()); ok('burns out high up and drops the ship', s.stage === 2 && s.y > 9000 && s.y < 30000, s)
await g(() => run(45)); await shot('split'); s = await g(() => { const { ship } = game.haul; return { t: game.haul.t, up: ship.visible, far: Math.round(ship.position.distanceTo(game.f.pos)), above: ship.position.y > game.f.pos.y } }); ok('the ship goes on without it', s.up && s.above && s.far > 30 && s.far < 200, s); await g(() => run(140)); await shot('turning')
let took = await g(() => { let n = 0; while (game.f.stage === 2 && n++ < 3000) run(1); return n / 60 }); s = await g(() => at()); ok('turns round and starts to fall', s.stage === 3 && s.vy < 0 && took < 20, [took, s])
await shot('high'); took = await g(() => pilot(f => f.pos.y < 1500)); s = await g(() => at()); ok('comes down near the pad, not on it', !s.dead && took < 60 && s.off < 400, [took, s]); await shot('fall')
await g(() => pilot(f => f.pos.y < 190)); await shot('burn'); await g(() => { game.cockpit = true; pilot(f => f.pos.y < 105) }); await shot('camera'); await g(() => { game.cockpit = false })
await g(() => pilot()); s = await g(() => at()); ok('lands on its legs at the pad', s.stage === 4 && s.landed && !s.dead && s.off < 24 && s.fuel > .1, s); await g(() => run(30)); await shot('landed')
await g(() => run(120)); await g(() => run(200)); await shot('docking'); await g(() => run(110)); await shot('part'); await g(() => run(160)); s = await g(() => ({ parts: game.saved.parts, up: game.orbiters.shown, on: game.haul.on, ...at() })); ok('the ship puts a new station in orbit', s.parts === 1 && s.up === 1 && !s.on, s)
await g(() => { for (let i = 0; i < 40; i++) run(1, 0, 0, true) }); s = await g(() => at()); ok('and the next rocket stands ready', s.stage <= 1 && !s.dead, s)
if (!phone) {
  s = await g(() => { game.act('KeyR'); run(100, 0, 0, true); while (game.f.pos.y < 3000) run(1); game.act('KeyH'); const early = game.f.stage; pilot(null, false); return { early, ...at() } }); ok('H drops the ship early', s.early === 2, s)
  s = await g(() => { game.act('KeyR'); run(100, 0, 0, true); while (game.f.pos.y < 3000) run(1); game.act('KeyH'); let n = 0; while (!game.dead && n++ < 9000) run(1); const dead = at().dead; run(200); return { ...at(), crashed: dead } }); ok('without the engine it crashes, and a new one is ready', s.crashed && s.stage === 0 && !s.dead, s)
  s = await g(() => { game.act('KeyF'); game.act('KeyJ'); run(30); const free = !game.dead; game.showTitle(); game.play(15, true); const r = !game.f.spec.rocket; game.showTitle(); game.play(0); run(5); return { free, r, jet: !game.f.spec.rocket && game.f.landed } }); ok('no weapons, no endless, and jets still work', s.free && s.r && s.jet, s)
  await g(() => { game.saved.parts = 13; game.showTitle(); game.play(14); game.auto = false; run(2); window.by = (n, x, y, z) => { const s = game.slot(n), f = game.f; f.reset(game.placeAt(s, x, y, z), s.a); f.vel.set(0, 0, 0); f.speed = 0; f.throttle = 0; f.space = true } })
  s = await g(() => game.orbiters.up.length); ok('twelve at most', s === 12, s)
  s = await g(() => { const r = []; for (let n = 1; n <= 12; n++) { by(n, 0, 60, 420); run(5); const a = game.f.pos.distanceTo(game.slot(n).p); run(300); r.push(Math.abs(game.f.pos.distanceTo(game.slot(n).p) - a)) } return { r: Math.max(...r), dead: !!game.dead } }); ok('a plane stays beside each of them', s.r < 25 && !s.dead, s)
  s = await g(() => { let low = 1e9; const { all } = game.orbiters; for (let i = 0; i < 4000; i++) { const T = i * 1.9, P = all.map(s => { const k = T / s.lap * 6.28318 + s.start; return [Math.sin(k) * s.R, s.y, Math.cos(k) * s.R] }); P.forEach((a, x) => P.forEach((b, y) => { if (y > x) low = Math.min(low, Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])) })) } return Math.round(low) }); ok('they keep clear of each other', s > 1500, s)
  for (const n of [1, 2, 3, 4]) { await g(n => { by(n, 0, 70, 330); run(40) }, n); await shot('station' + n) }
  s = await g(() => { by(3, 0, 0, 300); const f = game.f, d = game.slot(3).p.clone().sub(f.pos).normalize(); f.vel.copy(d).multiplyScalar(300); let n = 0; while (!game.dead && n++ < 200) { f.throttle = .25; run(1) } return { dead: !!game.dead, n } }); ok('and are solid', s.dead, s)
}
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
