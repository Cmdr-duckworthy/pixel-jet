// Checks the airship and the armoured train: where they go, how they come apart, and that they fight. Saves pictures to ~/shots.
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
  game.play(0); game.auto = false; game.quest.hold = true
  window.run = n => { for (let i = 0; i < n; i++) game.step() }
  window.V = (x, y, z) => game.f.pos.clone().set(x, y, z); window.Z = game.giants.zep; window.T = game.giants.train
  window.see = (o, x, y, z) => { while (game.dead) run(1); const c = Math.cos(o.a), s = Math.sin(o.a), a = V(o.x + x * c - z * s, o.y + y, o.z + x * s + z * c); game.f.reset(a, Math.atan2(o.x - a.x, a.z - o.z)); game.fx.player.hp = 100; game.updateWorld(a, 0, 999); run(2) }
  window.hull = i => { const [a, b] = game.giants.hulls[i].things; return V((a.x + b.x) / 2, a.y + a.h / 2, (a.z + b.z) / 2) }
  window.gone = k => game.life.dead.has(k)
})
const way = await g(() => { const l = []; for (let i = 0; i < 24; i++) { game.stepGiants(1000 + i * 25, 0, game.f, true); l.push([Z.x, Z.y, Z.z, Z.a]) } return l })
ok('the airship clears everything on its way', way.every(([x, y, z, a]) => [-160, 0, 160].every(d => y - 27 - height(x - d * Math.sin(a), z + d * Math.cos(a)) > 190)))
await g(() => { game.resetLife(); run(2); see(Z, 420, 60, 60); game.fx.player.safe = true }); await shot('b-zep'); await g(() => see(Z, 150, 40, -330)); await shot('b-zepbow')
const at = await g(() => { const h = hull(2); return [game.lifeAt(h.x, h.y, h.z)?.kind, game.lifeAt(h.x, h.y + 60, h.z)?.kind] }); ok('it is solid', at[0] === 'airship' && !at[1], at)
const calm = await g(() => { game.resetLife(); see(Z, 1000, 0, 0); run(30); return [Z.wild, game.fx.foes.length, game.heat.stars] }); ok('it leaves you alone from far away', !calm[0] && calm[1] === 0, calm)
const wild = await g(() => { let low = 100, n = 0, lock = false; for (let k = 0; k < 3; k++) { see(Z, k % 2 ? 420 : -420, 60, 0); for (let i = 0; i < 300; i++) { run(1); n = Math.max(n, game.fx.foes.length); low = Math.min(low, game.fx.player.hp); lock ||= game.fx.flying.some(m => m.life > 0 && m.lock === 'me') } } return [n, Math.round(low), lock, !!game.dead] }); ok('and shoots at whoever comes close', wild[0] === 3 && wild[1] < 100, wild)
const guns = await g(() => { game.resetLife(); run(1); const h = game.giants.hulls[0], o = h.things[0]; let n = 0; while (!h.hurt && n < 99) { if (o.chip(1)) game.fx.explode(V(o.x, o.y + o.h / 2, o.z), 14, false); n++ } return [n, h.hurt] }); ok('bullets wear it down slowly', guns[0] === 9 && guns[1] === 14, guns)
const one = await g(() => { game.resetLife(); run(1); let n = 0; while (!gone('z4') && n < 20) { game.fx.explode(hull(4), 54, false); n++ } run(3); return [n, gone('z4'), Z.on, gone('z3'), game.heat.stars] }); ok('three homing missiles burn one section out, and the police do not mind', one[0] === 3 && one[1] && one[2] && !one[3] && one[4] === 0, one)
await g(() => { game.fx.explode(V(...['x', 'y', 'z'].map(k => game.giants.pods[1].things[0][k])), 70, false); run(60); see(Z, 330, 50, 150); run(20) }); await shot('b-zepburn')
const pod = await g(() => [gone('zp1'), gone('zp0')]); ok('an engine comes off alone', pod[0] && !pod[1], pod)
const down = await g(() => { for (const i of [2, 1]) for (let n = 0; n < 4 && !gone('z' + i); n++) game.fx.explode(hull(i), 54, false); const text = game.fx.news.text; see(Z, 520, -40, 0); run(200); return [Z.on, text, Z.down] }); ok('with three gone it comes down', !down[0] && down[1] === 'AIRSHIP DOWN', down); await shot('b-zepfall')
const land = await g(() => { run(560); return [Z.crashed, Z.down] }); ok('and hits the ground', land[0], land); await g(() => see({ x: Z.x, y: 0, z: Z.z, a: Z.a }, 300, 120, 0)); await shot('b-zepdown')
const back = await g(() => { for (const [k, v] of game.life.dead) game.life.dead.set(k, v - 700); run(3); return [Z.on, game.giants.hulls.map(h => h.hurt).join()] }); ok('a new one is there later', back[0] && back[1] === '0,0,0,0,0', back)
// The train
await g(() => { game.resetLife(); run(2); see(T, 150, 60, 40) }); await shot('b-train')
const tr = await g(() => { const w = game.giants.wagons; return [game.lifeAt(w[2].x, w[2].y + 4, w[2].z)?.kind, w.every(o => o.o.visible), game.fx.foes.length > 0 || (run(5), game.fx.foes.length > 0)] }); ok('it is on the line, solid and armed', tr[0] === 'armour' && tr[1] && tr[2], tr)
const wag = await g(() => { const w = game.giants.wagons[3]; let n = 0; while (!gone('a3') && n < 9) { game.fx.explode(V(w.x + 6, w.y + 4, w.z), 54, false); n++ } see(w, 130, 50, 30); run(50); return [n, gone('a3'), gone('a2'), gone('a0'), T.on, game.giants.wagons.map(o => o.hurt | 0)] }); ok('a wagon jumps the track and the rest rolls on', wag[1] && !wag[2] && !wag[3] && wag[4], wag); await shot('b-wagon')
const eng = await g(() => { const w = game.giants.wagons[0]; let n = 0; while (!gone('a0') && n < 9) { game.fx.explode(V(w.x, w.y + 5, w.z), 54, false); n++ } const s = game.fx.news.text; see(w, 170, 60, 60); run(70); return [n, s, T.on] }); await shot('b-trainend'); const end = await g(() => { run(200); return game.giants.wagons.every(w => gone(w.k)) }); ok('without its engine everything goes, one after another', eng[0] > 2 && eng[1] === 'ARMOURED TRAIN DOWN' && !eng[2] && end, [eng, end])
// The same for everyone, and gone where they do not belong
const twin = await g(() => { const o = [0, 1].map(k => { game.resetLife(); game.life.t = 9000; game.f.pos.set(k * 3000, 300, k * -3000); game.stepGiants(9000, 0, game.f, true); for (let i = 0; i < 3; i++) game.fx.explode(hull(1), 54, false, k ? 'net' : false); return JSON.stringify([Z.x, Z.z, game.giants.hulls.map(h => h.hurt), gone('z1')]) }); return o[0] === o[1] || o }); ok('same for everyone in a room', twin === true, twin)
const none = await g(() => { game.resetLife(); game.endless(); run(5); return [Z.on, T.on, game.giants.hulls[0].things.some(o => game.life.things.includes(o))] }); ok('none in endless mode', !none[0] && !none[1] && !none[2], none)
console.log('failures', fail); await b.close()
