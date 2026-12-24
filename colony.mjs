// The colony: every step of it, the save, the escort won and lost, the first field, the Wren, and all of it on a phone. node colony.mjs [0-3] for one part
import { createRequire } from 'module'
import * as C from './src/career.js'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let bad = 0; const ok = (name, yes, more = '') => { if (!yes) bad++; console.log(yes ? 'ok  ' : 'FAIL', name, yes ? '' : typeof more === 'string' ? more : JSON.stringify(more)) }
const PHONES = [['on its side', { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }], ['upright', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true }]]
const open = async (o = {}, career) => {
  const p = await (await b.newContext({ viewport: { width: 960, height: 540 }, ...o })).newPage(); p.on('pageerror', e => ok('no errors', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && ok('nothing in the console', false, m.text().slice(0, 400)))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto('file:///root/jet/dist/index.html', { timeout: 90000 }); if (career) await enter(p)
  await p.evaluate(career => {
    game.auto = false; if (!career) { game.play(14); game.setHeat(0); game.quest.hold = true }
    window.V = (x, y, z) => game.f.pos.clone().set(x, y, z); window.steps = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
    window.high = () => game.f.pos.y - game.floor(); window.calm = () => { game.meteors.wait = 1e9; game.meteors.left = 0 }
    window.put = (x, h, z, v, dive = 0) => { const f = game.f; f.landed = false; f.reset(V(x, 400000 + game.lunar(x, z) + h, z), 0); f.q.setFromAxisAngle(V(1, 0, 0), dive); f.vel.set(0, 0, -v).applyQuaternion(f.q); f.speed = v; f.throttle = Math.sqrt(v / 900) }
    window.onMoon = () => { const f = game.f; f.reset(V(0, 400000 + f.spec.stand, 640), 0); f.settle(0); steps(30) }
    window.ride = () => { let n = 0; while (game.gun.on && !game.dead && n++ < 4000) steps(1); return n / 60 }
    window.rich = o => { const c = game.career.data; Object.assign(c, { day: 13, flights: 60, own: [7, 8, 12, 13, 10, 1, 15, 14, 18, 19], at: 14, ch: 4, up: 6, moon: 6, ...o }); c.met.vale = 1; c.seen.push('vale') }
    window.job = (kind, ride) => { game.flyJob({ kind, at: {}, ride, pay: 1000, title: 'x', who: 'vale' }); steps(150) }
  }, career); return p
}
const enter = p => p.evaluate(async () => {
  game.auto = false; document.getElementById('t-career').click(); const go = document.querySelector('[data-do=start]') ?? [...document.querySelectorAll('button')].find(e => /continue/i.test(e.textContent)); go?.click()
  for (let i = 0; i < 90 && game.story.open; i++) { document.getElementById('c-a').click(); await new Promise(r => setTimeout(r, 190)) } document.getElementById('office').close()
})
const start = async (col, o = {}, more = {}) => { const p = await open(o, true); await p.evaluate(([col, more]) => { rich({ ch: 6, own: [7, 8, 12, 13, 10, 1, 15, 14, 18, 19, 20], worlds: { 1: { name: 'RUST', scan: 7, odd: true, beacon: [300, -400], col, ...more } } }); calm(); game.setHeat(0)
  window.w = () => game.career.data.worlds[1]; window.back = () => { let k = 0; while (game.career.job && k++ < 3000) steps(1); const o = document.getElementById('office').open; document.getElementById('office').close(); return o }
  window.beside = (x = -260, y = 120, z = 420) => { const c = game.convoy, f = game.f, h = Math.atan2(c.v.x, -c.v.z), p = c.p.clone(); p.x += Math.cos(h) * x - Math.sin(h) * z; p.y += y; p.z += Math.sin(h) * x + Math.cos(h) * z; f.pos.copy(p); f.vel.copy(c.v); f.speed = f.vel.length(); f.q.setFromUnitVectors(V(0, 0, -1), c.p.clone().sub(p).normalize()) }
  window.away = () => { job('convoy', 14); game.act('KeyH'); const s = ride(); steps(30); return s }
}, [col, more]); return p }
const OLD = 'fmPgGZLoTzmYaV9BdLCu7joCAi73mKoD72fPbokU'
const part = process.argv[2], want = n => part === undefined || +part === n
if (want(0)) {
  const p = await start(0), g = (f, a) => p.evaluate(f, a)
  const board = () => g(() => { game.openOffice('board'); const k = game.office.tickets.map(t => [t.kind, t.ride, t.pay, t.title]); document.getElementById('office').close(); return k })
  for (const [i, kind] of ['goods', 'goods', 'goods', 'goods', 'hull', 'board', 'convoy', 'field'].entries()) { await g(i => { w().col = i }, i); const r = await board(); ok(`step ${i}: ${kind} is on the board and nothing after it`, r.some(k => k[0] === kind && k[2] >= 100000) && r.filter(k => ['goods', 'hull', 'board', 'convoy', 'field', 'trade', 'second'].includes(k[0])).length === 1, r) }
  await g(() => { w().col = 8; game.career.data.seen.push('field') }); let r = []; for (const d of [12, 13, 14]) { await g(d => { game.career.data.day = d }, d); r.push(...await board()) } ok('afterwards trade, and now and then the second ship', r.some(k => k[0] === 'trade' && k[2] > 100000) && r.some(k => k[0] === 'second'), r)
  await g(() => { game.career.data.own = [7, 15] ; game.career.data.at = 7; w().col = 0 }); r = await board(); ok('without a plane for it the ticket says which one', r.some(k => k[0] === 'goods' && k[1] === undefined), r)
  const c = C.fresh(), at = { name: 'RUST', scan: 7, odd: true, beacon: [300, -400] }; c.own = [7, 11, 14, 20]; c.worlds[1] = { ...at, col: 8, hurt: 39, town: 12 }; const code = C.pack(c), d = C.unpack(code)
  ok('the save code brings the colony back', JSON.stringify(d?.worlds[1]) === JSON.stringify(c.worlds[1]) && d.own.join() === c.own.join(), [code, d]); c.worlds[1] = at; ok('a world without one too', JSON.stringify(C.unpack(C.pack(c))?.worlds[1]) === JSON.stringify(at)); c.worlds[1] = { ...at, col: 8, hurt: 64, town: 0 }; ok('nonsense does not get in', C.clean(c) === null)
  const was = C.unpack(OLD); ok('a code from before there were colonies still works', was?.cash === 456789 && was.worlds[1].name === 'RUST' && was.own.includes(11), was); await p.close()
}
if (want(1)) {
  const p = await start(0), g = (f, a) => p.evaluate(f, a); let r
  for (const ride of [14, 18, 14, 18]) {
    r = await g(ride_ => { const was = w().col ?? 0; job('goods', ride_); const up = game.f.pos.y > 390000 && game.canRail(game.f); game.act('KeyH'); ride(); const at = game.colonyAt(); put(at.x + 40, 300, at.z + 400, 90); steps(20); const ready = game.tow.ready; game.act('KeyH'); steps(230); const col = w().col; steps(400); const cash = game.career.data.cash; return { was, up, ready, col, office: back(), home: game.globe.i === 0 && game.f.pos.y < 100, paid: game.career.data.cash > cash - 1 && cash > 0, bits: 0 } }, ride)
    ok(`delivery ${r.was + 1} in ride ${ride}: from the moon, dropped, built, home and paid`, r.up && r.ready && r.col === r.was + 1 && r.office && r.home && r.paid, r)
  }
  r = await g(() => { game.flyJob({ kind: 'hull', at: {}, ride: 15, pay: 1000, title: 'x', who: 'vale' }); steps(100); game.f.stage = 4; game.haul.t = 0; game.haul.what = 'raise'; steps(200); const n = game.raise.n, col = w().col; while (game.raise.n) steps(1); return [n, col, back()] }); ok('one launch and the ship is put together at Halo', r[0] === 14 && r[1] === 5, r)
  r = await g(() => { job('board', 14); const f = game.f, tag = game.quest.mark.tag; f.pos.z = -380; steps(700); const t2 = game.quest.mark.tag; f.landed = false; const s = game.halo.station, q = game.halo.place(0, f.spec.stand, 100); f.reset(q, s.a); f.settle(s.a); steps(60); return [tag, t2, w().col] }); ok('the families walk to the plane, and it takes them to Halo', r.join() === 'FAMILIES,HALO,6', r)
  r = await g(() => { back(); w().col = 8; w().town = 0; game.career.data.seen.push('field'); job('trade', 14); game.act('KeyH'); ride(); const at = game.colonyAt(); put(at.x + 40, 300, at.z + 400, 90); steps(20); game.draw(); const n = game.town.children.length; game.act('KeyH'); steps(230); game.draw(); return [w().town, w().col, game.town.children.length > n] }); ok('trade makes the town grow while you watch', r.join() === '1,8,true', r)
  r = await g(() => { const f = game.f, at = game.colonyAt(); game.back?.(); put(at.x + 2, 20, at.z + 60, 90); steps(120); return game.dead > 0 }); ok('flying into a dome ends the flight', r); await p.close()
}
if (want(2)) {
  const p = await start(6), g = (f, a) => p.evaluate(f, a); let r
  r = await g(() => { job('convoy', 14); game.draw(); const z = [game.convoy.stage, game.canRail(game.f)]; game.act('KeyH'); steps(60); const s1 = game.convoy.stage; ride(); steps(5); return [...z, s1, game.convoy.stage, game.globe.i, game.f.pos.distanceTo(game.convoy.p) | 0, game.quest.mark.tag] }); ok('the ship goes down the rail first and waits at the other end', r.slice(0, 5).join() === '0,true,1,2,1' && r[5] < 2500 && r[6] === 'HOMES 100', r)
  r = await g(() => { const f = game.f; steps(200); const n = game.convoy.wing.length; beside(); f.throttle = 1; steps(120); const d = f.pos.distanceTo(game.convoy.p); beside(0, 0, 0); steps(3); const dead = game.dead > 0; steps(500); return [n, d | 0, dead, game.dead > 0, game.f.pos.distanceTo(game.convoy.p) | 0, game.convoy.stage] }); ok('flying into it ends the flight, and you start again next to it', r[2] && !r[3] && r[4] < 2600 && r[5] === 2, r)
  r = await g(() => { const c = game.convoy; let k = 0; while (c.t < 60 && k++ < 9000) { beside(); game.fx?.repair; steps(1) } const n = c.wing.filter(o => o.on).length; for (const o of c.wing) if (o.on) o.hp = 0; steps(3); return [n, c.wing.filter(o => o.on).length] }); ok('three raiders come, and they can be shot', r.join() === '3,0', r)
  r = await g(() => { const c = game.convoy; let k = 0; while (c.t < 128 && k++ < 9000) { beside(); for (const o of c.wing) if (o.on) o.hp = 0; game.meteors.pile.forEach(m => { if (m.on) { m.big = 0; m.hp = 0 } }); steps(1) } const n = c.bays.filter(o => o.on).length; steps(1); for (const o of c.bays) o.hp = 0; steps(3); return [n, c.mother === null, c.stage] }); ok('the mothership has four doors, and without them it is gone', r.join() === '4,true,2', r)
  r = await g(() => { const c = game.convoy; c.harm = [0, 0, 0]; let k = 0; while (c.stage === 2 && k++ < 16000) { if (k % 2) beside(); for (const o of c.wing) if (o.on) o.hp = 0; c.u = Math.max(c.u, .98); steps(1) } const n = game.raise.n; while (game.raise.n) steps(1); const col = w().col, hurt = w().hurt, cash = game.career.data.cash; return [n, col, hurt, back(), game.career.data.cash - 0 > 0, game.globe.i] }); ok('unhurt it lands, everyone gets out and you are home', r.slice(0, 4).join() === '15,7,0,true' && r[4] && r[5] === 0, r)
  r = await g(() => { w().col = 6; w().hurt = 0; game.career.data.cash = 0; away(); const c = game.convoy; c.harm = [3, 3, 3]; c.u = .999; steps(2); let k = 0; while (c.stage === 2 && k++ < 9000) { beside(); steps(1) } while (game.raise.n) steps(1); back(); return [w().col, w().hurt, game.career.data.cash] }); ok('badly hurt it lands as well, and pays less', r.join() === '7,63,400', r)
  r = await g(() => { const f0 = game.where('field', 0, 13, 7); game.flyJob({ kind: 'field', at: f0, ride: 7, pay: 1000, title: 'x', who: 'toby' }); steps(200); const f = game.f, y = f.pos.y; let n = 0; while (f.landed && n++ < 900) steps(1, 'KeyE'); const off = !f.landed; for (let k = 0; k < 10 && w().col < 8; k++) { put(f0.x + 7 + k * 12.5, 22, f0.z + 130, 45); f.throttle = 1; game.act('KeyF'); steps(120); if (w().col < 8) { game.act('KeyF'); steps(110) } } return [off, game.dusting.work.share, w().col, game.dead] }); ok('the Ag Cat takes off in the thin air and dusts the first field', r[0] && r[1] > .9 && !r[3], r)
  r = await g(() => { put(300, 200, 900, 60); steps(300); back(); const col = w().col; game.openOffice('board'); const a = game.story.open; return [col, a, document.getElementById('scene').open] }); ok('then everybody comes to say something', r[0] === 8 && r[1], r)
  r = await p.evaluate(async () => { for (let i = 0; i < 40 && game.story.open; i++) { document.getElementById('c-a').click(); await new Promise(r => setTimeout(r, 190)) } const once = game.career.data.seen.filter(k => k === 'field').length; document.getElementById('office').close(); game.openOffice('board'); return [once, game.story.open] }); ok('once', r.join() === '1,false', r); await p.close()
}
if (want(3)) for (const [name, o] of PHONES) {
  const p = await start(6, o), g = (f, a) => p.evaluate(f, a); let r
  await g(() => { w().col = 6; away() }); const label = () => g(() => [document.getElementById('b-hover').hidden, document.getElementById('b-hover').textContent])
  r = await g(() => { // a thumb that follows a raider and holds the guns
    const c = game.convoy, f = game.f; let k = 0, shot = 0; while (c.t < 56 && k++ < 5000) { game.pad.x = game.pad.y = 0; steps(1) } beside(-300, 150, 700); const before = c.wing.filter(o => o.on).length, up = V(0, 1, 0)
    for (k = 0; k < 2700 && !game.dead && c.wing.some(o => o.on); k++) { const e = c.wing.filter(o => o.on).sort((a, b) => a.p.distanceTo(f.pos) - b.p.distanceTo(f.pos))[0], d = e.p.clone().addScaledVector(e.v.clone().sub(f.vel), e.p.distanceTo(f.pos) / 900).sub(f.pos).normalize().applyQuaternion(f.q.clone().invert()); if (d.z > 0) { d.x = Math.sign(d.x) || 1; d.y = Math.sign(d.y) } f.throttle = e.p.distanceTo(f.pos) > 700 ? 1 : .5; game.pad.x = Math.max(-1, Math.min(1, d.x * 4)); game.pad.y = Math.max(-1, Math.min(1, -d.y * 4)); if (d.z < -.97) game.keys.add('Space'); else game.keys.delete('Space'); if (k % 200 === 0) game.act('KeyF'); steps(1) } game.keys.clear(); game.pad.x = game.pad.y = 0
    return [before, c.wing.filter(o => o.on).length, k / 60 | 0, game.dead > 0, f.pos.distanceTo(c.p) | 0, c.harm] }); ok(`${name}: a thumb can hunt raiders next to the ship`, r[0] > 1 && r[1] < r[0] && r[4] < 4000, r)
  await g(() => { game.draw(); game.draw() }); await p.screenshot({ path: `/root/shots/c6-ph-${name[0]}1.png` })
  await g(() => { game.setRide(20); beside(-300, 100, -1500); steps(20); game.draw() }); r = await label(); ok(`${name}: the Wren has a Drift button in space`, r[0] === false && r[1] === 'Drift', r)
  const box = await p.locator('#b-hover').boundingBox(); r = await g(([x, y]) => { const e = document.getElementById('b-hover'), f = game.f, go = t => e.dispatchEvent(new PointerEvent(t, { pointerId: 5, clientX: x, clientY: y, bubbles: true })); e.setPointerCapture = () => {}; const v = f.vel.clone().normalize(); go('pointerdown'); game.pad.x = 1; steps(90); const held = f.vel.clone().normalize().dot(v), n = V(0, 0, -1).applyQuaternion(f.q).dot(v); game.pad.x = 0; go('pointerup'); steps(90); return [held, n, f.vel.clone().normalize().dot(V(0, 0, -1).applyQuaternion(f.q))] }, [box.x + 5, box.y + 5]); ok(`${name}: held down it keeps going while the nose turns`, r[0] > .99 && r[1] < .5 && r[2] > .98, r)
  await g(() => { game.draw(); game.draw() }); await p.screenshot({ path: `/root/shots/c6-ph-${name[0]}2.png` })
  await g(() => { const c = game.convoy; while (game.dead) steps(1); c.u = .9999; steps(20); while (game.raise.n && game.raise.t < 21) steps(1); game.draw(); game.draw() }); await p.screenshot({ path: `/root/shots/c6-ph-${name[0]}3.png` }); await p.close()
}
await b.close(); console.log('failures', bad); process.exit(bad ? 1 : 0)
