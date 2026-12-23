// Renders each sound scene offline, in step with the simulation, and reports loudness.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const S = {
  idle: () => { game.f.throttle = .1 }, cruise: () => {}, afterburner: () => { game.f.throttle = 1 },
  cockpit: () => { game.cockpit = true }, hardturn: () => { game.keys.add('KeyS') },
  cockpitguns: () => { game.cockpit = true; game.keys.add('Space') }, cockpitcombo: () => { game.cockpit = true; game.f.throttle = 0; game.sfx.alarm() },
  brrt: () => { game.setRide(10); game.airborne(); game.keys.add('Space') },
  guns: () => { game.keys.add('Space') },
  missile: () => { game.fx.fireMissile(game.f, game.aim) },
  near: () => { game.fx.explode(game.f.pos.clone().add({ x: 80, y: -40, z: -100 }), 62, false) },
  distant: () => { game.fx.explode(game.f.pos.clone().add({ x: -900, y: -100, z: -900 }), 62, false) },
  spam: () => { game.keys.add('Space'); for (let i = 0; i < 6; i++) game.fx.explode(game.f.pos.clone().add({ x: i * 40 - 100, y: -60, z: -150 }), 62) },
  tank: () => { game.setRide(2); game.keys.add('KeyW') },
  tankguns: () => { game.setRide(3); game.keys.add('Space'); game.fx.swapTo(1); for (let i = 0; i < 40; i++) game.step(); game.fx.fireMissile(game.f.mount, game.aim) },
  muted: () => { game.f.throttle = 1; game.sfx.toggleMute() },
}
for (const [n, fn] of Object.entries(S)) {
  const p = await b.newPage(); p.on('pageerror', e => console.log(n, 'ERROR', e.message))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
  await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.evaluate(() => { game.play(); game.airborne() })
  const r = await p.evaluate(`(async () => {
    game.auto = false; game.f.reset(game.f.pos.clone().set(100, 260, -2050), 0); for (let i = 0; i < 60; i++) game.step()
    const SEC = 5, c = new OfflineAudioContext(2, 44100 * SEC, 44100); game.sfx.start(c); (${fn})()
    for (let i = 0; i < SEC * 60 - 1; i++) c.suspend(i / 60).then(() => { game.step(); c.resume() })
    const a = await c.startRendering(), c2 = new OfflineAudioContext(1, 44100 * SEC, 44100), s2 = c2.createBufferSource(), hp = c2.createBiquadFilter(); s2.buffer = a; hp.type = 'highpass'; hp.frequency.value = 1500; s2.connect(hp); hp.connect(c2.destination); s2.start(); const hiss = (await c2.startRendering()).getChannelData(0).reduce((s, x) => s + x * x, 0) / 44100 / SEC, L = a.getChannelData(0), R = a.getChannelData(1)
    let peak = 0, zc = 0, el = 0, er = 0; const secs = []
    for (let s = 0; s < SEC; s++) { let e = 0; for (let i = s * 44100; i < (s + 1) * 44100; i++) { e += L[i] ** 2 + R[i] ** 2; el += L[i] ** 2; er += R[i] ** 2; peak = Math.max(peak, Math.abs(L[i]), Math.abs(R[i])); if (i && L[i] * L[i - 1] < 0) zc++ } secs.push(+(10 * Math.log10(e / 88200 + 1e-9)).toFixed(1)) }
    return JSON.stringify({ above1500: +(10 * Math.log10(hiss + 1e-9)).toFixed(1), dBperSec: secs, peak: +peak.toFixed(2), brightHz: Math.round(zc / SEC / 2), rightMinusLeftDb: +(10 * Math.log10((er + 1e-9) / (el + 1e-9))).toFixed(1), dead: game.dead > 0 }) })()`)
  console.log(n.padEnd(12), r); await p.close()
}
await b.close()
