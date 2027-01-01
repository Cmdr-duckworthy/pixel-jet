// The gun dot: pointing the nose at it hits a plane that is crossing
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); let failures = 0
const ok = (n, v, x = '') => { if (!v) failures++; console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)) }
p.on('pageerror', e => { failures++; console.log('PAGEERROR', e.message) })
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const r = await p.evaluate(() => {
  game.play(0); game.auto = false
  const { f, fx } = game, V = () => f.pos.clone()
  game.quest.hold = true; game.setHeat(0)
  const shoot = aimed => {
    f.reset(V().set(0, 900, 0), 0); f.vel.set(0, 0, -150)
    const e = { p: V().set(-40, 900, -500), v: V().set(90, 0, -150), hp: 1e4, foe: true, f: { q: game.f.q } }
    fx.foes.length = 0; fx.foes.push(e)
    for (let i = 0; i < 60; i++) {
      const way = fx.lead(f); if (aimed && way) f.q.setFromUnitVectors(V().set(0, 0, -1), way); else if (!aimed) f.q.setFromUnitVectors(V().set(0, 0, -1), V().subVectors(e.p, f.pos).normalize())
      f.mount.q.copy(f.q); if (i < 40) game.keys.add('Space'); else game.keys.delete('Space')
      game.step(); e.p.addScaledVector(e.v, 1 / 60); fx.foes.length = 0; fx.foes.push(e)
    }
    return 1e4 - e.hp
  }
  return { aimed: shoot(true), atPlane: shoot(false) }
})
ok('firing at the dot hits a crossing plane', r.aimed > 0 && r.aimed > r.atPlane, r)
await p.evaluate(() => { const f = game.f; f.reset(f.pos.clone().set(0, 900, 0), 0); game.fx.foes.length = 0; game.step(); game.fx.foes.push({ p: f.pos.clone().set(-30, 905, -350), v: f.pos.clone().set(60, 0, -150), hp: 1e4, foe: true, f: { q: game.f.q } }); game.draw() })
await p.screenshot({ path: `${process.env.HOME}/shots/lead.png` })
console.log('failures', failures); await b.close()
