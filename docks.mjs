// Checks the docks: joined to a road, over deep water, clear of everything else. Then the battleship in the game. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
import { roadsNear, pathOf, dockOf, berth, PORT, BRIDGE, GROUND, QUAY, GRADE, HALF } from './src/roads.js'
import { height, CARRIER } from './src/height.js'
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
{
  const L = new Set(); for (let a = -24; a < 24; a++) for (let b = -24; b < 24; b++) for (const l of roadsNear(a, b)) L.add(l)
  for (const l of L) pathOf(l); const t0 = performance.now(), D = [...L].map(dockOf).filter(Boolean), ms = (performance.now() - t0) / L.size
  ok('there are plenty of docks', D.length > 12, [D.length, L.size, ms])
  let off = 0, steep = 0, low = 1e9, cross = 1e9; const all = [PORT, ...D]
  for (const l of L) if (l.dock) { const q = l.dock.path, p = l.path; let m = 1e9; for (let i = 0; i < p.n; i++) m = Math.min(m, Math.hypot(p.x[i] - q.x[0], p.z[i] - q.z[0])); off = Math.max(off, m)
    for (const o of L) if (o !== l && Math.hypot(o.path.x[0] - q.x[0], o.path.z[0] - q.z[0]) < 5000) for (let i = 0; i < o.path.n; i++) for (let k = 0; k < q.n; k += 3) cross = Math.min(cross, Math.hypot(o.path.x[i] - q.x[k], o.path.z[i] - q.z[k])) }
  for (const o of all) { const q = o.path; for (let i = 1; i < q.n; i++) steep = Math.max(steep, Math.abs(q.y[i] - q.y[i - 1]) / 11.5); const b = berth(o); for (const w of [-90, 0, 90]) low = Math.min(low, -height(b.x + Math.sin(b.a) * w, b.z - Math.cos(b.a) * w)) }
  ok('each starts at its highway', off < HALF + 8, off); ok('never crosses another road', cross > 40, cross); ok('gentle slope', steep < GRADE * 1.2, steep)
  ok('ends on the quay, over water', all.every(o => Math.abs(o.path.y[o.path.n - 1] - QUAY) < .1 && o.path.kind[o.path.n - 1] === BRIDGE && o.path.kind[2] === GROUND)); ok('deep water at the berth', low > 5, low)
  console.log(D.map(o => [o.pier.x | 0, o.pier.z | 0].join()).join(' '))
}

