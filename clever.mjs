// Savings nobody should notice: pictures in which nothing would move by a whole pixel are left out, the world behind the dashboard is not painted, figures that did not change are not drawn again, silent sounds are unplugged. And what power saver adds. Run after npx vite build
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
const c = await b.newContext({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => ok('no page error', false, e.message))
await p.addInitScript(() => { const C = AudioNode.prototype, off = C.disconnect, on = C.connect; window.cut = new Set; window.back = 0; C.disconnect = function (...a) { cut.add(this); return off.apply(this, a) }; C.connect = function (...a) { if (cut.delete(this)) back++; return on.apply(this, a) } })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForFunction('game.renderer.info.render.frame > 3', null, { timeout: 60000 })
// The dashboard: what is seen, world and cockpit together, must be the same to the last pixel with and without the mask
const masks = await p.evaluate(() => {
  game.auto = false; game.play(0); const gl = game.renderer.getContext(), hud = document.getElementById('hud'), W = hud.width, H = hud.height, out = []
  const look = () => { game.draw(); const w = new Uint8Array(W * H * 4); gl.readPixels(0, 0, W, H, gl.RGBA, gl.UNSIGNED_BYTE, w); return [w, hud.getContext('2d').getImageData(0, 0, W, H).data] }
  for (const r of [0, 5, 6, 8, 10, 13, 66]) {
    game.setRide(r); game.airborne(); game.setHeat(0); game.cockpit = true; for (let i = 0; i < 30; i++) game.step(); game.f.reset(game.f.pos.clone(), 2.6); for (let i = 0; i < 10; i++) game.step(); game.draw(); game.draw(); if (game.view < 1 || game.f.tank || game.f.spec.rocket) { out.push([r, 'no cockpit']); continue }
    game.draw(); const [w, h] = look(), m = game.behind.material, [v] = (m.visible = false, look()), [u] = look(); m.visible = true; let seen = 0, hidden = 0
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = ((H - 1 - y) * W + x) * 4, is = (a, b) => a[i] === b[i] && a[i + 1] === b[i + 1] && a[i + 2] === b[i + 2]; if (!is(w, v) && is(v, u)) /* not what changes from one picture to the next by itself */ h[j + 3] < 255 ? seen++ : hidden++ }
    out.push([r, seen, Math.round(hidden / W / H * 100)])
  }
  return out
})
for (const [r, seen, hidden] of masks) ok(`cockpit ${r}: nothing seen differs, and part of the world is left out`, seen === 0 && hidden > 4, `${seen} pixels, ${hidden}%`)
// Pictures: the loop is run by hand at 60 a second
await p.evaluate(() => { let cb, now = performance.now() + 1e5; window.requestAnimationFrame = f => { cb = f; return 1 }; game.cockpit = false; game.setRide(0); game.auto = true; return new Promise(r => setTimeout(() => { window.tick = () => { const f = cb; now += 1000 / 60; f(now) }; r() }, 300)) })
const rate = (f, n = 40) => p.evaluate(([f, n]) => { eval(f); const a = game.frames; for (let i = 0; i < n; i++) window.tick(); return game.frames - a }, [f, n])
const at = y => `game.f.reset(game.f.pos.clone().setY(${y}), 0); game.setHeat(0)`
await rate('game.airborne();' + at(190), 50); ok('low: every picture', await rate('') === 40, await p.evaluate('game.whole.px'))
await rate(at(1500), 60); const high = await rate(''); ok('high and level: every other one', high === 20, [high, await p.evaluate('game.whole.px')])
const thumb = await rate("game.pad.x = 1"); ok('a thumb on the stick: every picture again', thumb >= 36, thumb); await rate('game.pad.x = 0;' + at(1500), 60)
ok('a stranger close by: every picture', await rate('const g = game; g.fx.foes.push({ p: g.f.pos.clone(), v: g.f.vel.clone(), hp: 0, o: null, ground: true })', 1) === 1)
// The figures on the glass
const glass = () => p.evaluate(() => { const c = document.getElementById('hud'), d = new Uint32Array(c.getContext('2d').getImageData(0, 0, c.width, c.height).data.buffer); let h = 0; for (const v of d) h = (h * 31 + v) | 0; return h })
await p.evaluate(() => { game.auto = false; game.fx.foes.length = 0; game.play(0); game.setRide(0); for (let i = 0; i < 30; i++) { game.step(); game.draw() } })
const same = await p.evaluate(() => { const n = game.glassy.n; for (let i = 0; i < 10; i++) game.draw(); return game.glassy.n - n }); ok('nothing new: the canvas is left alone', same === 0, same)
const kept = await glass(); await p.setViewportSize({ width: 800, height: 402 }); await p.waitForTimeout(200); await p.setViewportSize({ width: 874, height: 402 }); await p.waitForTimeout(200); await p.evaluate('game.draw()'); ok('and shows what a fresh one would', await glass() === kept)
const fly = await p.evaluate(() => { game.airborne(); game.setHeat(0); const n = game.glassy.n; for (let i = 0; i < 60; i++) { game.step(); game.draw() } return game.glassy.n - n }); ok('in flight it is painted less often than the world', fly > 5 && fly < 50, fly + ' of 60')
// Sound
const cut = await p.evaluate(() => { game.sfx.start(); game.auto = false; game.fx.foes.length = 0; game.airborne(); game.f.throttle = .3; for (let i = 0; i < 90; i++) game.step(); return cut.size }); ok('silent loops are unplugged', cut >= 2, cut)
const back = await p.evaluate(() => { for (let i = 0; i < 20; i++) { game.f.throttle = 1; game.step() } return back }); ok('the burner plugs its own back in', back >= 1, back)
// Power saver
const saver = v => p.evaluate(v => { const e = document.getElementById('m-saver'); e.checked = v; e.onchange({ target: e }); game.auto = true; game.fx.foes.length = 0 }, v)
await saver(true); await rate('game.airborne();' + at(1500), 90); const slow = await rate('', 60); ok('power saver, high and level: one picture in three', slow === 20, slow)
await rate('game.showTitle()', 4); const title = await rate('const g = game; window.r0 = g.renderer.info.render.frame', 1).then(() => p.evaluate(() => { const a = game.renderer.info.render.frame; for (let i = 0; i < 60; i++) window.tick(); return game.renderer.info.render.frame - a })); await saver(false); const title2 = await p.evaluate(() => { const a = game.renderer.info.render.frame; for (let i = 0; i < 60; i++) window.tick(); return game.renderer.info.render.frame - a }); ok('main menu: fewer pictures with it than without', title < title2 * .75, [title, title2])
console.log('failures', fail); await b.close()
