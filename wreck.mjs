// Destruction: which way buildings fall, that the order of hits never matters, damage on vehicles, and what it costs
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); let failures = 0
const ok = (n, v, x = '') => { if (!v) failures++; console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)) }
p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && (failures++, console.log('CONSOLE', m.text().slice(0, 900))))
p.on('pageerror', e => { failures++; console.log('PAGEERROR', e.stack.slice(0, 500)) })
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
await p.evaluate(() => { game.play(0); game.auto = false
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.hold = (x, y, z, h, n) => { for (let i = 0; i < n; i++) { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.step() } }
  window.V = (x, y, z) => game.f.pos.clone().set(x, y, z)
  window.tall = () => { let best; for (const c of game.chunks.values()) for (const b of c.buildings) if (b.nx === 2 && b.nz === 2 && b.ny > 5 && b.alive === 4 * b.ny && (!best || b.ny > best.b.ny)) best = { c, b }; return best }
  window.dead = () => [...game.edits].map(([k, e]) => k + ':' + [...e.blocks.keys()].sort((a, b) => a - b)).sort().join('|')
})
const g = (f, a) => p.evaluate(f, a), shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/d-${n}.png` }) }

// A hit low on one side: the tower goes over that way
await g(() => hold(100, 200, -2300, 0, 120)); const T = await g(() => { const { c, b } = tall(); window.B = { c, b }; const cx = (b.x + b.x1) / 2, cz = (b.z + b.z1) / 2; window.C = [cx, cz]; hold(cx, b.y + 60, cz + 190, 0, 60); return { ny: b.ny, at: [cx, cz] } }); await shot('tower0')
await g(() => { const { b } = B; game.fx.explode(V(b.x1 + 3, b.y + 14, (b.z + b.z1) / 2), 30); hold(C[0], b.y + 60, C[1] + 190, 0, 8) }); await shot('tower1')
for (const [i, n] of [[2, 45], [3, 40], [4, 45], [5, 90]]) { await g(n => hold(C[0], B.b.y + 60, C[1] + 190, 0, n), n); await shot('tower' + i) }
ok('a hit low on one side brings the tower down', await g(() => B.b.alive < B.b.ny * 4 * .35), await g(() => [B.b.alive, B.b.ny * 4])); await g(() => hold(C[0], B.b.y + 60, C[1] + 190, 0, 400)); ok('everything lands', await g(() => game.falling() === 0))
const way = await g(() => { const { b } = B, got = []; for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = B.c, k = { ...b, alive: b.nx * b.nz * b.ny }; c.edit.blocks.clear(); const n = [0, 1, 2, 3].filter(m => dx ? (m % 2 ? 1 : -1) === dx : (m > 1 ? 1 : -1) === dz); let s; game.killBlock({ c, b: k, n }, d => { s = d.sway }); got.push(Math.sign(s.x) === dx && Math.sign(s.z) === dz) } return got }); ok('it falls towards the side that was hit', way.every(Boolean), way)
// Same damage in any order
const order = await g(() => { const { b } = tall(), at = [[b.x - 2, b.y + 20, b.z], [b.x1, b.y + 50, b.z1], [b.x + 40, b.y + 8, b.z + 40], [b.x, b.y + 70, b.z1 + 5]], out = []; for (const o of [[0, 1, 2, 3], [3, 2, 1, 0], [2, 0, 3, 1]]) { game.resetWorld(); game.updateWorld(game.f.pos, 0, 999); for (const i of o) game.fx.explode(V(...at[i]), 40, true, 'net'); out.push(dead()) } return [out[0].length, out[0] === out[1], out[1] === out[2]] }); ok('the order of hits does not matter', order[0] > 20 && order[1] && order[2], order)
await g(() => { game.resetWorld(); run(1) }); await g(() => hold(100, 200, -2300, 0, 60))

// Big blast, trees and shockwave
await g(() => { hold(-250, 190, 700, 0, 60); game.fx.explode(V(-250, game.f.pos.y - 100, 480), 76); hold(-250, 190, 700, 0, 7) }); await shot('blast1'); await g(() => hold(-250, 190, 700, 0, 14)); await shot('blast2'); await g(() => hold(-250, 190, 700, 0, 40)); await shot('blast3'); await g(() => hold(-250, 190, 700, 0, 200)); await shot('blast4')

// Vehicles
const wide = () => g(() => { const o = game.model.o; let l = 0, r = 0; for (const c of o.children) { const a = c.geometry?.attributes; if (!a?.color || c.userData.gear || c.userData.arm) continue; for (let i = 0; i < a.position.count; i++) { const x = a.position.getX(i) + c.position.x; l = Math.min(l, x); r = Math.max(r, x) } } return [l, r] })
await g(() => hold(1800, 300, 900, 0, 30)); const whole = await wide(); await g(() => { game.orbit.drag = true; game.orbit.x = .5; game.orbit.zoom = -1; game.fx.hurt(65, game.f, V(1700, 300, 900)); run(40) }); const torn = await wide(); await shot('jet')
ok('a badly hit jet loses the wingtip on that side', torn[0] > -4 && Math.abs(torn[1] - whole[1]) < .01, [whole, torn]); await g(() => { game.fx.player.hp = 100; run(2) }); const back = await wide(); ok('repairs put it back', back.join() === whole.join())
await g(() => { game.fx.hurt(200, game.f, V(1700, 300, 900)); run(14) }); await shot('crash'); ok('a crash leaves whole again', await g(() => { run(200); return !game.dead && !game.model.torn })); await g(() => { game.orbit.drag = false; game.orbit.x = 0; game.orbit.zoom = 0 })
const foe = await g(() => { hold(1800, 300, 900, 0, 30); const e = game.spawn(game.f, 900); const n = game.f.vel.clone().normalize(); e.p.copy(game.f.pos).addScaledVector(n, 130); e.d.copy(n); e.away = 9; e.out.copy(n); run(2); e.hp = 3; e.side = 1; run(25); window.E = e; return e.jet.torn }); await shot('foe'); ok('so does an enemy', foe === 3.5); await g(() => { E.hp = 0; run(20) }); await shot('foedown'); ok('and the wing when it goes down', await g(() => E.jet.torn === 1.5))
await g(() => { game.setRide(2); game.f.reset(V(67, 0, -1900), 0); run(60); let e; for (let k = 0; k < 9 && !e; k++) { run(3); e = game.spawnTank(game.f, 70) } window.E = e; const f = game.f; const aim = () => { f.aimYaw = Math.atan2(e.p.x - f.pos.x, -(e.p.z - f.pos.z)) }; for (let i = 0; i < 90; i++) { aim(); run(1) } e.hp = 8; for (let i = 0; i < 30; i++) { aim(); run(1) } }); await shot('tank1'); await g(() => { E.hp = 0; run(26) }); await shot('tank2'); ok('a dead tank loses its turret', await g(() => !E.m.turret.visible)); await g(() => run(150)); await shot('tank3')

// Cost of the worst case: a stick of bombs on the middle of town
const cost = await g(() => { game.setRide(0); hold(60, 200, -2700, 0, 120); for (let i = 0; i < 8; i++) game.fx.explode(V(60 + (i % 3) * 30, 30, -2850 - i * 30), 46); const T = []; let most = 0; for (let i = 0; i < 300; i++) { const a = performance.now(); game.step(); T.push(performance.now() - a); most = Math.max(most, game.falling()) } T.sort((a, b) => a - b); return { median: +T[150].toFixed(2), worst: +T[299].toFixed(1), p95: +T[285].toFixed(2), falling: most } }); await shot('town'); ok('a step stays quick with the town coming down', cost.median < 6, cost)
console.log('failures', failures); await b.close()
