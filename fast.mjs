// What keeps the drawing cheap: the land's shadows are kept, hidden sky is not painted, and the start does not wait for shaders. Run after npx vite build
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => ok('no page error', false, e.message))
await p.addInitScript(() => { // a browser that builds shaders in the background, and takes its time
  const g = WebGL2RenderingContext.prototype, ext = g.getExtension, param = g.getProgramParameter; window.slow = true
  g.getExtension = function (n) { return n === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: 0x91B1 } : ext.call(this, n) }
  g.getProgramParameter = function (o, n) { return n === 0x91B1 ? !window.slow : param.call(this, o, n) }
})
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(600)
const frames = () => p.evaluate('game.renderer.info.render.frame')
ok('nothing is drawn while shaders are being built', await frames() < 2, await frames()); ok('a loading screen says so', await p.locator('#splash').isVisible()); await p.screenshot({ path: `${process.env.HOME}/shots/splash.png` })
await p.evaluate('slow = false'); await p.waitForFunction('game.renderer.info.render.frame > 3', null, { timeout: 20000 }).catch(() => {}); ok('and the picture comes when they are done', await frames() > 3); ok('without the loading screen', await p.locator('#splash').count() === 0 && await p.locator('#t-start').isVisible())
const r = await p.evaluate(() => {
  game.auto = false; game.play(0); game.airborne(); const f = game.f, C = [...game.chunks.values()].sort((a, b) => b.buildings.length - a.buildings.length)[0], at = f.pos.clone().set(C.x + 240, 300, C.z + 700)
  const go = () => { f.reset(at, 0); game.updateWorld(at, 0, 999); game.step(); game.draw(); game.draw() }, gl = game.renderer.getContext(); go()
  const still = game.kept.drawn; for (let i = 0; i < 20; i++) game.draw(); const same = game.kept.drawn - still
  const was = game.kept.drawn; for (let i = 0; i < 30; i++) { game.step(); game.draw() } const flying = game.kept.drawn - was
  go(); const n = game.kept.drawn, b = C.buildings[0]; game.killBlock({ c: C, b, n: 0 }, () => {}, true); game.draw(); const hit = game.kept.drawn - n
  return { same, flying, hit, error: gl.getError() }
})
ok('standing still the land keeps its shadows', r.same === 0, r.same); ok('flying they are drawn again now and then', r.flying > 0 && r.flying < 12, r.flying); ok('and at once when a building falls', r.hit === 1, r.hit); ok('no WebGL error', r.error === 0, r.error)
console.log('failures', fail); await b.close()
