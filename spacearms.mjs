// Checks for the space plane's weapons: plasma, homing darts, the beam, and the mega bomb from low down and from space, with the time it all takes. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => writeFileSync(`${process.env.HOME}/shots/w-${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) x.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL().split(',')[1] })), 'base64'))
await g(() => {
  game.play(14); game.auto = false; game.setHeat(0); game.weather.hold = 0; game.quest.hold = true; game.turnSeason(3)
  window.V = (x, y, z) => game.f.pos.clone().set(x, y, z)
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.put = (x, y, z, v, dive = 0) => { game.f.reset(V(x, y, z), 0); game.f.q.setFromAxisAngle(V(1, 0, 0), dive); game.f.vel.set(0, 0, -v).applyQuaternion(game.f.q); game.f.speed = v }
  // Somewhere by the station, in its own axes, flying along its strip
  window.by = (x, y, z, v, th = 0) => { const { place, station } = game.halo, f = game.f; f.reset(place(x, y, z), station.a); f.vel.set(0, 0, -v).applyQuaternion(f.q); f.speed = v; f.throttle = th }
  window.here = () => game.halo.local(game.f.pos, V(0, 0, 0))
  window.at = () => { const f = game.f, l = here(); return { ft: Math.round(f.pos.y * 3), mach: +(f.speed / 222).toFixed(2), dead: !!game.dead, landed: f.landed, x: +l.x.toFixed(1), y: +l.y.toFixed(1), z: +l.z.toFixed(1) } }
  // Points the nose at a place and flies there
  window.steer = to => { const f = game.f, m = V(0, 0, 0).subVectors(to, f.pos).normalize(); f.q.slerp(f.q.clone().setFromUnitVectors(V(0, 0, -1), m), .06) }
})

await g(() => {
  const hold = game.step; window.alive = () => { let n = 0; for (const c of game.chunks.values()) for (const b of c.buildings) n += b.alive; return n }
  window.costs = []; window.timed = n => { for (let i = 0; i < n; i++) { const a = performance.now(); hold(); costs.push(performance.now() - a) } }
  window.near = () => { let n = 0; for (const c of game.chunks.values()) for (const b of c.buildings) if (Math.hypot((b.x + b.x1) / 2 - 100, (b.z + b.z1) / 2 + 2900) < 220) n += b.alive; return n }
  window.city = (y, v, dive = 0, z = -1700) => { put(100, y, z, v, dive); game.updateWorld(game.f.pos, 0, 999) }
})
// Plasma
let s = await g(() => { city(140, 200, -.02, -2100); run(30, 'Space'); return { mach: at().mach } }); await shot('plasma')
// Four darts at four enemies, then all at one, turning hard
s = await g(() => {
  put(1500, 900, 1500, 250); game.setHeat(0); const f = game.f, E = [-300, -100, 120, 320].map(x => { const e = game.spawn(f); e.p.set(1500 + x, 900 + x * .2, 600); e.v.set(0, 0, 0); return e })
  for (const e of game.fx.foes) if (!E.includes(e)) e.hp = 0
  const n = E.length, hp = E.map(e => e.hp); game.act('KeyF'); const out = game.fx.flying.filter(m => m.life > 0).length; run(14); return { n, hp, out, locked: new Set(game.fx.flying.filter(m => m.life > 0).map(m => m.lock)).size }
}); await shot('darts'); s.after = await g(() => { run(170); return game.fx.foes.filter(e => e.hp > 0 && !e.friend).length }); ok('four darts, one for each of four enemies', s.out === 4 && s.locked >= 3, s)
s = await g(() => { put(0, 60000, 0, 6000); game.f.throttle = 1; run(80); game.act('KeyF'); run(60); const m = game.fx.flying.filter(m => m.life > 0); return { n: m.length, ahead: m.length && -game.f.pos.z + m[0].o.position.z } }); ok('darts fly in space, faster than the plane', s.n === 4 && s.ahead < 0, s); await g(() => { for (const m of game.fx.flying) { m.life = 0; m.o.visible = false } })
// The beam
s = await g(() => { city(110, 170, -.03, -2150); const a = alive(); game.act('KeyX'); run(40); const w = game.fx.AMMO[game.fx.sel].name; game.act('KeyF'); run(45); return { w, a } }); await shot('beam'); s.b = await g(() => { run(80); return alive() }); ok('the beam cuts through buildings', s.w === 'BEAM' && s.a - s.b > 25, s)
// The mega bomb on the middle of a city
s = await g(() => { game.resetWorld(); game.play(14); game.auto = false; game.quest.hold = true; city(700, 200, 0, -1300); game.act('KeyX'); run(30); game.act('KeyX'); run(40); const w = game.fx.AMMO[game.fx.sel].name; while (!(game.sight.on && game.sight.p.z < -2850) && game.f.pos.z > -3300) { game.f.q.identity(); run(1) } return { w, a: near(), aim: Math.round(game.sight.p.z), r: game.sight.r } }); await shot('sight')
Object.assign(s, await g(() => { game.act('KeyF'); run(5); let n = 0; while (game.fx.flying.some(m => m.life > 0) && n++ < 900) run(1); costs.length = 0; timed(20); return { fell: n / 60 } })); await shot('mega1'); await g(() => { timed(70) }); await shot('mega2')
Object.assign(s, await g(() => { timed(300); const c = costs.slice().sort((a, b) => b - a); const f = game.f; put(100, 700, -1750, 0); game.updateWorld(game.f.pos, 0, 999); return { b: near(), worst: +c[0].toFixed(1), tenth: +c[9].toFixed(1), usual: +c[c.length >> 1].toFixed(2), ground: +(game.surface(100, -2900)).toFixed(1), dead: !!game.dead } }))
await g(() => { game.f.pos.set(100, 420, -1900); game.f.vel.set(0, 0, -200); game.f.q.setFromAxisAngle(V(1, 0, 0), -.35); game.updateWorld(game.f.pos, 0, 999); run(60) }); await shot('after')
ok('the mega bomb flattens the middle of a city', s.w === 'MEGA' && s.r === 300 && s.a > 500 && s.b < s.a * .4, s); ok('and does not flood it', s.ground > 0, s.ground); ok('without a long stall', s.worst < 60, s)
// From space
s = await g(() => { game.resetWorld(); put(-2600, 60000, 4600, 1); game.f.throttle = 0; game.f.vel.set(0, 0, 0); run(30); const w = game.fx.AMMO[game.fx.sel].name; game.act('KeyF'); return { w } }); await g(() => run(375)); await shot('orbit')
Object.assign(s, await g(() => { run(100); put(-2600, 500, 5900, 200); game.updateWorld(game.f.pos, 0, 999); run(60); let gone = 0, all = 0; for (const c of game.chunks.values()) if (Math.hypot(c.x + 240 + 2600, c.z + 240 - 4600) < 500) for (const b of c.buildings) { all += b.nx * b.ny * b.nz; gone += b.nx * b.ny * b.nz - b.alive } return { gone, all } })); await shot('found'); ok('a bomb from space is found when you come down', s.gone > 300, s)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
