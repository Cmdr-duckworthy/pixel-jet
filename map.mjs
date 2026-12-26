// The planet map with its weather and markers, planes that stay as they were left, the push of the best fighters, and glass that is warm after coming in from space. node map.mjs [pc, side, up]
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
for (const [kind, w, h, touch] of [['pc', 1280, 720, false], ['side', 844, 390, true], ['up', 390, 844, true]]) {
  if (process.argv[2] && process.argv[2] !== kind) continue
  const x = await b.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 }), p = await x.newPage(), g = (f, a) => p.evaluate(f, a), shot = n => p.screenshot({ path: `${process.env.HOME}/shots/map-${kind}-${n}.png` })
  p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  const HELP = () => { game.auto = false; window.$ = i => document.getElementById(i); window.V = (x, y, z) => game.f.pos.clone().set(x, y, z); window.fill = () => { for (let i = 0; i < 90; i++) game.stepChart(.1) }; window.txt = i => $(i).offsetParent ? $(i).textContent : '' }
  await g(HELP); await g(() => { game.play(0); game.airborne(); game.f.pos.set(300, 400, -1200); game.weather.hold = 0; for (let i = 0; i < 5; i++) game.step(); game.openMenu('map'); fill() })
  let r = await g(() => [game.chart.land, txt('s-land'), txt('s-mark'), txt('s-go'), txt('s-facts')]); ok(kind + ': over the ground the map is of the planet', r[0] && r[1] === 'Star map' && r[2] === 'Add marker' && !r[3] && /From you/.test(r[4]), r); await shot('home')
  r = await g(() => { const o = $('menu').getBoundingClientRect(); return [...document.querySelectorAll('#menu button')].filter(e => e.offsetParent).filter(e => { const q = e.getBoundingClientRect(); return q.height < 33 || q.left < o.left || q.right > o.right || q.bottom > o.bottom }).map(e => e.id) }); ok(kind + ': every button fits', !r.length, r)
  await p.waitForTimeout(500) // the page slides in
  // Markers: a tap picks a place, the button puts one there, and it is on the round map and in the save
  const q = await p.locator('#s-sky').boundingBox(), at = [q.x + q.width * .3, q.y + q.height * .3]; await (touch ? p.touchscreen.tap(...at) : p.mouse.click(...at)); r = await g(() => [game.land.at, game.f.pos.toArray()]); ok(kind + ': a tap picks a place to the north-west', r[0][0] < r[1][0] - 500 && r[0][1] < r[1][2] - 500, r)
  await p.click('#s-mark'); r = await g(() => [game.saved.marks[0].length, txt('s-mark'), txt('s-facts').slice(0, 8), document.querySelectorAll('#s-facts dt').length]); ok(kind + ': a marker', r[0] === 1 && r[1] === 'Remove marker' && r[2] === 'Marker 1', r)
  r = await g(() => { game.chart.move(15); game.chart.move(13); $('s-mark').click(); game.chart.zoom(.5); fill(); return [game.saved.marks[0].length, game.land.span] }); ok(kind + ': another with the arrow keys, and zoom', r[0] === 2 && r[1] > 100, r); await shot('marks')
  await (touch ? p.touchscreen.tap(...at) : p.mouse.click(...at)); await g(() => { game.land.at = [...game.saved.marks[0][0]]; game.chart.move(12); game.chart.move(13) }); r = await g(() => txt('s-mark')); ok(kind + ': coming back to a marker picks it', r === 'Remove marker', r)
  await p.click('#s-mark'); r = await g(() => game.saved.marks[0].length); ok(kind + ': and it goes again', r === 1, r)
  // Weather
  r = await g(() => { game.weather.hold = 1; game.wild.hold.fog = [900, -400]; game.wild.hold.spout = [2600, 600]; const f = () => { $('s-land').click(); $('s-land').click(); return txt('s-facts') }; game.land.at = [900, -400]; const a = f(); game.land.at = [2600, 600]; const b = f(); game.land.at = [-900, -2200]; const c = f(); game.chart.zoom(2.2); fill(); return [a, b, c] }); ok(kind + ': storm, fog and whirlwind are said', /Fog/.test(r[0]) && /Whirlwind/.test(r[1]) && /Rain|Snow/.test(r[2]) && /Over everything/.test(r[2]), r); await shot('storm')
  r = await g(() => { game.weather.hold = null; const t = $('s-facts'); $('s-land').click(); $('s-land').click(); return txt('s-facts') }); ok(kind + ': when the next storm comes', /in about \d|within a minute/.test(r), r)
  // Swapping, and by itself off the planet
  r = await g(() => { game.wild.hold = {}; $('s-land').click(); fill(); const a = [game.chart.land, txt('s-land'), txt('s-mark'), !!txt('s-go')]; menu.close(); game.setRide(34); game.f.pos.set(500, 60000, 500); game.openMenu('map'); fill(); return [...a, game.chart.land, txt('s-land')] }); ok(kind + ': swaps to the stars, and starts there in space', r.join() === 'false,Planet map,,true,false,', r); await g(() => menu.close())
  r = await g(() => { game.travel(0, 1); game.f.pos.set(500, 400900, 500); game.openMenu('map'); fill(); const a = txt('s-facts'); $('s-mark').click(); const l = Object.keys(game.saved.marks); return [game.chart.land, a, l] }); ok(kind + ': another world has a map and markers of its own', r[0] && r[2].length === 2, r); await shot('world'); await g(() => menu.close())
  r = await g(() => { game.travel(0, 0); game.f.pos.set(500, 400900, 500); game.openMenu('map'); fill(); const a = [game.chart.land, txt('s-facts')]; menu.close(); return a }); ok(kind + ': and the moon', r[0] && /No air/.test(r[1]), r)
  if (kind === 'up') { await x.close(); continue }
  // Let go: close to level it settles, anywhere else it stays. With the switch on it always comes back
  const HOLD = ([ride, pitch, bank, auto, touch]) => { game.setRide(ride); game.airborne(); const f = game.f; if ($('m-auto').checked !== auto) $('m-auto').click(); game.pad.on = touch; game.pad.x = game.pad.y = 0; game.cockpit = false; f.reset(V(900, 1500, 4000), 0); f.away = 0; f.throttle = .7
    const v = f.spec.hyper ? 300 : 170, X = V(1, 0, 0); f.q.setFromAxisAngle(X, pitch).multiply(f.q.clone().setFromAxisAngle(V(0, 0, -1), bank)); f.flat.copy(f.q); f.vel.set(0, 0, -v).applyAxisAngle(X, pitch); const nose = () => Math.asin(V(0, 0, -1).applyQuaternion(f.q).y); for (let i = 0; i < 200; i++) game.step(); return [nose(), f.bank, f.vel.y / f.vel.length()].map(v => +v.toFixed(2)) }
  for (const ride of [0, 22, 34]) {
    r = await g(HOLD, [ride, -.3, 0, false, touch]); ok(`${kind} ${ride}: a dive stays a dive`, Math.abs(r[0] + .3) < .04, r); r = await g(HOLD, [ride, .35, 0, false, touch]); ok(`${kind} ${ride}: a climb stays a climb`, Math.abs(r[0] - .35) < .04, r)
    r = await g(HOLD, [ride, 0, .8, false, touch]); ok(`${kind} ${ride}: a bank stays, at the same height`, Math.abs(r[1] - .8) < .08 && Math.abs(r[2]) < .07, r); r = await g(HOLD, [ride, .03, .06, false, touch]); ok(`${kind} ${ride}: almost level settles`, Math.abs(r[1]) < .02 && Math.abs(r[2]) < .03, r)
    r = await g(HOLD, [ride, -.3, .8, true, touch]); ok(`${kind} ${ride}: with the switch on it comes back`, Math.abs(r[1]) < .15 && r[2] > -.16, r)
  }
  await g(() => { if ($('m-auto').checked) $('m-auto').click() })
  if (touch) { // near the ground: only with the switch on does it pull up by itself, and even then a thumb pushed down gets the nose further down
    const LOW = ([auto, ride, y, h, push, n]) => { if (window.R !== ride) game.setRide(window.R = ride); game.airborne(); const f = game.f; game.levelling.on = auto; f.reset(V(1800, h, 900), 0); f.away = 0; f.throttle = .6; f.q.setFromAxisAngle(V(1, 0, 0), y); f.vel.set(0, 0, -150).applyAxisAngle(V(1, 0, 0), y); game.pad.y = push; let least = 0, low = 1e9; for (let i = 0; i < n && low > 4; i++) { game.step(); least = Math.min(least, f.vel.y / f.speed); low = Math.min(low, f.pos.y) } game.pad.y = 0; return [low <= 4, +least.toFixed(2), Math.round(low)] }
    for (const ride of [0, 22]) { r = await g(LOW, [false, ride, -.4, 300, 0, 500]); ok(`${kind} ${ride}: off, nothing pulls it out of a dive`, r[0], r); r = await g(LOW, [true, ride, -.4, 300, 0, 500]); ok(`${kind} ${ride}: on, it comes out by itself`, !r[0], r)
      r = await g(LOW, [true, ride, 0, 60, 1, 60]); ok(`${kind} ${ride}: on, a push still gets the nose down low over the sea`, !r[0] && r[1] < -.18, r); r = await g(LOW, [true, ride, 0, 60, 1, 600]); ok(`${kind} ${ride}: on, and it stays out of the sea`, !r[0], r) }
    await g(() => { game.levelling.on = false })
  }
  const DOWN = ride => { game.setRide(ride); game.airborne(); const f = game.f, a = []; game.pad.on = false; for (const k of ['KeyS', 'KeyW']) { f.reset(V(900, 2000, 4000), 0); f.away = 0; f.vel.set(0, 0, -300); f.throttle = .7; game.keys.add(k); for (let i = 0; i < 60; i++) game.step(); game.keys.delete(k); a.push(Math.round(Math.asin(f.vel.y / f.vel.length()) * 57)) } return a }
  for (const ride of [22, 34]) { r = await g(DOWN, ride); ok(`${kind} ${ride}: pushes as hard as it pulls`, Math.min(...r) < -34 && Math.max(...r) > 30, r) }
  // The glass
  r = await g(() => { game.setRide(34); game.airborne(); game.cockpit = true; game.weather.hold = 0; const f = game.f, ice = (y, v, n) => { for (let i = 0; i < n; i++) { f.reset(V(0, y, 0), 0); f.vel.set(0, 0, -v); f.speed = v; f.throttle = .5; game.step(); f.speed = v; if (i % 30 === 0) game.draw() } game.draw(); const c = $('hud'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let k = 0; for (let i = 0; i < d.length; i += 4) if (d[i] === 249 && d[i + 1] === 244 || d[i] === 203 && d[i + 1] === 219) k++; return k }; return [ice(17000, 1500, 90), ice(5000, 1200, 90), ice(5000, 180, 200), ice(5000, 180, 3600)] }); ok(kind + ': no frost on the way in or just after, only once it has cooled', Math.max(...r.slice(0, 3)) < r[3] / 3 && r[3] > 200, r)
  await x.close()
}
await b.close(); console.log('failures', fail); process.exit(fail ? 1 : 0)
