// The Tu-95V and the Tsar Bomba. Saves pictures to ~/shots. node tsar.mjs, needs a build in dist
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
import { fresh, clean, pack, unpack } from './src/career.js'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
{ const c = fresh(); c.own.push(35); for (const at of [7, 35]) { c.at = at; const u = unpack(pack(c)); ok('the save and its code keep it, flying ' + at, clean(c)?.own.includes(35) && u?.own.includes(35) && u.at === at) } }
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => writeFileSync(`${process.env.HOME}/shots/tsar-${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; for (const e of document.querySelectorAll('#screen canvas')) x.drawImage(e, 0, 0, 1280, 720); return c.toDataURL().split(',')[1] })), 'base64'))
await g(() => {
  game.play(35); game.auto = false; game.quest.hold = true; game.setHeat(0); game.turnSeason(3)
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.at = () => { const f = game.f; return { x: Math.round(f.pos.x), y: Math.round(f.pos.y), z: Math.round(f.pos.z), v: Math.round(f.speed), landed: f.landed, dead: !!game.dead, hp: Math.round(game.fx.player.hp) } }
  window.put = (x, y, z, v = 150, turn = 0) => { const f = game.f; f.reset(f.pos.clone().set(x, y, z), turn); f.wheels = f.landed = false; f.vel.set(0, 0, -v).applyQuaternion(f.q); f.speed = v; f.throttle = 1; game.updateWorld(f.pos, 0, 999) }
  window.level = n => { for (let i = 0; i < n; i++) { const y = game.f.pos.y; game.step(); if (!game.dead) { game.f.pos.y = Math.max(game.f.pos.y, y) } } }
  window.near = r => { let n = 0; for (const c of game.chunks.values()) for (const b of c.buildings) if (Math.hypot((b.x + b.x1) / 2 - 100, (b.z + b.z1) / 2 + 2900) < r) n += b.alive; return n }
  window.costs = []; window.timed = n => { for (let i = 0; i < n; i++) { const a = performance.now(); level(1); costs.push(performance.now() - a) } }
})
await g(() => run(60)); let s = await g(() => at()); ok('waits on the runway', s.landed && !s.dead, s); await shot('runway')
s = await g(() => { game.act('Digit2'); run(40); game.act('KeyF'); run(10); return [game.fx.AMMO[game.fx.sel].name, game.tsars().length, game.fx.missileCount()] }); ok('nothing drops on the ground', s[0] === 'TSAR' && s[1] === 0 && s[2] === 6, s)
s = await g(() => { run(900, 'KeyE'); return at() }); ok('takes off', !s.landed && !s.dead, s)
s = await g(() => { put(0, 900, 6000); level(1200); return at() }); ok('as fast as the real one, or nearly', s.v > 150 && s.v < 320, s); const fast = s.v; await shot('air')
s = await g(v => { put(100, 600, -1200, v); level(20); const n = near(1100); let k = 0; while (game.sight.p.z > -2900 && k++ < 900) level(1); const o = { n, aim: [game.sight.on, Math.round(game.sight.p.z), game.sight.r] }; return o }, fast); ok('the sight shows where it lands', s.aim[0] && s.aim[2] === 1100, s); await shot('sight'); const houses = s.n
s = await g(() => { game.act('KeyF'); level(90); return { n: game.tsars().length, bare: game.f.bare, left: game.fx.missileCount() } }); ok('one bomb, and it is gone from the belly', s.n === 1 && s.bare && s.left === 0, s); await shot('chute')
s = await g(() => { let k = 90, q; while (game.tsars().length && k++ < 4000) { q = game.tsars()[0].p.clone(); level(1) } return { secs: k / 60, away: Math.round(game.f.pos.distanceTo(q)), bz: Math.round(q.z), up: Math.round(q.y - game.surface(q.x, q.z)), ...at() } }); ok('it goes off above the ground, where the sight said, with the plane well away', s.up > 100 && Math.abs(s.bz + 2900) < 150 && s.away > 1500, s)
await g(() => { costs.length = 0; timed(4) }); await shot('flash')
s = await g(() => { timed(6 * 60); return at() }); ok('from there the plane gets through the shockwave', !s.dead && s.hp > 30, s)
const look = async (name, n) => { await g(n => { timed(n); const f = game.f; window.keep = [f.pos.clone(), f.q.clone(), f.vel.clone()]; put(100, 650, 300, 200); for (let i = 0; i < 6; i++) { game.step(); game.draw() } }, n); await shot(name); await g(() => { const f = game.f; f.pos.copy(keep[0]); f.q.copy(keep[1]); f.vel.copy(keep[2]) }) }
await look('cloud-6', 1); await look('cloud-12', 330); await look('cloud-25', 780)
s = await g(() => { const c = costs.slice().sort((a, b) => b - a); return { worst: +c[0].toFixed(1), tenth: +c[9].toFixed(1), usual: +c[c.length >> 1].toFixed(2) } }); ok('no long stall', s.worst < 60, s)
s = await g(() => { put(100, 700, -1750, 0); game.updateWorld(game.f.pos, 0, 999); return { left: near(700), all: near(1100), ground: Math.round(game.surface(100, -2900)) } }); ok('the city is gone, and not under water', s.all < houses * .25 && s.ground > 0, { houses, ...s })
s = await g(() => { const across = () => { let rim = 0; for (let x = -400; x <= 700; x += 25) rim = Math.max(rim, game.surface(100 + x, -2900)); return [Math.round(game.surface(100, -2900)), Math.round(rim)] }, one = across(); game.fx.explode(game.f.pos.clone().set(100, 140, -2900), 1100); level(300); return [one, across(), game.surface(4000, -2900) >= 0] }); ok('a massive crater, dry inside, and a second bomb does not flood it', s[0][0] > 0 && s[0][0] < 8 && s[0][1] > 60 && s[1][0] === s[0][0], s)
await look('after', 1500)
s = await g(() => { put(100, 700, 3000); level(2700); return [game.fx.missileCount(), game.f.bare] }); ok('another one after a while', s[0] === 6 && !s[1], s)
s = await g(() => { game.resetWorld(); put(100, 130, -2300, 90); game.f.throttle = 0; game.act('KeyF'); let k = 0; while (!game.dead && k++ < 1200) { game.f.pos.set(100, 300, -2300); game.step() } return { dead: !!game.dead, k } }); ok('staying to watch is a bad idea', s.dead, s)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
