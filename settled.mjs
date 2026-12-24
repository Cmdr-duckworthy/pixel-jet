// The rest of a world once people live there: towns, fields and roads everywhere. node settled.mjs
import { createRequire } from 'module'
import { near, system, habitable, placeOf } from './src/stars.js'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let bad = 0; const ok = (name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', name, yes ? '' : JSON.stringify(more)) }
const all = near(0).flatMap(id => system(id).map((c, i) => [id, i]).slice(1)).filter(([id, i]) => habitable(id, i)), OPEN = all.find(([id, i]) => !system(id)[i].hollow && !system(id)[i].isles), p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage()
p.on('pageerror', e => ok('no errors', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && ok('nothing in the console', false, m.text().slice(0, 600)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto('file:///root/jet/dist/index.html', { timeout: 90000 }); const g = (f, a) => p.evaluate(f, a)
await g(() => {
  game.auto = false; game.play(14); game.setHeat(0); game.quest.hold = true; game.meteors.wait = 1e9; const V = (x, y, z) => game.f.pos.clone().set(x, y, z)
  window.at = (x, z, h, dive = 0) => { const f = game.f; f.landed = f.wheels = false; f.reset(V(x, 400000 + game.lunar(x, z) + h, z), 0); f.q.setFromAxisAngle(V(1, 0, 0), dive); f.vel.set(0, 0, -100).applyQuaternion(f.q); f.speed = 100; f.throttle = .3 }
  window.list = () => { const l = []; for (let i = -12; i < 12; i++) for (let k = -12; k < 12; k++) { const t = game.townIn(i, k); if (t) l.push([t.x, t.z, t.r]) } return l }
  window.look = () => { const t = list().filter(t => t[2] > 250).sort((a, b) => Math.hypot(a[0], a[1]) - Math.hypot(b[0], b[1]))[0]; at(t[0], t[1] + t[2] + 520, 190, -.22); let worst = 0; for (let i = 0; i < 24; i++) { game.step(); const a = performance.now(); game.draw(); worst = Math.max(worst, performance.now() - a) } return worst | 0 }
})
let r = await g(() => { game.travel(0, 2); at(0, 3000, 200); game.draw(); return game.settled() }); ok('nobody lives there before a ship has landed', r === false, r)
for (const [name, id, i] of [['ice', 0, 2], ['red', 0, 1], ['star', ...OPEN]]) {
  r = await g(([id, i, place]) => { game.saved.towns = { ...game.saved.towns, [place]: { name: '', scan: 7, odd: true, beacon: [300, -400], col: 8, hurt: 0, town: 0 } }; game.travel(id, i); at(0, 3000, 200); game.draw(); const l = list(), quarter = [0, 0, 0, 0]; for (const [x, z] of l) quarter[(x > 0) + 2 * (z > 0)]++; return [game.settled(), l.length, Math.min(...quarter), JSON.stringify(l) === JSON.stringify(list()), l.every(t => Math.hypot(t[0] - 300, t[1] + 400) > 400 + t[2])] }, [id, i, placeOf(id, i)]); ok(name + ': towns in every direction, none on top of the first one', r[0] && r[1] > 60 && r[2] > 8 && r[3] && r[4], r)
  const ms = await g(() => look()); await p.screenshot({ path: `/root/shots/settled-${name}.png` }); await g(() => { const f = game.f.pos; at(f.x, f.z, 1500, -.6); for (let i = 0; i < 9; i++) { game.step(); game.draw() } }); await p.screenshot({ path: `/root/shots/settled-${name}-high.png` }); console.log('     longest picture', ms, 'ms')
  r = await g(() => { const t = list().sort((a, b) => b[2] - a[2])[0]; let n = 0; const o = game.f.pos.clone(); for (let u = -t[2]; u < t[2]; u += 5) for (let v = -t[2]; v < t[2]; v += 25) { o.set(t[0] + u, 0, t[1] + v); o.y = 400000 + game.lunar(o.x, o.z) + 4; n += game.struckTown(o) } o.y += 900; return [n, game.struckTown(o)] }); ok(name + ': its houses are solid, the air above is not', r[0] > 20 && !r[1], r)
}
r = await g(() => { game.travel(0, 3); at(0, 3000, 200); game.draw(); return game.settled() }); ok('and nobody on the next world', r === false, r)
await b.close(); console.log('failures', bad); process.exit(bad ? 1 : 0)
