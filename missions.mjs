// The calls that need more than a town: airliner, runaway train, forest fire and a pilot at sea, each won and lost. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
async function open(opt) {
  const c = await b.newContext(opt), p = await c.newPage(); p.setDefaultTimeout(110000)
  p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  await p.evaluate(() => {
    game.play(0); game.auto = false; game.airborne(); window.Q = game.quest
    window.run = n => { for (let i = 0; i < n; i++) game.step() }
    window.put = (x, y, z, h = 0) => { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.f.throttle = .5; game.updateWorld(game.f.pos, 0, 999) }
    window.start = kind => { Q.stage = null; let n = 0; while (!game.offer(game.f, kind) && n++ < 9); run(30) }
    window.call = kind => { start(kind); game.answer(game.f) }
    window.homes = () => game.chunks.get(Q.town.k).buildings.filter(b => b.alive && b.ny === 1)
  })
  return { p, g: (f, a) => p.evaluate(f, a), shot: async n => { await p.evaluate(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/m-${n}.png` }) } }
}
const { p, g, shot } = await open({ viewport: { width: 1280, height: 720 } })

const near = (kind, x, z) => g(([kind, x, z]) => { put(x, 420, z); let n = 0; Q.stage = null; while (!game.offer(game.f, kind) && n++ < 60) if (n > 5) { run(30); put(x, 420, z) }; run(5); const rung = Q.stage; game.answer(game.f); run(5); return [rung, Q.stage, Q.kind, Q.mark.tag] }, [kind, x, z])
// Holds the jet beside something that moves, looking at it
await g(() => { window.chase = (p, v, back = 110, up = 25) => { const f = game.f, d = v.clone().normalize(); f.pos.copy(p).addScaledVector(d, -back); f.pos.y += up; f.vel.copy(v); f.q.setFromRotationMatrix(new game.scene.matrix.constructor().lookAt(f.pos, p, new p.constructor(0, 1, 0))) } })

const e1 = await near('escort', 1800, 900); ok('an airliner calls', e1[0] === 'ring' && e1[1] === 'go', e1)
const e2 = await g(() => { const p = Q.mark.p, v = p.clone(); run(1); v.sub(p).multiplyScalar(-60); window.V = v; for (let i = 0; i < 500; i++) { chase(p, v, 260, 40); game.fx.player.hp = 100; run(1) } return [Q.count, game.fx.foes.length, Math.round(Math.min(...game.fx.foes.map(e => e.p.distanceTo(p)))), game.heat.stars, Math.round(p.y - game.floor())] }); await shot('escort')
ok('raiders come for it', e2[0] === 4 && e2[1] === 2 && e2[2] < 900 && !e2[3], e2)
const e3 = await g(() => { let n = 0; while (Q.stage === 'go' && n++ < 3000) { chase(Q.mark.p, V, 260, 40); game.fx.player.hp = 100; if (n % 60 === 0) for (const e of [...game.fx.foes]) { e.hp = 0; e.by = 'GUNS' } run(1) } return [Q.stage, Q.text] }); ok('all four shot down: saved', e3[0] === 'bye' && /DRINKS/.test(e3[1]), e3)
await near('escort', 1800, 900); const e4 = await g(() => { let n = 0; while (Q.stage === 'go' && n++ < 60 * 129) { const p = Q.mark.p; put.call; if (n % 60 === 1) { game.f.reset(p.clone().add({ x: 0, y: 900, z: 1350 }), 0); game.updateWorld(game.f.pos, 0, 999) } game.fx.player.hp = 100; run(1) } return [Math.round(n / 60), Q.text] }); ok('left alone it is shot down', e4[0] > 25 && e4[0] < 128 && /MAYDAY/.test(e4[1]), e4)

const t1 = await near('runaway', -4393, 4008), t2 = await g(() => { const n = game.loose.n, p = Q.mark.p, v = p.clone(); run(600); const far = v.distanceTo(p); v.copy(p); run(60); return [n, Math.round(far), Math.round(v.distanceTo(p)), Q.count] }); ok('a train runs away, faster than the timetable', t1[1] === 'go' && t2[0] >= 0 && t2[2] > 75 && t2[3] === 30, [t1, t2])
await g(() => { const p = Q.mark.p, v = p.clone(); game.updateWorld(p, 0, 999); run(1); v.sub(p).multiplyScalar(-60); chase(p, v, 90, 40); game.updateWorld(p, 0, 999); run(3); chase(p, v, 90, 40); run(1) }); await shot('train')
const t3 = await g(() => { const p = Q.mark.p; let n = 0, was = p.clone(); while (Q.count > 0 && n++ < 1500) { const v = p.clone().sub(was).multiplyScalar(60); was = p.clone(); if (v.length() > 20) chase(p, v, 100, 45); game.keys.add('Space'); run(1); if (game.dead) break } game.keys.delete('Space'); return [n, Q.count, !!game.dead, Q.stage, Q.text, game.life.dead.has('t' + game.loose.n)] }); await shot('train2')
ok('guns stop the engine without a derailment', t3[1] === 0 && !t3[5], t3)
const t4 = await g(() => { const n0 = [game.loose.n, Math.round(game.loose.s), Math.round(game.tt(game.life.t, game.loose.n))]; let n = 0; put(1800, 600, 900); while (Q.stage === 'go' && n++ < 900) run(1); const text = Q.text; let k = 0; const at = {}; while (game.loose.n >= 0 && k++ < 60 * 400) { if (k % 900 === 0) put(1800, 600, 900); run(1) } return [text, Math.round(k / 60), game.loose.n, n0] }); ok('it stops, and gets back into the timetable', /STOPPED/.test(t4[0]) && t4[2] === -1, t4)
await g(() => game.life.dead.clear()); await near('runaway', -4393, 4008); const t5 = await g(() => { game.fx.explode(Q.mark.p.clone(), 40); run(3); return [Q.stage, Q.text] }); ok('anything heavier derails it', t5[0] === 'bye' && /BLEW/.test(t5[1]), t5)

const f1 = await near('blaze', 1000, 900); ok('a forest burns', f1[1] === 'go', f1)
const f2 = await g(() => { const s = game.jobs.blaze.state, a = s.spots[0]; put(a.x, a.y + 90, a.z + 500); run(110); game.f.pos.set(a.x, a.y + 100, a.z + 420); game.f.q.set(0, 0, 0, 1); game.f.vel.set(0, 0, -150); run(1); return [s.spots.length, s.water] }); await shot('fire')
const f3 = await g(() => { const a = game.jobs.blaze.state.spots[0], c = game.jobs.blaze.state.spots.length; put(a.x, a.y + 60, a.z + 200); let n = 0; while (game.jobs.blaze.state.water && n++ < 200) { game.f.pos.y = a.y + 60; run(1) } run(30); return [c, n] }); await shot('water')
const f4 = await g(() => { run(90); const s = game.jobs.blaze.state; return [s.spots.length, s.water, Q.stage, Q.text] }); ok('one low pass puts some of it out', f4[1] === 0 && f4[0] < f3[0], [f3, f4])
const f5 = await g(() => { put(2300, 15, 900); let n = 0; while (!game.jobs.blaze.state.water && n++ < 300) { game.f.pos.y = 15; game.f.q.set(0, 0, 0, 1); game.f.vel.set(0, 0, -140); run(1) } return [n, Q.text] }); await shot('sip'); ok('skimming the sea fills up', f5[0] < 200 && /FULL/.test(f5[1]), f5)
const f6 = await g(() => { let k = 0; while (Q.stage === 'go' && k++ < 14) { const s = game.jobs.blaze.state; if (!s.water) { put(2300, 15, 900); for (let n = 0; n < 60; n++) { game.f.pos.y = 15; game.f.q.set(0, 0, 0, 1); game.f.vel.set(0, 0, -140); run(1) } } const a = s.spots[0]; put(a.x, a.y + 60, a.z + 110); for (let n = 0; n < 100; n++) { game.f.pos.y = a.y + 60; run(1) } } return [k, Q.stage, Q.text] }); ok('a few loads put it out', f6[1] === 'bye' && /OUT/.test(f6[2]), f6)
await near('blaze', 1000, 900); const f7 = await g(() => { let n = 0; while (Q.stage === 'go' && n++ < 60 * 250) { if (n % 600 === 1) put(1800, 900, 900); run(1) } return [Math.round(n / 60), Q.text] }); ok('left alone it gets too big', f7[0] > 60 && /TOO BIG/.test(f7[1]), f7)

const s1 = await near('sea', 1800, 900); const s2 = await g(() => { const t = Q.town, x = t.x - 80; const rough = Math.hypot(Q.mark.p.x - x, Q.mark.p.z - t.z); put(x + 60, 90, t.z + 600); run(150); put(x + 30, 60, t.z + 260); run(2); return [Math.round(rough), Q.text, Math.round(Math.hypot(Q.mark.p.x - x, Q.mark.p.z - t.z))] }); await shot('sea'); ok('a pilot at sea: the marker is only close until you see the smoke', s1[1] === 'go' && s2[0] > 5 && s2[2] === 0 && /HOOK/.test(s2[1]), [s1, s2])
const s3 = await g(() => { const m = Q.mark.p; put(m.x + 20, m.y, m.z + 300); let n = 0; while (Q.mark.tag === 'MAYDAY' && n++ < 300) run(1); run(20); return [n, Q.mark.tag] }); await shot('sea2'); ok('picked up in passing', s3[0] < 300, s3)
const s4 = await g(() => { put(Q.to.x + 60, 170, Q.to.z + 300); let n = 0; while (Q.stage === 'go' && n++ < 1200) run(1); return [Q.stage, Q.text] }); ok('and brought home', /DRY LAND/.test(s4[1]), s4)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
