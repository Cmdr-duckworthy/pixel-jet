// The rival: joins up, leaves if ignored, fights if answered, remembers and comes back tougher. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.setDefaultTimeout(110000)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const g = (f, a) => p.evaluate(f, a), shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/k-${n}.png` }) }
await g(() => {
  game.play(0); game.auto = false; game.airborne(); window.Q = game.quest; window.D = game.jobs.duel
  window.run = n => { for (let i = 0; i < n; i++) { game.fx.player.hp = Math.max(game.fx.player.hp, window.tough ? 100 : 0); game.step() } }
  window.put = (x, y, z, h = 0) => { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.f.throttle = .5; game.updateWorld(game.f.pos, 0, 999) }
  window.level = n => { for (let i = 0; i < n; i++) { const f = game.f; f.pos.y = 700; f.q.set(0, 0, 0, 1); f.vel.set(0, 0, -150); run(1) } }
  window.visit = () => { Q.stage = null; put(1800, 700, 900); tough = true; return game.offer(game.f, 'duel') }
  window.rec = () => JSON.parse(JSON.stringify(D.record))
})
await g(() => { game.daily.up = -1e9 }) // not the call about the job of the day
const a1 = await g(() => { put(1800, 700, 900); const early = D.due; D.due = .1; level(8); return [Math.round(early), Q.stage, Q.kind] }); ok('turns up by itself, but not in the first minutes', a1[0] >= 200 && a1[1] === 'ring' && a1[2] === 'duel', a1)
const a2 = await g(() => { tough = true; level(300); const e = D.ace; return [Math.round(e.p.distanceTo(game.f.pos)), e.wing, e.hp, game.fx.player.hp] }); await shot('wing'); ok('flies on your wing in peace', a2[0] < 60 && a2[1], a2)
const a3 = await g(() => { level(60 * 27); return [Q.stage, rec(), D.due > 400] }); ok('ignored: leaves, nothing counted', !a3[0] && a3[1].met === 0 && a3[2], a3)
await g(() => { visit(); level(200); game.answer(game.f); level(150) }); await shot('hello')
const a4 = await g(() => { const e = D.ace; let near = 1e9, shots = 0, hp = game.fx.player.hp; for (let i = 0; i < 60 * 20; i++) { game.fx.player.hp = 100; level(1); near = Math.min(near, e.p.distanceTo(game.f.pos)); if (game.fx.player.hp < 100) shots++ } return [Q.text, e.wing, Math.round(near), shots, e.full] }); ok('answered: a fight', /KESTREL/.test(a4[0]) && !a4[1] && a4[3] > 0, a4)
const a5 = await g(() => { D.ace.hp = 0; D.ace.by = 'GUNS'; run(2); const s = [Q.stage, Q.text, rec()]; level(40); return s }); await shot('beaten'); ok('beaten, and remembered', /BACK/.test(a5[1]) && a5[2].won === 1, a5)
const a6 = await g(() => { visit(); level(20); game.answer(game.f); level(5); const s = [Q.text, D.ace.full, D.ace.turn, rec()]; tough = false; game.fx.player.hp = 0; for (let i = 0; i < 90 && Q.stage === 'go'; i++) { game.fx.player.hp = 0; game.fx.hurt(200, game.f); run(1) } return [...s, Q.text, rec()] })
ok('next time tougher, and says so', /ENGINE/.test(a6[0]) && a6[1] > a4[4] && a6[2] > 1.15, a6); ok('losing is remembered too', /SLOW/.test(a6[4]) && a6[5].lost === 1, a6[5])
const a7 = await g(() => { tough = true; game.play(0); game.auto = false; game.airborne(); visit(); const t = Q.stage; level(20); const e = D.ace; e.hp -= 2; level(3); return [t, Q.stage, Q.text, e.wing] }); ok('shooting first starts it as well', a7[1] === 'go' && /TAIL FIN/.test(a7[2]) && !a7[3], a7)
await g(() => location.reload()); await p.waitForFunction(() => window.game); const a8 = await g(() => ({ ...game.jobs.duel.record })); ok('remembered after closing the game', a8.won === 1 && a8.lost === 1, a8)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
