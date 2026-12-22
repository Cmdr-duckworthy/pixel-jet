// Endless mode in a room: one combo, one score, back at the next wave. Same set-up as rooms.mjs.
import { createRequire } from 'module'
import { createServer } from 'http'
import { readFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(readFileSync('dist-rooms/index.html')) }).listen(0); const home = `http://127.0.0.1:${web.address().port}/`
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, typeof x === 'string' ? x : JSON.stringify(x)); if (!v) fail++ }
async function player(url, name, size = [960, 540]) {
  const p = await (await b.newContext({ viewport: { width: size[0], height: size[1] } })).newPage()
  p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
  if (name === 'Bee') await p.addInitScript(() => { localStorage['pixel-jet'] = '{"paint":2,"trail":2}' })
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; window.run = n => { for (let i = 0; i < n; i++) game.step() }
    window.R = () => { const r = game.rush; return { run: r.run, over: r.over, wave: r.wave, score: r.score, mult: r.mult, kills: r.kills, mine: r.mine } }
    window.put = (x, y, z) => { game.f.reset(game.f.pos.clone().set(x, y, z), 0); game.fx.player.hp = 100 }
    window.bots = () => game.fx.foes.filter(e => !e.net).map(e => ({ slot: e.slot, hp: e.hp, p: e.p.toArray().map(Math.round), seen: e.o.visible })) })
  await p.goto(url); await p.waitForTimeout(150); p.g = (f, a) => p.evaluate(f, a); p.shot = async n => { await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/c-${n}.png` }) }
  await p.evaluate(() => { if (document.getElementById('t-friends').hidden) document.getElementById('t-together').click() }); await p.fill('#t-name-in', name); return p
}
let all = [] // the server drops anything over 30 messages a second, so not faster than that
const together = async n => { for (let i = 0; i < n; i += 5) { await Promise.all(all.map(p => p.g(() => run(5)))); await new Promise(r => setTimeout(r, 34)) } await new Promise(r => setTimeout(r, 60)) }
const A = await player(home, 'Ace'); await A.check('#t-waves'); await A.shot('form'); ok('endless decides the other two', await A.isDisabled('#t-pvp')); await A.click('#t-create'); await A.waitForSelector('#t-pick:not([hidden])'); const code = await A.g(() => game.net.code)
ok('the room says what is on', (await A.textContent('#t-legend')).includes('endless waves'), await A.textContent('#t-legend')); await A.click('#t-play'); all.push(A)
const add = async n => { const p = await player(home + '#' + code, n); await p.click('#t-join'); await p.waitForSelector('#t-pick:not([hidden])'); await p.click('#t-play'); all.push(p); return p }
const B = await add('Bee'), every = f => Promise.all(all.map(p => p.g(f))), air = async () => { for (const p of all) await p.g(i => { if (!game.dead) put(i * 60, 420, 900) }, all.indexOf(p)) }
const until = async (f, n = 60) => { for (let i = 0; i < n; i++) { if (await f()) return true; await air(); await together(20) } return false }
await together(150); ok('nothing happens until someone takes off', (await every(() => game.rush.on && game.rush.wave === 0 && game.war.mode)).join() === 'host,guest', await every(() => [game.rush.on, game.rush.wave, game.war.mode]))
await air(); await together(130); let r = await every(() => R()); ok('the first wave comes for both', r.every(x => x.wave === 1), r)
ok('friends see the paint job and the trail', await A.g(() => { const p = [...game.net.players.values()][0]; return p.look === 66 && p.rides[0].material.coat.kind.value === 1 && !!p.ribbons })); await B.g(() => put(14, 420, 880)); await A.g(() => put(0, 420, 900)); await together(60); await A.shot('painted')
const foe = p => until(() => p.g(() => bots().some(e => e.slot >= 0 && e.hp > 0)))
const get = (p, by) => p.g(by => { const e = game.fx.foes.find(e => e.slot >= 0 && e.hp > 0); e.by = by; e.hp = 0 }, by)
await foe(B); const s0 = r[0].score; await get(B, 'STRIKE'); await together(25); r = await every(() => R()); ok('a guest gets the kill and both get the points', r[1].mine === 1 && r[0].mine === 0 && r.every(x => x.kills === 1 && x.mult === 2 && x.score === r[0].score) && r[0].score > s0, r); await A.shot('friend-scored')
await foe(A); await get(A, 'GUNS'); await together(25); r = await every(() => R()); ok('the host scores on the same combo', r[0].mine === 1 && r[1].mine === 1 && r.every(x => x.mult === 3 && x.kills === 2 && x.score === r[0].score), r)
await B.g(() => { game.fx.player.hp = 0 }); await together(170); ok('shot down: rides along with the friend', await B.g(() => game.dead > 1e8 && !game.rush.over) && await A.g(() => !game.rush.over), await B.g(() => [game.dead, game.f.pos.toArray()])); await B.shot('watching')
const near = await Promise.all([A, B].map(p => p.g(() => game.f.pos.toArray()))); ok('next to them', Math.hypot(...near[0].map((v, i) => v - near[1][i])) < 60, near)
const w = r[0].wave; ok('the next wave comes', await until(async () => { await A.g(() => { for (const e of [...game.fx.foes]) if (e.slot >= 0 && e.hp > 0) { e.by = 'GUNS'; e.hp = 0 } }); return await A.g(() => game.rush.wave) > w })); await together(20)
ok('and brings them back in the air', await B.g(() => !game.dead && game.fx.player.hp > 90 && !game.f.landed && game.f.pos.y > 100), await B.g(() => [game.dead, game.fx.player.hp, game.f.pos.toArray()])); await B.shot('back')
// A boss, seen by both
await A.g(() => { game.rush.wave = 3 }); ok('a boss for both', await until(async () => { await A.g(() => { for (const e of [...game.fx.foes]) if (e.slot >= 0 && !e.boss && e.hp > 0) { e.by = 'GUNS'; e.hp = 0 } }); return B.g(() => !!game.rush.boss) }), await every(() => game.rush.boss && [game.rush.boss.name, game.rush.boss.hp, game.rush.boss.full, game.rush.boss.o.scale.x]))
await together(10); const b0 = await A.g(() => game.rush.boss.hp); await B.g(() => { const e = game.rush.boss; game.fx.explode(e.p.clone(), 54, false) }); await together(20); const b1 = await A.g(() => game.rush.boss.hp); ok('a guest hurts it without finishing it', b1 < b0 && b1 > 0, [b0, b1])
const C = await add('Cat'); await together(20); r = await every(() => R()); ok('someone joining half way gets the same score', r[2].wave === 4 && r[2].score === r[0].score && r[2].mult === r[0].mult, r)
// The one running the waves leaves
await air(); await together(10); const before = await B.g(() => R()); await A.g(() => game.showTitle()); all = [B, C]; await together(240); r = await every(() => R()); ok('the run goes on when they leave', (await every(() => game.war.mode)).join() === 'host,guest' && r.every(x => x.wave === before.wave && x.score >= before.score) && await B.g(() => !!game.rush.boss), [before, ...r])
await B.g(() => { const e = game.rush.boss; e.by = 'STRIKE'; e.hp = 0 }); await together(20); ok('the boss falls for both', (await every(() => !game.rush.boss)).every(Boolean)); await C.shot('boss-down')
await B.g(() => game.fx.explode(game.f.pos.clone().set(100, 30, -2900), 60)); await together(10)
for (const p of all) await p.g(() => { game.fx.player.hp = 0 }); await together(420); r = await every(() => R()); ok('all down ends it for all', r.every(x => x.over && x.score === r[0].score) && await B.isVisible('#end') && await C.isVisible('#end'), r); await C.screenshot({ path: process.env.HOME + '/shots/c-end.png' })
await C.click('#e-again'); await together(60); r = await every(() => R()); ok('one tap starts it again for all', r.every(x => x.run === 1 && !x.over && !x.score && !x.wave) && !await B.isVisible('#end') && (await every(() => !game.dead && game.f.landed)).every(Boolean), r)
ok('with a whole city', (await every(() => game.edits.size)).every(n => n === 0)); await B.g(() => game.showTitle()); ok('leaving goes back to normal', await B.g(() => !game.rush.on && !game.net.on && !game.war.rush && game.war.mode === 'solo'))
const D = await add('Dee'); all = [C, D]; await together(20); ok('the server forgot the old ruins', (await D.g(() => game.edits.size)) === 0)
console.log('failures', fail); await b.close(); web.close()
