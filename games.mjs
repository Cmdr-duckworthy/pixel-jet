// Tag, race and outlaw with three players in one room. Needs the local room server, see rooms.mjs. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { createServer } from 'http'
import { readFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(readFileSync('dist-rooms/index.html')) }).listen(0), home = `http://127.0.0.1:${web.address().port}/`
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const all = [], every = f => Promise.all(all.map(p => p.g(f)))
async function player(name, code, size = [960, 540]) {
  const p = await (await b.newContext({ viewport: { width: size[0], height: size[1] } })).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400)))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; window.run = n => { for (let i = 0; i < n; i++) game.step() } }); await p.goto(home + (code ? '#' + code : ''))
  if (!code) await p.click('#t-together'); await p.fill('#t-name-in', name); if (!code) { await p.uncheck('#t-police'); await p.uncheck('#t-pvp') } await p.click(code ? '#t-join' : '#t-create'); await p.waitForSelector('#t-pick:not([hidden])')
  p.setDefaultTimeout(8000); p.g = (f, a) => p.evaluate(f, a); p.shot = async n => { await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/g-${n}.png` }) }; all.push(p); return p
}
const together = async (n, each) => { for (let i = 0; i < n; i += 5) { if (each) await every(each); await every(() => run(5)); await new Promise(r => setTimeout(r, 36)) } await new Promise(r => setTimeout(r, 60)) }
const until = async (f, max = 60, each) => { for (let i = 0; i < max; i++) { if (await f()) return true; await together(10, each) } return false }
const level = () => { const f = game.f; if (!game.dead) { f.q.set(0, 0, 0, 1); f.pos.y = Math.max(f.pos.y, 900); f.vel.set(0, 0, -150) } }

const A = await player('Ace'); await A.click('#t-play'); const code = await A.g(() => game.net.code)
await A.g(() => { game.airborne?.(); game.step(); document.getElementById('m-tag').click() }); ok('no games alone', await A.g(() => !game.party.on && document.getElementById('m-games').disabled))
const B = await player('Bee', code); await B.click('#t-play'); await together(20)

// Tag
await A.g(() => dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyP' }))); await A.screenshot({ path: `${process.env.HOME}/shots/g-menu.png` }); await A.click('#m-tag'); await together(10)
const s1 = await every(() => [game.party.kind, game.party.who, game.party.seq, +game.party.t.toFixed(1), Math.round(game.f.pos.y), game.f.landed]); ok('tag starts for both, in the air, with the same one it', s1[0].slice(0, 3).join() === s1[1].slice(0, 3).join() && s1[0][0] === 0 && Math.abs(s1[0][3] - s1[1][3]) < .5 && s1[1][4] > 200, s1)
await together(400, level); await A.shot('tag'); await B.shot('tag2')
const itId = s1[0][1], it = all[itId - 1], other = all[2 - itId], sc = await it.g(() => [...game.party.score]); ok('only the one who is it loses time', sc.find(x => x[0] === itId)[1] < -.4 && sc.find(x => x[0] !== itId)[1] === 0, sc)
ok('nobody can be hurt in tag, and the one who is it stands out', (await other.g(() => { const p = [...game.net.players.values()][0]; return [p.friend, p.hot] })).join() === 'true,true')
const spot = await other.g(() => game.f.pos.toArray()); await it.g(p => { game.f.pos.set(p[0] + 20, p[1], p[2] + 15) }, spot); await together(20, level)
const s2 = await every(() => game.party.who); ok('a touch passes it on', s2[0] === s2[1] && s2[0] !== itId, s2)
await together(60, level); ok('and not straight back', (await every(() => game.party.who)).every(w => w === s2[0]))
const C = await player('Cat', code); await together(150, level); await C.click('#t-play'); await together(10, level); const s3 = await C.g(() => [game.party.kind, game.party.who, Math.round(game.f.pos.y)]); ok('someone who joins late is in it too', s3[0] === 0 && s3[1] === s2[0] && s3[2] > 200, s3)
await every(() => { game.party.t = 179.5 }); await together(60, level); const s4 = await every(() => [game.party.on, game.party.end?.say, game.party.end?.rows]); await A.shot('result'); ok('it ends with a winner and a table', s4.every(s => !s[0] && / WON$/.test(s[1]) && s[2].length === 3), s4)

// Race: B leaves the line alone, A flies through every ring, C crashes on the way
await B.g(() => game.startGame(1, game.f)); await together(60); const r1 = await every(() => [game.party.kind, game.race.on, game.f.pos.toArray().map(Math.round)]); await A.shot('grid')
ok('everyone lines up side by side', r1.every(r => r[0] === 1 && r[1] === r1[0][1]) && Math.hypot(r1[0][2][0] - r1[1][2][0], r1[0][2][2] - r1[1][2][2]) < 90, r1)
ok('held until the start', await until(async () => (await A.g(() => game.party.t)) > 0)); const ring = () => { const c = game.courses[game.race.on]; if (!c || game.dead) return; const i = game.race.i, p = c.p[i], n = c.n[i], f = game.f; if (game.wait) return game.wait--; f.reset(p.clone().addScaledVector(n, -8), Math.atan2(n.x, -n.z)); f.vel.copy(n).multiplyScalar(150); game.wait = 0 }
await together(20); for (let i = 0; i < 6; i++) await C.g(ring), await together(5); await together(10); const r2 = await every(() => [...game.party.score].map(([k, v]) => [k, +v.toFixed(1)])); ok('rings count and everyone knows', r2[0].find(x => x[0] === 3)[1] >= 3 && r2[1].find(x => x[0] === 3)[1] >= 3, r2)
const r3 = await C.g(() => { const i = game.race.i, p = game.courses[game.race.on].p[i - 1]; game.fx.player.hp = 0; let n = 0; run(2); while (game.dead && n++ < 1500) run(1); return [i, game.race.i, game.race.on >= 0, Math.round(game.f.pos.distanceTo(p))] }); ok('after a crash you go on from the last ring', r3[0] === r3[1] && r3[2] && r3[3] < 120, r3)
for (let i = 0; i < 40 && await A.g(() => game.race.on >= 0); i++) { await A.g(ring); await A.g(() => run(5)); await new Promise(r => setTimeout(r, 36)) } // the room server drops more than 30 messages a second
 await together(40); await A.shot('race'); const r4 = await every(() => [...game.party.score].find(x => x[0] === 1)); ok('a finish is known to all', r4.every(x => x[1] > 9000), r4)
await every(() => { game.party.t += 61 }); await together(60); const r5 = await every(() => [game.party.on, game.party.end?.say, game.party.end?.rows, game.race.party, localStorage.getItem('pixel-jet-race-0')]); ok('the race ends a minute after the first one is home', r5[1][1] === 'ACE WON' && r5[0][1] === 'YOU WON' && r5.every(r => !r[0] && !r[3] && !r[4]), r5)

// Outlaw
await A.g(() => game.startGame(2, game.f)); await together(30, level); await until(async () => (await A.g(() => game.party.t)) > 0, 60, level); await together(30, level); const o1 = await every(() => [game.net.id, game.party.who, [...game.net.players.values()].map(p => [p.id, p.friend, p.hot]), game.fx.player.guard]); await A.shot('outlaw'); const law = o1[0][1]
ok('the outlaw against the rest', o1.every(([me, who, list, guard]) => who === law && list.every(([id, friend, hot]) => friend === !(id === law || me === law) && hot === (id === law)) && (me === law ? guard < 1 : guard === 1)), o1)
const cop = all.find((_, i) => i + 1 !== law), out = all[law - 1]; await cop.g(id => { for (const p of game.net.players.values()) p.hp -= 500 }, law); await together(20, level); const o2 = await every(() => Math.round(game.fx.player.hp)); ok('only the outlaw is hurt by the police', o2.every((h, i) => i + 1 === law ? h < 100 : h === 100), o2)
await cop.g(id => { game.net.players.get(id).hp -= 3000 }, law); await together(40, level); const o3 = await every(() => [game.party.on, game.party.end?.say]); ok('shot down: the police win', o3.every(o => !o[0] && /GOT THE OUTLAW/.test(o[1])), o3)
await B.g(() => game.startGame(2, game.f)); await together(20); const l2 = await A.g(() => game.party.who); await all[l2 - 1].context().close(); all.splice(l2 - 1, 1); await together(200, level); const o4 = await every(() => [game.party.on, game.party.end?.say]); ok('the outlaw leaves: it is over', o4.every(o => !o[0]), o4)
await all[0].g(() => game.startGame(0, game.f)); await together(20); await all[0].g(() => document.getElementById('m-stop').click()); await together(20); ok('stopped for everyone', (await every(() => game.party.on)).every(x => !x))
console.log('failures', fail); await b.close(); web.close(); process.exit(fail ? 1 : 0)
