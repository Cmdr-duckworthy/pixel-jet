// Checks for the moon and the two railguns: there and back at Mach 100, the flight there without one, low gravity, landing anywhere, craters from bombs. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const phone = process.argv.includes('phone'), c = await b.newContext(phone ? { viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true, deviceScaleFactor: 3 } : { viewport: { width: 960, height: 540 } })
const p = await c.newPage(), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text().slice(0, 900)))
if (!phone) await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); if (phone) await p.waitForTimeout(800)
const shot = async n => phone ? (await g(() => game.draw()), await p.screenshot({ path: `${process.env.HOME}/shots/m-p-${n}.png` })) : writeFileSync(`${process.env.HOME}/shots/m-${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) x.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL().split(',')[1] })), 'base64'))
await g(() => {
  game.play(14); game.auto = false; game.setHeat(0); game.weather.hold = 0; game.quest.hold = true
  window.V = (x, y, z) => game.f.pos.clone().set(x, y, z)
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.up = () => game.f.pos.y - 400000 - game.lunar(game.f.pos.x, game.f.pos.z)
  window.at = () => { const f = game.f; return { mach: +(f.speed / 222).toFixed(2), dead: !!game.dead, landed: f.landed, x: Math.round(f.pos.x), y: Math.round(f.pos.y), z: Math.round(f.pos.z), up: +up().toFixed(1), on: game.gun.on } }
  window.put = (x, h, z, v, dive = 0) => { const f = game.f; f.reset(V(x, 400000 + game.lunar(x, z) + h, z), 0); f.q.setFromAxisAngle(V(1, 0, 0), dive); f.vel.set(0, 0, -v).applyQuaternion(f.q); f.speed = v; f.throttle = v > 200 ? Math.sqrt(v / 6700) : 0; f.space = true }
  window.dock = () => { run(5); const { place, station } = game.halo, f = game.f; f.reset(place(0, f.spec.stand, 300), station.a); f.settle(station.a); run(5) }
  window.steer = to => { const f = game.f, m = V(0, 0, 0).subVectors(to, f.pos).normalize(); f.q.slerp(f.q.clone().setFromUnitVectors(V(0, 0, -1), m), .06) }
})
await g(() => dock())
let s = await g(() => ({ can: game.canRail(game.f), ...at() })); ok('the railgun is ready on the station', s.can && !s.dead, s); await shot('rail')
if (phone) { s = await g(() => { game.draw(); const h = document.getElementById('b-hover'); return { hidden: h.hidden, text: h.textContent, h: h.getBoundingClientRect().height } }); ok('with a button for it on a phone', !s.hidden && s.text === 'Railgun' && s.h > 30, s); await p.tap('#b-hover') } else await g(() => game.act('KeyH'))
s = await g(() => { run(150); return at() }); ok('it loads', s.on && s.mach === 0, s); await shot('loading')
await g(() => run(62)); await shot('launch'); await g(() => run(60)); await shot('away')
s = await g(() => { let top = 0, n = 0, turned = 0, was = game.camera.quaternion.clone(); while (game.gun.on && !game.dead && n++ < 6000) { run(1); top = Math.max(top, game.f.speed / 222); if (n === 420) window.mid = at() } return { sec: n / 60, top, mid: window.mid, ...at() } })
ok('Mach 100 to the moon in under half a minute', s.top > 99 && s.top < 101 && s.sec < 30 && !s.dead && s.y > 400000 && s.up < 3000, s); await shot('arrive')
s = await g(phone => { const f = game.f; let n = 0; const clamp = x => Math.max(-1, Math.min(1, x)); while (!f.landed && !game.dead && n++ < 4000) { const to = V(0, 400000 + (f.pos.z > 1100 ? 25 : -2), Math.min(560, f.pos.z - 260)); if (phone) { const m = V(0, 0, 0).subVectors(to, f.pos).normalize(), h = Math.atan2(m.x, -m.z) - Math.atan2(f.vel.x, -f.vel.z), k = Math.asin(m.y) - Math.asin(clamp(f.vel.y / Math.max(f.speed, 1))); game.pad.x = clamp(Math.atan2(Math.sin(h), Math.cos(h)) * 3); game.pad.y = -clamp(k * 3) } else { steer(to); f.throttle = Math.sqrt(Math.max(105, Math.min(600, up() * .5)) / 1000) } run(1); if (n === 200) window.near = true } game.pad.x = game.pad.y = 0; const touch = at(); for (let i = 0; i < 900; i++) { if (!phone) f.throttle = 0; run(1) } return { n, touch, ...at() } }, phone)
ok('lands on the strip there', !s.touch.dead && s.landed && !s.dead && s.mach === 0 && Math.abs(s.x) < 45, s); await shot('landed')
s = await g(() => { game.fx.player.hp = 40; run(600); return { hp: game.fx.player.hp, can: game.canRail(game.f) } }); ok('repaired there, and the railgun home is ready', s.hp > 99 && s.can, s)
await g(() => { game.act('KeyH'); run(170) }); await shot('ramp'); await g(() => run(50)); await shot('ramp2')
s = await g(() => { let top = 0, n = 0; while (game.gun.on && !game.dead && n++ < 6000) { run(1); top = Math.max(top, game.f.speed / 222) } const l = game.halo.local(game.f.pos, V(0, 0, 0)); return { sec: n / 60, top, lx: l.x, ly: l.y, lz: l.z, ...at() } })
ok('and back to the station, lined up with its strip', s.top > 99 && s.sec < 32 && !s.dead && Math.abs(s.lx) < 200 && s.lz > 1200 && s.lz < 2300, s); await shot('back')
if (!phone) {
  s = await g(() => { const f = game.f; f.reset(V(3000, 130000, 500), 0); f.q.setFromAxisAngle(V(1, 0, 0), 1.45); let n = 0; while (f.pos.y < 350000 && n++ < 6000) { f.throttle = 1; run(1) } const q = game.camera.quaternion.clone(); run(1); const spin = q.angleTo(game.camera.quaternion); let m = 0; while (up() > 3000 && m++ < 6000) { f.throttle = Math.sqrt(Math.min(1, Math.max(up() * .5, 300) / 6700)); run(1) } return { n: n / 60, m: m / 60, spin, ...at() } })
  ok('it can be flown without one, about a minute', !s.dead && s.n + s.m > 40 && s.n + s.m < 110, s)
  s = await g(() => { const r = []; for (const [x, z] of [[5200, 3100], [-7400, 900], [2100, -8800]]) { put(x, 60, z, 0); const f = game.f; let n = 0, fall = 0; while (!f.landed && !game.dead && n++ < 3000) { f.throttle = 0; run(1); fall = Math.max(fall, -f.vel.y) } run(60); r.push({ n: n / 60, fall, ...at() }) } return r }); ok('settles slowly on open ground', s.every(r => r.landed && !r.dead && r.n > 3 && r.fall < 25), s); await shot('open')
  s = await g(() => { const f = game.f; let n = 0; while (n++ < 900 && (f.landed || up() < 60)) { f.throttle = .6; run(1, 'KeyS') } return { n, ...at() } }); ok('and takes off again', !s.dead && !s.landed, s)
  s = await g(() => { game.cockpit = true; put(5200, 300, 3100, 600, -1.2); let n = 0; while (!game.dead && n++ < 200) run(1); game.cockpit = false; const hit = at(); run(200); return { hit, ...at() } }); ok('the ground is hard, and it starts again at the base', s.hit.dead && !s.dead && s.landed && Math.abs(s.x) < 40, s)
  s = await g(() => { const was = game.lunar(4000, 4000), o = V(4000, 400000 + was + 5, 4000); game.fx.explode(o, 76); const now = game.lunar(4000, 4000); run(30); return { was, now, dent: game.dents.filter(d => d.w).length } }); ok('bombs leave craters', s.now < s.was - 5, s)
  s = await g(() => { game.dents.forEach(d => d.w = 0); return 1 })
}
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
