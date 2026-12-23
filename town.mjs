// People, emergency services and what a low jet does to its surroundings. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text().slice(0, 900)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; window.run = n => { for (let i = 0; i < n; i++) game.step() } })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => { await p.screenshot({ path: `${process.env.HOME}/shots/w-${n}.png` }) }
await g(() => { game.play(0); game.auto = false; game.setWar?.(false); game.setHeat?.(0)
  window.V = (x, y, z) => game.f.pos.clone().set(x, y, z)
  window.go = (x, y, z, h = 0) => { while (game.dead) run(1); game.f.reset(V(x, y, z), h); game.f.throttle = .6; game.updateWorld(game.f.pos, 0, 999); run(2) }
  window.hold = (x, y, z, n) => { for (let i = 0; i < n; i++) { game.f.pos.set(x, y, z); game.f.vel.set(0, 0, -100); game.step() } } // kept in place, for as long as it takes
  window.look = (x, y, z, X, Y, Z, fov = 45) => { const P = game.photo; P.on = true; P.pos.set(x, y, z); const d = [X - x, Y - y, Z - z], l = Math.hypot(...d); P.yaw = Math.atan2(-d[0], -d[2]); P.pitch = Math.asin(d[1] / l); P.fov = fov; game.draw(); P.on = false }
  window.hashSide = o => game.solid(o.px + o.w * 8, o.py + 3, o.pz + o.u * 8) ? -8 : 8
  window.all = () => [...game.folk.groups.values()].flatMap(q => q.list)
  window.at = (o, n) => [...o.instanceMatrix.array.slice(n * 16 + 12, n * 16 + 15)] })

// People
const crowd = await g(() => { go(100, 160, -2700); hold(100, 160, -2700, 40); return [game.folk.crowd.count, all().filter(o => o.glad > .8).length, all().filter(o => o.fear > 0).length, all().every(o => Number.isFinite(o.px + o.py + o.pz))] })
ok('a city has people, who wave at a jet up high', crowd[0] > 100 && crowd[1] > 40 && crowd[2] === 0 && crowd[3], crowd)
const inside = await g(() => { const m = game.folk.crowd; let n = 0; for (let i = 0; i < m.count; i++) { const [x, y, z] = at(m, i); if (game.solid(x, y + 2, z)) n++ } return n }); ok('nobody stands in a wall', inside === 0, inside)
await g(() => { const o = all().filter(o => o.glad > .8).sort((a, b) => Math.hypot(a.px - 100, a.pz + 2700) - Math.hypot(b.px - 100, b.pz + 2700))[0]; look(o.px + (o.u ? 4 : 14), o.py + 5, o.pz + (o.u ? 14 : 4), o.px, o.py + 2, o.pz, 50) }); await shot('people')
const flee = await g(() => { const o = all().find(o => o.glad > .8), was = o.e; hold(o.px + 10, o.py + 45, o.pz + 10, 70); return [was, o.e, o.fear > 0, all().filter(o => o.fear > 0).length] }); ok('they run from a low one', flee[2] && flee[3] > 4, flee)
await g(() => { const o = all().filter(o => Math.abs(o.e) > 6)[0] ?? all()[0]; look(o.px + o.u * 26 + o.w * (hashSide(o)) , o.py + 9, o.pz + o.w * 26 + o.u * hashSide(o), o.px, o.py, o.pz, 50) }); await shot('flee')
ok('and calm down again', await g(() => { hold(100, 260, -2700, 1500); return all().every(o => o.fear <= 0 && Math.abs(o.e) < 1) }))
const boom = await g(() => { const o = all()[5]; game.fx.explode(V(o.px, o.py + 1, o.pz), 20, false); return [o.gone, all().filter(o => o.fear > 0).length] }); ok('an explosion clears the street', boom[0] > 0 && boom[1] > 3, boom)
const plat = await g(() => { const s = game.stops[0]; go(s[0] + 60, s[1] + 130, s[2] + 60); hold(s[0] + 60, s[1] + 130, s[2] + 60, 30); const l = game.folk.groups.get('s0').list; return [l.length, l.every(o => Math.abs(o.py - s[1] - 1.6) < 4 && game.surface(o.px, o.pz) < o.py), s] }); ok('people wait on the platforms', plat[0] > 20 && plat[1], plat)
await g(() => { const l = game.folk.groups.get('s0').list, o = l.reduce((a, b) => Math.abs(a.x0) < Math.abs(b.x0) ? a : b); look(o.px + o.w * o.turn * -16 + o.u * 22, o.py + 9, o.pz + o.u * o.turn * 16 + o.w * 22, o.px, o.py + 1, o.pz, 55) }); await shot('platform')

