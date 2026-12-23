// The gunner plane: its gunner finds and shoots enemies alone, leaves the innocent be, the carpet bomb lands on its mark, and it stays steady under a thumb. Saves pictures to ~/shots
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await (await b.newContext({ viewport: { width: 960, height: 540 } })).newPage(), g = (f, a) => p.evaluate(f, a); p.setDefaultTimeout(120000)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text().slice(0, 300)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/g-${n}.png` }) }
await p.click('#t-start'); await p.locator('[name=pick][value="9"]').check({ force: true }); await shot('park')
await g(() => { game.play(9); game.auto = false; game.quest.hold = true; game.weather.hold = 0
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }; window.key = c => { for (const k of ['keydown', 'keyup']) dispatchEvent(new KeyboardEvent(k, { code: c })) }
  window.air = (y = 200) => { game.setRide(9); game.f.reset(game.f.pos.clone().set(1800, 0, 900), -.3); game.updateWorld(game.f.pos, 0, 999); game.f.pos.y = game.floor() + y; game.f.throttle = .6; game.fx.rearm(); run(30) }
  window.view = (a, e, z = -1) => { game.orbit.x = a; game.orbit.y = e; game.orbit.zoom = z; game.orbit.idle = 0; run(40); game.orbit.x = a; game.orbit.y = e; game.orbit.idle = 0; run(1) }
  window.dummy = (x, y, z) => { const v = game.f.pos.clone().set(x, y, z).applyQuaternion(game.f.q), q = game.f.q.clone(), e = { p: v.clone().add(game.f.pos), v: game.f.vel.clone(), hp: 10, foe: true, o: { quaternion: q, visible: true } }; game.fx.foes.push(e); window.dummies = [e]; return e }
  window.drill = (e, off, n) => { for (let i = 0; i < n && e.hp > 0; i++) { run(1); e.p.copy(off).applyQuaternion(game.f.q).add(game.f.pos); e.v.copy(game.f.vel) } game.fx.foes.splice(game.fx.foes.indexOf(e), 1); return e.hp } })
let s = await g(() => { const ground = game.f.landed; run(600, 'KeyE', 'KeyS'); return [ground, game.f.pos.y - game.floor(), game.dead] }); ok('takes off from the airstrip', s[0] && s[1] > 15 && !s[2], s)
await g(() => air()); await shot('fly'); await g(() => view(0, .1)); await shot('near'); await g(() => view(2.5, 0)); await shot('front'); await g(() => view(.6, .35)); await shot('side')
await g(() => { game.orbit.x = game.orbit.y = game.orbit.zoom = 0; run(60) })
for (const [n, x, y, z] of [['behind', 40, 30, 260], ['ahead', -60, 40, -260], ['beside', 250, 20, 20]]) {
  s = await g(([x, y, z]) => { air(); const e = dummy(x, y, z), off = game.f.pos.clone().set(x, y, z); return [drill(e, off, 900), game.model.crew.head.rotation.y] }, [x, y, z]); ok(`shoots down an enemy ${n} with nobody touching the guns`, s[0] <= 0, s)
}
await g(() => { air(); view(0, .1); const e = dummy(-70, 45, -190), off = game.f.pos.clone().set(-70, 45, -190); e.hp = 999; window.held = [e, off]; for (let i = 0; i < 75 || i < 400 && !(game.model.crew.s.burst > 1 && game.model.crew.s.burst < 5); i++) { run(1); e.p.copy(off).applyQuaternion(game.f.q).add(game.f.pos); game.orbit.idle = 0 } }); await shot('firing')
await g(() => { game.fx.foes.length = 0; game.orbit.zoom = 0 })
s = await g(() => { air(); const e = dummy(0, -200, 60); return drill(e, game.f.pos.clone().set(0, -200, 60), 400) }); ok('cannot reach straight below', s === 10, s)
s = await g(() => { const out = []; for (const k of ['friend', 'wing', 'quit']) { air(); const e = dummy(40, 30, 200); e[k] = true; out.push(drill(e, game.f.pos.clone().set(40, 30, 200), 300)) } return out }); ok('leaves friends, the waiting rival and anyone going home alone', s.every(h => h === 10), s)
s = await g(() => { air(60); const n = game.edits.size, e = dummy(80, -8, 200); e.hp = 1e6; drill(e, game.f.pos.clone().set(80, -8, 200), 900); return [game.heat.stars, game.edits.size - n] }); ok('stray rounds harm nothing', !s[0] && !s[1], s)
s = await g(() => { air(); const seen = [game.fx.AMMO.map(a => a.name).join()]; for (const k of ['KeyX', 'KeyX', 'KeyZ', 'KeyZ', 'Digit2', 'Digit3', 'Digit1']) { key(k); run(40); seen.push(game.fx.sel) } return seen }); ok('homing and carpet, and swapping goes round', s.join('|') === 'HOMING,CARPET|1|0|1|0|1|1|0', s)
s = await g(() => { air(); game.f.pos.x = -700; run(60); key("Digit2"); run(100); const q = []; for (let i = 0; i < 120; i++) { run(1); q.push(Math.hypot(game.sight.p.x - game.f.pos.x, game.sight.p.z - game.f.pos.z)) } return [game.sight.on, Math.max(...q) - Math.min(...q)] }); ok('the bomb sight is up', s[0], s); await shot('sight')
s = await g(() => { const craters = () => [...game.edits.values()].flatMap(e => e.craters), was = craters().length, a = game.sight.first.clone(), z = game.sight.last.clone(); key('KeyF'); let n = 0; while (craters().length < was + 8 && n++ < 600) run(1); const c = craters().slice(was), near = t => Math.min(...c.map(k => Math.hypot(k.x - t.x, k.z - t.z))); return [c.length, near(a), near(z)] }); ok('eight bombs land on the mark', s[0] >= 8 && s[1] < 25 && s[2] < 35, s); await shot('bombs')
s = await g(() => { air(); game.cockpit = true; run(60); return game.inCockpit }); await shot('seat'); await g(() => { game.cockpit = false; run(40) })
s = await g(() => { air(); key('KeyA'); key('KeyA'); run(10); return game.f.barrel }); ok('no barrel roll', !s, s)
// A thumb on a phone, both ways of steering: banks towards it, never over, and stays off the ground when held down
s = await g(() => { const out = []; for (const point of [true, false]) for (const [x, y] of [[1, 0], [-1, .7], [0, -1], [0, 1]]) { air(150); game.pad.on = true; game.pad.hands = !point; game.pad.auto = true; game.pad.x = x; game.pad.y = y; let lean = 0; for (let i = 0; i < 600; i++) { run(1); lean = Math.max(lean, Math.abs(game.f.bank)) } out.push([point, x, y, +lean.toFixed(2), Math.round(game.f.pos.y - game.floor()), game.dead]) } game.pad.on = false; game.pad.x = game.pad.y = 0; return out }); console.log(JSON.stringify(s))
ok('steady under a thumb', s.every(r => r[3] < 1.2 && (!r[0] || !r[5])) && s[0][3] > .2, s.length)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
