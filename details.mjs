// The small things that happen around the jet, see src/details.js, src/wires.js and the guns and flares in src/fx.js. Pictures go to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }), g = (f, a) => p.evaluate(f, a), shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/t-${n}.png` }) }
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 500))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text().slice(0, 400)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }; window.put = (x = 400, y = 420, z = 700, a = 0) => { game.f.reset(game.f.pos.clone().set(x, y, z), a); game.fx.player.hp = 100 }
  window.hold = (v, n, y) => { const f = game.f; for (let i = 0; i < n; i++) { f.vel.set(...v); if (y) f.pos.y = y; f.q.setFromUnitVectors(f.pos.clone().set(0, 0, -1), f.vel.clone().normalize()); f.throttle = 1; run(1) } } })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(200)
await p.click('#t-make'); await p.click('#t-start'); await p.click('#t-play'); await g(() => { game.auto = false; game.quest.hold = true; game.tempo.quiet = 1e9 })

await g(() => { put(0, 900, 2000); run(5); run(160, 'Space') }); ok('a long burst heats the gun', await g(() => game.fx.gun.hot > .8)); await shot('gun'); await g(() => run(330)); ok('and it cools', await g(() => game.fx.gun.hot === 0))
await g(() => { game.details.filth.soot = 0; put(0, 900, 2000); run(60, 'Space'); run(200, 'Space') }); ok('soot settles round it', await g(() => game.details.filth.soot > .03))
await g(() => { put(0, 900, 2000); run(5); game.act('KeyV'); run(24) }); await shot('wings')
const sea = await g(() => { put(5200, 9, 900); hold([0, 0, -250], 130, 9); return [game.details.slams, game.details.sea] }); ok('the sea opens and falls shut', sea[0] > 0 && sea[1] > 0, sea); await shot('sea')
ok('not when slower', await g(() => { put(5200, 9, 900); hold([0, 0, -150], 200, 9); const n = game.details.slams; hold([0, 0, -150], 60, 9); return game.details.slams === n && !game.details.trail }))
const blast = await g(() => { const c = game.cityAt(0, 0), x = 60 * Math.round(c.x / 60) + 6.5; put(x, 400, c.z + 450); run(5); game.f.pos.y = 30; for (let i = 0; i < 150 && game.details.thrown < 4; i++) hold([0, 0, -150], 1, c.h + 14); return [game.details.thrown, game.flung.length] }); ok('the burner throws cars about', blast[0] > 2 && blast[1] > 0, blast); await shot('blast')
const tower = await g(() => { const c = game.cityAt(0, 0); let best = null, most = 0; for (const k of game.chunks.values()) for (const b of k.buildings) if (b.ny > 8 && Math.hypot(b.x - c.x, b.z - c.z) < 250 && (!best || b.ny * b.nx * b.nz > best.ny * best.nx * best.nz)) best = b
  put(c.x, 400, c.z + 300); run(3); game.fx.explode(game.f.pos.clone().set(best.x - 4, best.y + 12, best.z + 14), 60); for (let i = 0; i < 170; i++) { game.f.pos.set(best.x, best.y + 130, best.z + 230); hold([0, 0, -60], 1); most = Math.max(most, game.details.waves.length) } return [most, game.fx.spraying()] }); ok('a tower sends dust along the streets', tower[0] > 0, tower); await shot('tower')
const men = await g(() => { put(0, 700, 2000); run(5); const f = game.f; let k = 0; while (!game.details.men.some(m => m.on) && k++ < 60) game.fx.hooks.bailed({ p: f.pos.clone().add({ x: 6, y: 10, z: -160 }), v: f.vel.clone() }); run(150); const m = game.details.men[0], cross = m.cross; f.pos.copy(m.p); f.pos.x += 14; hold([0, 0, -45], 6); return [cross, m.cross] }); ok('a pilot shakes a fist at whoever comes close', men[1] > 0, men); await shot('men')

