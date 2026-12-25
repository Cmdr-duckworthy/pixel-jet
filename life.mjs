// Checks traffic, trains, ships, the carrier and the anti-air guns. Saves pictures to ~/shots.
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
  game.play(0); game.auto = false; game.real.on = false // the landings here are flown without anybody holding a torn wing level
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.at = () => { const f = game.f; return { x: Math.round(f.pos.x), y: +f.pos.y.toFixed(1), z: Math.round(f.pos.z), v: Math.round(f.speed), landed: f.landed, hp: Math.round(game.fx.player.hp), dead: !!game.dead } }
  window.go = (x, y, z, h) => { while (game.dead) run(1); game.f.reset(game.f.pos.clone().set(x, y, z), h); game.updateWorld(game.f.pos, 0, 999) }
  window.approach = (x, z, y) => { const f = game.f; go(x, y, z, 0); f.throttle = .3; game.fx.player.hp = 40; let n = 0
    while (!f.landed && !game.dead && n++ < 2400) { game.keys.clear(); if (f.speed > 85) game.keys.add('ArrowDown'); else if (f.throttle < .3) game.keys.add('ArrowUp'); if (f.vel.y > -10) game.keys.add('KeyW'); if (f.vel.y < -16) game.keys.add('KeyS'); run(1) } game.keys.clear() }
  window.car = r => { for (let x = -400; x < 700; x += 4) { const c = game.carNear({ x, y: 14, z: -2873.5 }, r); if (c) return c } }
})
let s
// Same time, same place
const same = await g(() => { const o = [1, 2].map(k => { run(k * 40); game.stepLife(5000, { x: 100, z: -2900 }); return JSON.stringify([car(4), (() => { const r = []; for (let z = -4000; z < 2000; z += 25) for (let x = 1600; x < 3900; x += 9) if (game.lifeAt(x, 4, z)) r.push(x, z); return r })()]) }); return [o[0] === o[1], o[0].length] })
ok('the same time puts everything in the same place', same[0] && same[1] > 60, same)
await g(() => { go(100, 90, -2330, 0); run(30) }); await shot('v-city')
await g(() => { go(500, 110, -2050, -.3); run(20) }); await shot('v-train')
await g(() => { go(130, 45, -2600, 0); run(10) }); await shot('v-street')
await g(() => { game.setClock(300); go(130, 60, -2500, 0); run(10); game.setClock(300) }); await shot('v-night'); await g(() => game.setClock(0))
const hit = await g(() => { const c = car(4), n0 = game.life.dead.size; game.fx.explode(game.f.pos.clone().set(c.x, 15, c.z), 30, false); const n = game.life.dead.size; game.life.dead.forEach((t, k) => game.life.dead.set(k, game.life.t)); run(2); return [n0, n, game.life.dead.size] })
ok('a blast takes cars, and they come back', hit[0] === 0 && hit[1] > 0, hit)
const tr = await g(() => { go(500, 200, -2150, 0); let r; for (let n = 0; n < 12 && !r; n++) { const w = game.wagon(game.life.t, n, 2, {}); if (Math.hypot(w.x - 100, w.z + 2900) < 6000) r = game.f.pos.clone().set(w.x, w.y + 4, w.z) } if (!r) return null; game.fx.explode(r, 54, false); const gone = !game.lifeAt(r.x, r.y, r.z); return [gone, [...game.life.dead.keys()]] })
ok('a train can be destroyed', tr?.[0] && tr[1].some(k => k[0] === 't'), tr)
const sh = await g(() => { let r = null; for (let z = -4000; z < 2200 && !r; z += 9) for (let x = 1600; x < 3900; x += 9) if (game.lifeAt(x, 4, z)?.kind === 'ship') { r = game.f.pos.clone().set(x, 6, z); break } if (!r) return null; go(r.x - 150, 70, r.z + 330, .4); run(2); window.R0 = r; return [r.x, r.z] }); ok('ships are at sea', !!sh, sh); await shot('v-ship')
const sink = await g(() => { const out = []; for (let i = 0; i < 2; i++) { game.fx.explode(R0.clone(), 60, false); out.push(!game.lifeAt(R0.x, 4, R0.z)) } go(R0.x - 150, 70, R0.z + 330, .4); run(150); return out }); ok('a ship takes two good hits', !sink[0] && sink[1], sink); await shot('v-sink')
// The carrier
await g(() => { go(1700, 150, 100, .15); run(40) }); await shot('v-carrier')
for (const i of [0, 1]) {
  await g(i => { game.setRide(i); run(10); approach(1844, 0, 90) }, i); s = await g(() => at()); ok('lands on the carrier', s.landed && !s.dead && s.y > 23 && s.y < 26, s); await shot('v-deck' + i)
  await g(() => run(400)); s = await g(() => at()); ok('is caught, stops and is repaired', s.landed && s.v === 0 && s.hp === 100 && s.z > -870, s); await shot('v-stop' + i)
  await g(() => { run(110, 'KeyE'); run(300) }); s = await g(() => at()); ok('takes off again', !s.landed && !s.dead && s.y > 30, s)
}
await g(() => { go(1844, 24.1, -540, 0); game.f.settle(0); run(20, 'KeyE'); let top = 0; for (let i = 0; i < 1200 && !game.dead; i++) { run(1); top = Math.max(top, game.f.pos.y) } window.top0 = top }); s = await g(() => at()); ok('rolling slowly off the edge never flies', s.dead && await g(() => top0 < 26), s)
await g(() => { go(1879, 24.1, -600, 0); game.f.settle(0); for (let i = 0; i < 500; i++) run(1, ...(game.f.throttle < .12 && game.f.v < 8 ? ['KeyE'] : [])) }); s = await g(() => at()); ok('the tower stops a taxiing jet', !s.dead && s.y < 27, s)
await g(() => { go(1879, 38, -400, 0); run(140) }); s = await g(() => at()); ok('flying into the tower is a crash', s.dead, s)
// The caught cable: stretches with the jet, drops when it stops, slides back
const V = () => g(() => game.cables.map(c => [Math.round(c.pull), +c.y.toFixed(1), Math.round(c.x)]))
for (const [n, z, h, x] of [['north', -560, 0, 1844], ['north, off centre', -602, 0, 1836], ['south', -700, Math.PI, 1846]]) {
  await g(([x, z, h]) => { go(x, 24.1, z, h); game.f.settle(h, 88); game.f.wire = true; run(18) }, [x, z, h]); const mid = await V(); if (h === 0) await shot('v-cable-a' + z); await g(() => { let k = 0; while (game.f.wire && k++ < 300) run(1) }); const end = await V(), gap = await g(() => Math.abs(game.f.pos.z + 700)); await shot('v-cable-b' + z)
  await g(() => run(30)); const slack = await V(); await shot('v-cable-c' + z); await g(() => run(200)); const back = await V()
  const pull = a => Math.max(...a.map(c => Math.abs(c[0]))), high = a => Math.max(...a.map(c => c[1]))
  ok('cable, landing ' + n, end.filter(c => c[0]).length === 1 && pull(end) > 8 && pull(end) >= pull(mid) && high(end) > 1 && high(slack) === 0 && pull(slack) > 8 && pull(back) === 0, { mid, end, slack, back })
}
// Guns
const quiet = await g(() => { game.setHeat(0); go(100, 160, -2300, 0); game.fx.player.hp = 100; run(240); return [game.fx.foes.length, at().hp] }); ok('guns stay silent while nobody is wanted', quiet[0] === 0 && quiet[1] === 100, quiet)
const loud = await g(() => { game.setHeat(4); let low = 100, n = 0; for (let k = 0; k < 6; k++) { go(-500 + k * 200, 200, -2200, 0); game.setHeat(4); game.fx.player.hp = 100; for (let i = 0; i < 260; i++) { run(1); for (const e of game.fx.foes) if (e.cop) e.away = e.cool = 99 } n = Math.max(n, game.fx.foes.filter(e => !e.cop).length); low = Math.min(low, game.fx.player.hp) } return [n, low] }); ok('guns wake for the most wanted, and hurt but rarely kill', loud[0] > 1 && loud[1] > 20, loud); await shot('v-flak')
const g1 = await g(() => { go(-395, 180, -2300, 0); game.setHeat(4); run(20); const t = game.fx.foes.find(e => e.k), n = game.fx.foes.length; go(t.p.x - 60, 70, t.p.z + 260, .22); run(4); window.T0 = t; return n }); await shot('v-gun')
const kill = await g(() => { const n = game.fx.foes.length; T0.hp = 0; run(5); return [n, game.fx.foes.length, game.life.dead.has(T0.k), game.fx.foes.includes(T0)] }); ok('a destroyed gun goes quiet', kill[2] && !kill[3], kill)
await g(() => { game.setHeat(0); run(3) }); ok('losing the stars silences them', await g(() => game.fx.foes.length === 0))
console.log('failures', fail); await b.close()
