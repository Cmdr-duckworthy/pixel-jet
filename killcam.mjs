// The kill cam at the end of an endless run. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) } })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const start = async ride => { await p.click('#t-endless'); await p.locator(`#t-pick label:has([value="${ride}"])`).click(); await p.click('#t-play'); await g(() => { game.auto = false; run(5) }) }
const shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/k-${n}.png` }) }
const die = () => g(() => { game.f.tank ? game.crash() : game.fx.player.hp = 0; for (let i = 0; i < 1500 && !game.replay.on && !document.getElementById('end').open; i++) run(1); return [game.replay.on, document.getElementById('end').open] })
// A run without a kill goes straight to the results
await start(0); await g(() => { game.f.reset(game.f.pos.clone().set(400, 420, 700), 0); run(5) }); const none = await die(); ok('no kill, no replay', !none[0] && none[1], none); await p.click('#e-again')
// Shoot one down with a missile, then a cheaper one, then crash
const kills = await g(() => {
  const f = game.f; f.reset(f.pos.clone().set(400, 420, 700), 0); run(130); game.rush.mult = 1
  const chase = by => { for (let i = 0; i < 900 && !game.fx.foes.some(e => !e.k && !e.ground); i++) { run(1); if (f.pos.y < 200) f.reset(f.pos.clone().set(400, 420, 700), 0) } const e = game.fx.foes.find(e => !e.k && !e.ground) ?? game.spawn(f, 400); if (!e) return null // a wave can be all tanks
    e.p.copy(f.pos).add(f.pos.clone().set(15, 20, -260).applyQuaternion(f.q)); e.away = 5; e.out.copy(f.vel).normalize(); e.d.copy(e.out); game.fx.player.hp = 100; run(150); e.by = by; e.hp = 0; game.fx.explode(e.p.clone(), 54, false); run(100); return game.replay.best && [game.replay.best.head, game.replay.best.sum, !!game.replay.best.frames] }
  game.rush.mult = 9; const a = chase('HOMING'); game.rush.mult = 1; const c = chase('GUNS'); return [a, c] })
ok('keeps the best kill, not the last', kills[0]?.[2] && kills[1]?.[1] === kills[0][1], kills)
const on = await die(); ok('the replay comes before the results', on[0] && !on[1], on)
const pic = async (n, k) => { await g(k => run(k), k); await shot(n) }
await pic("a", 40); await pic("b", 60); await pic("c", 30); await pic("d", 40); await pic("e", 40); await pic("f", 30)
const end = await g(() => { let n = 0; while (game.replay.on && n++ < 900) run(1); return [n, document.getElementById('end').open, game.jet.visible, game.fx.flying.some(m => m.o.visible)] }); ok('then the results, quickly', end[0] < 300 && end[1] && !end[2] && !end[3], end); await shot('results')
// Any key skips it, but not in the first moment
await p.click('#e-again'); await g(() => { const f = game.f; f.reset(f.pos.clone().set(400, 420, 700), 0); run(130); for (let i = 0; i < 900 && !game.fx.foes.some(e => !e.k); i++) { run(1); if (f.pos.y < 200) f.reset(f.pos.clone().set(400, 420, 700), 0) } const e = game.fx.foes.find(e => !e.k); e.by = 'GUNS'; e.hp = 0; run(60) }); await die()
await g(() => run(10)); await p.keyboard.press('Space'); const early = await g(() => game.replay.on); await g(() => run(60)); await p.keyboard.press('Space'); const late = await g(() => [game.replay.on, document.getElementById('end').open]); ok('a key skips it, but not by accident', early && !late[0] && late[1], [early, late])
await p.click('#e-main'); ok('back to the menu', await g(() => game.title && !game.replay.on))
// Tank against tank
await start(2); const tank = await g(() => { run(130); let e; for (let i = 0; i < 40 && !(e = game.fx.foes.find(e => e.ground && !e.k)); i++) { run(60); game.spawnTank(game.f, 200) } if (!e) return null; run(60); e.by = 'SHELL'; e.hp = 0; run(120); return e.ground })
const t = await die(); ok('works for tanks', tank && t[0], [tank, t]); await pic('tank1', 60); await pic('tank2', 110); await g(() => { while (game.replay.on) run(1) }); ok('and ends', await g(() => document.getElementById('end').open))
await p.click('#e-again'); await g(() => run(30)); ok('the next run has its turret', await g(() => game.model.turret.visible && game.jet.visible)); await shot('next')
console.log('failures', fail); await b.close()