const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => writeFileSync(`${process.env.HOME}/shots/${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) g.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL() })).split(',')[1], 'base64'))
await g(() => { game.play(11); game.auto = false; window.run = n => { for (let i = 0; i < n; i++) game.step() }; window.S = game.f; window.V = (x, y, z) => game.f.pos.clone().set(x, y, z); run(3) })
const start = await g(() => [game.f.spec.ship, S.pos.x | 0, S.pos.z | 0, game.docks.near?.pier, game.docks.free, game.dead]); ok('starts at a dock', start[0] && start[3] && Math.hypot(start[1] - start[3].x, start[2] - start[3].z) < 80 && !start[4] && !start[5], start)
await shot('d-start'); await g(() => { game.camera.position.copy(S.pos).add(V(-260, 170, 330)); game.camera.lookAt(S.pos) }); await shot('d-dock')
const key = (c, n) => g(([c, n]) => { game.keys.add(c); run(n); game.keys.delete(c) }, [c, n])
await key('KeyW', 1500); const way = await g(() => [S.speed, S.pos.x, S.pos.z, game.docks.free, game.dead]); ok('puts to sea', way[0] > 40 && Math.hypot(way[1] - start[1], way[2] - start[2]) > 700 && !way[4], way); await shot('d-sea')
const turn = await g(() => { const a = S.yaw; game.keys.add('KeyW'); game.keys.add('KeyA'); run(900); game.keys.clear(); return [(a - S.yaw + 6.2832) % 6.2832, S.speed] }); ok('turns slowly', turn[0] > 2 && turn[0] < 4.5, turn)
// Guns
const aimed = await g(() => { S.aimYaw = S.yaw + 1.5; S.aimPitch = .1; run(240); return [S.muzzles().length, game.aim.distanceTo(S.pos)] }); ok('a broadside uses all three turrets', aimed[0] === 3 && aimed[1] > 200, aimed); await shot('d-aim')
ok('two bear ahead', await g(() => { S.aimYaw = S.yaw; run(300); return S.muzzles().length }) === 2)
await g(() => { S.aimYaw = S.yaw + 1.5; run(200); game.act('KeyF'); run(25) }); await shot('d-fire')
for (const n of [1, 2]) { const s = await g(n => { game.fx.swapTo(n); run(400); const a = game.fx.ammo?.[n]; game.act('KeyF'); run(30); return [game.fx.sel, S.speed, game.dead] }, n); await shot('d-fire' + n); ok('weapon ' + n, s[0] === n && !s[2], s) }
await g(() => { game.keys.add('Space'); run(40) }); await shot('d-guns'); await g(() => { game.keys.clear(); run(200); game.act('KeyC'); run(40) }); await shot('d-sight'); await g(() => { game.act('KeyC'); run(20) })
// A warship: it shoots back, and can be sunk
const duel = await g(() => { const w = game.fleet[0]; game.setHeat(0); const side = () => { const a = V(w.x + Math.cos(w.a) * 420, 0, w.z + Math.sin(w.a) * 420); S.reset(a, w.a); game.updateWorld(a, 0, 999) }; side(); run(60); window.W = w
  let low = 100, n = 0; for (; w.on && n < 9000; n++) { run(1); if (game.dead) { break } low = Math.min(low, game.fx.player.hp); if (n % 60 === 0 && Math.hypot(w.x - S.pos.x, w.z - S.pos.z) > 900) side(); const u = [0, -45, 45, -90, 90][(n / 400 | 0) % 5], dx = w.x - u * Math.sin(w.a) - S.mount.pos.x, dz = w.z + u * Math.cos(w.a) - S.mount.pos.z; S.aimYaw = Math.atan2(dx, -dz); S.aimPitch = Math.atan2(12 - S.mount.pos.y, Math.hypot(dx, dz)) - S.tilt; if (n === 200) game.draw(); if (n > 60 && n % 20 === 0) game.act('KeyF') } return { sunk: !w.on, dmg: w.dmg, low, n, stars: game.heat.stars, dead: game.dead } }); ok('sinks a warship that shoots back', duel.sunk && duel.low < 100, duel)
await shot('d-duel')
// Shore, hull and dock
const shore = await g(() => { game.setHeat(0); game.act('KeyR'); run(5); const d = game.docks.near.pier; S.reset(V(d.x + d.dx * 300, 0, d.z + d.dz * 300), Math.atan2(-d.dx, d.dz)); game.keys.add('KeyW'); run(2400); game.keys.clear(); const a = [S.stuck, S.speed, game.dead, S.pos.x - d.x]; game.keys.add('KeyS'); run(600); game.keys.clear(); return [...a, S.speed] }); ok('stops at the shore and can back out', shore[1] < 1 && !shore[2] && shore[4] > 5, shore)
const mend = await g(() => { game.act('KeyR'); run(5); game.fx.player.hp = 40; run(900); return game.fx.player.hp }); ok('is repaired at a dock', mend > 60, mend)
const down = await g(() => { game.fx.hurt(500); run(150); return [game.dead, S.pos.y, game.jet.visible] }); ok('goes down when sunk', down[0] && down[1] < -2 && down[2], down); await shot('d-sunk')
ok('comes back at the dock', await g(() => { run(700); return !game.dead && game.docks.near && game.fx.player.hp === 100 && game.jet.visible }))
// On foot, so to speak
const swap = await g(() => { const out = []; run(20); game.act('KeyH'); run(5); out.push([game.f.tank && !game.f.spec.ship, game.f.pos.y, game.docks.free, game.dead]); game.act('KeyH'); run(5); out.push([game.f.spec.ship, game.docks.free, game.dead]); game.act('KeyH'); run(60); return out }); ok('ashore and back on board', swap[0][0] && Math.abs(swap[0][1] - 8) < 4 && swap[0][2] && !swap[0][3] && swap[1][0] && !swap[1][1], swap); await shot('d-ashore')
const drive = await g(() => { const d = game.docks.near.pier; game.f.yaw = Math.atan2(-d.dx, d.dz); game.keys.add('KeyW'); run(500); game.keys.clear(); return [(game.f.pos.x - d.x) * d.dx + (game.f.pos.z - d.z) * d.dz, game.f.pos.y, game.dead, game.f.stuck] }); ok('a tank drives off the quay along the road', drive[0] < -120 && !drive[2], drive); await shot('d-road')
const none = await g(() => { game.setRide(0); game.airborne(); run(5); return [game.canBoard(), game.f.tank] }); ok('no boarding from the air', !none[0] && !none[1])
await g(() => { game.showTitle(); document.querySelector('[name=pick][value="11"]').click(); game.draw() }); await p.waitForTimeout(300); await p.screenshot({ path: `${process.env.HOME}/shots/d-title.png` })
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
