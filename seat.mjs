// First person on the phone: the thumb works from the pilot's seat. Sideways rolls that way for as long as it is held, up keeps pulling, upside down included.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => ok('no page error', false, e.message))
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(500)
await p.evaluate(() => {
  game.play(0); game.auto = false; game.levelling.on = true; const f0 = () => game.f
  window.start = (h = 900) => { game.airborne(); const f = f0(); f.reset(f.pos.clone().set(1800, h, 1500), 0); game.pad.x = game.pad.y = 0; game.cockpit = true; for (let i = 0; i < 40; i++) game.step(); window.up = f.pos.clone() }
  // Holds the thumb (x right, y up) and adds up what the pilot feels: roll to the right and nose up, in degrees, and how often the roll changed its mind
  window.hold = (x, y, secs) => { const f = f0(), r = { roll: 0, pitch: 0, turns: 0, least: 9, low: 1e9 }; let last = 0; game.pad.x = x; game.pad.y = -y
    for (let i = 0; i < secs * 60 && !game.dead; i++) { game.step(); r.roll += f.rr / 60 * 57.3; r.pitch += f.pr / 60 * 57.3; const s = Math.abs(f.rr) > .25 ? Math.sign(f.rr) : 0; if (s && last && s !== last) r.turns++; if (s) last = s; up.set(0, 1, 0).applyQuaternion(f.q); r.least = Math.min(r.least, up.y); r.low = Math.min(r.low, f.pos.y) }
    up.set(0, 1, 0).applyQuaternion(f.q); game.pad.x = game.pad.y = 0; for (const k in r) r[k] = Math.round(r[k] * 100) / 100; return { ...r, canopy: +up.y.toFixed(2), bank: Math.round(f.bank * 57.3), dead: !!game.dead, y: Math.round(f.pos.y) } }
})
const go = (...steps) => p.evaluate(s => { start(s[0]); return s.slice(1).map(a => hold(...a)) }, steps); let r
r = await go(900, [1, 0, 4]); ok('holding right keeps rolling right', r[0].roll > 300 && !r[0].turns, r)
r = await go(900, [-1, 0, 4]); ok('holding left keeps rolling left', r[0].roll < -300 && !r[0].turns, r)
r = await go(900, [1, 0, .75], [0, .7, 1.2]); ok('banked, up pulls the nose without rolling back', Math.abs(r[1].roll) < 18 && r[1].pitch > 25, r)
r = await go(900, [0, .8, 9]); ok('up keeps going right over', r[0].pitch > 330 && Math.abs(r[0].roll) < 25, r)
r = await go(900, [1, 0, 1.6], [0, 0, 3]); ok('let go upside down and it stays that way', r[1].canopy < -.7, r)
r = await go(900, [1, 0, 1.6], [0, .8, 1.5]); ok('upside down, up still pulls the nose', r[1].pitch > 60 && Math.abs(r[1].roll) < 18, r)
r = await go(900, [1, 0, .06], [0, 0, 4]); ok('let go near level and the wings settle', Math.abs(r[1].bank) < 6, r)
r = await go(900, [.6, .6, 2]); ok('a diagonal rolls and pulls together', r[0].roll > 40 && r[0].pitch > 40 && !r[0].turns, r)
r = await go(900, [0, -1, 1.5]); ok('down pushes', r[0].pitch < -20, r)
for (const h of [60, 120, 200, 350, 600]) for (const [n, ...a] of [['down', [0, -1, 9]], ['down right', [.7, -.7, 9]], ['right', [1, 0, 9]], ['up', [0, 1, 12]], ['upside down, then nothing', [1, 0, 1.6], [0, 0, 12]], ['upside down, then up', [1, 0, 1.6], [0, 1, 9]], ['on its side, then up', [1, 0, .75], [0, 1, 9]], ['upside down, then down', [1, 0, 1.6], [0, -1, 9]]]) {
  r = await go(h, ...a); if (r.some(k => k.dead)) ok(`${n} from ${h} up stays off the sea`, false, r); else if (r.some(k => k.turns > 6)) ok(`${n} from ${h} up does not wobble`, false, r) }
ok('low flying checked', true)
// Thumb all over the place for four minutes, over the sea
r = await p.evaluate(() => { let n = 7, crashes = 0; const R = () => (n = n * 16807 % 2147483647) / 2147483647 * 2 - 1; start(400); for (let i = 0; i < 240 && game.f.pos.x < 1e9; i++) { if (i % 12 === 0) start(150 + 250 * Math.abs(R())); hold(R(), R(), 1); if (game.dead) { crashes++; start(400) } } return crashes }); ok('wild flying rarely ends in the sea', r < 3, r)
// Landing on the runway from the seat
r = await p.evaluate(() => { const f = game.f; start(200); f.reset(f.pos.clone().set(0, 90, 900), 0); game.updateWorld(f.pos, 0, 999); f.throttle = .2; game.pad.y = .6; let n = 0; while (!f.landed && !game.dead && n++ < 1500) game.step(); game.pad.y = 0; const z = Math.round(f.pos.z); f.throttle = 0; for (let i = 0; i < 400; i++) game.step(); const v = f.v; f.throttle = 1; game.pad.y = -.8; for (let i = 0; i < 360; i++) game.step(); game.pad.y = 0; return { z, v, dead: !!game.dead, off: !f.landed, y: Math.round(f.pos.y) } }); ok('lands and takes off', r.v === 0 && !r.dead && r.off && r.y > 50, r)
console.log('failures', fail); await b.close()
