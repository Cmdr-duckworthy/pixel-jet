// Wingmen: called, in formation, against the police, shot down and sent home. Then parachute landings that score. Saves pictures to ~/shots
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(), g = (f, a) => p.evaluate(f, a); p.setDefaultTimeout(120000)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text().slice(0, 300)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/w-${n}.png` }) }
await g(() => { game.play(0); game.auto = false; game.quest.hold = true; game.weather.hold = 0; window.W = game.wing, window.H = game.heat
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }; window.key = c => dispatchEvent(new KeyboardEvent('keydown', { code: c }))
  window.put = (x, y, z, h = 0) => { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.f.throttle = .6; game.updateWorld(game.f.pos, 0, 999); game.fx.player.hp = 100 }
  window.gaps = () => W.men.map(m => Math.round(m.p.distanceTo(game.f.pos))); window.states = () => W.men.map(m => m.state).join() })
// Coming and going
let s = await g(() => { put(1800, 300, 900); run(10); key('KeyG'); run(1); const a = states(); key('KeyG'); run(1); let n = 0; while (!W.men.every(m => m.near) && n++ < 1800) run(1); return [a, states(), +(n / 60).toFixed(1)] }); ok('one joins, then the other', s[0] === 'up,' && s[1] === 'up,up' && s[2] < 20, s)
await g(() => run(120)); await shot('formation'); await g(() => { game.orbit.x = .9; game.orbit.y = .35; game.orbit.zoom = -.3; game.orbit.idle = 0; run(20) }); await shot('formation-side'); await g(() => { game.orbit.x = game.orbit.y = game.orbit.zoom = 0; game.cockpit = true; run(30) }); await shot('formation-seat'); await g(() => { game.cockpit = false })
s = await g(() => { let far = 0, close = 99, hit = 0; const go = (n, ...k) => { for (let i = 0; i < n; i++) { run(1, ...k); far = Math.max(far, ...gaps()); close = Math.min(close, ...gaps()); for (const m of W.men) if (game.solid(m.p.x, m.p.y, m.p.z)) hit++ } }
  put(1800, 400, 900); run(600); far = 0; close = 99; go(150, 'KeyD'); go(150, 'KeyS'); go(120, 'KeyA'); go(60); return { far, close, hit, dead: game.dead } }); ok('they hold formation through turns and climbs', s.far < 160 && s.close > 8 && !s.hit && !s.dead, s); await shot('turn')
s = await g(() => { let hit = 0, n = 0; put(100, 0, 500); for (let i = 0; i < 1500; i++) { if (i % 300 === 0) { put(100, 0, 500 - i); game.f.pos.y = 110 } run(1); if (i % 300 > 120) for (const m of W.men) { n++; if (game.solid(m.p.x, m.p.y, m.p.z)) hit++ } } return [hit, n, states()] }); ok('and stay out of the buildings over a city', s[0] < s[1] * .02 && s[2] === 'up,up', s)
await g(() => { put(1800, 300, 900); run(400); key('KeyG'); run(30) }); s = await g(() => { const a = states(); let n = 0; while (states() !== ',' && n++ < 1200) run(1); return [a, states(), W.men.some(m => m.o.visible)] }); ok('a third call sends both home', s[0] === 'home,home' && s[1] === ',' && !s[2], s)
// The police
const fight = (stars, men) => g(([stars, men]) => { const life = [], kills = []; for (let k = 0; k < 5; k++) { put(100, 300, -1300); game.setHeat(0); run(5); while (W.up < men) { W.men.forEach(m => m.wait = 0); key('KeyG'); run(1) } run(500); game.setHeat(stars); game.fx.player.hp = 100; let t = 0; const seen = new Set(); let down = 0
    while (t < 5400 && game.fx.player.hp > 0 && !game.dead) { if (t % 240 === 0) { const hp = game.fx.player.hp; put(100 + Math.sin(t) * 300, 300, -1300 + Math.cos(t) * 300, t); game.fx.player.hp = hp } run(1); t++; for (const e of game.fx.foes) if (e.cop && e.hp <= 0 && !seen.has(e)) { seen.add(e); down++ } if (H.stars < stars) game.setHeat(stars) }
    life.push(Math.round(t / 60)); kills.push(down); W.men.forEach(m => m.hp = Math.max(m.hp, 0)); while (game.dead) run(1); game.setHeat(0); if (W.men.some(m => m.state)) { game.showTitle(); game.play(0); game.auto = false; game.quest.hold = true; W.men.forEach(m => m.wait = 0) } } return { life, kills } }, [stars, men])
const sum = a => a.reduce((x, y) => x + y), one = {}; for (const n of [2, 4]) for (const m of [0, 1, 2]) { one[n + '' + m] = await fight(n, m); console.log('     ', n, 'stars,', m, 'wingmen', JSON.stringify(one[n + '' + m])) }
ok('two wingmen shoot police down and buy time', sum(one['22'].kills) > 0 && sum(one['22'].life) >= sum(one['20'].life) && sum(one['42'].life) > sum(one['40'].life))
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
