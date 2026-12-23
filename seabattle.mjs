// The sea battle with three players in one room: one battleship against two jets. Needs the local room server, see rooms.mjs. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { createServer } from 'http'
import { readFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(readFileSync('dist-rooms/index.html')) }).listen(0), home = `http://127.0.0.1:${web.address().port}/`
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const all = [], every = (f, a) => Promise.all(all.map(p => p.evaluate(f, a)))
async function player(name, code, ride) {
  const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400)))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; window.run = n => { for (let i = 0; i < n; i++) game.step() } }); await p.goto(home + (code ? '#' + code : ''))
  if (!code) await p.click('#t-together'); await p.fill('#t-name-in', name); if (!code) { await p.uncheck('#t-police'); await p.uncheck('#t-pvp') } await p.click(code ? '#t-join' : '#t-create'); await p.waitForSelector('#t-pick:not([hidden])')
  await p.evaluate(i => { game.play(i); game.auto = false }, ride); all.push(p); return p
}
const together = async (n, each) => { for (let i = 0; i < n; i += 5) { if (each) await every(each); await every(() => run(5)); await new Promise(r => setTimeout(r, 36)) } await new Promise(r => setTimeout(r, 60)) }
const shot = async (p, n) => { await p.evaluate(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/sb-${n}.png` }) }
const up = () => { const f = game.f; if (!game.dead && !f.tank) { const c = [...game.net.players.values()].find(p => p.ground)?.p; f.pos.y = Math.max(f.pos.y, 260); if (c) { const dx = c.x - f.pos.x, dz = c.z - f.pos.z, d = Math.hypot(dx, dz); if (d > 500) { const a = Math.atan2(dx, -dz); f.q.setFromAxisAngle({ x: 0, y: 1, z: 0 }, -a); f.vel.set(Math.sin(a) * 150, 0, -Math.cos(a) * 150) } } } }
const A = await player('Ace', '', 0), code = await A.evaluate(() => game.net.code); await player('Bee', code, 12); await player('Cat', code, 1); await together(20)
await A.evaluate(() => game.startGame(3, game.f)); await together(60, up)
const s = await every(() => [game.net.id, game.party.kind, game.party.who, game.f.ride, Math.round(game.f.pos.x), Math.round(game.f.pos.z), +game.fx.player.guard.toFixed(2)]), who = s[0][2]
ok('one has the battleship, the others are in jets', s.every(r => r[1] === 3 && r[2] === who && (r[0] === who ? r[3] === 11 : r[3] === 0 || r[3] === 1)) && s[who - 1][6] < 1, s)
await together(420, up); await shot(all[who - 1], 'ship'); await shot(all[who % 3], 'air')
const t = await every(() => [+game.party.t.toFixed(1), game.f.speed > -1, [...game.net.players.values()].map(p => [p.id, p.friend])]); ok('the jets can hurt the ship and not each other', t.every((r, i) => r[2].every(([id, friend]) => friend === !(id === who || i + 1 === who))), t)
const sea = await all[who - 1].evaluate(() => { const f = game.f, z = f.pos.z; game.keys.add('KeyW'); run(120); game.keys.delete('KeyW'); return [Math.abs(f.pos.z - z), game.surface(f.pos.x, f.pos.z)] }); ok('it floats and sails', sea[0] > 5 && sea[1] === 0, sea)
const hurt = await all[who - 1].evaluate(() => { const h = game.fx.player.hp, n = []; for (let i = 0; i < 30 && !game.dead; i++) { game.fx.hurt(40, game.f, game.f.pos.clone()); n.push(Math.round(game.fx.player.hp)) } return n.findIndex(x => x <= 0) + 1 }); ok('sinks after about a dozen missiles', hurt > 6 && hurt < 20, hurt)
await together(60, up); const e = await every(() => [game.party.on, game.party.end?.say, game.fx.player.guard]); ok('sunk: the jets win', e.every(r => !r[0] && /SHIP/.test(r[1]) && r[2] === 1), e); await shot(all[who % 3], 'end')
await together(500, up); const r = await every(() => [game.f.ride, !!game.dead]); ok('and everyone has their own ride back', r[who - 1][0] === [0, 12, 1][who - 1] && !r[who - 1][1], r)
await A.evaluate(() => game.startGame(3, game.f)); await together(20); await every(() => { game.party.t = 239.8 }); await together(40); const l = await every(() => game.party.end?.say); ok('time up: the ship wins', l.every(x => x === 'THE SHIP HELD OUT'), l)
await together(20); const q = await every(() => game.f.spec.ship); ok('nobody is left in a battleship', q.every(x => !x), q)
console.log('failures', fail); await b.close(); web.close(); process.exit(fail ? 1 : 0)
