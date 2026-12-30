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

const A = await player(); await A.shot('home'); await A.click('#t-together'); await A.shot('friends')
await A.fill('#t-code', 'zzzzz'); await A.click('#t-join'); await A.waitForTimeout(500); ok('a wrong code is explained', (await A.textContent('#t-status')).startsWith('No room'), await A.textContent('#t-status'))
await A.fill('#t-code', 'zz'); await A.click('#t-join'); ok('a short code is explained', (await A.textContent('#t-status')).includes('5 letters'))
await A.g(() => { document.querySelector('[name=season][value=winter]').click() }); await A.fill('#t-name-in', 'Ace'); await A.uncheck('#t-police'); await A.click('#t-create'); await A.waitForSelector('#t-pick:not([hidden])')
const code = await A.g(() => game.net.code); ok('creates a room', /^[A-Z2-9]{5}$/.test(code), code); await A.shot('pick'); await A.click('#t-play'); all.push(A)
await A.g(() => { run(5); game.f.reset(game.f.pos.clone().set(67, 90, -2300), 0); game.fx.explode(game.f.pos.clone().set(67 + 40, 30, -2700), 60); game.fx.explode(game.f.pos.clone().set(400, 40, 300), 46); run(5) }); await A.waitForTimeout(200)
const B = await player(home + '#' + code); ok('the link opens the room page with the code filled in', await B.inputValue('#t-code') === code); await B.fill('#t-name-in', 'b<i>!2'); await B.click('#t-join'); await B.waitForSelector('#t-pick:not([hidden])'); await B.locator('#t-pick label').nth(1).click(); await B.click('#t-play'); all.push(B)
await A.g(() => game.f.reset(game.f.pos.clone().set(0, 300, 600), 0)); await together(30)
ok('names are cleaned and shared', await A.g(() => [...game.net.players.values()].map(p => p.name).join()) === 'BI2', await A.g(() => [...game.net.players.values()].map(p => p.name).join()))
for (const p of all) await p.g(() => game.f.reset(game.f.pos.clone().set(67, 260, -1900), 0)); await together(170)
const [ca, cb] = await Promise.all(all.map(p => p.g(() => [cut(), pit()]))); ok('a late joiner sees the same ruins', ca[0] && ca[0] === cb[0] && ca[1] === cb[1], [ca[0].length, cb[0].length, ca[1], cb[1]])
// A train one player blows up is gone for the other as well
await A.g(() => { run(3); let r; for (let n = 0; n < 12 && !r; n++) { const w = game.wagon(game.life.t, n, 2, {}); if (Math.hypot(w.x - 100, w.z + 2900) < 6000) r = game.f.pos.clone().set(w.x, w.y + 4, w.z) } game.fx.explode(r, 54, false); run(8) }); await B.waitForTimeout(300); await B.g(() => run(3))
const lost = [await A.g(() => [...game.life.dead.keys()].join()), await B.g(() => [...game.life.dead.keys()].join())]; ok('both lose the same train', lost[0].includes('t') && lost[0] === lost[1], lost)
// So is a warship, section by section
await A.g(() => { const s = game.fleet[0]; for (let i = 0; i < 3; i++) game.fx.explode(game.f.pos.clone().set(s.x + 92 * -Math.sin(s.a), 12, s.z + 92 * Math.cos(s.a)), 54, false); run(8) }); await B.waitForTimeout(300); await B.g(() => run(3))
const hulls = [await A.g(() => game.fleet[0].dmg.join()), await B.g(() => game.fleet[0].dmg.join())]; ok('both see the same warship wrecked', hulls[0] === '0,0,0,0,162' && hulls[0] === hulls[1], hulls)
// Side by side in the air
await A.g(() => game.f.reset(game.f.pos.clone().set(0, 300, 600), 0)); await B.g(() => game.f.reset(game.f.pos.clone().set(25, 300, 540), 0)); await together(60)
const err = await B.g(() => game.f.pos.toArray()).then(async t => { const s = await A.g(() => game.net.players.values().next().value.f.pos.toArray()); return Math.hypot(...t.map((v, i) => v - s[i])) }); ok('friends appear where they are', err < 8, err.toFixed(1)); await A.shot('wing')
await B.g(() => game.keys.add('KeyD')); await together(20); await B.g(() => game.keys.delete('KeyD')); await A.shot('bank'); await together(5)
// Special weapons and the time of day look the same to both
const hours = await Promise.all(all.map(p => p.g(() => game.clock.t))); ok('both see the same time of day', Math.abs(hours[0] - hours[1]) < .5, hours)
const seasons = await Promise.all(all.map(p => p.g(() => game.season.now))); ok('and the season of whoever made the room', seasons.join() === '3,3', seasons)
for (const [ride, name, wait] of [[0, 'CARPET', 45], [1, 'SWARM', 20], [2, 'MORTAR', 30], [3, 'RAIL', 5], [4, 'SALVO', 20], [5, 'ROCKET', 40]]) {
  await A.g(i => { game.setRide(i); if (i < 2 || i > 3) game.f.reset(game.f.pos.clone().set(i ? 330 : 67, i ? 70 : 200, -2000), 0); else { game.f.reset(game.f.pos.clone().set(67, 0, -2200), 0); run(20); game.f.aimYaw = i === 2 ? .35 : -.35; game.f.aimPitch = .05 } game.fx.swapTo(2) }, ride); await B.g(() => game.f.reset(game.f.pos.clone().set(160, 260, -1900), 0)); await together(40)
  const was = await B.g(() => [cut(), pit()]); await A.g(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }))); await together(wait)
  const seen = await B.g(() => game.fx.flying.filter(e => e.life > 0 && e.ghost).map(e => e.A.name)); ok('a friend sees ' + name, name === 'RAIL' || seen.length && seen.every(n => n === name), seen.length); if (!ride) await B.shot('carpet')
  for (let i = 0; i < 60 && (await Promise.all(all.map(p => p.g(() => !!game.dead)))).some(Boolean); i++) await together(10) // a falling jet still has damage to do
  for (const p of all) await p.g(() => game.f.tank || game.f.reset(game.f.pos.clone().set(67, 300, -1700), 0)); await together(220); let now; for (let i = 0; i < 6; i++) { now = await Promise.all(all.map(p => p.g(() => [cut(), pit()]))); if (now[0].join() === now[1].join()) break; await together(20) } // the last rubble may still be on its way over
  ok('and the same damage', now[0][0] === now[1][0] && now[0][1] === now[1][1] && now[1].join() !== was.join(), now.map(n => [n[0].length, n[1]]))
}
await A.g(() => { game.setRide(5); game.f.reset(game.f.pos.clone().set(0, 300, 600), 0); game.f.toggleHover() }); await B.g(() => game.f.reset(game.f.pos.clone().set(25, 300, 640), 0)); await together(420); const lid = await B.g(() => { const p = game.net.players.values().next().value; return [p.ride, p.f.fan] }); ok('a friend sees the F-35B hovering', lid[0] === 5 && lid[1] > .9, lid)
await A.g(() => game.setRide(0))
// Guns: A sits behind B and fires
await B.g(() => { game.f.reset(game.f.pos.clone().set(0, 300, 300), 0); game.fx.player.hp = 100 }); await A.g(() => game.f.reset(game.f.pos.clone().set(0, 300, 420), 0)); await together(20); await together(20, ['Space']); await A.shot('guns'); await together(15)
await A.g(() => Object.assign(game.tally(), { markA: 1, markC: 2 })); await together(15); ok('friends see the marks of finished daily jobs', await B.g(() => { const p = [...game.net.players.values()][0]; return p.marks === 19 && p.rides[p.ride].marks.every(o => o.visible) }), await B.g(() => [...game.net.players.values()][0].marks)); await A.g(() => Object.assign(game.tally(), { markA: 0, markC: 0 }))
const hp = await B.g(() => game.fx.player.hp); ok('guns hurt the friend they hit', hp < 100 && hp > 0, hp); await B.g(() => game.fx.hurt(55, game.f, game.f.pos.clone().add({ x: -9, y: 0, z: 0 }))); await together(15); ok('friends see the damage', await A.g(() => { const p = [...game.net.players.values()][0]; return p.hull < .5 && p.side === -1 && p.rides[p.ride].torn === 3.5 })); await A.shot('worn'); await B.g(() => { game.fx.player.hp = 90 })
ok('and only them', await A.g(() => game.fx.player.hp) === 100)
// A homing missile, then the kill message
await B.g(() => { game.f.reset(game.f.pos.clone().set(0, 300, 0), 0); game.fx.player.hp = 30 }); await A.g(() => { game.f.reset(game.f.pos.clone().set(0, 300, 420), 0); game.fx.swapTo(0) }); await together(75)
ok('seeker locks a friend', await A.g(() => game.seeker.lock === 1 && !!game.seeker.target.name)); await A.g(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }))); await together(10); ok('a missile warning shows', await B.g(() => !!game.threat.missile && game.threat.dist < 500), await B.g(() => game.threat.dist)); await B.shot('missile')
await B.g(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyV' }))); await together(120) // a jet this badly hurt may go on losing a little by itself, a missile takes 34
ok('chaff beats a friend’s homing missile', await B.g(() => game.fx.player.hp > 15 && game.fx.player.hp <= 30 && !game.dead && !game.threat.missile), await B.g(() => [game.fx.player.hp, game.dead, !!game.threat.missile, game.threat.dist])); await B.shot('chaff')
await B.g(() => { game.f.reset(game.f.pos.clone().set(0, 300, 0), 0); game.fx.player.hp = 30 }); await A.g(() => { game.f.reset(game.f.pos.clone().set(0, 300, 420), 0) }); await together(40); ok('being locked on shows', await B.g(() => game.threat.lock > 0)); await together(35); await A.g(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })))
let down = false; for (let i = 0; i < 30 && !down; i++) { await together(10); down = await B.g(() => !!game.dead) } await together(15)
ok('missile shoots them down', down); ok('both are told', await A.g(() => game.fx.news.text) === 'YOU GOT BI2' && await B.g(() => game.fx.news.text) === 'ACE GOT YOU', [await A.g(() => game.fx.news.text), await B.g(() => game.fx.news.text)])
ok('their burning jet is still there to see', await A.g(() => game.net.others()[0]?.down === 2)); await B.g(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyJ' }))); await together(140)
ok('and so is their parachute, out of reach', await A.g(() => game.net.others()[0]?.down === 3 && game.fx.foes.every(e => !e.net || e.friend))); await A.g(() => { const o = game.net.others()[0]; game.f.reset(o.pos.clone().add({ x: 20, y: 12, z: 60 }), 0) }); await together(5); await A.shot('chute')
await B.g(() => { for (const k of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(k, { code: 'Space' })) }); await together(60); ok('they start again at the airstrip', await B.g(() => game.f.landed && game.fx.player.hp === 100)); ok('and are safe there', await B.g(() => game.net.safe()))
// Tank with the same city, shells and guns breaking blocks
const C = await player(home + '#' + code, [874, 402], true); await C.shot('phone-friends'); await C.tap('#t-join'); await C.waitForSelector('#t-pick:not([hidden])'); await C.shot('phone-pick'); await C.locator('#t-pick label').nth(2).tap(); await C.tap('#t-play'); all.push(C)
await C.g(() => game.f.reset(game.f.pos.clone().set(67, 14, -2200), 0)); for (const p of [A, B]) await p.g(i => game.f.reset(game.f.pos.clone().set(60 + i * 30, 160, -1700), 0), all.indexOf(p)); await together(15)
await C.g(() => { game.f.aimYaw = .35; game.f.aimPitch = .02 }); await together(60); for (const p of [A, B]) await p.g(i => game.f.reset(game.f.pos.clone().set(60 + i * 30, 110, -1960), 0), all.indexOf(p)); await together(10); await C.g(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' }))); await together(5); await A.shot('tank'); await together(60, [], [], ['Space', 'KeyW'])
for (const p of [A, B]) await p.g(() => { game.f.reset(game.f.pos.clone().set(67, 300, -1700), 0) }); await together(30)
const cuts = await Promise.all(all.map(p => p.g(() => [cut(), pit()]))); ok('everyone has the same broken buildings', cuts.every(c => c[0] === cuts[0][0]) && cuts[0][0] !== ca[0], cuts.map(c => [c[0].length, c[1]]))
await C.g(() => { game.draw(); game.f.v = 0 }); await C.tap('#b-menu'); await C.waitForTimeout(100); ok('pause menu shows the room', (await C.textContent('#m-room')).includes(code + ', 3 players')); await C.shot('phone-menu')
await C.tap('#m-main'); await together(5); ok('leaving takes them out for everyone', await A.g(() => game.net.players.size) === 1 && await C.g(() => game.title && !game.net.on && !game.edits.size), await C.g(() => [game.title, game.net.on, game.edits.size]))
// The connection drops
all.length = 0; all.push(A, B); await B.g(() => game.net.drop()); await together(10); ok('a dropped player goes away', await A.g(() => game.net.players.size) === 0); await B.waitForTimeout(4500); await together(20)
const again = [await A.g(() => game.net.players.size), await B.g(() => game.net.players.size), await B.g(() => [game.net.on, game.net.id, game.fx.news.text].join())]; ok('and comes back by themselves', again[0] === 1 && again[1] === 1, again)
const same = await Promise.all(all.map(p => p.g(() => { game.f.reset(game.f.pos.clone().set(67, 300, -1700), 0); run(120); return cut() }))); ok('with the same ruins', same[0] === same[1], same.map(s => s.length))
// A full room
const more = []; for (let i = 0; i < 6; i++) { const p = await player(home + '#' + code, [400, 300]); await p.click('#t-join'); await p.waitForSelector('#t-pick:not([hidden])'); more.push(p) }
const X = await player(home + '#' + code, [400, 300]); await X.click('#t-join'); await X.waitForTimeout(500); ok('a ninth player is told it is full', (await X.textContent('#t-status')) === 'That room is full.', await X.textContent('#t-status'))
console.log('failures', fail); await b.close(); web.close()