// Fuel trucks
const fuse = await g(() => { game.resetLife(); put(0, 500, 0); run(5); for (let ring = 0; ring < 30; ring++) { put(Math.cos(ring) * ring * 300, 500, Math.sin(ring) * ring * 300); game.updateWorld(game.f.pos, 0, 999); run(20); for (const r of game.life.roads.shown.values()) for (const l of r.lanes) if (l.fuel && r.d < 1400) for (let i = 1; i < l.fuel - 1; i++) if (game.life.roads.full(l, i) && game.life.roads.full(l, i + 1) && game.life.roads.full(l, i - 1)) {
  const c = { ...game.life.roads.carAt(l, i) }, P = game.f.pos.clone().set(c.x, c.y + 1, c.z); put(c.x, c.y + 90, c.z + 160); run(2); game.fx.explode(P.set(...['x', 'y', 'z'].map(k => game.life.roads.carAt(l, i)[k])), 16); let most = 0; for (let q = 0; q < 34; q++) { hold([0, 0, -5], 1); most = Math.max(most, game.details.fuses.length) } window.L = l; return [l.fuel, i, most, game.f.pos.toArray(), c, game.life.roads.full(l, i), P.toArray(), game.life.dead.size, game.dead] } } return null })
ok('fuel trucks go one after the other', fuse?.[2] > 0, fuse); await shot('fuse'); if (fuse) ok('all of them', await g(() => { for (let i = 0; i < 200; i++) hold([0, 0, -5], 1); return ![...Array(L.fuel).keys()].some(i => game.life.roads.full(L, i)) }))

// Power lines
const wire = await g(() => { game.clock.set?.(0); for (let ring = 1; ring < 24; ring++) { put(game.cityAt(0, 0).x + Math.cos(ring) * (900 + ring * 40), 420, game.cityAt(0, 0).z + Math.sin(ring) * (900 + ring * 40)); game.updateWorld(game.f.pos, 0, 999); run(25); if (game.wires.spans.length) break }
  const s = game.wires.spans[0]; if (!s) return null; const x = (s.a.x + s.b.x) / 2, z = (s.a.z + s.b.z) / 2, y = (s.a.y + s.b.y) / 2 + 19.5, dx = s.b.z - s.a.z, dz = s.a.x - s.b.x, l = Math.hypot(dx, dz); put(x - dx / l * 60, y, z - dz / l * 60); hold([dx / l * 130, 0, dz / l * 130], 40, y); return [game.wires.spans.length, game.wires.cuts.length, x, y, z] })
ok('there are power lines and one snaps', wire?.[1] > 0, wire); await g(([, , x, y, z]) => { put(x, y + 6, z + 70); hold([0, 0, -3], 80) }, wire); await shot('wire'); ok('the town goes dark', await g(() => game.wires.dark === 1)); await g(() => { for (let i = 0; i < 3300; i++) { put(0, 700, 0); run(1) } }); ok('and gets its lights back', await g(() => game.wires.dark === 0))

// A missile that just misses
const back = await g(() => { put(0, 900, 2000); run(3); const f = game.f, e = game.spawn(f, 500); if (!e) return 'no enemy'; run(2); const P = f.pos.clone(); game.fx.foeMissile(P.clone().add({ x: 24, y: 0, z: -260 }), P.clone().set(0, 0, 1), 'me'); const m = game.fx.flying.find(m => m.life > 0 && m.lock === 'me'); if (!m) return 'no missile'; let n = 0; while (n++ < 240 && m.lock === 'me' && m.life > 0) { m.v?.set(0, 0, 420); hold([0, 0, -200], 1) } return [m.lock !== 'me' && !!m.lock, m.bite, n] }); ok('return to sender', back[0] === true, back)

// Nearly dead
const low = await g(() => { put(0, 900, 2000); game.fx.player.hp = 12; run(3); const a = game.details.hush; game.fx.hooks.feat('kill'); run(3); const c = game.details.hush; game.fx.player.hp = 100; run(3); return [a, c, game.saved.patch] }); ok('quiet when nearly dead, until the next kill, and a patch to show for it', low[0] && !low[1] && low[2] > 0, low)
await g(() => { game.details.filth.dust = .9; game.details.filth.salt = .5; put(0, 900, 2000); run(3); for (let i = 0; i < 40; i++) { game.orbit.y = .9; game.orbit.idle = 0; run(1) } }); await shot('filth')
ok('a new coat covers the patch', await g(() => { game.saved.paint = (game.saved.paint ?? 0) + 1; run(3); return !game.saved.patch }))
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
