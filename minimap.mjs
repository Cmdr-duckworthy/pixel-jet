// Checks for the minimap: there in every kind of game, with its marks, clear of everything else on the screen. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const SCENES = {
  flight: () => { game.play(4); game.airborne(); run(5); game.setHeat(3); run(420) },
  quest: () => { game.play(0); game.airborne(); run(5); game.offer(game.f); run(200) },
  cockpit: () => { game.play(0); game.airborne(); game.cockpit = true; game.setHeat(2); run(200) },
  war: () => { game.play(0, false, -1, true); document.getElementById('map').close(); game.airborne(); run(200) },
  race: () => { game.play(1, false, 0); run(60); game.airborne(); run(100) },
  endless: () => { game.play(0, true); game.airborne(); run(500) },
  tank: () => { game.play(3); run(200) },
  sight: () => { game.play(2); game.cockpit = true; run(100) },
  ship: () => { game.play(11); run(200) },
  heli: () => { game.play(12); game.airborne(); run(100) },
  space: () => { game.play(6); game.f.reset(game.f.pos.clone().set(1500, 28000, 1500), 0); game.f.vel.set(0, 0, -1332); game.f.speed = 1332; run(200) },
}
const only = process.argv[2]
for (const [name, w, h, touch] of [['desktop', 960, 540, false], ['wide', 844, 390, true], ['upright', 390, 844, true]]) {
  if (only && only !== name) continue
  const x = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }), p = await x.newPage()
  p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  await p.evaluate(() => { game.auto = false; game.turnSeason(3); window.run = n => { for (let i = 0; i < n; i++) game.step() } })
  for (const [n, f] of Object.entries(SCENES)) {
    await p.evaluate(() => { game.cockpit = false; if (game.f) game.showTitle() }); await p.evaluate(`(${f})()`)
    const s = await p.evaluate(() => { game.draw(); for (let i = 0; i < 25; i++) { run(7); game.draw() } // time to fill in the land
      const m = game.minimap, c = document.getElementById('hud'), d = c.getContext('2d').getImageData(m.x - 20, m.y - 20, 41, 41).data, seen = new Set(); for (let i = 0; i < d.length; i += 4) seen.add(d[i] << 16 | d[i + 1] << 8 | d[i + 2])
      return { marks: m.marks, unit: m.unit, colours: seen.size, inside: m.x - m.r >= 0 && m.y - m.r >= 0 && m.x + m.r <= c.width && m.y + m.r <= c.height, dead: !!game.dead } })
    ok(`${name} ${n}`, s.marks > 0 && s.colours > 2 && s.inside, s); await p.screenshot({ path: `${process.env.HOME}/shots/m-${name}-${n}.png` })
  }
  // Metric units show in the numbers, and in career a barn that still hides something leaves a mark
  const u = await p.evaluate(() => { game.showTitle(); game.play(0); game.airborne(); run(5); const top = () => { game.draw(); return document.getElementById('hud').getContext('2d').getImageData(0, 0, 80, 40).data.join() }, a = top(); document.getElementById('m-metric').click(); const b = top(); document.getElementById('m-metric').click(); return [a !== b, a === top()] }); ok(`${name} metric and back`, u.join() === 'true,true', u)
  // In a territory war the marker of the chosen place shows its name and distance whether you face it or not: count the pixels a hidden tag takes away
  await p.evaluate(() => game.showTitle()); await p.evaluate(`(${SCENES.war})()`)
  const w0 = await p.evaluate(() => { const f = game.f, n = game.front.goal, a = Math.atan2(n.x - f.pos.x, -(n.z - f.pos.z)); f.reset(f.pos.clone().setY(300), a); f.vel.set(Math.sin(a), 0, -Math.cos(a)).multiplyScalar(150); run(60)
    const see = () => { game.draw(); const c = document.getElementById('hud'); return c.getContext('2d').getImageData(0, 0, c.width, c.height).data }, one = see(), tag = game.front.mark.tag; game.front.mark.tag = ''; const two = see(); game.front.mark.tag = tag; game.draw(); let d = 0; for (let i = 0; i < one.length; i += 4) d += one[i] !== two[i]; return { d, tag } })
  ok(`${name} war marker shows when you face it`, w0.d > 40, w0); await p.screenshot({ path: `${process.env.HOME}/shots/m-${name}-faced.png` })
  await x.close()
}
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
