// Coming down under the parachute on a roof, a train, a ship, a warship or the carrier. Saves pictures to ~/shots
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(), g = (f, a) => p.evaluate(f, a); p.setDefaultTimeout(120000)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text().slice(0, 300)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/d-${n}.png` }) }
await g(() => { game.play(0); game.auto = false; game.quest.hold = true; game.weather.hold = 0; window.W = game.wing, window.H = game.heat
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }; window.key = c => dispatchEvent(new KeyboardEvent('keydown', { code: c }))
  window.put = (x, y, z, h = 0) => { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.f.throttle = .6; game.updateWorld(game.f.pos, 0, 999); game.fx.player.hp = 100 }
  window.gaps = () => W.men.map(m => Math.round(m.p.distanceTo(game.f.pos))); window.states = () => W.men.map(m => m.state).join() })
await g(() => { window.V = (x, y, z) => game.f.pos.clone().set(x, y, z)
  window.jump = (x, y, z) => { while (game.dead) run(1); put(x, 460, z); run(2); key('KeyJ'); run(170); game.f.pos.set(x, y, z); game.f.vel.set(.01, -9, 0) } // under an open canopy, straight over the place
  window.land = (n = 600) => { while (game.down.flat === null && game.dead && n-- > 0) run(1); return game.down.spot }
  window.end = () => { let n = 0; while (game.dead && n++ < 900) run(1); return [n, game.f.landed] } })
let s = await g(() => { put(100, 300, -1300); const b = [...game.chunks.values()].flatMap(c => c.buildings).filter(b => b.alive > 20).sort((a, b) => b.ny - a.ny)[0]; window.B = b; const top = game.surface(b.x + 7, b.z + 7); jump(b.x + 7, 0, b.z + 7); let y = 400; while (y > 0 && !game.solid(b.x + 7, y, b.z + 7)) y--; game.f.pos.set(b.x + 7, y + 25, b.z + 7); game.f.vel.set(.01, -9, 0); return [land(), Math.round(game.f.pos.y), y, game.rush.feed?.sum, b.ny] }); ok('a rooftop scores', s[0] === 'ROOFTOP' && Math.abs(s[1] - s[2]) < 6 && s[3] >= 1000, s)
await g(() => run(40)); await shot('roof'); s = await g(() => end()); ok('then back at the airstrip', s[0] < 400 && s[1], s)
s = await g(() => { jump(B.x - 14, 0, B.z + 7); let y = 400; while (y > 0 && !game.solid(B.x + 7, y, B.z + 7)) y--; game.f.pos.set(B.x - 16, y - 15, B.z + 7); game.f.vel.set(24, -9, 0); run(90, 'KeyD'); return [game.down.flat, game.down.spot, game.f.pos.x < B.x, y] }); ok('the wall of a building only bounces the parachute off', s[0] === null && s[2] || !s[1], s); await g(() => end())
s = await g(() => { jump(1800, 0, 900); game.f.pos.y = 20; game.rush.feed = null; const w = land(); return [w, game.down.flat !== null, !!game.rush.feed] }); ok('open water or a field does not score', !s[0] && s[1], s); await g(() => end())
// Things that move: the pilot is put just above one and has to come down on it, then ride along
const PLACES = {
  train: () => { for (let n = 0; n < 12; n++) { const w = game.wagon(game.life.t, n, 2, {}); if (Math.hypot(w.x - 100, w.z + 2900) < 9000 && Math.hypot(game.wagon(game.life.t + 1, n, 2, {}).x - w.x, game.wagon(game.life.t + 1, n, 2, {}).z - w.z) > 5) return () => { const w = game.wagon(game.life.t, n, 2, {}); return [w.x, w.y + 14, w.z] } } },
  warship: () => () => { const s = game.fleet[0]; return [s.x - Math.sin(s.a) * 45, 22, s.z + Math.cos(s.a) * 45] },
  ship: () => { put(3000, 460, 0); run(5); return () => { for (let x = 1500; x < 4500; x += 12) for (let z = -1500; z < 1500; z += 12) if (game.lifeAt(x, 5, z)?.kind === 'ship') return [x, 30, z] } }, carrier: () => () => window.deckAt }
await g(p => { window.PLACES = Object.fromEntries(p) ; for (const k in PLACES) PLACES[k] = eval(PLACES[k]) }, Object.entries(PLACES).map(([k, v]) => [k, v.toString()]))
await g(() => { window.deckAt = null; for (let x = 1500; x < 3500 && !deckAt; x += 10) for (let z = -1500; z < 2500; z += 10) if (game.surface(x, z) > 14 && game.surface(x, z) < 40 && game.surface(x, z) === game.surface(x + 6, z) && game.surface(x - 15, z + 150) === game.surface(x, z)) { deckAt = [x - 15, game.surface(x, z) + 20, z + 120]; break } })
for (const [k, name] of [['train', 'CAUGHT THE TRAIN'], ['warship', 'BOARDED A WARSHIP'], ['ship', 'ON A SHIP'], ['carrier', 'ON THE CARRIER']]) {
  s = await g(k => { put(100, 460, -1300); let at = PLACES[k](), q = at?.(); if (!q) return 'none found'; jump(q[0], 60, q[2]); q = at(); game.updateWorld(V(...q), 0, 999); game.rush.feed = null; game.f.pos.set(...q); game.f.vel.set(.01, -9, 0); const w = land(500), won = game.rush.feed?.sum, a = game.f.pos.clone(), b = at(); run(90); const c = at(); return { w, won, rides: Math.round(game.f.pos.distanceTo(a)), moved: b && c ? Math.round(Math.hypot(c[0] - b[0], c[2] - b[2])) : null, y: Math.round(game.f.pos.y), still: game.lifeAt(game.f.pos.x, game.f.pos.y - 1, game.f.pos.z)?.kind } }, k)
  ok(k + ' scores and carries the pilot along', s.w === name && s.won > 0 && Math.abs(s.rides - s.moved) < 13, s); await shot(k); await g(() => end())
}
s = await g(() => { game.endless(); game.rush.mult = 4; jump(B.x + 7, 300, B.z + 7); let y = 400; while (y > 0 && !game.solid(B.x + 7, y, B.z + 7)) y--; game.f.pos.set(B.x + 7, y + 25, B.z + 7); game.f.vel.set(.01, -9, 0); const n = game.rush.score; const early = game.rush.over; const w = land(); const won = game.rush.score - n; run(260); return [w, won, early, game.rush.over] }); ok('endless waits for the landing, pays for it and ends', s[0] === 'ROOFTOP' && s[1] > 3000 && !s[2] && s[3], s)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
