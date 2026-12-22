// Endless mode: waves, points, the multiplier, bonuses, one life, results. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
async function open(w, h, touch, insets) {
  const c = await b.newContext({ viewport: { width: w, height: h }, hasTouch: !!touch, isMobile: !!touch }), p = await c.newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
    window.air = () => { const f = game.f; f.reset(f.pos.clone().set(400, 420, 700), 0); game.fx.player.hp = 100 }
    window.kill = (by, pose) => { const e = game.fx.foes.find(e => !e.k && !e.boss); if (!e) return null; if (pose) pose(e); e.by = by; e.hp = 0; run(2); return game.rush.feed && { head: game.rush.feed.head, lines: game.rush.feed.lines.map(l => l[0]) } }
    window.foe = () => { for (let i = 0; i < 900 && !game.fx.foes.some(e => !e.k); i++) { run(1); if (game.f.pos.y < 200 || game.fx.player.hp < 60) air() } } })
  if (insets) await (await c.newCDPSession(p)).send('Emulation.setSafeAreaInsetsOverride', { insets })
  await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(200); p.g = (f, a) => p.evaluate(f, a); p.shot = async n => { await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/x-${n}.png` }) }
  return p
}
const go = async (p, ride = 0) => { await p.click('#t-endless'); await p.locator(`#t-pick label:has([value="${ride}"])`).click(); await p.click('#t-play'); await p.g(() => { game.auto = false }) }
const p = await open(1280, 720), g = p.g
await go(p); let s = await g(() => [game.rush.on, game.f.landed, game.fx.foes.length]); ok('starts on the runway', s[0] && s[1] && !s[2], s)
await g(() => run(300)); ok('waits for take-off', await g(() => game.rush.wave) === 0)
await g(() => { air(); run(130) }); ok('the first wave comes', await g(() => game.rush.wave) === 1); await p.shot('wave')
await g(() => foe()); const k1 = await g(() => { const m = game.rush.mult; return [kill('GUNS'), m, game.rush.mult, game.rush.score] }); ok('a kill scores and raises the multiplier', k1[1] === 1 && k1[2] === 2 && k1[3] >= 1000, k1); await g(() => run(26)); await p.shot('kill')
await g(() => foe()); const k2 = await g(() => kill('STRIKE', () => { game.f.bank = 3; game.f.barrel = .5 })); ok('style bonuses', k2?.lines.includes('WEAPON SWAP') && k2.lines.includes('MID ROLL'), k2)
const slow = await g(() => { run(3); return [game.rush.rate] }); const back = await g(() => { run(150); return game.rush.rate }); ok('slow motion comes and goes', back === 1, [slow, back])
const dr = await g(() => { foe(); game.rush.mult = 6; game.rush.heat = .1; for (let i = 0; i < 60 * 14; i++) { run(1); air() } return game.rush.mult }); ok('the multiplier drains when nothing happens', dr < 6, dr)
const waves = await g(() => { for (let i = 0; i < 90 && game.rush.wave < 4; i++) { foe(); kill('GUNS'); air(); run(20) } run(60); for (let i = 0; i < 40 && !game.rush.boss; i++) { air(); run(30) } const e = game.rush.boss; return [game.rush.wave, e && { hp: e.hp, name: e.name, size: e.size, s: e.o.scale.x }] }); ok('wave four brings a boss', waves[0] === 4 && waves[1]?.hp >= 60, waves)
await g(() => { const e = game.rush.boss, f = game.f; e.p.copy(f.pos).add(f.pos.clone().set(0, 10, -160).applyQuaternion(f.q)); run(3); game.rush.mult = 14 }); await p.shot('boss')
const bh = await g(() => { const e = game.rush.boss, h = e.hp; game.fx.explode(e.p.clone(), 54, false); const h2 = e.hp; return [h, h2, !!game.rush.boss] }); ok('one missile does not finish a boss', bh[1] > 0 && bh[1] < bh[0], bh)
await g(() => { const e = game.rush.boss; e.by = 'STRIKE'; e.hp = 0; run(10) }); ok('a boss pays well', await g(() => !game.rush.boss && game.rush.feed.head.includes('DOWN') && game.rush.biggest > 20000), await g(() => game.rush.biggest)); await p.shot('bossdown'); await g(() => { game.cockpit = true; run(50); foe(); kill('GUNS'); run(20) }); await p.shot('in'); await g(() => { game.cockpit = false })
const sane = await g(() => { for (let i = 0; i < 60; i++) { foe(); kill('GUNS'); air(); run(10) } return game.fx.foes.concat().every(e => e.boss || !e.size || e.size === 1) }); ok('an ordinary enemy is never boss sized', sane)
const block = await g(() => { const a = game.rush.score; game.fx.explode(game.f.pos.clone().set(100, 30, -2900), 60); return game.rush.score - a }); await g(() => run(5)); ok('wrecking the city scores', block > 0, block)
await g(() => { game.fx.player.hp = 0; run(200) }); ok('one life, then the results', await p.locator('#end').isVisible()); await p.screenshot({ path: process.env.HOME + '/shots/x-end.png' })
const score = await g(() => game.rush.score); ok('the best score is kept', await g(() => JSON.parse(localStorage['pixel-jet']).best[0]) === score, score)
await p.click('#e-again'); s = await g(() => [game.rush.on, game.rush.score, game.rush.wave, game.f.landed, game.fx.player.hp, game.dead]); ok('try again starts fresh', s[0] && !s[1] && !s[2] && s[3] && s[4] === 100 && !s[5], s)
await g(() => run(20)); await p.keyboard.press('KeyP'); ok('no enemy switch or vehicle change during a run', !await p.locator('#m-war').isVisible() && !await p.locator('#m-ride').isVisible()); await p.click('#m-main')
ok('leaving ends it', await g(() => game.title && !game.rush.on && !game.war.on && !game.war.rush)); await p.click('#t-start'); await p.click('#t-play'); ok('free flight is as before', await g(() => !game.rush.on && game.f.landed))
for (const ride of [1, 2, 3, 4, 5, 6]) { const q = await open(960, 540); await go(q, ride); await q.g(() => { if (!game.f.tank) air(); run(500) }); ok('ride ' + ride + ' gets enemies', await q.g(() => game.rush.wave === 1 && game.fx.foes.length > 0)); await q.close() }
for (const [n, ...a] of [['phone', 874, 402, true, { top: 0, left: 62, right: 62, bottom: 21 }], ['upright', 402, 874, true, { top: 62, left: 0, right: 0, bottom: 34 }]]) {
  const q = await open(...a); await q.screenshot({ path: `${process.env.HOME}/shots/x-${n}-home.png` }); await go(q); await q.g(() => { air(); game.keys.clear(); run(150); foe(); game.rush.mult = 9; game.rush.score = 184250; kill('SWARM', () => { game.f.bank = 3 }); run(24) }); await q.shot(n); await q.g(() => { game.cockpit = true; game.f.reset(game.f.pos, 0); run(60); foe(); kill('GUNS'); run(20) }); await q.shot(n + '-in'); await q.g(() => { game.fx.player.hp = 0; run(200) }); await q.screenshot({ path: `${process.env.HOME}/shots/x-${n}-end.png` }); await q.close()
}
console.log('failures', fail); await b.close()
