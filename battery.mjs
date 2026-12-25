// What costs battery on a phone: pictures drawn while paused, cloud marches, canvas commands and sound nobody hears. Run after npx vite build
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
const c = await b.newContext({ viewport: { width: 874, height: 402 }, hasTouch: true, isMobile: true }), p = await c.newPage(); p.on('pageerror', e => ok('no page error', false, e.message))
await p.addInitScript(() => {
  window.N = { pics: 0, fills: 0 }; const f = CanvasRenderingContext2D.prototype.fillRect; CanvasRenderingContext2D.prototype.fillRect = function (...a) { N.fills++; return f.apply(this, a) }
  const A = AudioContext; window.AudioContext = class extends A { constructor(...a) { super(...a); window.sound = this } }
})
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(500)
const r = await p.evaluate(() => {
  game.auto = false; game.play(0); game.airborne(); const run = n => { const m = game.sky.marches; N.fills = 0; for (let i = 0; i < n; i++) { game.step(); game.draw() } return { marches: (game.sky.marches - m) / n, fills: N.fills / n } }
  for (let i = 0; i < 90; i++) game.step(); const out = run(40); game.cockpit = true; for (let i = 0; i < 60; i++) game.step(); game.draw(); return { out, inside: run(20) }
})
ok('level flight marches clouds one picture in four', r.out.marches <= .3, r.out.marches); ok('few canvas commands outside', r.out.fills < 450, r.out.fills); ok('few canvas commands in the cockpit', r.inside.fills < 2000, r.inside.fills)
await p.evaluate(() => { game.cockpit = false; const gl = game.renderer.getContext(), v = gl.invalidateFramebuffer; gl.invalidateFramebuffer = function (...a) { N.pics++; return v.apply(gl, a) }; game.sfx.start(); game.auto = true }) // once for every picture
await p.locator('#b-menu').tap(); await p.waitForTimeout(600); const n0 = await p.evaluate('N.pics'); await p.waitForTimeout(2000); const n = await p.evaluate('N.pics') - n0; ok('paused: a few pictures a second', n > 0 && n <= 10, n / 2)
await p.locator('#m-close').tap(); await p.waitForTimeout(300); const z = await p.evaluate('game.f.pos.z'); await p.waitForTimeout(600); ok('and flies on after', await p.evaluate('game.f.pos.z') !== z)
// Little moving: the loop is run by hand at 60 a second, so a slow computer gives the same answer
const rate = (f, n = 60) => p.evaluate(([f, n]) => { eval(f); const a = N.pics; for (let i = 0; i < n; i++) window.tick(); return N.pics - a }, [f, n])
await p.evaluate(() => { let cb, now = performance.now() + 1e5; window.requestAnimationFrame = f => { cb = f; return 1 }; return new Promise(r => setTimeout(() => { window.tick = () => { const f = cb; now += 1000 / 60; f(now) }; r() }, 300)) })
await rate('game.setHeat(0); game.airborne()', 5); ok('flying: 60 a second', await rate('') === 60)
await rate('game.setRide(0)', 90); const park = await rate(''); ok('parked: 30 a second', park === 30, park); ok('a held key: back to 60 at once', await rate("game.keys.add('KeyA')") === 60); await rate("game.keys.clear()", 2)
await rate("game.keys.add('KeyE')", 60); ok('rolling: 60', await rate('') === 60); await rate("game.keys.clear(); game.airborne()", 5)
const blast = await rate('game.crash()', 30), after = await rate('', 60); ok('a crash: 60 for the blast less the moment it is held, then 30', blast >= 26 && blast <= 30 && after < 45, [blast, after])
await rate('game.showTitle()', 4); const main = await rate(''); ok('main menu: 30', main === 30, main); await rate('game.play(0); game.airborne()', 5)
const state = async () => { await p.waitForTimeout(300); return p.evaluate('sound.state') }
await p.evaluate(() => { game.sfx.start() }); ok('sound runs', await state() === 'running'); await p.evaluate(() => { game.sfx.toggleMute() }); ok('muted: sound hardware sleeps', await state() === 'suspended')
await p.evaluate(() => { game.sfx.start(); game.sfx.gun() }); ok('a tap does not wake it', await state() === 'suspended'); await p.evaluate(() => { game.sfx.toggleMute() }); ok('unmuted: back on', await state() === 'running')
console.log('failures', fail); await b.close()
