// The Peregrine: short jumps without rings, its three weapons, how it turns, and when Otis sells it. node peregrine.mjs
import { fresh, PLANES, clean, pack, unpack } from './src/career.js'
import { near } from './src/stars.js'
let fail = 0; const ok = (n, v, x = '') => { if (!v) fail++; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x)) }
{ const p = PLANES.at(-1), c = fresh(), sys = n => Object.fromEntries(near(0).slice(0, n).map(i => [i, { n: 1, left: 0, worlds: {} }]))
  ok('it is the last and dearest plane', p.ride === 22 && PLANES.every(o => o.cost <= p.cost)); c.drive = 4; c.sys = sys(2); ok('two stars are not enough', !p.open(c)); c.sys = sys(3); ok('three are', p.open(c)); c.drive = 3; ok('not without the hyperdrive', !p.open(c))
  c.drive = 4; c.own.push(22); c.at = 22; ok('the save and its code keep it', clean(c)?.own.includes(22) && unpack(pack(c))?.at === 22) }
{ const { Flight, JETS } = await import('./src/flight.js'), { Vector3 } = await import('three'), f = new Flight(JETS[22]); f.reset(new Vector3(0, 800, 0), 0); const go = (o, n) => { for (let k = 0; k < n; k++) f.step({ pitch: 0, roll: 0, yaw: 0, throttle: 1, ...o }) }; for (let k = 0; k < 40; k++) { go({}, 45); f.pos.y = 800 }
  const M = f.speed / 222; go({ roll: 1 }, 24); let a = 0, p = f.vel.clone().normalize(); for (let k = 0; k < 180; k++) { go({ pitch: 1 }, 1); const q = f.vel.clone().normalize(); a += q.angleTo(p); p = q }
  ok('low down it flies about Mach 1.2, and turns round in two seconds without slowing much', M > 1.12 && M < 1.28 && a > 4.2 && f.speed / 222 > M * .8, [M, a, f.speed / 222]) }
const src = (await import('fs')).readFileSync('planet.mjs', 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)), { chromium } = (await import('module')).createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), open = new Function('b', 'ok', cut('const open = async', 'const shot =') + '; return open')(b, ok)
const p = await open(), g = (f, a) => p.evaluate(f, a); let r
await g(() => {
  window.up = i => { game.setRide(i); const f = game.f; f.reset(V(0, 150000, 0), 0); f.wheels = f.landed = false; f.throttle = .5; steps(20) }
  window.aim = () => { const f = game.f; f.q.setFromUnitVectors(V(0, 0, -1), game.heading()); f.throttle = 1 }
  window.jump = () => { let k = 0; while (game.warp.to && k++ < 900) { if (!game.warp.stage) aim(); steps(1) } return [game.stars.sky.at, k] }
  window.arm = (i, n) => { game.setRide(22); const f = game.f; game.fx.foes.length = 0; f.reset(V(0, 1500, 0), 0); f.wheels = f.landed = false; for (let k = 0; k < n; k++) game.fx.foes.push({ foe: true, p: f.pos.clone().add(V((k - n / 2) * 50, k % 2 * 40, -650)), v: V(0, 0, -140), hp: 10, f: null, t: 0, side: 1, z: 1, o: { quaternion: f.q.clone(), visible: true } }); game.fx.swapTo(i); for (let k = 0; k < 60; k++) game.fx.stepFx(1 / 60, f, true, false, f.pos); return f }
})
const stars = near(0, .9), far = near(0).find(i => !stars.includes(i))
r = await g(id => { game.course(null); up(22); game.course(id); aim(); steps(200); const l = [game.warp.ready, game.warp.spin]; game.course(null); return l }, far); ok('a star the Starling reaches is too far for it', r.join() === 'false,0', r)
r = await g(id => { up(22); game.course(id); aim(); steps(30); const o = game.warp.out; const [at, k] = jump(); steps(60); return [at, k, o, game.warp.out, game.dead, game.f.speed > 0] }, stars[0]); ok('a near one it jumps to, with no rings', r[0] === stars[0] && r[1] < 460 && r[2] === 0 && r[3] === 0 && !r[4], r)
r = await g(() => { up(22); game.course(0, 0); return jump() }); ok('and back again', r[0] === 0, r)
r = await g(() => { const turn = i => { up(i); const f = game.f, a = V(0, 0, -1).applyQuaternion(f.q); f.throttle = 1; steps(200); const fast = f.speed; a.set(0, 0, -1).applyQuaternion(f.q); let k = 0; game.keys.add('KeyD'); while (k++ < 600 && V(0, 0, -1).applyQuaternion(f.q).angleTo(a) < 1.5) steps(1); game.keys.delete('KeyD'); return [k, fast] }; return [turn(14), turn(22)] }); ok('it turns quicker and flies faster than the Starling', r[1][0] < r[0][0] * .8 && r[1][1] > r[0][1] * 1.2, r)
const left = await g(() => { const l = []; for (const i of [0, 1, 2]) { const f = arm(i, i ? 5 : 12), aim = f.pos.clone().add(V(0, 10, -640)); game.fx.fireMissile(f, aim, null); const n = game.fx.foes.slice(); for (let k = 0; k < 420; k++) { for (const e of n) e.p.addScaledVector(e.v, 1 / 60); game.stepArms(1 / 60, true); game.fx.stepFx(1 / 60, f, true, false, f.pos); f.pos.addScaledVector(f.vel, 1 / 60) } l.push(n.filter(e => e.hp > 0).length) } game.fx.foes.length = 0; return l })
ok('one HYDRA takes twelve, one LANCE five, and the VOID all that are near', left[0] < 2 && left[1] === 0 && left[2] === 0, left)
r = await g(() => { up(22); game.fx.player.hp = 100; game.shield.left = 0; for (let i = 0; i < 20; i++) game.fx.hurt(9, game.f, game.f.pos.clone().add(V(4, 0, 0))); return game.fx.player.hp }); ok('twenty hits without a shield and it still flies', r > 20, r)
await b.close(); console.log('failures', fail)
