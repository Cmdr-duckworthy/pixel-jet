// Towns that are slowly put up again: blocks, glass and craters come back, building by building. Run after npx vite build
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), S = process.env.HOME + '/shots/'
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', e => ok('no page error', false, e.message)); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(400)
await p.evaluate(() => {
  game.auto = false; game.play(0); game.quest.hold = true; game.weather.hold = 0; game.wild.hold = { spout: [9e5, 9e5], fog: [9e5, 9e5], lights: 0 }; game.setClock(560)
  const V = game.f.pos.clone(); window.at = (x, y, z, h) => { game.f.reset(V.clone().set(x, y, z), h); game.f.throttle = .5 }
  window.hold = n => { for (let i = 0; i < n; i++) { at(100, 330, -2500, 0); game.heat.stars && game.setHeat(0); game.fx.player.hp = 100; game.step() } }
  window.all = () => { let gone = 0, holes = 0; for (const e of game.edits.values()) { gone += e.blocks.size; holes += e.craters.length } return { gone, holes, jobs: game.rebuild.jobs.size } }
  at(100, 330, -2500, 0); game.updateWorld(game.f.pos, 0, 999)
  window.H0 = []; for (let i = 0; i < 40; i++) H0.push(game.surface(40 + i * 3, -2900))
  let big = null; for (const c of game.chunks.values()) for (const b of c.buildings) if (Math.hypot(b.x - 100, b.z + 2900) < 160 && (!big || b.ny > big.b.ny)) big = { c, b }; window.big = big
  game.fx.explode(V.clone().set(big.b.x + 14, big.b.y + 30, big.b.z + 14), 60); game.fx.explode(V.clone().set(100, 14, -2900), 50)
})
const a = await p.evaluate(() => { hold(60 * 20); return all() }); ok('a hit town is broken', a.gone > 20 && a.holes >= 1 && !a.jobs, a)
const c = await p.evaluate(() => { game.rebuild.WAIT = 20; hold(60 * 8); return all() }); ok('after a quiet while the builders come, a few at a time', c.jobs > 0 && c.jobs <= 3 && c.gone < a.gone, c)
await p.evaluate(() => { hold(90); const j = [...game.rebuild.jobs.values()][0].b; game.photo.on = true; game.photo.pos.set(j.x - 70, j.y + 75, j.z - 80); game.photo.yaw = Math.atan2(-(j.x + 20 - game.photo.pos.x), -(j.z + 20 - game.photo.pos.z)); game.photo.pitch = -.28; game.photo.fov = 60; game.draw() }); await p.screenshot({ path: S + 'rebuild.png' })
const d = await p.evaluate(() => { game.photo.on = false; const j = [...game.rebuild.jobs.values()][0], n = j.b.alive; hold(60 * 5); const more = j.b.alive - n; const k = [...game.rebuild.jobs.values()].find(j => j.b.ny > 1); game.fx.explode(game.f.pos.clone().set(k.b.x - 4, k.b.y + 40, k.b.z - 4), 14, false); hold(70); return { more, back: game.rebuild.jobs.has(k.k) } })
ok('one block every four seconds', d.more >= 1 && d.more <= 2, d); ok('a crane that is shot down stays away for a while', !d.back)
const e = await p.evaluate(() => { game.rebuild.STEP = .1; game.life.dead.clear(); let n = 0; while (n++ < 60 && (all().gone || all().holes)) { hold(120); game.life.dead.clear() } let worst = 0; for (let i = 0; i < 40; i++) worst = Math.max(worst, Math.abs(H0[i] - game.surface(40 + i * 3, -2900))); const { b } = big; return { ...all(), worst, alive: b.alive, full: b.nx * b.nz * b.ny, smashed: !!b.smashed } })
ok('everything stands again, craters filled in', !e.gone && !e.holes && e.worst < .01 && e.alive === e.full && !e.smashed, e)
const g = await p.evaluate(() => { const { b, c } = big, h = game.blockAt(b.x + 5, b.y + 5, b.z + 5); game.killBlock(h, () => {}, true); return { alive: b.alive } }); ok('and can be knocked down again', g.alive === 0, g)
const t = await p.evaluate(() => { game.rebuild.STEP = 4; hold(60 * 30); const t = performance.now(); for (let i = 0; i < 600; i++) game.step(); return (performance.now() - t) / 600 }); console.log('step ms with cranes', t.toFixed(2))
console.log('failures', fail); await b.close()
