// Point to fly: whichever way the thumb points, the path across the screen must bend that way, from level flight and from a bank.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true })).newPage(); p.on('pageerror', e => ok('no page error', false, e.message))
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(500)
await p.evaluate(() => {
  game.play(0); game.auto = false
  // Fly for a while with the thumb held and see where the jet moved to on a camera that stays where it was
  window.fly = (ride, x, y, bank, secs, h = 900) => {
    if (game.f.spec !== window.last) { game.setRide(ride); window.last = game.f.spec }
    game.airborne(); const f = game.f; f.reset(f.pos.clone().set(window.T === 1 ? 6000 : 1800, h, 900), 0); if (window.T) f.throttle = window.T; game.pad.x = game.pad.y = 0
    if (bank) { game.pad.x = bank; for (let i = 0; i < 90; i++) game.step() } else for (let i = 0; i < 20; i++) game.step()
    const v = f.vel.clone().normalize(), side = v.clone().set(-v.z, 0, v.x).normalize(), over = side.clone().cross(v); let push = 0, most = 0, low = 1e9
    game.pad.x = x; game.pad.y = -y
    for (let i = 0; i < secs * 60; i++) { game.step(); push = Math.min(push, f.g); most = Math.max(most, Math.abs(f.bank)); low = Math.min(low, f.pos.y); if (game.dead) break }
    const w = f.vel.clone().normalize(); game.pad.x = game.pad.y = 0
    return { x: w.dot(side), y: w.dot(over), push, most, low, dead: !!game.dead }
  }
})
const s = Math.SQRT1_2, WAYS = { up: [0, .85], 'up right': [s, s], right: [1, 0], 'down right': [s, -s], down: [0, -1], 'down left': [-s, -s], left: [-1, 0], 'up left': [-s, s] }
for (const ride of [0, 1]) for (const [from, bank] of [['level', 0], ['banked right', .8], ['banked left', -.8]]) for (const [n, [x, y]] of Object.entries(WAYS)) {
  const r = await p.evaluate(a => fly(...a), [ride, x, y, bank, 1.5]), off = Math.abs(Math.atan2(r.x * y - r.y * x, r.x * x + r.y * y)) * 57.3
  ok(`jet ${ride} ${from}: ${n}`, off < 32 && Math.hypot(r.x, r.y) > .2, `off by ${off.toFixed(0)} deg, moved ${Math.hypot(r.x, r.y).toFixed(2)}, bank to ${(r.most * 57.3).toFixed(0)}, least g ${r.push.toFixed(1)}`)
  if (n.startsWith('down ')) ok('  goes past the vertical and never pushes', r.most > 1.6 && r.push > -.3)
}
for (const [ride, T] of [[0, .55], [0, 1], [1, 1], [6, 1]]) for (const h of T < 1 ? [40, 80, 120, 150, 200, 300] : [80, 300, 700]) for (const [n, [x, y]] of Object.entries(WAYS)) if (y < 0 || !y) { const r = await p.evaluate(([T, ...a]) => { window.T = T; const r = fly(...a); window.T = 0; return r }, [T, ride, x, y, 0, 8, h]); if (r.dead || r.low < (T < 1 ? 2 : 1)) ok(`jet ${ride}, throttle ${T}, from ${h} up, ${n} stays off the sea`, false, JSON.stringify(r)) }
ok('ground protection checked', true)
// A small push already turns, and letting go keeps the climb or dive for a moment before it drifts back to level
{ const r = await p.evaluate(() => fly(0, .3, 0, 0, 3)); ok('a small push turns', Math.asin(r.x) > .35, (Math.asin(r.x) * 57.3 | 0) + ' deg in 3 s') }
await p.evaluate(() => { game.levelling.on = true }) // map.mjs has the other way
for (const y of [.45, -.45]) {
  const r = await p.evaluate(y => { fly(0, 0, y, 0, 2); const a = [], f = game.f; for (const n of [0, 60, 540]) { for (let i = 0; i < n; i++) game.step(); a.push(+(f.vel.y / f.speed).toFixed(2)) } return a }, y)
  ok(`let go at ${y}: holds, then levels`, r[1] / r[0] > .55 && Math.abs(r[2]) < .06, r.join(' '))
}
// The throttle is the player's alone: hard turns, climbs, dives and letting go never move it
for (const seat of [0, 1]) { const r = await p.evaluate(seat => { const f = game.f; game.airborne(); f.reset(f.pos.clone().set(1800, 900, 900), 0); f.throttle = .6; game.cockpit = !!seat; const out = []; for (const [x, y] of [[1, 0], [-1, .3], [0, -.6], [0, .5], [0, 0], [.7, -.7]]) { game.pad.x = x; game.pad.y = y; for (let i = 0; i < 90; i++) game.step(); out.push(f.throttle) } game.pad.x = game.pad.y = 0; game.cockpit = false; return { out, dead: !!game.dead } }, seat); ok(`the throttle stays put${seat ? ' in the cockpit' : ''}`, !r.dead && r.out.every(v => v === .6), JSON.stringify(r)) }
// The carrier: hold the thumb down towards it, then let go or keep holding
for (const [y, z, h] of [[.5, 400, 110], [.8, 300, 120], [1, 300, 120], [.35, 500, 100], [.6, 700, 200]]) {
  const r = await p.evaluate(([y, z, h]) => { const f = game.f; game.airborne(); f.reset(f.pos.clone().set(1844, h, z), 0); game.updateWorld(f.pos, 0, 999); game.fx.player.hp = 40; f.throttle = .2; game.pad.x = 0; game.pad.y = y; let n = 0; while (!f.landed && !game.dead && n++ < 1500) game.step(); const at = [Math.round(f.pos.z), +f.pos.y.toFixed(1), Math.round(f.speed)]; game.pad.y = 0; for (let i = 0; i < 260; i++) game.step(); const stood = [f.landed, f.v, Math.round(game.fx.player.hp)]; f.throttle = 1; game.pad.y = -.8; for (let i = 0; i < 300; i++) game.step(); game.pad.y = 0; return { at, stood, dead: !!game.dead, up: !f.landed && f.pos.y > 60 } }, [y, z, h])
  ok(`carrier with the thumb at ${y} from ${h} up`, r.stood[0] && !r.stood[1] && r.stood[2] > 90 && r.up && !r.dead, JSON.stringify(r))
}
// Out in space the thumb takes it right over, and it stays the way it was left. Near a landing place it comes the right way up again
{ const r = await p.evaluate(() => { game.showTitle(); game.play(14); game.auto = false; const f = game.f, V = (x, y, z) => f.pos.clone().set(x, y, z), top = () => +V(0, 1, 0).applyQuaternion(f.q).y.toFixed(2), run = (x, y, n) => { game.pad.x = x; game.pad.y = -y; let low = 1, turned = 0; const was = V(0, 0, 0); for (let i = 0; i < n; i++) { was.set(0, 0, -1).applyQuaternion(f.q); game.step(); turned += was.angleTo(V(0, 0, -1).applyQuaternion(f.q)); low = Math.min(low, top()) } game.pad.x = game.pad.y = 0; return [low, turned] }
  game.airborne(); f.wheels = f.landed = false; f.reset(V(60000, 90000, 60000), 0); f.throttle = .5; run(0, 0, 30); const loop = run(0, 1, 420), a = []; f.reset(V(60000, 90000, 60000), 0); f.throttle = .5; run(0, 0, 30); run(0, 1, 165); a.push(top()); run(0, 0, 120); a.push(top()); const cam = +V(0, 1, 0).applyQuaternion(game.camera.quaternion).y.toFixed(2); const x = V(1, 0, 0).applyQuaternion(f.flat), n0 = V(0, 0, -1).applyQuaternion(f.q); run(.6, 0, 40); const right = V(0, 0, -1).applyQuaternion(f.q).sub(n0).dot(x)
  f.reset(V(60000, 90000, 60000), 0); f.throttle = .5; f.startBarrel(1); run(0, 0, 90); const once = top(); f.startBarrel(1); run(1, 0, 100); const roll = [run(1, 0, 90)[0], once, top()], h = roll[2]; run(0, 0, 100); roll.push(+(top() - h).toFixed(2)); f.reset(V(60000, 90000, 60000), 0); f.throttle = .5; run(0, 1, 165); f.pos.set(20000, 400900, 20000); run(0, 0, 150); return { loop, a, cam, right, roll, back: top() } })
  ok('space: a held thumb loops right over', r.loop[0] < -.9 && r.loop[1] > 6, JSON.stringify(r)); ok('  let go upside down it stays there, and so does the view', r.a[0] < -.6 && r.a[1] < -.6 && r.cam < -.5); ok('  right is still right on the screen', r.right > .2); ok('  a barrel roll comes back round, and goes on for as long as the thumb is held', r.roll[0] < -.9 && r.roll[1] > .95 && Math.abs(r.roll[3]) < .4); ok('  close to the ground it comes upright by itself', r.back > .8) }
