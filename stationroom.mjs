// Several players in one room against a local server. First: (cd server && npx wrangler dev), then
// VITE_ROOMS=ws://127.0.0.1:8787 npx vite build --outDir dist-rooms
import { createRequire } from 'module'
import { createServer } from 'http'
import { readFileSync, writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(readFileSync('dist-rooms/index.html')) }).listen(0); const home = `http://127.0.0.1:${web.address().port}/`
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, typeof x === 'string' ? x : JSON.stringify(x)); if (!v) fail++ }
async function player(url = home, size = [960, 540], touch) {
  const p = await (await b.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: !!touch, isMobile: !!touch })).newPage()
  p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
    window.cut = () => [...game.edits].filter(([, e]) => e.blocks.size).map(([k, e]) => k + ':' + [...e.blocks.keys()].sort((a, b) => a - b)).sort().join('|'); window.pit = () => [...game.chunks.values()].reduce((a, c) => a + (c.edit?.craters.length ?? 0), 0) })
  await p.goto(url); await p.waitForTimeout(200)
  p.g = (f, a) => p.evaluate(f, a); p.shot = async n => { await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/r-${n}.png` }) }
  return p
}
const all = []
const together = async (n, ...k) => { for (let i = 0; i < n; i += 5) { await Promise.all(all.map((p, j) => p.g(([k]) => run(5, ...k), [k[j] ?? []]))); await new Promise(r => setTimeout(r, 36)) } await new Promise(r => setTimeout(r, 60)) }


const A = await player(); await A.click('#t-together'); await A.fill('#t-name-in', 'Ace'); await A.uncheck('#t-police'); await A.click('#t-create'); await A.waitForSelector('#t-pick:not([hidden])')
const code = await A.g(() => game.net.code); await A.check('[name=pick][value="14"]', { force: true }); await A.click('#t-play'); all.push(A)
const B = await player(home + '#' + code); await B.fill('#t-name-in', 'Bee'); await B.click('#t-join'); await B.waitForSelector('#t-pick:not([hidden])'); await B.click('#t-play'); all.push(B)
const V = `window.V = (x, y, z) => game.f.pos.clone().set(x, y, z)`; await A.g(V); await B.g(V)
// The station: both games work out its place from the shared clock
await A.g(() => { game.quest.hold = true }); for (const P of [A, B]) await P.g(() => { const f = game.f, { place, station } = game.halo; f.reset(place(0, 200, 1500), station.a); f.vel.set(0, 0, -50).applyQuaternion(f.q); f.throttle = 0 }); await together(60)
let r = await Promise.all(all.map(p => p.g(() => ({ p: game.halo.station.p.toArray(), a: game.halo.station.a, t: game.halo.station.t })))); const off = Math.hypot(...r[0].p.map((x, i) => x - r[1].p[i])); ok('the station is in the same place for both', off < 60 && Math.abs(r[0].a - r[1].a) < .01, { off: Math.round(off) })
// The second player's clock is two seconds off, as clocks are
await B.g(() => { const now = Date.now; Date.now = () => now() + 2000 })
// One lands on it: the other sees them on the strip
await A.g(() => { const f = game.f, { place, station } = game.halo; f.reset(place(0, 24, 900), station.a); f.vel.set(0, 0, -110).applyQuaternion(f.q); f.speed = 110; let n = 0; while (!f.landed && !game.dead && n++ < 900) { const m = V(0, 0, 0).subVectors(place(0, -1, Math.min(560, game.halo.local(f.pos, V(0, 0, 0)).z - 260)), f.pos).normalize(); f.q.slerp(f.q.clone().setFromUnitVectors(V(0, 0, -1), m), .06); f.throttle = .125; game.step() } f.throttle = 0; run(500) }); await together(90)
r = await B.g(() => { const o = game.net.others()[0], l = game.halo.local((o.p ?? o.pos).clone(), V(0, 0, 0)); return [l.x, l.y, l.z].map(Math.round) }); const mine = await A.g(() => { const l = game.halo.local(game.f.pos, V(0, 0, 0)); return [l.x, l.y, l.z, game.f.landed].map(Number).map(Math.round) }); ok('and a friend parked on it stands on the strip', mine[3] === 1 && Math.abs(r[0]) < 40 && Math.abs(r[1] - mine[1]) < 8 && Math.abs(r[2] - mine[2]) < 60, { mine, r }); await B.shot('station')
// The mega bomb: the same hole in both games
for (const P of [A, B]) await P.g(() => { const f = game.f; f.reset(V(100, 500, -1700), 0); f.vel.set(0, 0, -100); f.speed = 100; game.updateWorld(f.pos, 0, 999); window.stay = () => { f.pos.set(100, 500, -1700); f.vel.set(0, 0, -100); f.q.identity() }; window.near = () => { let a = 0; for (const c of game.chunks.values()) for (const b of c.buildings) if (Math.hypot((b.x + b.x1) / 2 - 100, (b.z + b.z1) / 2 + 2900) < 220) a += b.alive; return a } })
const was = await Promise.all(all.map(p => p.g(() => near()))); await A.g(() => game.fx.explode(V(100, 16, -2900), 300)); for (let i = 0; i < 12; i++) { for (const P of all) await P.g(() => stay()); await together(30) } await B.shot('mega')
r = await Promise.all(all.map(p => p.g(() => [near(), pit()]))); ok('a mega bomb leaves the same city for both', was[0] > 500 && was[0] === was[1] && r[0][0] < was[0] * .4 && Math.abs(r[0][0] - r[1][0]) < 60, { was, r })
// Beam and darts are drawn in the other game
await A.g(() => { stay(); game.act('KeyF') }); await together(10); r = await B.g(() => game.fx.flying.filter(m => m.life > 0).length); ok('a friend sees the four darts', r === 4, r)
await A.g(() => { stay(); game.act('KeyX'); run(90); game.act('KeyF') }); let lit = 0; const own = await A.g(() => [game.beaming(), game.fx.AMMO[game.fx.sel].name, game.f.landed, !!game.dead]); for (let i = 0; i < 6; i++) { await together(10); lit += await B.g(() => +game.beaming()) } ok('and the beam', lit > 0, { lit, own }); await B.shot('beam')
console.log('failures', fail); await b.close(); web.close(); process.exit(fail ? 1 : 0)
