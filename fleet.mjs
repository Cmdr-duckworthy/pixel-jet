// Checks the warships: where they sail, how much they take, how they come apart and when their guns fire. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
import { height } from './src/height.js'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => writeFileSync(`${process.env.HOME}/shots/${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) g.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL() })).split(',')[1], 'base64'))
await g(() => {
  game.play(0); game.auto = false
  window.run = n => { for (let i = 0; i < n; i++) game.step() }
  window.V = (x, y, z) => game.f.pos.clone().set(x, y, z)
  window.S = game.fleet[0]
  window.on = (z, y = 12, x = 0) => V(S.x + x * Math.cos(S.a) - z * Math.sin(S.a), y, S.z + x * Math.sin(S.a) + z * Math.cos(S.a)) // a place on the ship
  window.go = (z, y, x) => { while (game.dead) run(1); const a = on(z, y, x), h = Math.atan2(S.x - a.x, a.z - S.z); game.f.reset(a, h); game.updateWorld(a, 0, 999); run(2) }
  window.fresh = () => { game.resetLife(); go(200, 120, 260) }
})
// The whole way round there is deep water, and no other ship comes close
const way = await g(() => { const out = []; for (let t = 0; t < 700; t += 7) { game.stepLife(1000 + t, { x: 0, z: 0 }); out.push(game.fleet.map(s => [s.x, s.z, s.a])) } return out })
ok('always in deep water', way.flat().every(([x, z, a]) => [-122, -60, 0, 60, 122].every(d => [-20, 20].every(w => height(x + w * Math.cos(a) - d * Math.sin(a), z + w * Math.sin(a) + d * Math.cos(a)) < -4))))
ok('they move', way[0].every((s, i) => Math.hypot(s[0] - way[30][i][0], s[1] - way[30][i][1]) > 200))
await g(() => { fresh(); go(40, 50, 190) }); await shot('w-side')
await g(() => go(-230, 70, 70)); await shot('w-bow')
const crash = await g(() => { fresh(); const at = [[0, 40], [-90, 8], [90, 8], [-12, 45]].map(([z, y]) => { const p = on(z, y); return game.lifeAt(p.x, p.y, p.z)?.kind }); const p = on(-90, 30); return [...at, game.lifeAt(p.x, p.y, p.z)] })
ok('solid where the hull and tower are', crash[0] === undefined && crash[1] === 'warship' && crash[2] === 'warship' && crash[3] === 'warship' && !crash[4], crash)
// Damage
const one = await g(() => { fresh(); const n = []; for (let i = 0; i < 3; i++) { game.fx.explode(on(92, 12), 54, false); n.push(S.dmg[4]) } return [n, S.on, S.dmg] })
ok('three homing missiles wreck one section, the ship sails on', one[0][1] < 150 && one[0][2] >= 150 && one[1] && one[2][0] === 0, one)
await g(() => { go(20, 60, 180); run(200); go(200, 70, 130) }); await shot('w-stern')
const wreck = await g(() => { const p = on(92, 11); return [game.lifeAt(p.x, p.y, p.z), S.guns[2].o.visible, S.guns[0].o.visible] }); ok('its gun went with it', !wreck[0] && !wreck[1] && wreck[2], wreck)
const total = await g(() => { fresh(); const c = {}; for (const [n, r] of [['strike', 76], ['homing', 54]]) { game.resetLife(); run(1); let k = 0; for (const z of [-90, -45, 0, 40, 90]) while (S.on && S.dmg[z < -66 ? 0 : z < -24 ? 1 : z < 20 ? 2 : z < 64 ? 3 : 4] < 150) { game.fx.explode(on(z, 12), r, false); k++ } c[n] = [k, S.on] } return c })
ok('takes far more than a cargo ship (2)', total.strike[0] >= 5 && total.homing[0] >= 7 && !total.strike[1], total)
for (const [name, zs] of [['mid', [-45, 0, 40]], ['fore', [-90, -45, 90]]]) {
  const s = await g(zs => { fresh(); for (const z of zs) for (let i = 0; i < 4 && S.on; i++) game.fx.explode(on(z, 12), 60, false); go(60, 90, 300); const news = game.fx.news.text; run(300); go(20, 70, 230); return [S.on, S.cut, news, S.down] }, zs)
  ok('sinks, broken at ' + name, !s[0], s); await shot('w-sink1-' + name); await g(() => { run(420); go(20, 70, 230) }); await shot('w-sink2-' + name)
}
const back = await g(() => { game.life.dead.set('w0', game.life.t + .01); run(5); return [S.on, S.dmg.join()] }); ok('and is back later as new', back[0] && back[1] === '0,0,0,0,0', back)
// The same explosions and the same time give the same ships, whoever looks
const twin = await g(() => { const o = [0, 1].map(k => { game.resetLife(); game.stepLife(9000, V(k * 3000, 100, k * -3000)); for (const z of [-90, 92, 92, 92, 10]) game.fx.explode(on(z, 12), 54, false, k ? 'net' : false); return JSON.stringify(game.fleet.map(s => [s.x, s.z, s.dmg])) }); return o[0] === o[1] }); ok('same for everyone in a room', twin)
// Groups
const group = await g(() => { fresh(); const near = game.fleet.filter(s => s.lead === 0); return [game.fleet.length, near.map(s => Math.round(Math.hypot(s.x - S.x, s.z - S.z))), near.map(s => s.size)] }); ok('three groups of three, sailing together', group[0] === 9 && group[1].every(d => d < 200) && group[2].join() === '1,0.55,0.55', group)
// a missile that turns back to where it came from can cost them a gun or two
const mad = await g(() => { fresh(); game.setHeat(0); const e = game.fleet[3], n = () => game.fx.foes.length, quiet = n(); let shot = 0, low = 100; game.fx.explode(V(e.x, 10, e.z), 20, false); for (let k = 0; k < 4; k++) { go(k % 2 ? -300 : 300, 200, 700); game.fx.player.hp = 100; for (let i = 0; i < 420; i++) { game.setHeat(0); run(1); shot ||= game.fx.flying.some(m => m.life > 0 && m.lock === 'me'); low = Math.min(low, game.fx.player.hp) } } const angry = n(); game.life.t += 0; game.fleet[0].mad = 0; run(5); return [quiet, angry, shot, Math.round(low), n(), game.fleet[1].mad] })
ok('hit an escort and the whole group fights back without any stars, missiles too, then calms down', mad[0] === 0 && mad[1] >= 6 && mad[1] <= 9 && mad[2] && mad[3] < 100 && mad[4] === 0 && mad[5] === 0, mad)
const small = await g(() => { fresh(); const e = game.fleet[3]; let n = 0; while (e.on && n < 20) { for (const z of [-90, 0, 90]) if (e.on) { game.fx.explode(V(e.x - z * .55 * Math.sin(e.a), 8, e.z + z * .55 * Math.cos(e.a)), 54, false); n++ } } return [n, e.on, S.on] }); ok('an escort goes down sooner than the big ship', !small[1] && small[2] && small[0] < 6, small)
// Guns
const quiet = await g(() => { game.setHeat(0); fresh(); game.fx.player.hp = 100; let n = 0; for (let k = 0; k < 3; k++) { go(100, 160, 500); run(200); n += game.fx.foes.length } return [n, game.fx.player.hp] }); ok('silent while nobody is wanted', quiet[0] === 0 && quiet[1] === 100, quiet)
const loud = await g(() => { fresh(); game.setHeat(4); let low = [], n = 0; for (let k = 0; k < 8; k++) { go(k % 2 ? -300 : 300, 200, 700); game.setHeat(4); game.fx.player.hp = 100; for (let i = 0; i < 420; i++) { run(1); for (const e of game.fx.foes) if (e.cop) e.away = e.cool = 99 } n = Math.max(n, game.fx.foes.filter(e => !e.cop).length); low.push(game.dead ? 0 : Math.round(game.fx.player.hp)) } return [n, low] })
ok('fire at the most wanted, and one pass is survivable', loud[0] === 9 && Math.min(...loud[1]) < 100 && Math.min(...loud[1]) > 15, loud)
await g(() => { go(60, 160, 420); run(45) }); await shot('w-guns')
const tur = await g(() => { fresh(); go(200, 160, 300); game.setHeat(4); window.N = () => game.fx.foes.filter(e => !e.cop).length; run(5); const t = S.guns[0], n = N(); game.fx.explode(t.p.clone(), 54, false); run(3); return [n, N(), t.by, game.life.dead.has(t.k), t.o.visible, S.guns[1].hp > 0, S.on] })
ok('a turret can be knocked out alone', tur[0] === 9 && tur[1] === 8 && tur[3] && !tur[4] && tur[5] && tur[6], tur)
const off = await g(() => { game.fx.explode(on(-50, 12), 90, false); game.fx.explode(on(-50, 12), 90, false); run(3); return [N(), S.dmg.map(Math.round)] }); ok('wrecking a section silences its gun', off[0] === 7, off)
ok('far from the ships nobody shoots', await g(() => { game.resetLife(); while (game.dead) run(1); game.f.reset(V(0, 300, 900), 0); run(5); return N() === 0 }))
await g(() => { game.setHeat(0); run(3) }); ok('losing the stars silences them', await g(() => game.fx.foes.length === 0))
console.log('failures', fail); await b.close()