// All the way up, straight from the runway: no loop into the ground, and the space plane keeps climbing until it is in space
for (const [ride, secs] of [[0, 40], [1, 40], [6, 40], [8, 40], [14, 60], [18, 70]]) {
  const r = await p.evaluate(([ride, secs]) => { game.showTitle(); game.play(ride); game.auto = false; const f = game.f; f.throttle = 1; game.pad.x = 0; let n = 0, top = 0; while (n++ < secs * 60 && !game.dead && !f.space) { game.pad.y = -1; game.step(); top = Math.max(top, f.pos.y) } game.pad.y = 0; return { dead: !!game.dead, space: f.space, top: Math.round(top) } }, [ride, secs])
  ok(`${ride} with the thumb all the way up`, !r.dead && r.top > 300 && (ride !== 14 && ride !== 18 || r.space), JSON.stringify(r))
}
// Pointed roughly at the station or the moon base, and then hands off
for (const [name, x, y, z, keys] of [['station', 900, 700, 6000], ['station', -600, -900, 5000], ['moon', 700, 900, 5000], ['station', 900, 700, 6000, 1], ['moon', 700, 900, 5000, 1]]) {
  const r = await p.evaluate(([name, x, y, z, keys]) => { game.showTitle(); game.play(14); game.auto = false; game.quest.hold = true; for (let i = 0; i < 3; i++) game.step(); const f = game.f, V = (x, y, z) => f.pos.clone().set(x, y, z), s = name === 'station'; f.landed = false; f.reset(s ? game.halo.place(x, y, z) : V(x, 400000 + y, z), 0); f.landed = false; f.q.setFromRotationMatrix(game.camera.matrixWorld.clone().lookAt(f.pos, s ? game.halo.place(0, 0, 0) : V(0, 400000, 0), V(0, 1, 0))); f.vel.set(0, 0, -400).applyQuaternion(f.q); f.speed = 400; f.throttle = 1; game.pad.x = game.pad.y = 0; let n = 0; if (keys) { game.pad.hands = true } while (!f.landed && !game.dead && n++ < 4800) game.step(); game.pad.hands = false; return { landed: f.landed, dead: !!game.dead, sec: Math.round(n / 60) } }, [name, x, y, z, keys])
  ok(`lines itself up with the ${name} from ${x}${keys ? ', keys' : ''}`, r.landed && !r.dead, JSON.stringify(r))
}
// With keys or a controller up on the stick is up for the pilot, from behind too: on its back that is down on the screen. Mitch wants the turned-round stick on phones only
for (const [seat, back, way] of [[0, 0, 1], [0, 1, -1], [1, 0, 1], [1, 1, -1]]) {
  const r = await p.evaluate(([seat, back]) => { game.showTitle(); game.play(0); game.auto = false; const f = game.f; f.landed = false; f.reset(f.pos.clone().set(0, 1500, 0), 0); f.landed = false; game.pad.hands = true; game.cockpit = !!seat; for (let i = 0; i < 5; i++) game.step(); if (back) f.q.setFromAxisAngle(f.pos.clone().set(0, 0, 1), Math.PI); const d = k => { const q = f.q.clone(), v = f.vel.clone(), p = f.pos.clone(); if (k) game.keys.add(k); for (let i = 0; i < 30; i++) game.step(); game.keys.delete(k); const y = f.vel.y; f.q.copy(q); f.vel.copy(v); f.pos.copy(p); f.pr = f.rr = f.yr = 0; for (let i = 0; i < 2; i++) game.step(); return y }; const up = d('KeyS'), down = d('KeyW'); let over = 0, was = 1; if (!back) { game.keys.add('KeyS'); for (let i = 0; i < 700; i++) { game.step(); const y = f.pos.clone().set(0, 1, 0).applyQuaternion(f.q).y; if (was < 0 && y >= 0) over++; was = y } game.keys.delete('KeyS') } game.pad.hands = false; game.cockpit = false; return { up, down, over } }, [seat, back])
  ok(`${seat ? 'from the seat' : 'from behind'}, ${back ? 'on its back' : 'upright'}`, Math.sign(r.up - r.down) === way && (back || r.over > 0), JSON.stringify(r))
}
{ // the thumb, with the stick that rolls, and a controller on the same phone
  const r = await p.evaluate(() => { game.showTitle(); game.play(0); game.auto = false; const f = game.f, go = pad => { f.landed = false; f.reset(f.pos.clone().set(0, 1500, 0), 0); f.landed = false; for (let i = 0; i < 5; i++) game.step(); f.q.setFromAxisAngle(f.pos.clone().set(0, 0, 1), Math.PI); if (pad) game.gp.y = 1; else game.pad.y = -1; for (let i = 0; i < 30; i++) game.step(); game.pad.y = game.gp.y = 0; return f.vel.y }, was = game.saved.direct; game.saved.direct = true; game.pad.hands = false; const thumb = go(); game.gp.name = 'Xbox'; const stick = go(1); game.gp.name = ''; game.saved.direct = was; return { thumb, stick } })
  ok('on its back a thumb up climbs, a controller stick up dives', r.thumb > 0 && r.stick < 0, JSON.stringify(r))
}
console.log('failures', fail); await b.close()
