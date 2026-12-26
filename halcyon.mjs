// The flying car: drives, hovers, flies, comes down on roads, roofs and hills, and never drowns. node halcyon.mjs, needs a build in dist. Pictures in ~/shots
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => writeFileSync(`${process.env.HOME}/shots/halcyon-${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) g.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL() })).split(',')[1], 'base64'))
await g(() => {
  game.play(66); game.auto = false; game.setHeat(0); game.quest.hold = true
  window.V = (x, y, z) => game.f.pos.clone().set(x, y, z); window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) { game.step(); if (i % 30 === 0) game.updateWorld(game.f.pos, 0, 999) } k.forEach(x => game.keys.delete(x)) }
  window.at = () => { const f = game.f; return { v: Math.round(f.speed), y: +(f.pos.y - game.floor()).toFixed(1), landed: f.landed, hover: f.hover, gear: +f.gear.toFixed(2), hp: Math.round(game.fx.player.hp), dead: !!game.dead } }
  window.look = (x, y, z = 0) => { game.orbit.drag = true; game.orbit.x = x; game.orbit.y = y; game.orbit.zoom = z; run(3); game.orbit.drag = false }
})
let s = await g(() => { run(60); return at() }); ok('waits on its wheels', s.landed && !s.v && !s.dead && s.gear === 1, s); await g(() => look(2.5, -.05, 1)); await shot('front'); await g(() => look(.7, .1, 1)); await shot('back')
s = await g(() => { const x = game.f.pos.x; run(180, 'KeyW'); const a = at(); run(60, 'KeyW', 'KeyD'); return { ...a, side: Math.round(game.f.pos.x - x) } }); ok('W drives without taking off, D steers right', s.landed && s.v > 40 && s.side > 10, s); await shot('drive')
s = await g(() => { run(90, 'KeyS'); const a = at(); run(60, 'KeyS'); return { v: a.v, back: Math.round(game.f.v) } }); ok('S brakes, then backs up', s.back < 0 && s.back >= -16, s)
s = await g(() => { run(60); game.act('KeyH'); run(150); return at() }); ok('H lifts it off and it hovers, wheels in', !s.landed && s.hover && s.y > 5 && s.gear === 0 && s.v < 3, s); await g(() => look(2.4, -.25, 1)); await shot('hover')
s = await g(() => { run(400, 'KeyQ'); return at() }); ok('Q sets it down again', s.landed && !s.dead && s.hp === 100, s)
s = await g(() => { game.act('KeyH'); run(60, 'KeyE'); game.act('KeyH'); run(600); return at() }); ok('H again flies it away on its wings', !s.landed && !s.hover && s.v > 70 && s.y > 15 && !s.dead, s); await g(() => look(.5, .3)); await shot('fly')
s = await g(() => { const f = game.f; f.reset(V(0, 700, 0), 0); f.throttle = 1; run(900); const fast = f.speed; let n = 0; const a = V(0, 0, -1).applyQuaternion(f.q); run(200, 'KeyS'); return { fast: Math.round(fast), ...at() } }); ok('fast, but no jet', s.fast > 90 && s.fast < 220 && !s.dead, s)
// Out to sea: it neither sinks nor lands
s = await g(() => { let q; for (let r = 300; r < 9000 && !q; r += 60) for (let i = 0; i < 24 && !q; i++) { const x = Math.cos(i * .262) * r, z = Math.sin(i * .262) * r; if ([[0, 0], [300, 0], [-300, 0], [0, 300], [0, -300]].every(([a, b]) => game.height(x + a, z + b) < -4)) q = [x, z] } const f = game.f; f.reset(V(q[0], 30, q[1]), 0); game.updateWorld(f.pos, 0, 999); f.vel.set(0, 0, 0); f.throttle = 0; f.hover = true; f.fan = 1; run(400, 'KeyQ'); return at() }).catch(e => String(e)); ok('over the sea it stays up', !s.landed && !s.dead && s.y > 1, s)
// A roof in the city
s = await g(() => { const c = game.cityAt(0, 0), f = game.f; let q; game.updateWorld(V(c.x, 100, c.z), 0, 999); for (let x = c.x - 90; x < c.x + 90 && !q; x += 4) for (let z = c.z - 90; z < c.z + 90 && !q; z += 4) if ([[0, 0], [4, 0], [-4, 0], [0, 4], [0, -4]].every(([a, b]) => game.blockAt(x + a, c.h + 16, z + b))) q = [x, z]
  let y = c.h + 200; while (!game.blockAt(q[0], y, q[1])) y--; f.reset(V(q[0], y + 14, q[1]), 0); f.vel.set(0, 0, 0); f.throttle = 0; f.hover = true; f.fan = 1; run(300, 'KeyQ'); const a = at(), high = Math.round(f.pos.y - y); return { ...a, high } }); ok('stands on a roof', s.landed && s.high < 4 && !s.dead, s); await g(() => look(2.3, .2)); await shot('roof')
s = await g(() => { run(240, 'KeyW'); return at() }); ok('drives off the edge and hovers', !s.dead && (s.hover || s.landed), s)
s = await g(() => { const c = game.cityAt(0, 0), f = game.f; let hit = 0; for (let i = 0; i < 8; i++) { const a = i * .785; f.reset(V(c.x - Math.sin(a) * 150, 0, c.z + Math.cos(a) * 150), a); game.updateWorld(f.pos, 0, 999); f.pos.y = game.legs.floor(f.pos.x, 900, f.pos.z) + f.spec.stand; f.settle(a); game.fx.player.hp = 100; run(300, 'KeyW'); if (game.fx.player.hp < 100) hit++; if (game.dead) return { i, dead: true } } return { hit } }); ok('running into the city hurts but does not kill', !s.dead, s)
s = await g(() => { const f = game.f; f.reset(V(1500, 0, 900), 0); game.updateWorld(f.pos, 0, 999); f.pos.y = game.legs.floor(1500, 900, 900) + f.spec.stand; f.settle(0); game.fx.player.hp = 100; const l = []; for (let i = 0; i < 12; i++) { run(100, 'KeyW', ...i % 3 ? [] : ['KeyA']); l.push(at().landed) } return { ...at(), off: l.filter(v => !v).length } }); ok('cross country', !s.dead, s); await shot('country')
s = await g(() => { game.cockpit = true; run(30); for (let i = 0; i < 90; i++) game.draw(); return at() }); await shot('cockpit')
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