// Emergency services, in the city and out on a highway
const fire = async (name, x, y, z) => {
  await g(([x, y, z]) => { game.resetLife(); go(x + 90, y + 120, z + 90); game.fx.explode(V(x, game.surface(x, z) + 1, z), 24); window.J = game.rescue.jobs[0]; window.D = [] }, [x, y, z]); const sent = await g(() => !!window.J); ok(name + ': they are sent', sent); if (!sent) return
  const r = await g(([x, y, z]) => { const O = []; let jump = 0, last = J.units.map(u => [u.x, u.z]), there = 0
    for (let i = 0; i < 1500 && !there; i++) { hold(x + 90, y + 120, z + 90, 1); J.units.forEach((u, k) => { if (u.on && O[k]) jump = Math.max(jump, Math.hypot(u.x - last[k][0], u.z - last[k][1])); O[k] = u.on; last[k] = [u.x, u.z] }); if (J.units.every(u => u.stop - u.s < .7)) there = i } return { there, jump: +jump.toFixed(2), gap: Math.round(Math.hypot(J.units[0].x - x, J.units[0].z - z)), wall: J.units.filter(u => game.solid(u.x, u.y + 2, u.z)).length } }, [x, y, z])
  ok(name + ': all three arrive, without jumps', r.there > 100 && r.jump < 1.5 && r.gap < 60 && !r.wall, r)
  await g(([x, y, z]) => { hold(x + 90, y + 120, z + 90, 60); const u = J.units[1]; const n = Math.hypot(u.x - x, u.z - z), a = (u.x - x) / n, c = (u.z - z) / n; look(u.x + a * 34 - c * 5, u.y + 20, u.z + c * 34 + a * 5, x, u.y, z, 60) }, [x, y, z]); await shot('rescue-' + name)
  const out = await g(([x, y, z]) => { let i = 0; while (game.rescue.jobs.length && i++ < 5000) hold(x + 90, y + 120, z + 90, 1); return i }, [x, y, z]); ok(name + ': the fire goes out and they drive home', out < 5000, out)
}
await fire('city', 160, 14, -2760)
const road = await g(() => { go(-200, 200, -1500); for (const o of game.life.roads.shown.values()) { const q = o.l.path; for (let i = 50; i < q.n - 50; i++) if (q.kind[i] === 0 && q.kind[i + 3] === 0 && Math.hypot(q.x[i] + 200, q.z[i] + 1500) < 2300) return [q.x[i], q.y[i], q.z[i]] } }); ok('there is a highway', !!road, road)
await fire('highway', ...road)
const again = await g(() => { game.resetLife(); go(200, 160, -2700); game.fx.explode(V(160, 15, -2760), 24); const J = game.rescue.jobs[0]; for (let i = 0; i < 420; i++) hold(250, 160, -2650, 1); const u = J.units[0], c = game.carNear({ x: u.x, y: u.y, z: u.z }, 3); game.fx.explode(V(u.x, u.y, u.z), 12, false); return [c === u, u.lost, u.on] }); ok('they can be destroyed', again[0] && again[1] && !again[2], again)
const many = await g(() => { game.resetLife(); for (const [x, z] of [[-300, -3100], [-100, -2500], [400, -3200], [300, -2600], [100, -2900], [0, -2700]]) game.fx.explode(V(x, 15, z), 20, false); hold(100, 200, -2700, 300); return game.rescue.jobs.length }); ok('never more than four fires at once', many <= 4 && many > 2, many)

// Flying low
const wash = await g(() => { const puffs = () => game.fx.spraying(); go(1500, 9, 600); game.f.vel.set(0, 0, -170); const f = game.f; for (let i = 0; i < 50; i++) { f.pos.y = 9; f.vel.set(0, 0, -170); game.step() } const low = puffs(); game.draw(); return low }); await shot('spray'); ok('spray off the sea', wash > 60, wash)
const trees = await g(() => { let best = null; for (const c of game.chunks.values()) if (!best || c.trees.length > best.trees.length) best = c; for (let x = -3000; x < 0; x += 480) { go(x, 300, 2400); for (const c of game.chunks.values()) if (c.trees.length > best.trees.length) best = c } const X = best.x + 240, Z = best.z + 400; go(X, game.surface(X, Z) + 22, Z); const f = game.f; for (let i = 0; i < 45; i++) { f.pos.y = game.surface(f.pos.x, f.pos.z) + 22; f.vel.set(0, 0, -160); game.step() } window.L = [f.pos.x, f.pos.y, f.pos.z]; look(L[0] + 14, L[1] + 22, L[2] + 75, ...L, 60); return best.trees.length }); await shot('trees'); await g(() => { const w = game.gust.value[1], was = w.w; w.w = 0; look(L[0] + 14, L[1] + 22, L[2] + 75, ...L, 60); w.w = was }); await shot('trees0'); ok('found a wood', trees > 100, trees)
const beach = await g(() => { for (let x = 200; x < 1500; x += 5) if (game.surface(x, 200) < 4 && game.surface(x, 200) > 1) { go(x, 12, 260); const f = game.f; for (let i = 0; i < 25; i++) { f.pos.y = game.surface(f.pos.x, f.pos.z) + 9; f.vel.set(0, 0, -160); game.step() } game.draw(); return x } }); await shot('dust'); ok('dust off the beach', beach > 0, beach)
console.log('failures', fail); await b.close()
