// Farms, wind turbines, balloons, planes and cities after dark. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text().slice(0, 900)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; window.run = n => { for (let i = 0; i < n; i++) game.step() } })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => { await p.screenshot({ path: `${process.env.HOME}/shots/c-${n}.png` }) }
await g(() => { game.play(0); game.auto = false; game.setWar?.(false); game.setHeat?.(0)
  window.V = (x, y, z) => game.f.pos.clone().set(x, y, z)
  window.go = (x, y, z, h = 0) => { while (game.dead) run(1); game.f.reset(V(x, y, z), h); game.f.throttle = .6; game.updateWorld(game.f.pos, 0, 999); run(2) }
  window.hold = (x, y, z, n) => { for (let i = 0; i < n; i++) { game.f.pos.set(x, y, z); game.f.vel.set(0, 0, -100); game.step() } } // kept in place, for as long as it takes
  window.look = (x, y, z, X, Y, Z, fov = 45) => { const P = game.photo; P.on = true; P.pos.set(x, y, z); const d = [X - x, Y - y, Z - z], l = Math.hypot(...d); P.yaw = Math.atan2(-d[0], -d[2]); P.pitch = Math.asin(d[1] / l); P.fov = fov; game.draw(); P.on = false }
  window.hashSide = o => game.solid(o.px + o.w * 8, o.py + 3, o.pz + o.u * 8) ? -8 : 8
  window.all = () => [...game.folk.groups.values()].flatMap(q => q.list)
  window.at = (o, n) => [...o.instanceMatrix.array.slice(n * 16 + 12, n * 16 + 15)] })


// Farms and turbines
const land = await g(() => { const S = { farms: [], mills: [], bad: [] }
  for (const [x, z] of [[-1500, 1500], [-3000, -3500], [-4500, 2500], [-1200, -6000]]) { go(x, 900, z); for (const c of game.chunks.values()) { const s = c.sites; if (s.farm) { S.farms.push([s.farm.x, s.farm.z]); for (const t of c.trees) if (t.x > s.farm.x && t.x < s.farm.x + 128 && t.z > s.farm.z && t.z < s.farm.z + 96) S.bad.push('tree') } for (const m of s.mills) S.mills.push([m.x, m.y, m.z]) } } return S })
ok('there are farms and turbines, clear of trees', land.farms.length > 6 && land.mills.length > 5 && !land.bad.length, [land.farms.length, land.mills.length, land.bad.length])
const F = land.farms[0], W = land.mills[0]
const farm = await g(([x, z]) => { const y = game.surface(x + 64, z + 48); hold(x + 64, y + 190, z + 260, 30); go(x + 64, y + 190, z + 260); run(5); look(x + 90, y + 55, z + 190, x + 70, y, z + 40, 62); const c = game.country; return [c.barns.count, c.cows.count, c.tractors.count] }, F); await shot('farm'); ok('a farm has it all', farm[0] > 0 && farm[1] >= 8 && farm[2] > 0, farm)
await g(([x, z]) => { const y = game.surface(x + 170, z + 48); look(x + 170, y + 9, z + 100, x + 165, y, z + 48, 50) }, F); await shot('cows')
const trac = await g(([x, z]) => { let jump = 0, out = 0, last; const c = game.country.tractors; const T0 = 1000; for (let i = 0; i < 26000; i += 20) { game.stepCountry(T0 + i / 60, 0, V(x, 100, z), [], []); let a = null; for (let n = 0; n < c.count; n++) { const q = at(c, n); if (q[0] > x - 9 && q[0] < x + 140 && q[2] > z - 9 && q[2] < z + 110) a = q } if (!a) { out++; continue } if (last) jump = Math.max(jump, Math.hypot(a[0] - last[0], a[2] - last[2])); last = a } return [+jump.toFixed(2), out] }, F); ok('the tractor keeps to its field, without jumps', trac[0] < 2.6 && trac[1] === 0, trac)
const herd = await g(([x, z]) => { const h = [...game.country.herds.values()].flat().filter(o => Math.hypot(o.hx - x - 170, o.hz - z - 48) < 40), y = game.surface(x + 170, z + 48), off = () => Math.max(...h.map(o => Math.hypot(o.x - o.hx, o.z - o.hz))), a = off(); hold(x + 165, y + 40, z + 40, 100); const b = off(); look(x + 170, y + 30, z + 150, x + 170, y, z + 40, 60); return [h.length, a, b] }, F); await shot('bolt'); ok('cows bolt', herd[0] === 8 && herd[1] < 3 && herd[2] > 14, herd)
await g(([x, y, z]) => { go(x, y + 200, z + 200); look(x - 60, y + 40, z + 130, x + 40, y + 35, z, 60) }, W); await shot('mills')
const down = await g(([x, y, z]) => { const was = game.lifeAt(x, y + 30, z)?.kind; game.fx.explode(V(x, y + 20, z), 40, false); run(2); return [was, game.lifeAt(x, y + 30, z)?.kind] }, W); ok('a turbine is solid and can be brought down', down[0] === 'turbine' && !down[1], down)

