// Special weapons, the bomb sight and aim assist
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); let failures = 0
const ok = (n, v, x = '') => { if (!v) failures++; console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)) }
p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && (failures++, console.log('CONSOLE', m.text().slice(0, 900))))
p.on('pageerror', e => { failures++; console.log('PAGEERROR', e.message) })
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
await p.evaluate(() => { game.play(0); game.auto = false; window.booms = []
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.at = (x, y, z, h = 0) => { for (let i = 0; i < 2; i++) { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.f.throttle = .6; run(i ? 40 : 150) } }
  window.put = (x, z, h = 0) => { game.f.reset(game.f.pos.clone().set(x, 0, z), h); run(90) }
  window.cut = () => [...game.edits.values()].reduce((a, e) => a + e.blocks.size, 0)
  window.press = c => { dispatchEvent(new KeyboardEvent('keydown', { code: c })); dispatchEvent(new KeyboardEvent('keyup', { code: c })) }
  window.craters = () => [...game.edits.values()].flatMap(e => e.craters)
})
const g = (f, a) => p.evaluate(f, a), shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/a-${n}.png` }) }

const names = await g(() => [0, 1, 2, 3].map(i => { game.setRide(i); return game.fx.AMMO.map(a => a.name).join(' ') }))
ok('the special weapons are the last ones', names.join('|') === 'HOMING STRIKE CARPET DRILL|HOMING STRIKE SWARM|GUIDED SHELL MORTAR|GUIDED SHELL RAIL', names)

// Carpet bomb
await g(() => { game.setRide(0); at(-700, 220, 900) }); const level = await g(() => { game.draw(); return game.camera.getWorldDirection(game.f.pos.clone()).y }); await shot('before')
await g(() => { press('Digit3'); run(90) }); await shot('sight')
const s = await g(() => { const c = game.camera, q = game.sight.p.clone().project(c), far = game.f.pos.clone().add(game.f.pos.clone().set(0, 0, -1).applyQuaternion(game.f.q).multiplyScalar(2000)).project(c); return { on: game.sight.on, y: c.getWorldDirection(game.f.pos.clone()).y, at: [q.x, q.y], nose: far.y } })
ok('the camera tilts down', s.on && s.y < level - .2, [level, s.y]); ok('the target is well inside the picture', Math.abs(s.at[0]) < .5 && Math.abs(s.at[1]) < .7, s.at); ok('what is straight ahead stays in view', s.nose < .95, s.nose)
const fell = await g(() => { const { first, last } = game.sight, a = first.clone(), z = last.clone(), was = craters().length; press('KeyF'); run(75); game.draw(); return { a: a.toArray(), z: z.toArray(), was } }); await shot('bombs')
const hits = await g(({ a, z, was }) => { let n = 0; while (craters().length < was + 8 && n++ < 500) run(1); const c = craters().slice(was); const near = (k, t) => Math.hypot(k.x - t[0], k.z - t[2]); return { n: c.length, first: Math.min(...c.map(k => near(k, a))), last: Math.min(...c.map(k => near(k, z))), r: game.sight.r } }, fell); await shot('hits')
ok('eight bombs land where the target said', hits.n >= 8 && hits.first < hits.r * .5 && hits.last < hits.r * .7, hits)
await g(() => run(25)); await shot('hits2')
const range = await g(() => [[120, .3], [120, 1], [300, 1]].map(([y, t]) => { at(1800, 300, 900); game.f.reset(game.f.pos.clone().set(1800, y, 900), 0); game.f.vel.set(0, 0, -150 - t * 100); run(1); return Math.round(Math.hypot(game.sight.p.x - game.f.pos.x, game.sight.p.z - game.f.pos.z)) })); ok('the target moves with speed and height', range[1] > range[0] && range[2] > range[1], range)
await g(() => { at(60, 260, -1900); run(60, 'KeyD') }); await shot('bank')
await g(() => { at(60, 200, -2200); game.cockpit = true; run(60) }); await shot('cockpit')
await g(() => { game.cockpit = false; at(60, 200, -2100); game.setClock(350); run(20) }); await shot('night'); const town = await g(() => { const c = cut(); press('KeyF'); run(330); return cut() - c }); await shot('town'); ok('a stick flattens a street', town > 30, town)
await g(() => { game.setClock(30); at(-700, 220, 900); press('Digit1'); run(150) }); ok('the camera eases back and the target goes', await g(() => !game.sight.on && Math.abs(game.camera.getWorldDirection(game.f.pos.clone()).y) < .3))

// Aim assist: an enemy flying straight on, the nose a little or far off it
const miss = (ride, slot, off) => g(([ride, slot, off]) => {
  game.quest.hold = true; game.setRide(ride); game.setHeat(0); game.fx.foes.length = 0; game.fx.rearm(); at(1800, 300, 1500); game.fx.swapTo(slot); run(40)
  const e = { p: game.f.pos.clone(), v: game.f.vel.clone().multiplyScalar(.7), hp: 10, foe: true, f: { q: game.f.q } }; const d = game.f.pos.clone().set(Math.sin(off), 0, -Math.cos(off)).applyQuaternion(game.f.q); e.p.addScaledVector(d, 600); game.fx.foes.push(e)
  press('KeyF'); let n = 0; while (e.hp > 0 && n++ < 300) { e.p.addScaledVector(e.v, 1 / 60); run(1) } const left = e.hp; game.fx.foes.length = 0; return left <= 0
}, [ride, slot, off])
ok('a strike missile bends a little to hit', await miss(0, 1, .05)); ok('but not when aimed well off', !await miss(0, 1, .25)); ok('swarm too', await miss(1, 2, .07)); ok('and not well off', !await miss(1, 2, .3))

// Tanks
for (const [i, n] of [[2, 'mortar'], [3, 'rail']]) {
  const r = await g(i => { game.setRide(i); put(67, -2200); game.fx.rearm(); game.fx.swapTo(2); run(40); game.f.aimYaw = i === 2 ? .35 : -.35; game.f.aimPitch = i === 2 ? .02 : .06; run(90); const c = cut(); window.A = c; window.T = game.aim.clone(); press('KeyF'); run(i === 2 ? 45 : 6); return [c, Math.round(game.aim.distanceTo(game.f.pos))] }, i); await shot(n + '1')
  const d = await g(() => { run(110); return cut() - window.A }); await shot(n + '2'); ok(n + (i === 2 ? ' brings a building down' : ' goes through several blocks'), i === 2 ? d > 10 : d >= 3, [...r, d])
}
ok('the mortar still hits what the sight is on', await g(() => { game.setRide(2); put(-700, 700); game.fx.swapTo(2); run(40); game.f.aimPitch = -.02; run(60); const t = game.aim.clone(), was = craters().length; press('KeyF'); let n = 0; while (craters().length === was && n++ < 600) run(1); const k = craters().at(-1); return Math.hypot(k.x - t.x, k.z - t.z) < 25 }))
console.log('failures', failures); await b.close()
