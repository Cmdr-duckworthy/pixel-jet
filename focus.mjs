// Focus (slow time) and the sharper enemies
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); let failures = 0
const ok = (n, v, x = '') => { if (!v) failures++; console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)) }
p.on('pageerror', e => { failures++; console.log('PAGEERROR', e.message) })
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
await p.evaluate(() => { game.play(0); game.auto = false; game.quest.hold = true
  window.run = n => { for (let i = 0; i < n; i++) game.step() }
  window.press = c => { dispatchEvent(new KeyboardEvent('keydown', { code: c })); dispatchEvent(new KeyboardEvent('keyup', { code: c })) }
  window.high = () => { game.f.reset(game.f.pos.clone().set(0, 900, 0), 0); game.f.throttle = .6 }
})
const g = (f, a) => p.evaluate(f, a), F = () => g(() => ({ ...game.slowmo, peg: 0 }))
await g(() => { high(); run(30) }); ok('hidden when full', (await F()).show <= 0)
const speed = await g(() => { const move = () => { const a = game.f.pos.clone(); run(60); return a.distanceTo(game.f.pos) }; const normal = move(); press('ShiftLeft'); run(30); const slow = move(); return { normal, slow } })
ok('time slows', speed.slow < speed.normal * .45, speed)
await p.screenshot({ path: `${process.env.HOME}/shots/focus-live.png` }); await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/focus-live.png` })
await g(() => run(6 * 60)); let s = await F(); ok('seven seconds, then it stops by itself', !s.on && s.left < 1, s)
await g(() => run(41 * 60)); s = await F(); ok('full again in about 40 s', s.left === 7 && s.show <= 0, s)
await g(() => { press('ShiftLeft'); run(180); press('ShiftLeft') }); const before = (await F()).left
await g(() => { const e = { p: game.f.pos.clone().set(0, 900, -3000), v: game.f.pos.clone().set(0, 0, 0), hp: 10, foe: true, f: { q: game.f.q } }; game.fx.foes.push(e); run(60); game.fx.foes.length = 0; run(5 * 60 + 5) })
s = await F(); ok('leaving a fight fills it', before < 5 && s.left === 7, { before, after: s.left })
for (const stars of [1, 4]) {
  const r = await g(stars => { high(); game.setHeat(stars); let chased = 0; for (let i = 0; i < 40 * 60; i++) { game.step(); if (i % 30 === 0) { high(); game.fx.player.hp = 100 } } game.setHeat(0); run(30); return true }, stars)
  ok(`${stars} star police run without errors`, r)
}
const tail = await g(() => { high(); game.setHeat(4); let e, n = 0
  while (!e && n++ < 60 * 30) { game.step(); if (n % 30 === 0) { high(); game.fx.player.hp = 100 } e = game.fx.foes.find(o => o.cop && !o.ground && !o.bird && o.jet && o.hp > 0) }
  if (!e) return 'no jet came'
  for (let i = 0; i < 20; i++) { const d = e.d.clone().setY(0).normalize(); game.f.reset(e.p.clone().addScaledVector(d, -260), Math.atan2(d.x, -d.z)); game.f.q.setFromUnitVectors(d.clone().set(0, 0, -1), e.p.clone().sub(game.f.pos).normalize()); game.f.mount.q.copy(game.f.q); game.fx.player.hp = 100; game.step(); if (e.shook > 0) return 'broke away' }
  return { shook: e.shook, ghost: !!e.cover } })
ok('a jet with the guns on its tail breaks away', tail === 'broke away', tail)
console.log('failures', failures); await b.close()
