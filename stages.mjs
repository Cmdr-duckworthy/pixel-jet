// The station in five pieces: what stands and what stops you at each stage, the launches, the scenes, skipping them and reloading. `node stages.mjs 0`..`3` for one part.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), only = process.argv[2]
async function page(size = { viewport: { width: 640, height: 360 } }) {
  const p = await (await b.newContext(size)).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300)))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`, { timeout: 90000 })
  await p.evaluate(() => {
    game.auto = false
    window.enter = async () => { document.getElementById('t-career').click(); document.querySelector('[data-do=start]').click(); for (let i = 0; i < 90 && game.story.open; i++) { document.getElementById('c-a').click(); await new Promise(r => setTimeout(r, 190)) } document.getElementById('office').close() }
    window.on = up => { const c = game.career.data; Object.assign(c, { day: 13, flights: 60, cash: 0, own: [7, 1, 15, 14], at: 15, ch: 3, up }); c.met.vale = 1; if (!c.seen.includes('vale')) c.seen.push('vale') }
    window.job = (kind, ride = 15) => game.flyJob({ kind, at: {}, ride, pay: 1000, title: 'x', who: 'vale' })
    window.run = n => { for (let i = 0; i < n; i++) game.step() }
    // Up, letting go of the load, and the booster standing on its pad again: the flying itself is in rocket.mjs
    window.lift = () => { const f = game.f; run(5); f.stage = 1; f.landed = false; f.pos.y = 3000; f.drop(); f.stage = 4; f.t = 0; f.landed = true; f.pos.copy(f.home); f.vel.set(0, 0, 0); run(170) }
    const V = (x, y, z) => game.f.pos.clone().set(x, y, z), h = game.halo
    window.bumps = () => { const s = [h.station.spin, h.station.t]; h.station.spin = 0; const l = [V(0, -38, 0), V(0, -10, 300), V(64, 10, -150), V(200, -24, 440), V(243, 0, 0), V(430, 0, 0)].map(p => h.hit(p, p) ? 1 : 0).join(''); h.station.spin = s[0]; return l }
    window.sky = () => [h.station.built, game.orbiters.shown, h.model.visible, h.onStrip(h.place(0, 1, 0)), bumps()].join()
  }); return p
}
const LOOK = ['000000', '100000', '111000', '111100', '111110', '111111'], strip = n => n > 1
const parts = [
  async () => {
    const p = await page(), g = (f, a) => p.evaluate(f, a); await g(() => { game.play(14); run(5); game.draw() }); const free = await g(() => sky()); ok('free flight has all of Halo', /^5,.*,true,111111$/.test(free), free)
    await g(() => enter()); await g(() => { job('jump', 1); run(3) }).catch(() => {}); ok('a new career has an empty sky', (await g(() => sky())).endsWith('false,000000') && await g(() => !game.luna.site.built && !game.gun.free), await g(() => sky()))
    for (let up = 0; up < 7; up++) { const s = await g(up => { on(up); job('sat'); run(5); return sky().split(',') }, up), n = Math.max(0, up - 1); ok(`stage ${up}: only its own parts`, +s[0] === n && +s[1] === Math.min(1, up) && s[3] === String(strip(n)) && s[4] === LOOK[n], s) }
    await g(() => { on(3); job('sat'); run(3); game.career.write?.(); document.getElementById('m-main').click(); game.play(14); run(5) }); const back = await g(() => sky()); ok('leaving career mode gives it back', /^5,.*,true,111111$/.test(back) && await g(() => game.luna.site.built && game.gun.free), back)
  },
  async () => {
    const p = await page(), g = (f, a) => p.evaluate(f, a); await g(() => enter())
    for (let up = 0; up < 6; up++) {
      const r = await g(up => { on(up); job('build'); lift(); const during = [game.haul.what, game.raise.n, game.career.data.up].join(); let t = 0; while (game.raise.n && t < 5000) { game.step(); t++ } run(200); return { during, s: t / 60, end: sky(), up: game.career.data.up, dead: game.dead, on: game.haul.on } }, up)
      const r2 = await g(up => { on(up); job('build'); lift(); run(20); game.act('KeyE'); const still = game.raise.n; run(20); game.act('KeyE'); run(200); return { still, end: sky(), up: game.career.data.up, on: game.haul.on } }, up)
      ok(`launch ${up + 1}: a scene of 20 to 40 seconds, then it is there`, r.during === `raise,${up + 1},${up + 1}` && r.s > 15 && r.s < 41 && r.up === up + 1 && !r.on && !r.dead && r.end.startsWith(`${up},1,`), r)
      ok('  one press asks, two skip, and it ends the same', r2.still === up + 1 && r2.end === r.end && r2.up === r.up && !r2.on, r2)
    }
  },
  async () => {
    const p = await page(), g = (f, a) => p.evaluate(f, a); await g(() => enter()); await g(() => { on(2); job('build'); lift(); run(60) }); const up = await g(() => game.career.data.up); await p.reload()
    ok('it counts before the scene is over', up === 3 && await p.evaluate(() => { game.auto = false; document.getElementById('t-career').click(); const c = game.career.data; [...document.querySelectorAll('#office button')].find(b => b.textContent === 'Continue').click(); document.getElementById('office').close(); game.flyJob({ kind: 'sat', at: {}, ride: 15, pay: 1, title: 'x', who: 'vale' }); for (let i = 0; i < 5; i++) game.step(); return c.up + ' ' + game.halo.station.built }) === '3 2', up)
  },
  async () => {
    const p = await page(), g = (f, a) => p.evaluate(f, a); await g(() => enter())
    const land = up => g(up => { on(up); job('dock', 14); run(3); const f = game.f, h = game.halo; f.reset(h.place(0, 24, 1000), h.station.a); f.vel.set(0, 0, -110).applyQuaternion(f.q); f.speed = 110; let n = 0
      while (!f.landed && !game.dead && n++ < 1500) { const z = h.local(f.pos, f.pos.clone()).z, m = h.place(0, -1, Math.min(560, z - 260)).sub(f.pos).normalize(); f.q.slerp(f.q.clone().setFromUnitVectors(f.pos.clone().set(0, 0, -1), m), .06); f.throttle = .125; game.step() } f.q.normalize(); for (let i = 0; i < 900; i++) { f.throttle = 0; game.step() } game.keys.clear(); run(120); return { landed: f.landed, dead: !!game.dead, cash: game.career.data.cash, strip: h.onStrip(f.pos) } }, up)
    const yes = await land(6); ok('the Starling lands on Halo and gets paid', yes.landed && yes.strip && !yes.dead && yes.cash > 0, yes); const half = await land(3); ok('and on a Halo that is only half built', half.landed && half.strip, half)
    const none = await land(1); ok('there is nothing to land on before that', !none.strip && !none.landed, none)
  }
]
await Promise.all(parts.map((f, i) => only === undefined || +only === i ? f() : 0)); await b.close(); console.log('failures', fail)
