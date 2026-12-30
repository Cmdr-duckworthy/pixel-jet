// Calls for help: ringing out, answering, timing out, and all three jobs done and failed. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
async function open(opt) {
  const c = await b.newContext(opt), p = await c.newPage(); p.setDefaultTimeout(110000)
  p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
  await p.evaluate(() => {
    game.play(0); game.auto = false; game.airborne(); window.Q = game.quest
    window.run = n => { for (let i = 0; i < n; i++) game.step() }
    window.put = (x, y, z, h = 0) => { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.f.throttle = .5; game.updateWorld(game.f.pos, 0, 999) }
    window.start = kind => { Q.stage = null; let n = 0; while (!game.offer(game.f, kind) && n++ < 9); run(30) }
    window.call = kind => { start(kind); game.answer(game.f) }
    window.homes = () => game.chunks.get(Q.town.k).buildings.filter(b => b.alive && b.ny === 1)
  })
  return { p, g: (f, a) => p.evaluate(f, a), shot: async n => { await p.evaluate(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/q-${n}.png` }) } }
}
const { p, g, shot } = await open({ viewport: { width: 1280, height: 720 } })

const quiet = await g(() => { game.daily.up = -1e9; let first = 0; // not the call about the job of the day
  for (let i = 0; i < 60 * 100 && !first; i++) { if (i % 1200 === 0) put(1800, 400, 900); run(1); if (Q.stage) first = i / 60 } return first })
ok('the phone rings by itself after a while', quiet >= 39 && quiet < 95, quiet); await g(() => run(90)); await shot('ring')
const seen = await g(() => ({ far: Math.hypot(Q.mark.p.x - game.f.pos.x, Q.mark.p.z - game.f.pos.z), tag: Q.mark.tag, hidden: document.getElementById('b-comms').hidden })); ok('the town is marked and the phone can be pressed', seen.far > 500 && seen.tag && !seen.hidden, seen)
const out = await g(() => { const e = game.edits.size; run(60 * 32); return [Q.stage, game.fx.foes.length, game.edits.size - e] }); ok('left ringing, nothing happens', out[0] === null && !out[1], out)
ok('and it is put away', await g(() => { run(90); game.draw(); return Q.rise < .02 && document.getElementById('b-comms').hidden }))
await g(() => { put(1800, 400, 900); start('attack') }); await p.keyboard.press('KeyT'); ok('T answers', await g(() => Q.stage) === 'go'); await g(() => run(150)); await shot('talk')
const late = await g(() => { let n = 0; while (Q.stage === 'go' && n++ < 60 * 200) { if (n % 600 === 0) put(1800, 900, 900); if (Math.hypot(game.f.pos.x - Q.town.x, game.f.pos.z - Q.town.z) < 1550) put(Q.town.x + 2500, 900, Q.town.z); run(1) } return [n / 60, Q.stage, Q.text] }); ok('answered and never turned up: they give up', late[0] > 100 && late[0] < 160 && late[1] === 'bye', late)
ok('one at a time, with a pause in between', await g(() => { let n = 0; put(1800, 900, 900); while (Q.stage) run(1); while (!Q.stage && n++ < 9999) { if (n % 900 === 0) put(1800, 900, 900); run(1) } return n > 58 * 60 }))

// Attack
const fight = await g(() => { call('attack'); const t = Q.town; put(t.x, 330, t.z + 900); run(200); return [game.heat.stars > 0, game.fx.foes.length, Q.count, Math.round(Math.max(...game.fx.foes.map(e => Math.hypot(e.p.x - t.x, e.p.z - t.z))))] })
ok('attackers are at the town although nobody is wanted', !fight[0] && fight[1] === fight[2] && fight[1] > 1, fight); await shot('attack')
const saved = await g(() => { for (const e of [...game.fx.foes]) e.hp = 0; run(3); return [Q.stage, Q.text, game.fx.foes.length] }); ok('all shot down: saved', saved[0] === 'bye' && /THANK/.test(saved[1]), saved)
const lost = await g(() => { put(1800, 500, 900); call('attack'); const t = Q.town; let n = 0; while (Q.stage === 'go' && n++ < 60 * 200) { if (n % 200 === 1) { put(t.x, 700, t.z + 700); game.fx.player.hp = 100 } run(1) } return [n / 60, Q.text, game.fx.foes.length] }); ok('left to it, the town is lost, not at once', lost[0] > 50 && /GONE/.test(lost[1]), lost)
const away = await g(() => { let n = 0; const { x, z } = game.f.pos; while (game.fx.foes.some(e => !e.ground) && n++ < 60 * 60) { if (n % 200 === 1) { put(x, 900, z); game.fx.player.hp = 100 } run(1) } return [n / 60, game.fx.foes.map(e => !!e.ground)] }); ok('the jets leave afterwards', away[0] < 59, away)

// Delivery, flown past in a straight line
const got = await g(() => { put(1800, 500, 900); call('parcel'); run(2); const m = Q.mark.p; put(m.x + 20, m.y, m.z + 420, 0); run(60); return Q.mark.tag }); await shot('balloon')
const have = await g(() => { let n = 0; while (Q.mark.tag !== Q.to.name && n++ < 400) run(1); run(20); return [n, Q.mark.tag, Q.to.name, !!game.dead] }); ok('the parcel is caught in passing', have[0] < 400 && have[1] !== got, have); await shot('carry')
const lostIt = await g(() => { game.crash(); run(2); return [Q.stage, Q.mark.tag === Q.town.name] }); ok('a crash puts the parcel back', lostIt[0] === 'go' && lostIt[1], lostIt)
const there = await g(() => { while (game.dead) run(1); const m = Q.mark.p; put(m.x, m.y, m.z + 300); let n = 0; while (Q.mark.tag !== Q.to.name && n++ < 400) run(1); put(Q.to.x, 900, Q.to.z); const y = game.floor(); put(Q.to.x, 900, Q.to.z + 400); put(Q.to.x, Math.max(y + 130, game.floor() + 60), Q.to.z + 400); run(1); return Q.stage }); await g(() => { let n = 0; while (Q.stage === 'go' && n++ < 400 && Math.hypot(game.f.pos.x - Q.to.x, game.f.pos.z - Q.to.z) > 139) run(1); run(25); game.orbit.y = .5; game.orbit.idle = -9; run(1) }); await shot('drop')
const done = await g(() => { let n = 0; while (Q.stage === 'go' && n++ < 900) run(1); return [Q.stage, Q.text, !!game.dead] }); ok('dropped over the other town: delivered', there === 'go' && done[0] === 'bye' && /THANK/.test(done[1]), done)

// Demolition
await g(() => { put(1800, 500, 900); call('wreck'); const t = Q.town; put(t.x, 260, t.z + 520); run(100) }); await shot('wreck')
const all = await g(() => { const n = Q.count, h = homes(); for (const b of h.slice(1)) game.fx.explode(game.f.pos.clone().set(b.x + 7, b.y + 6, b.z + 7), 14); run(2); const one = [Q.stage, Q.count], b = h[0]; game.fx.explode(game.f.pos.clone().set(b.x + 7, b.y + 6, b.z + 7), 14); run(2); return [n, h.length, ...one, Q.stage, Q.text] }); ok('done when the last house is down', all[0] === all[1] && all[2] === 'go' && all[3] >= 1 && all[4] === 'bye' && /PERFECT/.test(all[5]), all)

await g(() => { put(1800, 500, 900); game.cockpit = true; call('wreck'); run(150) }); await shot('cockpit'); await g(() => { game.cockpit = false })
const tank = await g(() => { game.setRide(3); run(60); const r = []; for (let i = 0; i < 12; i++) { Q.stage = null; r.push(game.offer(game.f) && Math.round(Math.hypot(Q.town.x - game.f.pos.x, Q.town.z - game.f.pos.z))) } game.answer(game.f); run(120); return r }); ok('tanks are only called to towns nearby', tank.every(d => d === false || d < 1500), tank); await shot('tank')
ok('no calls in endless mode or the menu', await g(() => { game.setRide(0); start('attack'); game.answer(game.f); game.endless(); run(5); const a = Q.stage; game.showTitle(); return a === null && Q.stage === null }))
for (const [n, w, h] of [['phone', 874, 402], ['small', 667, 375], ['upright', 402, 874]]) {
  const d = await open({ viewport: { width: w, height: h }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }); await d.g(() => { start('parcel'); run(60); game.draw() })
  const hits = await d.g(() => { const r = e => document.getElementById(e).getBoundingClientRect(), c = r('b-comms'); return ['stick', 'b-guns', 'b-missile', 'throttle', 'b-swap'].filter(e => { const o = r(e); return c.left < o.right - 4 && c.right > o.left + 4 && c.top < o.bottom - 4 && c.bottom > o.top + 4 }) }); ok(n + ': clear of the controls', !hits.length, hits)
  const over = await d.g(() => { game.answer(game.f); run(60); game.draw(); const v = game.f.pos.clone().project(game.camera), c = document.getElementById('b-comms').getBoundingClientRect(), x = (v.x + 1) * innerWidth / 2, y = (1 - v.y) * innerHeight / 2; start('parcel'); run(60); game.draw(); return x > c.left - 40 && x < c.right + 40 && y > c.top - 25 && y < c.bottom + 25 }); ok(n + ': unfolded, it does not cover the jet', !over)
  await d.p.locator('#b-comms').tap(); ok(n + ': a tap answers', await d.g(() => Q.stage) === 'go'); await d.g(() => run(150)); await d.shot(n); await d.g(() => { game.cockpit = true; run(60) }); await d.shot(n + '-seat')
}
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
