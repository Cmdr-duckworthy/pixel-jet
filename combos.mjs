// The combos of endless mode in free flight: what starts one, what makes it climb, how it ends, and that it fits next to the police. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
async function open(opt) {
  const p = await (await b.newContext(opt)).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300)))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  await p.evaluate(() => {
    game.weather.hold = 0; game.play(0); game.auto = false; window.R = game.rush
    window.run = n => { for (let i = 0; i < n; i++) game.step() }
    window.put = (x = 100, y = 420, z = -1300) => { game.f.reset(game.f.pos.clone().set(x, y, z), 0); game.f.throttle = .5; game.updateWorld(game.f.pos, 0, 999) }
    window.wreck = () => { const b = [...game.chunks.values()].flatMap(c => c.buildings).find(b => b.alive > 26); game.fx.explode(game.f.pos.clone().set(b.x + 7, b.y + 20, b.z + 7), 54) }
    window.down = by => { const e = game.spawn(game.f, 500); e.p.copy(game.f.pos).add({ x: 40, y: 12, z: -160 }); e.by = by; e.hp = 0; run(2) }
  })
  return { g: (f, a) => p.evaluate(f, a), shot: async n => { await p.evaluate(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/combo-${n}.png` }) } }
}
const { g, shot } = await open({ viewport: { width: 1280, height: 720 } })
ok('a quiet flight stays quiet', await g(() => { put(); run(200); return R.free && !R.on && !R.heat && !R.calls.length && !R.score }))
const one = await g(() => { put(); wreck(); run(5); return [R.mult, R.score, R.heat > .5] }); ok('wrecking a building starts a combo and raises the multiplier', one[0] > 1 && one[1] > 300 && one[2], one)
const two = await g(() => { const m = R.mult; down('GUNS'); down('STRIKE'); return [m, R.mult, R.feed.lines.map(l => l[0]), game.fx.player.hp] }); ok('shooting jets down adds steps and bonuses', two[1] === two[0] + 2 && two[2].includes('DOUBLE KILL') && two[2].includes('WEAPON SWAP'), two)
await g(() => { game.setHeat(3); for (let i = 0; i < 9; i++) wreck(); run(24) }); await shot('police')
const slow = await g(() => R.rate === 1 && !R.wave && (game.fx.player.guard ?? 1) === 1); ok('no waves, slow motion or softer hits', slow)
const end = await g(() => { game.setHeat(0); put(100, 900, 900); run(400); R.mult = R.best = 4; R.heat = .1; const seen = []; let score = 0, call = ''; for (let i = 0; i < 60 * 40 && R.heat > 0; i++) { if (i % 200 === 0) put(100, 900, 900); score = R.score; run(1); if (seen.at(-1) !== R.mult) seen.push(R.mult) } call = R.calls.at(-1)?.text; return [seen, score, call, R.score, R.mult] })
ok('it drains step by step, then adds up', JSON.stringify(end[0]) === '[4,3,2,1]' && end[2] === 'COMBO +' + end[1].toLocaleString('en') && !end[3] && end[4] === 1, end); await g(() => run(20)); await shot('total')
// Together with a storm
const dark = await g(() => { run(400); game.setHeat(3); put(); down('GUNS'); down('STRIKE'); R.mult = 9; R.heat = .5; game.weather.hold = 1; game.f.strike(2.8); run(30); const h = R.heat; run(100); return [h, R.heat, R.mult, game.heat.stars, game.f.cut > 0] }); ok('a power cut holds the combo, and the stars stay', dark[0] === dark[1] && dark[2] === 9 && dark[3] === 3 && dark[4], dark); await shot('dark')
ok('and it drains again afterwards', await g(() => { run(80); const h = R.heat; run(30); game.weather.hold = 0; return R.heat < h || R.mult < 9 }))
ok('a crash ends it', await g(() => { put(); wreck(); run(3); const had = R.heat > 0; game.crash(); run(5); const r = [had, R.heat, R.mult, R.score]; run(400); return r[0] && !r[1] && r[2] === 1 && !r[3] && !game.dead }))
const mode = await g(() => { put(); run(400); down('GUNS'); game.endless(); run(5); const a = [R.on, R.free, R.score]; game.showTitle(); const b = [R.on, R.free, game.fx.hooks.score]; game.play(0); run(5); return [a, b, R.free, R.heat] }); ok('endless starts clean, and free flight after it', JSON.stringify(mode) === '[[true,false,0],[false,false,null],true,0]', mode)
for (const [n, w, h] of [['phone', 874, 402], ['small', 667, 375], ['upright', 402, 874]]) {
  const d = await open({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await d.g(() => { put(); let i = 0; while (!game.offer(game.f, 'parcel') && i++ < 9); game.answer(game.f); game.setHeat(3); wreck(); wreck(); R.mult = 9; run(60); put(); down('GUNS'); down('STRIKE'); run(26) }); await d.shot(n); await d.g(() => { game.weather.hold = 1; game.f.strike(2.8); down('GUNS'); run(30) }); await d.shot(n + '-dark'); await d.g(() => { game.cockpit = true; run(60); down('GUNS'); run(20) }); await d.shot(n + '-seat')
}
await g(() => { put(); game.setHeat(3); wreck(); R.mult = 9; game.cockpit = true; run(60); down('GUNS'); run(20) }); await shot('seat')
console.log('failures', fail); await b.close()
