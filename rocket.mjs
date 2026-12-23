// Checks for the rocket: launch, dropping the ship, bringing the booster home, landing, crashing and the part it takes to the station. Saves pictures to ~/shots. `node rocket.mjs phone` flies it with a thumb.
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
if (!phone) { await p.click('#t-start'); await p.click('#t-pick label:has([value="15"])'); await shot('menu'); await p.click('#t-back') }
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
await g(() => run(120)); await g(() => run(200)); await shot('docking'); await g(() => run(110)); await shot('part'); await g(() => run(160)); s = await g(() => ({ parts: game.saved.parts, on: game.haul.on, ...at() })); ok('the ship brings a part to the station', s.parts === 1 && !s.on, s)
await g(() => { for (let i = 0; i < 40; i++) run(1, 0, 0, true) }); s = await g(() => at()); ok('and the next rocket stands ready', s.stage <= 1 && !s.dead, s)
if (!phone) {
  s = await g(() => { game.act('KeyR'); run(100, 0, 0, true); while (game.f.pos.y < 3000) run(1); game.act('KeyH'); const early = game.f.stage; pilot(null, false); return { early, ...at() } }); ok('H drops the ship early', s.early === 2, s)
  s = await g(() => { game.act('KeyR'); run(100, 0, 0, true); while (game.f.pos.y < 3000) run(1); game.act('KeyH'); let n = 0; while (!game.dead && n++ < 9000) run(1); const dead = at().dead; run(200); return { ...at(), crashed: dead } }); ok('without the engine it crashes, and a new one is ready', s.crashed && s.stage === 0 && !s.dead, s)
  s = await g(() => { game.act('KeyF'); game.act('KeyJ'); run(30); const free = !game.dead; game.showTitle(); game.play(15, true); const r = !game.f.spec.rocket; game.showTitle(); game.play(0); run(5); return { free, r, jet: !game.f.spec.rocket && game.f.landed } }); ok('no weapons, no endless, and jets still work', s.free && s.r && s.jet, s)
  s = await g(() => { game.saved.parts = 11; game.showTitle(); game.play(15); run(2); return game.saved.parts }); ok('a full station stays full', s === 11, s)
}
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
