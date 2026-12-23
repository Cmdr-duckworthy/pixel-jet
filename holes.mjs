// Checks the holes in the clouds: left by jets and explosions, closing by themselves, free in clear sky, and phones redrawing the clouds every other frame. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/${process.argv[2] || 'dist'}/index.html`)
await g(() => {
  game.play(0); game.auto = false; game.weather.hold = 0; game.weather.odds = 0; game.setClock(600)
  const c = window.c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = window.x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingEnabled = false
  window.look = () => { game.draw(); x.drawImage(document.getElementById('gl'), 0, 0, 1280, 720) }
  window.run = n => { for (let i = 0; i < n; i++) game.step() }
  window.go = (x, y, z, h = 0) => { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.updateWorld(game.f.pos, 0, 999) }
})
const shot = async n => writeFileSync(`${process.env.HOME}/shots/${n}.png`, Buffer.from((await g(() => c.toDataURL())).split(',')[1], 'base64'))
const cam = (...a) => g(a => { const k = game.camera; k.clearViewOffset(); k.fov = 55; k.updateProjectionMatrix(); k.position.set(a[0], a[1], a[2]); k.lookAt(a[3], a[4], a[5]); k.updateMatrixWorld(); look() }, a)
await g(() => { // cloud: how much of the middle of the picture changed
  window.pic = () => x.getImageData(0, 0, 1280, 720).data
  window.diff = (a, b) => { let s = 0; for (let i = 0; i < a.length; i += 4) s += Math.abs(a[i] - b[i]) + Math.abs(a[i + 1] - b[i + 1]) + Math.abs(a[i + 2] - b[i + 2]); return +(s / a.length * 4 / 3).toFixed(2) }
})
// Out of a big cloud and look back at it
await g(() => { go(660, 600, 1750); game.keys.add('KeyE'); run(1); while (game.f.pos.z > 960) run(1); window.keep = game.holes.splice(0) })
const back = [750, 668, 900, 660, 608, 1300]
await cam(...back); await g(() => { window.before = pic(); game.holes.push(...keep) }); await cam(...back); await shot('h-tunnel')
const tunnel = await g(() => ({ changed: diff(before, pic()), pieces: game.holes.length }))
ok('a jet leaves a tunnel, in very few pieces while it flies straight', tunnel.changed > .15 && tunnel.pieces < 5, tunnel)
await cam(680, 613, 1000, 660, 608, 1300); await shot('h-tunnel-close')
const boom = await g(() => { window.before = pic(); game.fx.explode(game.f.pos.clone().set(660, 620, 1330), 40, false); const n = game.holes.length; run(90); return n })
await cam(...back); await shot('h-blast'); ok('an explosion in a cloud blows a hole', boom === tunnel.pieces + 1, boom)
ok('one on the ground does not', await g(() => { game.fx.explode(game.f.pos.clone().set(660, 20, 1330), 40, false); return game.holes.length }) <= boom)
const closed = await g(() => { for (let i = 0; i < 660; i++) { if (i % 60 === 0) go(660, 200, 1750); run(1) } return game.holes.length })
ok('they close within about ten seconds, and flying below the clouds makes none', closed === 0, closed)
const turn = await g(() => { go(500, 600, 1500); game.f.throttle = 1; for (let i = 0; i < 600; i++) { game.keys.add('KeyS'); if (i < 25) game.keys.add('KeyD'); else game.keys.delete('KeyD'); run(1) } game.keys.clear(); return game.holes.length })
ok('hard turns stay cheap', turn < 30, turn)
// Phones: the clouds are worked out every other frame and shifted in between
const phone = await g(() => {
  game.detail.level = 1; go(500, 330, 1500); run(30); look(); look(); const m = game.sky.marches; for (let i = 0; i < 40; i++) { run(1); look() } const marches = game.sky.marches - m
  const errs = [], plain = []; for (let i = 0; i < 12; i++) {
    game.keys.add(i < 6 ? 'KeyD' : 'KeyA'); run(2); const jump = () => { const p = game.camera.position.clone(); game.camera.position.y += 100; look(); game.camera.position.copy(p) }
    const save = game.camera.clone(); jump(); look(); const was = pic(); run(1); look(); const moved = pic(); jump(); look(); const true_ = pic(); errs.push(diff(moved, true_)); plain.push(diff(was, true_))
  } game.keys.clear(); const mean = a => +(a.reduce((x, y) => x + y) / a.length).toFixed(2); return { marches, shifted: mean(errs), oneFrameApart: mean(plain) }
})
ok('a phone works the clouds out every other frame', phone.marches === 20, phone.marches)
ok('and the frames in between match', phone.shifted < phone.oneFrameApart * .5, phone)
const cost = await g(() => {
  const time = () => { look(); x.getImageData(0, 0, 1, 1); const a = performance.now(); for (let i = 0; i < 12; i++) { look(); x.getImageData(0, 0, 1, 1) } return +((performance.now() - a) / 12).toFixed(1) }, r = {}, k = game.camera
  const at = (p, l) => { k.clearViewOffset(); k.fov = 55; k.updateProjectionMatrix(); k.position.set(...p); k.lookAt(...l); k.updateMatrixWorld() }
  game.detail.level = 0; at([750, 668, 900], [660, 608, 1300]); game.holes.length = 0; r.full = time(); game.holes.push(...keep); keep.forEach(h => { h.tb = h.ta = 1e9 }); r.fullWithHole = time(); game.holes.length = 0; game.detail.level = 1; r.phone = time(); return r
})
console.log('milliseconds a frame without a graphics card', JSON.stringify(cost))
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
