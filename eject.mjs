// Going down, ejecting, the parachute, and what each does in an endless run
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
async function open(opts) {
  const p = await (await b.newContext(opts)).newPage(); p.setDefaultTimeout(120000)
  p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text().slice(0, 300)))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  await p.evaluate(() => { game.play(0); game.auto = false; window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }; window.key = c => dispatchEvent(new KeyboardEvent('keydown', { code: c })) || 1
    window.fly = (y = 220, i = 0) => { game.setRide(i); game.f.reset(game.f.pos.clone().set(1500, 0, 1600), 0); game.f.pos.y = game.floor() + y; game.updateWorld(game.f.pos, 0, 999); game.fx.player.hp = 100; run(5) }; window.D = () => ({ ...game.down, dead: game.dead, agl: Math.round(game.f.pos.y - game.floor()), v: Math.round(game.f.vel.y) }) })
  p.g = (f, a) => p.evaluate(f, a); p.shot = async n => { await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/j-${n}.png` }) }; return p
}
const p = await open({ viewport: { width: 960, height: 540 } }), { g, shot } = p
let s = await g(() => { const r = []; for (const y of [15, 40, 120, 220, 400]) { fly(y); game.fx.player.hp = 0; run(1); const on = game.down.on; let n = 0; while (game.down.on && n++ < 2000) run(1); r.push([y, on, +(n / 60).toFixed(1), game.dead > 0]) } return r })
ok('a jet with no hull left falls, with time to get out', s.every(r => r[1] && r[2] > 1.4 && r[2] < 14 && r[3]), s)
await g(() => run(160)); ok('then starts again whole', await g(() => !game.dead && game.f.landed && game.fx.player.hp === 100 && !game.model.torn))
await g(() => { fly(); game.fx.player.hp = 0; run(70) }); await shot('falling')
s = await g(() => { key('Space'); run(24); return D() }); ok('the trigger ejects', s.out > 0 && s.jet, s); await shot('seat')
await g(() => run(75)); await shot('chute'); s = await g(() => { let k = 0, hit = 0, n = 0; while (game.dead && n++ < 3000) { run(1); if (!game.down.jet && !hit) hit = n; if (game.down.flat !== null) k++ } return { hit, n, k, landed: game.f.landed, hp: game.fx.player.hp } }); ok('floats down and is back at the airstrip', s.hit && s.k > 60 && s.landed && s.hp === 100, s)
const [a, c] = await g(() => ['KeyA', 'KeyD'].map(k => { fly(); key('KeyJ'); const x = game.f.pos.x; run(210, k); return game.f.pos.x - x })); ok('the parachute steers', c - a > 40, [a, c])
s = await g(() => { fly(); const n = game.fx.player.hp; key('KeyJ'); run(20); return [n, D()] }); ok('a healthy jet can be left too', s[1].out > 0 && s[1].jet, s); s = await g(() => { run(200); key('Space'); run(1); return [game.dead, game.f.landed] }); ok('and the way down skipped', !s[0] && s[1], s)
s = await g(() => { fly(); const cr = []; game.f.reset(game.f.pos.clone().set(100, 60, -2350), 0); game.f.pos.y = 40; let fell = false, n = 0; while (!game.dead && n++ < 400) { run(1); fell ||= game.down.on } return [fell, game.dead > 0] }); ok('flying into something is still the end', !s[0] && s[1], s)
s = await g(() => { game.setRide(2); game.f.reset(game.f.pos.clone().set(-900, 0, 700), 0); run(30); key('KeyJ'); run(2); const n = game.down.on; game.fx.player.hp = 0; run(2); return [n, game.down.on, game.dead > 0] }); ok('tanks do not eject', !s[0] && !s[1] && s[2], s)
s = await g(() => { let r = []; for (const i of [1, 4, 5, 6]) { fly(250, i); game.fx.player.hp = 0; run(60); key('Space'); let n = 0; while (game.dead && n++ < 3000) run(1); r.push([i, n]) } return r }); ok('every jet', s.every(r => r[1] > 300 && r[1] < 2900), s)
await g(() => { game.endless(); fly(); run(200); fly(); game.rush.score = 5000; game.rush.mult = 4; game.rush.heat = 1; game.fx.player.hp = 0; run(60); key('Space'); run(3) }); s = await g(() => game.rush.score); ok('endless pays for getting out', s === 11000, s); await g(() => run(30)); await shot('endless')
await g(() => { let n = 0; while (!game.rush.over && n++ < 2000) run(1); run(5) }); ok('but it is still the end of the run', await p.isVisible('#end')); await shot('endless-end'); await p.click('#e-again'); ok('and it starts over', await g(() => !game.down.on && !game.dead && !game.rush.score))
const q = await open({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true }); await q.g(() => { fly(); game.fx.player.hp = 0; run(60); game.draw() }); ok('the phone button says so', await q.textContent('#b-guns') === 'Eject'); await q.shot('phone'); await q.tap('#b-guns'); await q.g(() => { run(160); game.draw() }); ok('and works', await q.g(() => game.down.out > 1) && await q.textContent('#b-guns') === 'Skip'); await q.shot('phone-chute')
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
