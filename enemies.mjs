// A room with police on and PvP off. Same set-up as rooms.mjs.
import { createRequire } from 'module'
import { createServer } from 'http'
import { readFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(readFileSync('dist-rooms/index.html')) }).listen(0); const home = `http://127.0.0.1:${web.address().port}/`
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, typeof x === 'string' ? x : JSON.stringify(x)); if (!v) fail++ }
async function player(url, name) {
  const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage()
  p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; window.run = n => { for (let i = 0; i < n; i++) game.step() }
    window.put = (x, y, z) => { game.f.reset(game.f.pos.clone().set(x, y, z), 0); game.fx.player.hp = 100 }
    window.bots = () => game.fx.foes.filter(e => !e.net).map(e => ({ slot: e.slot, hp: e.hp, p: e.p.toArray().map(Math.round), seen: e.o.visible })) })
  await p.goto(url); await p.waitForTimeout(150); p.g = (f, a) => p.evaluate(f, a); p.shot = async n => { await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/e-${n}.png` }) }
  await p.evaluate(() => { if (document.getElementById('t-friends').hidden) document.getElementById('t-together').click() }); await p.fill('#t-name-in', name); return p
}
let all = [] // the server drops anything over 30 messages a second, so not faster than that
const together = async n => { for (let i = 0; i < n; i += 5) { await Promise.all(all.map(p => p.g(() => run(5)))); await new Promise(r => setTimeout(r, 34)) } await new Promise(r => setTimeout(r, 60)) }
const A = await player(home, 'Ace'); await A.check('#t-police'); await A.uncheck('#t-pvp'); await A.shot('form'); await A.click('#t-create'); await A.waitForSelector('#t-pick:not([hidden])'); const code = await A.g(() => game.net.code)
ok('the room says what is on', (await A.textContent('#t-legend')).endsWith('police on, PvP off'), await A.textContent('#t-legend')); await A.click('#t-play'); all.push(A)
for (const n of ['Bee', 'Cat']) { const p = await player(home + '#' + code, n); await p.click('#t-join'); await p.waitForSelector('#t-pick:not([hidden])'); await p.click('#t-play'); all.push(p) }
const [, B, C] = all; const modes = () => Promise.all(all.map(p => p.g(() => game.war.mode)))
await together(200); ok('everyone got the same settings and one runs the enemies', (await modes()).join() === 'host,guest,guest' && await B.g(() => game.net.enemies && !game.net.pvp), await modes())
ok('nobody turns up while all are parked', (await A.g(() => bots())).length === 0)
// Friends cannot hurt each other
await B.g(() => put(0, 300, 300)); await A.g(() => put(0, 300, 420)); await C.g(() => put(300, 300, 300)); await together(20); await A.g(() => game.keys.add('Space')); await together(30); await A.g(() => game.keys.delete('Space')); await together(20)
ok('PvP off: guns pass through friends', await B.g(() => game.fx.player.hp) === 100 && await A.g(() => game.fx.foes.length === 2)); ok('and the seeker leaves them alone', await A.g(() => !game.seeker.target?.net)); await A.shot('friends')
// A jet and a tank turn up for everyone
for (const p of all) await p.g(i => put(i * 60, 300, 1500), all.indexOf(p)); await together(10); await A.g(() => { game.spawn(game.f, 700); game.spawnTank(game.f, 700) }); await together(60)
{ const id = await C.g(() => game.net.id), slot = await A.g(() => bots()[0].slot); await A.g(([slot, id]) => { game.fx.tell('l', slot, id); game.fx.tell('m', slot, id, 0, .2, 1) }, [slot, id]); await together(15)
  ok('an enemy missile chases the one it was fired at', await C.g(() => !!game.threat.missile) && await B.g(() => !game.threat.missile && game.fx.flying.some(e => e.life > 0 && e.lock?.net))); await C.g(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' }))); await together(15)
  ok('chaff works on every screen', await C.g(() => !game.threat.missile) && await B.g(() => !game.fx.flying.some(e => e.life > 0 && e.lock))) }
const see = await Promise.all(all.map(p => p.g(() => bots()))); const near = see.every(s => s.length === 2 && s.every((e, i) => e.slot === see[0][i].slot && e.seen && Math.hypot(...e.p.map((v, k) => v - see[0][i].p[k])) < 25)); ok('everyone sees the same enemies in the same place', near, see)
for (const p of all) await p.shot('see' + all.indexOf(p))
// A guest shoots the jet down
const kill = await B.g(() => { const e = game.fx.foes.find(e => !e.net && !e.ground); e.hp -= 4; return e.slot }); await together(15); ok('a hit by one counts for all', (await Promise.all(all.map(p => p.g(s => game.fx.foes.find(e => e.slot === s)?.hp, kill)))).join() === '6,6,6')
await C.g(s => { game.fx.foes.find(e => e.slot === s).hp = 0 }, kill); await together(20); ok('and it goes down for all', (await Promise.all(all.map(p => p.g(s => !game.fx.foes.some(e => e.slot === s), kill)))).every(Boolean)); await A.shot('down')
await together(300); ok('the wreck is cleared for all', (await Promise.all(all.map(p => p.g(() => bots().length)))).join() === '1,1,1', await Promise.all(all.map(p => p.g(() => bots().length))))
// Enemies go for guests too
await A.g(() => put(-1500, 500, 3000)); await C.g(() => put(-1500, 500, 3100)); await B.g(() => put(0, 300, 1500)); await together(10); await A.g(() => { const o = [...game.net.players.values()].find(p => p.name === 'BEE').f; game.spawn(o, 500) }); let hurt = 100, heard = false
for (let i = 0; i < 60 && hurt === 100; i++) { await together(15); hurt = await B.g(() => game.fx.player.hp) } ok('an enemy attacks a guest', hurt < 100, String(hurt)); await B.shot('attack')
// The one running them leaves
for (const p of [B, C]) await p.g(i => put(i * 60, 400, 1500), all.indexOf(p)); await A.g(() => put(0, 400, 1500)); await A.g(() => { for (const e of [...game.fx.foes]) if (!e.net) e.hp = 0 }); await together(700); await A.g(() => put(0, 400, 1500)); await B.g(() => put(60, 400, 1500)); await C.g(() => put(120, 400, 1500)); await together(10); await A.g(() => { game.spawn(game.f, 900); game.spawnTank(game.f, 900) }); await together(40)
const before = await B.g(() => bots()); await A.g(() => game.showTitle()); all = [B, C]; await together(230); const after = await Promise.all(all.map(p => p.g(() => [game.war.mode, bots().map(e => e.slot).join()])))
ok('someone else takes over when they leave', before.length === 2 && after[0][0] === 'host' && after[1][0] === 'guest' && after[0][1] === after[1][1] && after[0][1] !== '', { before, after })
const m0 = await B.g(() => bots()); await together(60); const m1 = await C.g(() => bots()); ok('and the enemies keep moving', m1.length > 0 && m1.some((e, i) => m0[i] && Math.hypot(...e.p.map((v, k) => v - m0[i].p[k])) > 20), [m0, m1])
// The one running them switches to another tab, then comes back
all = [C]; await together(230); ok('someone takes over from a hidden tab', await C.g(() => game.war.mode) === 'host'); all = [B, C]; await together(60); const back = await modes(); ok('and only one runs them afterwards', back.filter(m => m === 'host').length === 1, back)
ok('no page is left with a stuck enemy', await B.g(() => bots().length) === await C.g(() => bots().length))
// Heat is shared
for (const p of all) await p.g(() => { game.setHeat(0); put(0, 400, 1500) }); await together(40)
{ const [host, guest] = (await B.g(() => game.war.mode)) === 'host' ? [B, C] : [C, B], both = f => Promise.all([host, guest].map(p => p.g(f)))
  await guest.g(() => { put(0, 300, -1200); game.updateWorld(game.f.pos, 0, 999); const b = [...game.chunks.values()].flatMap(c => c.buildings).find(b => b.alive > 20); game.fx.explode(game.f.pos.clone().set(b.x + 7, b.y + 20, b.z + 7), 54) }); await together(60)
  const h = await both(() => [game.heat.stars, Math.round(game.heat.points)]); ok('a crime by one gives everyone the star', h[0][0] >= 1 && h.every(x => x[0] === h[0][0]), h)
  for (let i = 0; i < 8; i++) { await guest.g(() => put(0, 300, -1200)); await host.g(() => put(60, 300, -1200)); await together(90) }
  const c = await both(() => game.fx.foes.filter(e => e.cop).map(e => e.slot).join()); ok('and the same police', c[0] === c[1] && c[0] !== '', c); await guest.shot('police') }
// A storm: a strike on one player or on the computer's jet is the same strike in every game
for (const p of all) await p.g(i => { game.setHeat(0); game.weather.hold = 1; game.weather.odds = 0; put(i * 90, 420, 1500) }, all.indexOf(p)); await together(10); const runs = (await modes()).indexOf('host'); await all[runs].g(() => { game.war.fierce = .1; game.spawn(game.f, 700) }); await together(30)
for (const p of all) await p.g(() => { game.weather.odds = 1; window.out = new Set(); const step = game.step; window.run = n => { for (let i = 0; i < n; i++) { step(); if (game.f.cut > 0) out.add(game.net.id); for (const o of game.net.others()) if (o.cut > 0) out.add(o.id); for (const e of game.craft()) if (e.cut > 0) out.add(e.slot + 10) } } })
for (let i = 0; i < 14; i++) { for (const p of all) await p.g(i => { if (game.f.pos.y < 300 || game.dead) put(i * 90, 420, 1500) }, all.indexOf(p)); await together(60) }
const zaps = await Promise.all(all.map(p => p.g(() => [...out].sort((a, b) => a - b).join()))); ok('lightning strikes the same planes in every game', zaps[0].split(',').length > 2 && new Set(zaps).size === 1, zaps)
console.log('failures', fail); await b.close(); web.close()
