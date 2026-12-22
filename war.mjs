// Combat checks: ammo, swapping, lock-on, enemies, hull damage, camera moves. Also saves staged pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
p.on('pageerror', e => ok('no page error', false, e.message)); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.evaluate(() => game.play())
const shot = async n => writeFileSync(`${process.env.HOME}/shots/${n}.png`, Buffer.from((await p.evaluate(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) g.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL() })).split(',')[1], 'base64'))
const key = k => p.keyboard.press(k)
await p.evaluate(() => {
  game.auto = false
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.at = (x, y, z, h = 0) => { const v = game.f.pos.clone(); game.f.reset(v.set(x, y, z), h); game.cockpit = false; run(150); game.f.reset(v.set(x, y, z), h); game.f.throttle = .6; run(40) }
  window.cut = () => [...game.edits.values()].reduce((a, e) => a + e.blocks.size, 0)
  window.share = () => { let lo = 9, hi = -9; const v = game.f.pos.clone(); game.jet.updateMatrixWorld(true); for (const o of game.jet.children) { if (!o.isMesh || !o.visible) continue; const a = o.geometry.attributes.position; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(o.matrixWorld).project(game.camera); lo = Math.min(lo, v.x); hi = Math.max(hi, v.x) } } return (hi - lo) * 50 }
  // an enemy placed dead ahead, held level
  window.foe = d => { const e = game.spawn(game.f, 900), n = game.f.vel.clone().normalize(); e.p.copy(game.f.pos).addScaledVector(n, d); e.d.copy(n); e.away = 9; e.out.copy(n); return e }
})
const g = f => p.evaluate(f)

ok('enemies are off to begin with', await g(() => { at(0, 500, 900); run(2400); return game.fx.foes.length === 0 && !game.war.on }))

// Lock a building with nobody around, then hit it
const lock = await g(() => { at(100, 210, -1500); let n = 0; while (game.seeker.lock < 1 && n++ < 400) run(1); return [n, game.seeker.lock, !!game.seeker.target] })
ok('locks a building', lock[1] === 1, lock); await shot('w-lock')
const hit = await g(() => { const t = game.seeker.target, was = t.b.alive, c = cut(); return new Promise(r => { window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })); run(260); r([was, t.b.alive, cut() - c, game.fx.loaded.filter(Boolean).length]) }) })
ok('homing missile breaks that building', hit[1] < hit[0], hit)

// Swapping
await g(() => { at(0, 420, 1000); game.fx.rearm() })
await key('KeyX'); await g(() => run(3)); await shot('w-swap1')
const dry = await g(() => { const n = game.fx.missileCount(); const r = game.fx.fireMissile(game.f, game.aim); return [r, game.fx.missileCount() === n] }); ok('no shot while the reel is turning', !dry[0] && dry[1])
await g(() => run(9)); await shot('w-swap2')
await g(() => run(40)); ok('reel settles on STRIKE', await g(() => game.fx.sel === 1 && !game.fx.swapping && Math.abs(game.fx.reel.pos - game.fx.reel.to) < .02)); await shot('w-strike')
await key('KeyZ'); await key('KeyZ'); ok('Z goes backwards', await g(() => game.fx.sel) === 2)
for (const [k, n] of [['Digit1', 0], ['Digit3', 2], ['Digit2', 1], ['Digit3', 2]]) { await key(k); ok(k, await g(() => game.fx.sel) === n && await g(() => ((game.fx.reel.to % 3) + 3) % 3) === n) }
await g(() => game.setRide(1)) // the delta carries the swarm
await key('Digit3')
const swarm = await g(() => { at(100, 180, -1700); run(12, 'KeyW'); run(20); const c = cut(); game.fx.fireMissile(game.f, game.aim); run(28); return c }); await shot('w-swarm')
const broke = await p.evaluate(c => { run(200); return cut() - c }, swarm); ok('swarm breaks what it is aimed at', broke > 0, broke)
ok('racks are separate', await g(() => { game.fx.rearm(); game.fx.fireMissile(game.f, game.aim); const a = game.fx.missileCount(); game.fx.swapTo(0); return a === 5 && game.fx.missileCount() === 6 }))
await g(() => game.setRide(0))

