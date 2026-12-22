// Checks for the second jet, both tanks and enemy tanks. Saves staged pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, typeof x === 'string' ? x : JSON.stringify(x)); if (!v) fail++ }
async function open() {
  const p = await b.newPage({ viewport: { width: 960, height: 540 } })
  p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
  await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.evaluate(() => game.play())
  await p.evaluate(() => {
    game.auto = false
    window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
    window.cut = () => [...game.edits.values()].reduce((a, e) => a + e.blocks.size, 0)
    window.put = (x, z, h) => { game.f.reset(game.f.pos.clone().set(x, 40, z), h); run(3) }
    window.share = () => { let a = 9, b = -9; const v = game.f.pos.clone(); game.jet.updateMatrixWorld(true); game.jet.traverse(o => { if (!o.isMesh || o.isInstancedMesh) return; const g = o.geometry.attributes.position; for (let i = 0; i < g.count; i++) { v.fromBufferAttribute(g, i).applyMatrix4(o.matrixWorld).project(game.camera); a = Math.min(a, v.x); b = Math.max(b, v.x) } }); return +((b - a) * 50).toFixed(1) }
  })
  return { g: (f, a) => p.evaluate(f, a), p, shot: async n => writeFileSync(`${process.env.HOME}/shots/${n}.png`, Buffer.from((await p.evaluate(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) g.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL() })).split(',')[1], 'base64')) }
}
async function drive() {
  const { g, p, shot } = await open()
  const jets = await g(() => [0, 1].map(i => { game.setRide(i); game.f.pos.y = 600; run(60); const s = share(); run(1200, 'ArrowUp'); return { share: s, top: game.f.speed | 0 } }))
  ok('delta is faster than the twin jet', jets[1].top > jets[0].top + 12, jets); ok('delta is framed the same', Math.abs(jets[1].share - jets[0].share) < 2.5)
  await g(() => { game.setRide(1); game.f.pos.set(0, 260, 1000); run(60) }); await shot('t-delta'); await g(() => { game.orbit.drag = true; game.orbit.x = 2.5; game.orbit.y = -.1; game.orbit.zoom = -1; run(120) }); await shot('t-delta2'); await g(() => { game.orbit.drag = false; game.orbit.x = game.orbit.y = game.orbit.zoom = 0 })
  for (const i of [2, 3]) {
    const n = i === 2 ? 'heavy' : 'light'
    await g(i => { game.setRide(i); run(30) }, i); await shot('t-' + n)
    const r = await g(() => { const f = game.f, z = f.pos.z; put(67, -1900, 0); const z0 = f.pos.z; run(240, 'KeyW'); const top = f.speed, d = z0 - f.pos.z; run(120); const stop = f.speed; const sh = share(); run(120, 'KeyS'); const back = f.v; run(60); const y0 = f.yaw; run(60, 'KeyD'); return { d: d | 0, top: top | 0, stop: +stop.toFixed(1), back: back | 0, turn: +(f.yaw - y0).toFixed(2), share: sh } })
    ok(n + ' drives, stops, reverses and turns right', r.d > 80 && r.top > 25 && r.stop < 1 && r.back < -8 && r.turn > .3, r); ok(n + ' framed near 10%', r.share > 6 && r.share < 13, String(r.share))
    const a = await g(() => { put(67, -1900, 0); run(60, 'ArrowRight'); const early = game.f.tYaw, want = game.f.aimYaw; run(120); run(30, 'ArrowUp'); run(30); return { early: +early.toFixed(2), want: +want.toFixed(2), late: +game.f.tYaw.toFixed(2), pitch: +game.f.gPitch.toFixed(2) } })
    ok(n + ' turret catches up with the aim', a.early > .3 && Math.abs(a.late - a.want) < .02 && a.pitch > .2, a); await shot('t-' + n + '-aim')
    const w = await g(i => { put(67, -2200, 0); game.fx.rearm(); game.fx.swapTo(1); run(40); game.f.aimYaw = i === 2 ? .35 : -.35; game.f.aimPitch = .02; run(90); const c = cut(), d = game.aim.distanceTo(game.f.pos) | 0; window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })); run(3); return [c, d] }, i); await shot('t-' + n + '-fire')
    const h = await g(c => { run(120); return cut() - c }, w[0]); ok(n + ' shell breaks the building it points at', h > 0, { range: w[1], blocks: h }); await shot('t-' + n + '-hit')
    const c = await g(i => { const f = game.f; put(67, i === 2 ? -2300 : -2540, Math.PI / 2); const c0 = cut(), x0 = f.pos.x; let hit = false; for (let k = 0; k < 400; k++) { run(1, 'KeyW'); hit ||= f.stuck } const r = { hit, moved: f.pos.x - x0 | 0, broke: cut() - c0 }; run(100, 'KeyS'); r.freed = f.v < -5 || f.pos.x < x0 + r.moved - 5; return r }, i)
    ok(n + (i === 2 ? ' drives through buildings' : ' is stopped by buildings'), i === 2 ? c.broke > 0 && c.moved > 40 : c.hit && !c.broke, c); ok(n + ' never gets trapped', c.freed); await shot('t-' + n + '-ram')
    const sea = await g(() => { put(420, -1700, Math.PI / 2); const x0 = game.f.pos.x; run(2400, 'KeyW'); return [game.f.pos.x - x0 | 0, +game.f.pos.y.toFixed(1), game.f.stuck] }); ok(n + ' stays out of the sea', sea[1] > .8 && sea[2], sea)
    const hill = await g(() => { put(-700, -1700, -Math.PI / 2); let bad = 0, hi = 0; for (let k = 0; k < 40; k++) { run(30, 'KeyW'); const f = game.f; hi = Math.max(hi, f.pos.y); if (![f.pos.x, f.pos.y, f.pos.z, f.q.x].every(Number.isFinite)) bad++ } return { bad, hi: hi | 0 } }); ok(n + ' copes with hills', !hill.bad, hill); await shot('t-' + n + '-hill')
    await g(() => { put(67, -2130, 0); game.cockpit = true; run(60) }); await shot('t-' + n + '-sight'); ok(n + ' sight view', await g(() => { const r = game.view === 1 && !game.jet.visible; game.cockpit = false; run(40); return r }))
  }
  await p.keyboard.press('KeyP'); await p.screenshot({ path: process.env.HOME + '/shots/t-menu.png' })
  await p.locator('[name=ride]').nth(1).click(); await p.locator('[name=ride]').nth(0).click(); const back = await g(() => { run(2); return [!game.f.tank, game.jet.visible, localStorage['pixel-jet'], game.fx.sel] }); ok('menu switches back to the jet', back[0] && back[1] && /"ride":0/.test(back[2]) && back[3] === 0, back)
}
async function fight() {
  const { g, shot } = await open(), out = {}
  for (const [i, n] of [[2, 'heavy'], [3, 'light'], [0, 'jet']]) {
    out[n] = await g(i => { game.setRide(i); game.setWar(false); if (i) { put(67, -2130, 0); run(20) } else { game.f.pos.set(67, 260, -1200); run(60) } let e; for (let k = 0; k < 9 && !e; k++) { run(3); e = game.spawnTank(game.f) } if (!e) return null; game.fx.player.hp = 100; let low = 100, shells = 0, min = 9e9, moved = 0, last = e.p.clone(), dead = 0
      for (let k = 0; k < 2400; k++) { const c = e.cool; run(1); if (e.cool > c + 1) shells++; low = Math.min(low, game.fx.player.hp); if (game.dead) dead++; min = Math.min(min, e.p.distanceTo(game.f.pos)); moved += e.p.distanceTo(last); last.copy(e.p) }
      return { low: low | 0, shells, min: min | 0, moved: moved | 0, dead: dead > 0, ground: Math.abs(e.p.y - 3) < 200 } }, i)
    ok(`enemy tank fights the ${n}`, out[n] && out[n].moved > 60 && out[n].shells > 0, out[n])
  }
  await g(() => { game.setRide(2); game.setWar(false); put(67, -1900, 0); run(20); let e; for (let k = 0; k < 9 && !e; k++) { run(3); e = game.spawnTank(game.f, 90) } window.E = e; e.cool = 99; const r = () => { game.f.aimYaw = Math.atan2(e.p.x - game.f.pos.x, -(e.p.z - game.f.pos.z)) }; for (let k = 0; k < 120; k++) { r(); run(1) } }); await shot('t-foe')
  const k = await g(() => { const e = E; let wait = false; game.fx.rearm(); game.fx.swapTo(2); run(40); let n = 0; while (e.hp > 0 && n++ < 1800) { const f = game.f, dx = e.p.x - f.mount.pos.x, dz = e.p.z - f.mount.pos.z; f.aimYaw = Math.atan2(dx, -dz); f.aimPitch = Math.atan2(e.p.y - f.mount.pos.y, Math.hypot(dx, dz)) - f.tilt; if (n % 70 === 69) wait = true; if (wait && e.sees && game.aim.distanceTo(f.mount.pos) > e.p.distanceTo(f.mount.pos) - 12 && Math.abs(f.aimYaw - f.tYaw) % 6.283 < .03 && Math.abs(f.aimPitch - f.gPitch) < .03 && !(wait = false)) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })); run(1) } run(20); return { n, hp: e.hp } }); ok('mortar kills an enemy tank', k.hp <= 0, k); await shot('t-kill')
  const j = await g(() => { game.setRide(3); game.setWar(false); put(67, -1900, 0); run(20); const e = game.spawn(game.f, 700); game.fx.player.hp = 100; let low = 100, n = 0, lock = 0; for (; n < 1500; n++) { run(1); low = Math.min(low, game.fx.player.hp); if (n === 200) game.fx.swapTo(0); if (e.hp > 0) { const f = game.f, d = e.p.clone().sub(f.mount.pos); f.aimYaw = Math.atan2(d.x, -d.z); f.aimPitch = Math.max(-.2, Math.min(.62, Math.atan2(d.y, Math.hypot(d.x, d.z)))) } } return { low: low | 0, alt: e.p.y | 0, hp: e.hp } }); ok('enemy jet attacks a tank', j.low < 100, j)
  const m = await g(() => { game.setRide(3); game.setWar(false); put(67, -1900, 0); run(20); const e = game.spawn(game.f, 700); game.fx.swapTo(0); run(40); let n = 0, lock = 0; while (e.hp > 0 && n++ < 1500) { game.fx.player.hp = 100; const f = game.f, d = e.p.clone().sub(f.mount.pos); f.aimYaw = Math.atan2(d.x, -d.z); f.aimPitch = Math.max(-.2, Math.min(.62, Math.atan2(d.y, Math.hypot(d.x, d.z)))); run(1); lock = Math.max(lock, game.seeker.lock); if (game.seeker.lock === 1 && game.seeker.target === e && n % 60 === 0) window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyF' })) } return { n, lock, hp: e.hp } }); ok('guided missile downs a jet from a tank', m.hp <= 0, m)
  const war = await g(() => { game.setRide(3); put(67, -1900, 0); game.setWar(true); const seen = new Set(); for (let k = 0; k < 60 * 200; k++) { game.fx.player.hp = 100; run(1); const t = game.fx.news.text; if (/ENEMY/.test(t)) seen.add(t); if (k % 900 === 899) game.fx.foes.forEach(e => { e.hp = 0 }) } game.setWar(false); return [[...seen], game.fx.foes.length] }); ok('waves mix jets and tanks', war[0].some(t => /TANK/.test(t)) && war[0].some(t => /JET/.test(t)) && !war[1], war)
}
await Promise.all([drive(), fight()])
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