// In the air
const air = await g(() => { const out = {}; for (const [x, z] of [[-1500, 1500], [-3000, -3500], [-4500, 2500], [-6000, 6000], [2000, 5000]]) { go(x, 700, z); for (const o of game.life.things) if (['balloon', 'plane'].includes(o.kind)) { out[o.kind] ??= []; out[o.kind].push([o.x, o.y, o.z, +!game.solid(o.x, o.y - 25, o.z)]) } } return out })
ok('balloons and planes are up, clear of the ground', air.balloon?.length > 3 && air.plane?.length > 2 && [...air.balloon, ...air.plane].every(o => o[3]), [air.balloon?.length, air.plane?.length])
await g(([x, y, z]) => { go(x + 60, y + 30, z + 150); const o = game.life.things.filter(o => o.kind === 'balloon').sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; look(o.x + 40, o.y + 12, o.z + 95, o.x, o.y + 14, o.z, 50) }, air.balloon[0]); await shot('balloons')
const pop = await g(() => { const o = game.life.things.find(o => o.kind === 'balloon'), n = game.life.things.filter(o => o.kind === 'balloon').length; go(o.x, o.y + 15, o.z + 40); for (let i = 0; i < 40; i++) { game.f.vel.set(0, 0, -120); game.f.pos.y = o.y + 15; game.step() } return [game.dead, game.life.dead.has(o.k), n] }); ok('flying into a balloon bursts it, not the jet', !pop[0] && pop[1], pop)
await g(([x, y, z]) => { go(x, y + 60, z + 200); const o = game.life.things.filter(o => o.kind === 'plane').sort((a, b) => Math.hypot(a.x - x, a.z - z) - Math.hypot(b.x - x, b.z - z))[0]; look(o.x + 16, o.y + 9, o.z + 22, o.x, o.y + 2, o.z, 50) }, air.plane[0]); await shot('plane')
const hit = await g(() => { const o = game.life.things.find(o => o.kind === 'plane'); game.fx.explode(V(o.x, o.y, o.z), 14, false); run(1); return !game.life.things.some(q => q.k === o.k) }); ok('a plane can be shot down', hit)
const far = await g(() => { let seen = 0; go(-1500, 400, 5800); for (let t = 0; t < 1200; t += 2) { const l = []; game.stepSkies(t, V(-1500, 400, 5800), l); if (l.some(o => o.kind === 'airliner')) { if (!seen) window.T1 = t; seen++ } } const P0 = V(-1500, 400, 5800), l = game.skies.liner; for (let t = T1; t < T1 + 100; t++) { game.stepSkies(t, P0, []); if (Math.abs(l.position.x + 1500) < 140) break } const q = l.position; look(q.x + 500, 700, q.z + 900, q.x + 200, 1330, q.z, 60); return seen / 600 }); await shot('airliner'); ok('an airliner now and then', far > .15 && far < .6, far)

// After dark, and with the police called off: the wrecking above earned stars, which light the beams
await g(() => { game.setHeat(0); game.setClock(330); go(100, 130, -2350); hold(100, 130, -2350, 40); game.setClock(330); game.draw() }); await shot('night')
await g(() => { game.setClock(330); look(126, 30, -2560, 100, 45, -2800, 60) }); await shot('street')
await g(() => { const s = game.nightlife.signs; let i = 0, b = 1e9; for (let n = 0; n < s.count; n++) { const q = at(s, n), d = Math.hypot(q[0] - 126, q[2] + 2700), m = s.instanceMatrix.array[n * 16]; if (d < b && Math.abs(m) > .9) { b = d; i = n } } const [x, y, z] = at(s, i); look(x + 6, y - 6, z + 34, x, y, z, 50) }); await shot('sign')
const lit = await g(() => { const n = game.nightlife; return [n.signs.count, n.beacons.count, n.spots.length, n.beams.visible] }); ok('signs, tower lamps and searchlights are ready', lit[0] > 40 && lit[2] >= 3 && !lit[3], lit)
const beam = await g(() => { hold(100, 190, -2450, 5); game.setHeat(2); game.heat.at.set(100, 190, -2450); for (let i = 0; i < 150; i++) game.stepNightlife(i / 60, 1 / 60, V(100, 190, -2450), [game.f]); const v = game.nightlife.beams.visible; look(100, 60, -1950, 100, 170, -2600, 70); game.setHeat(0); return v }); await shot('beams'); ok('searchlights come on when you are wanted', beam)
await g(() => { game.setClock(0); run(2) })
const bolt = await g(() => {
  game.setHeat(0); let c = null; for (let i = -6; i < 7 && !c; i++) for (let j = -6; j < 7 && !c; j++) c = game.skies.circle(i, j)
  const near = () => go(c.x, c.y + 60, c.z); near(); game.weather.hold = 1; game.weather.odds = 1; let cut = 0, low = 0, n = 0; while (!(c.cut > 0) && n++ < 1200) { if (n % 200 === 0) near(); run(1) }
  cut = c.cut; for (let i = 0; i < 160; i++) { run(1); low = Math.max(low, c.low) } game.weather.odds = 0; for (let i = 0; i < 6; i++) { near(); run(100) } const after = c.low; game.weather.hold = 0
  return { cut, low, after, numbers: new Set(game.skies.flying.map(f => f.k)).size === game.skies.flying.length, over: c.y - game.floor() } }); ok('lightning takes the power of a propeller plane, which sinks and recovers', bolt.cut > 2.5 && bolt.low > 12 && bolt.after < 2 && bolt.numbers, bolt)
console.log('failures', fail); await b.close()
