// Checks the clouds and storms: the same for everyone, gentle on the controls, no flicker, affordable. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => writeFileSync(`${process.env.HOME}/shots/${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) g.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL() })).split(',')[1], 'base64'))
await g(() => {
  game.play(0); game.auto = false
  window.run = n => { for (let i = 0; i < n; i++) game.step() }
  window.go = (x, y, z, h = 0) => { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.updateWorld(game.f.pos, 0, 999) }
  const c = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  window.light = () => { game.draw(); c.drawImage(document.getElementById('gl'), 0, 0, 64, 36); const d = c.getImageData(0, 0, 64, 36).data; let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] + d[i + 1] + d[i + 2]; return s / d.length * 4 / 3 }
})
const when = await g(() => { let on = 0, n = 0, starts = 0, was = 0, step = 0; const t0 = 1.79e9; for (let t = t0; t < t0 + 42000; t++) { const s = game.stormAt(t); on += s > .5; starts += s > .5 && was <= .5; step = Math.max(step, Math.abs(s - was)); was = s; n++ } return { share: on / n, starts, step } })
ok('storms come and go, and build up slowly', when.share > .15 && when.share < .4 && when.starts === 100 && when.step < .06, when)
const bolts = await g(() => { let last = null, gap = 99, n = 0; const p = { x: 900, z: -400 }; for (let t = 5000; t < 5700; t += .05) { const s = game.strikeNear(t, p); if (s.age < .05) { if (last !== null) gap = Math.min(gap, t - last); last = t; n++ } } const a = game.strikeNear(5003.6, p), b = game.strikeNear(5003.6, { x: 960, z: -300 }); return { gap, n, same: a.x === b.x && a.z === b.z } })
ok('strikes are spaced out and the same for friends', bolts.gap > 3.3 && bolts.n > 90 && bolts.same, bolts)
const bumps = await g(() => {
  const fly = hold => { game.weather.hold = hold; go(500, 330, 1500); let lo = 1e9, hi = 0, roll = 0; for (let i = 0; i < 900; i++) { run(1); lo = Math.min(lo, game.f.pos.y); hi = Math.max(hi, game.f.pos.y); roll = Math.max(roll, Math.abs(game.f.bank)) } return { x: game.f.pos.x, sway: hi - lo, roll } }
  const a = fly(0), b = fly(1); return { off: Math.abs(a.x - b.x), calm: a.sway, storm: b.sway, roll: b.roll }
})
ok('rough air is felt but does not steer the jet', bumps.storm > .5 && bumps.storm < bumps.calm + 12 && bumps.roll < .08 && bumps.off < 25, bumps)
const flash = await g(() => { game.weather.hold = 1; go(500, 300, 1500); run(5); let n = 0; while (game.weather.strike.age > .02 || game.weather.strike.d > 2600) { run(1); if (n++ > 6000) return null; if (game.f.pos.y < 200 || n % 600 === 0) go(500, 300, 1500) } const s = game.weather.strike; go(s.x, 260, s.z + 1500); const v = []; for (let i = 0; i < 50; i++) { run(1); if (i % 2 === 0) v.push(light()) } let turns = 0; for (let i = 2; i < v.length; i++) if ((v[i] - v[i - 1]) * (v[i - 1] - v[i - 2]) < 0 && Math.abs(v[i] - v[i - 1]) > 1.5) turns++; return { rise: Math.max(...v) - v.at(-1), turns } })
ok('lightning swells once and fades', flash && flash.rise > .5 && flash.rise < 60 && flash.turns <= 1, flash)
await g(() => { for (;;) { run(1); if (game.f.pos.z < game.weather.strike.z) go(500, 300, 1500); if (game.weather.strike.age < .02) break } const s = game.weather.strike; go(s.x, 260, s.z + 1500); run(7) }); await shot('w-lightning')
for (const [n, y, hold, t] of [['sunset', 1000, 0, 20], ['through', 560, 0, 20], ['day', 560, 0, 600], ['night', 420, 0, 350], ['storm', 280, 1, 600], ['inside', 700, 1, 600]]) { await g(([y, hold, t]) => { game.weather.hold = hold; go(500, y, 1500); if (y === 1000) game.keys.add('KeyW'); for (let i = 0; i < 45; i++) { game.setClock(t); run(1) } game.keys.clear() }, [y, hold, t]); await shot('w-' + n) }
// Lightning: everyone in the air has the same chance, and a hit takes the power for a moment
const even = await g(() => {
  game.setClock(600); game.weather.hold = 1; const n = { me: 0, foe: 0, low: 0, high: 0 }, was = new Map(); let strikes = 0, last = -1
  const seen = (k, o, key) => { const c = o.cut > 0; if (c && !was.get(k)) n[key]++; was.set(k, c) }
  go(500, 400, 1500); const e = game.spawn(game.f, 900), low = { cut: 0 }, high = { cut: 0 }, at = game.f.pos.clone(), P = (y) => at.clone().setY(y)
  const planes = [{ k: 0, p: P(400), o: game.f }, { k: e.slot + 10, p: P(410), o: e }, { k: 40, p: P(game.floor() + 40), o: low }, { k: 41, p: P(1300), o: high }]
  const roll = game.stepStorm; for (let t = 1e5; t < 1e5 + 7 * 4000; t += .1) { roll(t, .1, game.f, 1, planes); game.f.cut = Math.max(0, game.f.cut - .1); seen('me', game.f, 'me'); seen('e', e, 'foe'); seen('l', low, 'low'); seen('h', high, 'high'); if (game.weather.strike.n !== last) { last = game.weather.strike.n; strikes++ } }
  game.f.cut = e.cut = 0; return { ...n, strikes }
})
ok('every plane has the same chance, none low down or above the clouds', even.me > 260 && even.me < 380 && even.foe > 260 && even.foe < 380 && !even.low && !even.high, even)
const zap = await g(() => {
  game.weather.odds = 0; go(500, 400, 1500); run(400); const wait = () => { for (let i = 0; i < 900 && !(game.f.cut > 0); i++) { game.fx.player.hp = 100; run(1); if (game.f.pos.y < 250 || game.f.pos.y > 700) go(500, 400, 1500) } }
  go(500, 400, 1500); const e = game.spawn(game.f, 900); game.weather.odds = 1; wait(); game.weather.odds = 0
  const r = { me: game.f.cut, foe: e.cut, throttle: game.f.throttle, bolt: Math.hypot(game.weather.strike.x - game.f.pos.x, game.weather.strike.z - game.f.pos.z), hull: game.fx.player.hp }; run(3); return r
})
ok('a strike cuts the power of the player and the other jet alike, and hurts nobody', zap.me > 2.5 && zap.foe > 2.5 && zap.throttle === 0 && zap.bolt < 20 && zap.hull === 100, zap); await shot('w-struck')
await g(() => { game.cockpit = true; run(50) }); await shot('w-struck-cockpit')
const after = await g(() => { game.weather.odds = 0; const shots = game.fx.loaded.filter(Boolean).length; dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })); const held = game.fx.loaded.filter(Boolean).length; run(200); game.cockpit = false; run(60); return { cut: game.f.cut, throttle: game.f.throttle, held: held === shots, dead: game.dead, speed: game.f.speed } })
ok('weapons are dead too, and it all comes back', after.cut === 0 && after.throttle > 0 && after.held && !after.dead && after.speed > 75, after)
const cost = await g(() => { const c = document.createElement('canvas').getContext('2d'), time = l => { game.detail.level = l; for (let i = 0; i < 2; i++) game.draw(); c.drawImage(document.getElementById('gl'), 0, 0, 1, 1); const a = performance.now(); for (let i = 0; i < 4; i++) game.draw(); c.drawImage(document.getElementById('gl'), 0, 0, 1, 1); return Math.round((performance.now() - a) / 4) }; const r = {}; for (const hold of [0, 1]) for (const l of [0, 1, 2, 3]) { game.weather.hold = hold; go(500, 560, 1500); run(30); r[`${hold ? 'storm' : 'calm'} ${l}`] = time(l) } return r })
console.log('milliseconds a frame without a graphics card', JSON.stringify(cost))
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
