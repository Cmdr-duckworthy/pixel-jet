// The railgun beside every colony: on each kind of world it can be stood at, fired, and gets there, and home from another star. node ramp.mjs, needs a build in dist
import { createRequire } from 'module'
import { near, system, habitable, landing } from './src/stars.js'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let bad = 0; const ok = (name, yes, more) => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', name, yes ? '' : JSON.stringify(more)) }
const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(); p.on('pageerror', e => ok('no errors', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && ok('nothing in the console', false, m.text().slice(0, 300)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto('file://' + process.cwd() + '/dist/index.html'); await p.waitForFunction(() => window.game)
const g = (f, a) => p.evaluate(f, a); let r
await g(() => { game.auto = false; game.play(22); game.setHeat(0); game.quest.hold = true; game.meteors.wait = 1e9; window.steps = n => { for (let i = 0; i < n; i++) game.step() }
  window.V = (x, y, z) => game.f.pos.clone().set(x, y, z); window.people = spot => { const id = game.stars.sky.at, i = game.globe.i; game.saved.towns = { ...game.saved.towns, [id ? (id + 5e5) * 8 + i : i]: { ...game.known(), scan: 7, odd: true, col: 8, hurt: 0, town: 0, beacon: game.globe.card.gas ? [40, -60] : spot ?? [300, -400] } } }
  window.at = (x, z) => { const f = game.f; f.reset(V(x, 400000 + game.lunar(x, z) + f.spec.stand, z), 0); f.settle(0); f.throttle = 0; steps(2) }
  window.stand = () => { if (game.globe.card.gas) at(0, 500); else { const c = game.colonyAt(); let s; for (let x = -800; x < 800 && !s; x += 40) for (let z = -200; z < 900 && !s; z += 40) { const y = 400000 + game.lunar(c.x + x, c.z + z) + 2, d = game.rampAt(V(c.x + x, y, c.z + z)); if (d) s = d.p } if (!s) return false; at(s.x + 30, s.z + 40) } steps(5); game.draw(); return game.card.on }
  window.fire = to => { const c = game.card, d = game.gun.dock, o = V(0, 0, 0), h = []; for (let s = 260; s < d.long; s += 40) { d.rail(s, o); h.push(o.y - 400000 - game.lunar(o.x, o.z)) } c.i = c.list.indexOf(to); game.act('KeyH'); let n = 0; while (game.gun.on && !game.dead && n++ < 5000) steps(1); return [Math.min(...h) > 0, game.globe.i, game.stars.sky.at, !!game.dead, n < 4000] } })
for (const [w, to] of [[1, 2], [2, 3], [3, 4], [4, 0]]) { r = await g(([w, to]) => { game.travel(0, w); const l = [!!game.rampAt(game.f.pos)]; people(); steps(3); l.push(stand(), game.card.list.includes(w), game.card.i); return [...l, null, ...fire(to)] }, [w, to]); ok(`world ${w}: none before the people, then one that throws to ${to}, clear of the ground`, !r[0] && r[1] && r[5] && r[6] === to && !r[8] && r[9], r)
  await g(w => { game.travel(0, w); stand(); game.orbit.x = 1.1; game.orbit.y = .3; game.orbit.zoom = 1; steps(30); for (let i = 0; i < 3; i++) game.draw() }, w); await p.waitForTimeout(3000); await g(() => { for (let i = 0; i < 3; i++) game.draw() }); await p.screenshot({ path: `/root/shots/ramp-${w}.png` }) }
const S = near(0).find(id => system(id).filter((c, i) => i && habitable(id, i)).length), W = system(S).findIndex((c, i) => i && habitable(S, i))
r = await g(([S, W, at]) => { game.travel(S, W); people(at); game.f.reset(V(0, 426000, 0), 0); const l = [stand(), game.card.list.join()]; return [...l, ...fire(0)] }, [S, W, landing(S, W)]); ok('at another star it throws all the way home', r[0] && r[2] && r[3] === 0 && r[4] === 0 && !r[5] && r[6], r)
r = await g(() => { const f = game.f, y = f.pos.y; steps(60); return [y < 350000, !!game.dead] }); ok('and you come out near Halo, flying', r.join() === 'true,false', r)
await b.close(); console.log('failures', bad); process.exit(bad ? 1 : 0)
