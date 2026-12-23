// Checks seasons, whirlwinds, fog banks and northern lights: how often, where, how they feel, and that they cost little. Run after npx vite build. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const open = async (zone, size = { width: 960, height: 540 }, more = {}) => {
  const p = await (await b.newContext({ viewport: size, timezoneId: zone, ...more })).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); return p
}
const month = new Date().getUTCMonth(), want = Math.floor((month + 10) % 12 / 3)
const n = await open('Europe/Berlin'), p = await open('Australia/Sydney'), g = (f, a) => p.evaluate(f, a)
const both = [await n.evaluate(() => game.season.now), await g(() => game.season.now)]; ok('the date decides, turned round in Sydney', both[0] === want && both[1] === (want + 2) % 4, both); await n.close()
await p.click('#t-settings'); const picks = []; for (const v of ['winter', 'autumn', 'date']) { await p.locator(`[name=season][value=${v}]`).click(); picks.push(await g(() => game.season.now)) }
ok('a season can be picked in the settings', picks.join() === `3,2,${both[1]}`, picks); await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/season-menu.png` }); await p.click('#m-close')
await g(() => {
  game.play(0); game.auto = false; game.weather.hold = 0; game.wild.hold = { lights: 0, spout: [9e5, 9e5], fog: [9e5, 9e5] }
  window.run = n => { for (let i = 0; i < n; i++) game.step() }; window.go = (x, y, z, h = 0) => { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.updateWorld(game.f.pos, 0, 999) }
})
const leaf = await g(() => { go(500, 300, 1500); const c = [...game.chunks.values()].find(c => c.trees.length > 50), sum = () => c.treeMesh.instanceColor.array.reduce((a, v) => a + v, 0), a = sum(); game.turnSeason(5); const w = sum(); game.turnSeason(4); const s = sum(); game.turnSeason(1); return [a !== w, w !== s, c.trees.length] }); ok('trees already there change with it', leaf[0] && leaf[1], leaf)
const share = await g(() => { const at = game.f.pos.clone().set(2500, 100, 500), r = { spout: 0, fog: 0, lights: 0 }, N = 3000; let bad = 0; for (let i = 0; i < N; i++) { const t = 1.79e9 + i * 37, s = game.spoutAt(t, at), f = game.fogAt(t, at); if (s?.d < 2700) r.spout++; if (f?.d < 2700) r.fog++; r.lights += game.lightsAt(t) > .5; if (s && Math.hypot(s.x - 1850, s.z + 700) < 700 || f && Math.hypot(f.x - 1850, f.z + 700) < 1100) bad++ } for (const k in r) r[k] = +(r[k] / N).toFixed(2); return { ...r, bad } })
ok('each turns up now and then, never on the carrier', share.spout > .1 && share.spout < .7 && share.fog > .1 && share.fog < .7 && share.lights > .3 && share.lights < .6 && !share.bad, share)
const same = await g(() => { const a = game.spoutAt(1.79e9 + 150, { x: 2500, z: 500 }), c = game.spoutAt(1.79e9 + 150, { x: 2700, z: 700 }); return !a && !c || Math.hypot(a.x - c.x, a.z - c.z) < 1 }); ok('friends side by side see the same one', same)
const ride = await g(() => { // straight through the whirlwind at different heights, distances and speeds, hands off
  const r = []; game.wild.hold.spout = [2600, 1500]; for (const y of [40, 120, 300]) for (const off of [-60, 0, 60]) for (const back of [500, 350]) { go(2600 + off, y, 1500 + back); let low = 1e9, k = 0; for (let i = 0; i < 600 && !game.dead; i++) { run(1); low = Math.min(low, game.f.pos.y); k = Math.max(k, game.wild.near) } r.push({ y, off, dead: !!game.dead, low, k, hull: game.fx.player.hp, side: Math.abs(game.f.pos.x - 2600 - off) }) } return r })
ok('a whirlwind throws the jet about and never into the sea', ride.every(r => !r.dead && r.low > 20 && r.hull === 100 && r.k > .4) && ride.some(r => r.side > 60), ride.map(r => [r.y, r.off, +r.k.toFixed(2), r.low | 0, r.side | 0]))
const calm = await g(() => { go(2600 + 260, 120, 1500, 0); run(5); return game.wild.near }); ok('and leaves you alone from further off', calm === 0)
await g(() => { game.f.hover = false; game.wild.hold.fog = [2300, 900]; game.wild.hold.lights = 1; go(2300, 60, 1000); game.setClock(600); run(60) }); await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/in-fog.png` })
const cost = await g(() => { // the picture's own work, with everything on and with nothing
  const c = document.createElement('canvas').getContext('2d'), time = () => { game.draw(); c.drawImage(document.getElementById('gl'), 0, 0, 1, 1); const a = performance.now(); for (let i = 0; i < 12; i++) game.draw(); c.drawImage(document.getElementById('gl'), 0, 0, 1, 1); return (performance.now() - a) / 12 }, set = on => { game.wild.hold = on ? { lights: 1, spout: [2600, 300], fog: [2300, 500] } : { lights: 0, spout: [9e5, 9e5], fog: [9e5, 9e5] }; run(2); game.setClock(350) }
  game.detail.level = 1; go(2300, 150, 1500); const r = { off: [], on: [] }; for (let i = 0; i < 3; i++) for (const k of ['off', 'on']) { set(k === 'on'); r[k].push(time()) } return { off: Math.round(Math.min(...r.off)), on: Math.round(Math.min(...r.on)), calls: game.stats.calls } })
ok('all of it at once adds little to a picture', cost.on < cost.off * 1.35, cost)
await g(() => game.showTitle()); ok('the menu is clear of it', await g(() => !game.wild.spout && !game.wild.fog))
const m = await open('Australia/Sydney', { width: 874, height: 402 }, { hasTouch: true, isMobile: true }); await m.click('#t-settings'); const wide = await m.evaluate(() => { const f = document.getElementById('m-season'), l = [...f.querySelectorAll('label')]; return [f.scrollWidth <= f.clientWidth, l.every(e => e.scrollWidth <= e.clientWidth + 1), l[0].offsetHeight] }); ok('the choice fits a phone', wide[0] && wide[1] && wide[2] >= 38, wide); await m.screenshot({ path: `${process.env.HOME}/shots/season-phone.png` })
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