// Enemies
const kill = await g(() => { at(0, 600, 1000); game.fx.rearm(); run(40); const e = foe(420); let n = 0; while (game.seeker.lock < 1 && n++ < 200) run(1); return [n, game.seeker.target === e] })
ok('locks an enemy', kill[1], kill); await shot('w-foe')
await g(() => { game.fx.fireMissile(game.f, game.aim, game.seeker.target); run(30) }); await shot('w-chase')
const dead = await g(() => { let n = 0; while (game.fx.foes.length && n++ < 500) run(1); run(12); return [n, game.fx.foes.length] }); ok('homing missile downs it', dead[1] === 0, dead); await shot('w-kill')
ok('wreck is cleared', await g(() => { run(700); return game.spawn(game.f, 900) && game.spawn(game.f, 900) && !!game.spawn(game.f, 900) })); await g(() => { game.setWar(false) })
ok('guns down an enemy', await g(() => { at(0, 600, 1000); const e = foe(150); for (let i = 0; i < 300 && e.hp > 0; i++) { e.p.copy(game.aim).sub(game.f.pos).normalize().multiplyScalar(150).add(game.f.pos); run(1, 'Space') } const r = e.hp <= 0; game.setWar(false); return r }))

// A long fight with the switch on
const fight = await g(() => { at(0, 420, 1000); game.setWar(true); let first = 0, low = 100, waves = 0, was = 0, max = 0, deaths = 0, d0 = false, bad = 0
  for (let i = 0; i < 60 * 240; i++) { const f = game.f; f.pos.y < 300 ? game.keys.add('KeyS') : game.keys.delete('KeyS'); run(1); const n = game.fx.foes.length; if (n && !first) first = i / 60; if (n && !was) waves++; was = n; max = Math.max(max, n); low = Math.min(low, game.fx.player.hp); if (game.dead && !d0) deaths++; d0 = !!game.dead; if (!game.dead && f.landed) at(0, 420, 1000); /* back in the air: nobody attacks a parked jet */ for (const e of game.fx.foes) if (![e.p.x, e.p.y, e.p.z, e.v.x].every(Number.isFinite)) bad++; if (n && i % 1500 === 1499) game.fx.foes.forEach(e => { e.hp = 0 }) }
  game.keys.clear(); return { first: +first.toFixed(1), waves, max, low: low | 0, deaths, bad } })
ok('they turn up, shoot and stay sane', fight.first > 3 && fight.waves > 1 && fight.low < 100 && !fight.bad, JSON.stringify(fight))
ok('switching off clears them', await g(() => { game.setWar(false); return game.fx.foes.length === 0 }))
await g(() => { at(0, 600, 1000); game.fx.player.hp = 30; game.fx.player.calm = 0; game.fx.player.flash = 1; const e = game.spawn(game.f, 500); e.p.copy(game.f.pos); e.p.x += 500; e.d.set(-1, 0, 0); run(2); game.fx.player.flash = .9 }); await shot('w-hurt')
ok('hull at zero is a crash, then a fresh start', await g(() => { game.setWar(false); game.crash(); run(1); const d = !!game.dead; run(220); return d && !game.dead && game.fx.player.hp === 100 }))

// Camera
const cam = await g(() => { const out = {}, w = (n, k) => { let m = 0; for (let i = 0; i < k; i++) { run(1); m = Math.max(m, share()) } out[n] = +m.toFixed(1) }
  at(0, 600, 1000); w('level', 5); game.f.startBarrel(1); w('barrel roll', 90); game.keys.add('KeyD'); run(22); game.keys.delete('KeyD'); game.keys.add('KeyS'); w('hard turn', 90); game.keys.delete('KeyS'); run(90); game.f.throttle = 1; w('afterburner', 60); return out })
ok('jet stays near 10% wide outside the view swap', Object.values(cam).every(v => v < 12), JSON.stringify(cam))
const big = await g(() => { at(0, 300, 1000); game.orbit.zoom = -1; run(120); return share() }); ok('full zoom in is about 21% wide', big > 19.5 && big < 22.5, big); await shot('w-zoom')
const small = await g(() => { game.orbit.zoom = 1; run(120); return share() }); ok('full zoom out is about 5% wide', small > 4 && small < 6, small); await shot('w-far'); await g(() => { game.orbit.zoom = 0; run(60) }); await shot('w-mid')
await g(() => { at(0, 300, 1000); game.f.startBarrel(1); run(18) }); await shot('w-roll1'); await g(() => run(20)); await shot('w-roll2')
await g(() => at(0, 300, 1000)); await key('KeyC')
for (let i = 1; i <= 3; i++) { await g(() => run(8)); await shot('w-view' + i) }
ok('view swap lands in the seat', await g(() => { run(30); return game.view === 1 && !game.jet.visible })); await shot('w-seat')
ok('and comes back', await g(() => { game.cockpit = false; run(40); return game.view === 0 && game.jet.visible }))
await key('KeyP'); ok('P opens the menu', await g(() => menu.open)); await p.screenshot({ path: process.env.HOME + '/shots/w-menu.png' })
ok('switch turns enemies on and is remembered', await g(() => { document.getElementById('m-war').click(); const s = JSON.parse(localStorage['pixel-jet']); return game.war.on && s.war }))
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
