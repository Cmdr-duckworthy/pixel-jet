// The police: what earns stars, who turns up, losing them, getting caught, and the plate on every screen. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
async function open(opt) {
  const c = await b.newContext(opt), p = await c.newPage(); p.setDefaultTimeout(110000)
  p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  await p.evaluate(() => {
    game.weather.hold = 0; game.play(0); game.auto = false; window.H = game.heat
    window.run = n => { for (let i = 0; i < n; i++) game.step() }
    window.put = (x, y, z, h = 0) => { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.f.throttle = .5; game.updateWorld(game.f.pos, 0, 999) }
    window.cops = () => game.fx.foes.filter(e => e.cop)
    window.kinds = () => ['bird', 'jet', 'tank'].map(k => cops().filter(e => k === (e.bird ? 'bird' : e.ground ? 'tank' : 'jet')).length)
    window.hold = (s, x = 100, y = 260, z = -1300) => { for (let i = 0; i < s; i++) { if (i % 4 === 0 || game.dead) put(x, y, z); for (let k = 0; k < 6; k++) { game.fx.player.hp = 100; run(10) } } } // stays around the same place
    window.hide = () => { put(9000, 700, 9000); for (const e of cops()) e.eye = false } // far from everyone
  })
  return { p, g: (f, a) => p.evaluate(f, a), shot: async n => { await p.evaluate(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/pol-${n}.png` }) } }
}
const { p, g, shot } = await open({ viewport: { width: 1280, height: 720 } })

ok('nobody comes for a peaceful flight', await g(() => { put(100, 500, 900); let n = 0; for (let i = 0; i < 40; i++) { if (i % 10 === 0) put(100, 500, 900); run(60); n += game.fx.foes.length } return n === 0 && !H.stars }))
const first = await g(() => { put(100, 300, -1300); const b = [...game.chunks.values()].flatMap(c => c.buildings).find(b => b.alive > 20); game.fx.explode(game.f.pos.clone().set(b.x + 7, b.y + 20, b.z + 7), 54); run(5); return [H.stars, Math.round(H.points)] }); ok('one missile into a building earns the first star', first[0] === 1, first)
await g(() => run(20)); await shot('one')
const small = await g(() => { const r = []; put(100, 1000, -1300); run(5)
  let car = null, q; for (let i = 0; i < 400 && !car; i++) { q = game.f.pos.clone().set(100 + (i % 20 - 10) * 60, 0, -1300 + (Math.floor(i / 20) - 10) * 60); q.y = game.surface(q.x, q.z); car = game.carNear(q, 40) }
  for (const blast of [false, true]) { car = game.carNear(q, 400); game.setHeat(0); game.fx.explode(game.f.pos.clone().set(car.x, car.y + 1, car.z), blast ? 54 : 9, blast); r.push(H.stars) }
  put(1800, 500, 900); game.setHeat(0); const b = [...game.chunks.values()].filter(c => c.buildings.length > 3 && c.buildings.every(b => b.ny < 3))[0].buildings[0]; game.fx.explode(q.clone().set(b.x + 7, b.y + 6, b.z + 7), 14); r.push(H.stars); return r })
ok('so does a single car, shot or hit by a missile that takes the road with it, or a single house', small.join() === '1,1,1', small)
ok('someone else’s explosion does not', await g(() => { game.setHeat(0); const b = [...game.chunks.values()].flatMap(c => c.buildings).find(b => b.alive > 20); game.fx.explode(game.f.pos.clone().set(b.x + 7, b.y + 20, b.z + 7), 54, true, true); run(5); return H.points === 0 }))
const teams = []; for (const n of [1, 2, 3, 4, 5]) teams.push(await g(n => { game.setHeat(0); put(100, 260, -1300); game.setHeat(n); let most = [0, 0, 0], low = 100, sum = 0; for (let i = 0; i < 30; i++) { hold(1); kinds().forEach((k, j) => { most[j] = Math.max(most[j], k) }) } return most }, n))
ok('every star sends more', JSON.stringify(teams.map(t => t.reduce((a, b) => a + b))) === '[1,2,3,5,7]', teams)
const tank = await g(() => { game.setRide(3); run(30); game.setHeat(3); let most = [0, 0, 0]; for (let i = 0; i < 25; i++) { game.fx.player.hp = 100; if (i % 3 === 0) { const s = game.f; s.reset(s.pos.clone().set(67, 0, -1900), 0) } run(60); kinds().forEach((k, j) => { most[j] = Math.max(most[j], k) }) } game.setHeat(0); game.setRide(0); return most }); ok('a tank is chased by tanks', tank[2] > 0 && tank[1] === 0, tank)

// Getting away
const drop = await g(() => { put(100, 260, -1300); game.setHeat(3); hold(15); const seen = H.seen; hide(); const at = []; let was = H.stars; for (let i = 0; i < 90 && H.stars; i++) { if (i % 5 === 0) hide(); run(60); if (H.stars !== was) { at.push(i); was = H.stars } } return { seen, at, left: H.stars } })
ok('out of sight the stars come off one at a time', drop.seen && drop.at.length === 3 && drop.at[0] > 9 && drop.left === 0, drop)
ok('and the police go home', await g(() => { hide(); for (let i = 0; i < 40; i++) { if (i % 5 === 0) put(9000, 700, 9000); run(60) } return game.fx.foes.length === 0 }))
const loose = await g(() => { put(100, 260, -1300); game.setHeat(3); hold(8); hide(); for (let i = 0; i < 150 && H.slip < .7; i++) run(6); return H.slip }); await shot('loose'); await g(() => { const n = H.stars; while (H.stars === n) run(1); run(9) }); await shot('falling'); ok('the last star works loose first', loose >= .7, loose)
ok('a crash clears it', await g(() => { put(100, 260, -1300); game.setHeat(4); hold(5); game.crash(); run(3); const n = [H.stars, Math.round(H.points)]; run(200); return !n[0] && !n[1] && !H.stars }))
ok('parked at the airstrip they lose you', await g(() => { game.setHeat(1); run(60 * 12); return H.stars === 0 }))

// Everything else around it
const shotDown = await g(() => { put(100, 400, -1300); game.setHeat(1); hold(6); const e = cops()[0], was = H.points; e.hp = 0; e.by = 'GUNS'; run(3); return [was, H.points] }); ok('shooting one down makes it worse', shotDown[1] === shotDown[0] + 25 || shotDown[1] > shotDown[0], shotDown)
ok('anti-air guns only wake at four stars', await g(() => { const n = s => { game.setHeat(0); put(100, 160, -2300); game.setHeat(s); run(30); return game.fx.foes.filter(e => e.k).length }; const r = [n(3), n(4)]; game.setHeat(0); run(3); return r[0] === 0 && r[1] > 0 }))
const job = await g(() => { game.setHeat(0); const Q = game.quest; put(1800, 500, 900); let n = 0; while (!game.offer(game.f, 'wreck') && n++ < 9); game.answer(game.f); put(Q.town.x, 260, Q.town.z + 520); run(60); const h = game.chunks.get(Q.town.k).buildings.filter(b => b.alive && b.ny === 1); for (const b of h) game.fx.explode(game.f.pos.clone().set(b.x + 7, b.y + 6, b.z + 7), 14); run(5); return [h.length, H.points, Q.text] }); ok('knocking down a town that asked for it is no crime', job[0] > 4 && job[1] === 0, job)
const calls = await g(() => { game.quest.stage = null; let rang = 0; for (let i = 0; i < 160; i++) { if (i % 4 === 0) { put(1800, 500, 900); game.setHeat(1) } run(60); if (game.quest.stage) rang++ } return rang }); ok('nobody rings someone who is wanted', calls === 0, calls)
ok('raiders keep their own colours', await g(() => { game.setHeat(3); hold(20); game.setHeat(0); const e = game.spawn(game.f, 700); return !e.cop && e.jet.material.coat.kind.value === -1 && e.jet.material.color.getHex() === 0xb0506a }))
ok('no police in endless mode or on the menu', await g(() => { game.setHeat(3); game.endless(); run(200); const a = H.stars || cops().length; game.showTitle(); return !a && !H.stars }))

for (const [n, w, h] of [['phone', 874, 402], ['small', 667, 375], ['upright', 402, 874]]) {
  const d = await open({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await d.g(() => { put(100, 260, -1300); game.setHeat(3); hold(9); let n = 0; while (!game.offer(game.f, 'parcel') && n++ < 9); game.answer(game.f); run(60) }); await d.shot(n); await d.g(() => { game.cockpit = true; run(60) }); await d.shot(n + '-seat')
}
await g(() => { game.play(0); put(100, 260, -1300); game.setHeat(5); game.cockpit = true; hold(8); game.cockpit = true; run(60) }); await shot('seat')
await g(() => { game.cockpit = false; hold(1); const e = cops().find(e => e.bird); e.p.copy(game.f.pos).add({ x: 14, y: 5, z: -30 }); run(1) }); await shot('bird')
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
