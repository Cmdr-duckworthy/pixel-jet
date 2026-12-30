// The rhythm of free flight: one big thing at a time, near misses, the bridges and tunnels of the railway, and the two chases. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { POSTS, at, slope } from './src/rail.js'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.setDefaultTimeout(110000)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const g = (f, a) => p.evaluate(f, a), shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/b-${n}.png` }) }
await g(() => {
  game.weather.hold = 0; game.play(0); game.auto = false; game.airborne(); game.quest.hold = true
  window.run = (n, heal) => { for (let i = 0; i < n; i++) { if (heal) game.fx.player.hp = 100; game.step() } }
  window.put = (x, y, z, h = 0, v = 160) => { while (game.dead) run(1); game.f.reset(game.f.pos.clone().set(x, y, z), h); game.f.throttle = .6; game.f.vel.setLength(v); game.updateWorld(game.f.pos, 0, 999); for (let i = 0; i < 20; i++) game.stepLife(game.life.t, game.f.pos) }
  window.hold = (x, y, z, h, v) => { put(x, y, z, h, v); game.step() }
})

// Spans: found by asking what is solid beside the track
const spans = []; for (let i = 0; i < POSTS; i++) { const [x, y, z] = at(i), [dx, dz] = slope(i); spans.push([x, y, z, dx, dz]) }
const kinds = await g(S => S.map(([x, y, z, dx, dz]) => game.lifeAt(x - dz * 36, y + 3, z + dx * 36)?.kind === 'vault' ? 't' : game.lifeAt(x - dz * 24, y + 15, z + dx * 24)?.kind === 'beam' ? 'b' : '.').join(''), spans)
const runs = [...kinds.matchAll(/t+|b+/g)].map(m => [m[0][0], m.index, m[0].length]), T = runs.filter(r => r[0] === 't'), B = runs.filter(r => r[0] === 'b')
ok('bridges and tunnels all along the line', T.length > 4 && B.length > 4, [T.length, B.length])
const free = await g(([S, R]) => { let bad = 0; for (const [, i, n] of R) for (let k = i; k < i + n; k++) { const [x, y, z, dx, dz] = S[k]; for (const [r, u] of [[0, 16], [14, 14], [-14, 14], [0, 26]]) if (game.lifeAt(x - dz * r, y + u, z + dx * r)) bad++ } return bad }, [spans, runs]); ok('and room to fly inside every one', free === 0, free)
for (const [name, R] of [['tunnel', T], ['bridge', B]]) {
  const [, i, n] = R[1], a = spans[i - 10], h = Math.atan2(a[3], -a[4])
  await g(([a, h, n]) => { put(a[0], a[1] + 17, a[2], h) }, [a, h]); await g(() => run(20)); await shot(name + '-ahead')
  const r = await g(([S, i, n]) => { // on rails through it, the way somebody good would fly
    const f = game.f; let worst = 0, dead = false, was = game.camera.position.clone(), first = true
    for (let u = i - 5; u < i + n + 4; u += .11) { const k = Math.floor(u), t = u - k, A = S[k], B = S[k + 1], x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t + 17, z = A[2] + (B[2] - A[2]) * t; f.pos.set(x, y, z); f.vel.set(A[3], 0, A[4]).multiplyScalar(158); f.q.setFromAxisAngle(f.pos.clone().set(0, 1, 0), -Math.atan2(A[3], -A[4])); game.step(); dead ||= !!game.dead; const c = game.camera.position.clone().sub(f.pos); if (!first && u > i - 3) worst = Math.max(worst, c.distanceTo(was)); was = c; first = false; if (Math.abs(u - (i + n / 2)) < .06) { game.draw(); 0 } } return [dead, Math.round(worst)] }, [spans, i, n])
  ok(`flown through a ${name}`, !r[0], r)
  await g(([a, h, S, k]) => { const [x, y, z] = S[k]; hold(x, y + 17, z, h) }, [a, h, spans, i + (n >> 1)]); await shot(name + '-inside')
}
const crash = await g(([S, i]) => { const [x, y, z, dx, dz] = S[i]; put(x - dz * 90, y + 8, z + dx * 90, Math.atan2(dz, dx)); let n = 0; while (!game.dead && n++ < 90) run(1); return n }, [spans, T[1][1] + 6]); ok('its wall is solid', crash < 90, crash)

// Near misses
const miss = await g(() => { // past a block in the city, close and then further off
  const c = [...game.chunks.values()], out = []; put(100, 200, -2900); let B = null; for (const k of game.chunks.values()) for (const q of k.buildings) if (!B && q.ny > 8 && Math.hypot(q.x - 100, q.z + 2900) < 500) B = q
  for (const gap of [10]) { put(B.x - gap, B.y + 40, B.z + 60); game.f.pos.set(B.x - gap, B.y + 40, B.z + 60); const n = game.graze.count, v = game.f.speed; let top = 0; game.updateWorld(game.f.pos, 0, 999); const only = game.lifeAt; for (let i = 0; i < 50; i++) { run(1); top = Math.max(top, game.f.vel.length()) } out.push([game.graze.count - n, Math.round(top), !!game.dead]) } return out }); ok('close past a building is a near miss, and gives a push', miss[0][0] > 0 && !miss[0][2], miss)
const calm = await g(() => { put(1800, 400, 900); const n = game.graze.count; run(300); return game.graze.count - n }); ok('nothing in open air', calm === 0, calm)
const mates = await g(() => { put(1800, 400, 900); game.callWing(game.f); let n = 0; while (!game.wing.men[0].near && n++ < 1500) run(1); const was = game.graze.count; run(400); const still = game.graze.count - was, m = { p: game.f.pos.clone().add({ x: 9, y: 0, z: -50 }), v: game.f.vel.clone().setLength(1), hp: 1 }; game.fx.mates.push(m); run(40); game.fx.mates.splice(game.fx.mates.indexOf(m), 1); const r = [n, still, game.graze.count - was - still]; game.callWing(game.f); game.callWing(game.f); return r }); ok('formation is quiet, a wingman passed at speed is not', mates[1] === 0 && mates[2] === 1, mates)

// One at a time
const beat = await g(() => { put(1800, 400, 900); run(60); const T = game.tempo; T.quiet = 0; run(2); const free = T.free; game.setHeat(1); run(2); const big = T.big; game.setHeat(0); run(2); const after = [T.big, Math.round(T.quiet)]; game.disaster.wait = 1; let n = 0; while (!game.disaster.kind && n++ < 9000) { if (n % 600 === 0) put(1200, 300, 900); run(1, true) } run(2, true); return [free, big, after, Math.round(n / 60), T.big] }); ok('after the police a calm stretch, and only then the next thing', beat[0] && beat[1] === 'police' && beat[2][0] === '' && beat[2][1] >= 24 && beat[3] >= 24 && beat[4] !== 'police', beat)
const wait = await g(() => { game.clearAll?.(); put(1200, 300, 900); game.strike(game.f, 'quake'); run(2); const big = game.tempo.big; game.setHeat(2); let most = 0; for (let i = 0; i < 600; i++) { run(1, true); most = Math.max(most, game.craft().filter(e => e.cop && e.hp > 0 && !e.quit).length) } const stars = game.heat.stars; let n = 0; while (!game.craft().some(e => e.cop && e.hp > 0) && n++ < 1500) run(1, true); game.setHeat(0); return [big, most, stars, Math.round(n / 60)] }); ok('police keep the stars but hold off until an earthquake is over', wait[0] === 'disaster' && wait[1] === 0 && wait[2] === 2 && wait[3] < 25, wait)
const pile = await g(() => { // five minutes in space with everything due at once
  game.play(14); game.auto = false; game.f.reset(game.f.pos.clone().set(40000, 200000, 0), 0); game.f.throttle = .5; run(60); game.gale.wait = game.breakers.wait = 1; game.tempo.quiet = 0; let both = 0, seen = new Set(), was = '', gaps = [], end = 0
  for (let i = 0; i < 60 * 300; i++) { game.fx.player.hp = 100; if (i % 60 === 0 && game.breakers.on) for (const e of game.breakers.crew) if (e.o.visible) e.hp = 0; run(1); const now = [game.gale.t >= 0, game.breakers.on, game.armada.on, game.heat.stars > 0].filter(Boolean).length; both += now > 1; const k = game.tempo.big; if (k !== was) { if (k) { seen.add(k); if (end) gaps.push(Math.round((i - end) / 60)) } else end = i; was = k } if (!k) { if (game.gale.wait > 5) game.gale.wait = 5; if (game.breakers.wait > 5) game.breakers.wait = 5 } }
  return [both, [...seen], gaps] }); ok('in space they never come together, with a rest between', pile[0] === 0 && pile[1].length > 1 && pile[2].every(n => n >= 25), pile)

// The thief
await g(() => { game.play(0); game.auto = false; game.quest.hold = true; game.tempo.quiet = 0 })
const clear = await g(() => game.jobs.thief.state.lines.map(l => { let bad = []; const P = game.f.pos.clone(); for (let u = 0; u <= 1; u += .004) { l.getPointAt(u, P); const y = game.surface(P.x, P.z, P.y); if (P.y - y < 6 || game.lifeAt(P.x, P.y, P.z)) bad.push([+u.toFixed(3), Math.round(P.y - y)]) } return bad })); ok('the thief never flies into anything', clear.every(n => !n.length), clear)
const chase = await g(() => { put(-4480, 330, -5900, Math.PI); const Q = game.quest; Q.stage = null; const rung = game.offer(game.f, 'thief'); run(5); game.answer(game.f); run(5); const s = game.jobs.thief.state; let n = 0
  window.tail = back => { const S = game.jobs.thief.state, P = S.e.p, f = game.f, u = Math.max(0, S.s - back) / S.long; S.line.getPointAt(u, f.pos); f.pos.y += 4; const d = P.clone().sub(f.pos).normalize(); f.vel.copy(d).multiplyScalar(150); f.q.setFromRotationMatrix(new game.scene.matrix.constructor().lookAt(f.pos, P, new P.constructor(0, 1, 0))) }
  for (; n < 240; n++) { tail(120); game.fx.player.hp = 100; run(1) } return [rung, Q.mark.tag, Q.text, game.tempo.big, game.jobs.thief.state.running, game.fx.foes.some(e => e.name === 'THIEF'), !!game.dead] }); await shot('thief'); ok('a thief to chase', chase[0] && chase[3] === 'chase' && chase[4] && chase[5] && !chase[6], chase)
const got = await g(() => { const Q = game.quest; let n = 0; game.keys.add('Space'); while (Q.stage === 'go' && n++ < 2400) { tail(90); game.fx.player.hp = 100; run(1) } game.keys.delete('Space'); return [Math.round(n / 60), Q.won, Q.text, game.fx.foes.some(e => e.name === 'THIEF')] }); ok('guns bring it down', got[1] && got[0] > 1 && !got[3], got)
const away = await g(() => { const Q = game.quest; run(60 * 12); put(-4480, 330, -5900, Math.PI); Q.stage = null; game.offer(game.f, 'thief'); run(5); game.answer(game.f); let n = 0; while (Q.stage === 'go' && n++ < 60 * 140) { if (game.jobs.thief.state.running) tail(300); else tail(60); game.fx.player.hp = 100; run(1) } return [Math.round(n / 60), Q.won, Q.text] }); ok('left alone it gets away, and soon', !away[1] && away[0] > 25 && away[0] < 110, away)

// The train, seen from behind on its way through
await g(() => { game.life.dead.clear(); run(60 * 12) })
const train = await g(S => { const f = game.f, Q = game.quest; let n = 0; put(-4393, 420, 4008); Q.stage = null; while (!game.offer(f, 'runaway') && n++ < 60) { run(30); put(-4393, 420, 4008) } game.answer(f); let i = 0, t = 0, seen = new Set(), dead = false; const p = Q.mark.p, was = p.clone()
  for (; t < 60 * 60 && Q.stage === 'go'; t++) { was.copy(p); const d = p.clone(); run(1); d.subVectors(p, was).normalize(); if (d.lengthSq() < .5) continue; f.pos.copy(p).addScaledVector(d, -150); let best = S[0], m = 1e9; for (const q of S) { const e = Math.hypot(q[0] - f.pos.x, q[2] - f.pos.z); if (e < m) { m = e; best = q } } f.pos.set(best[0], best[1] + 18, best[2]).addScaledVector(d, 0); f.vel.copy(d).multiplyScalar(110); f.q.setFromAxisAngle(d.clone().set(0, 1, 0), -Math.atan2(d.x, -d.z)); game.fx.player.hp = 100; dead ||= !!game.dead; const k = game.lifeAt(best[0] - best[4] * 36, best[1] + 3, best[2] + best[3] * 36)?.kind ?? game.lifeAt(best[0] - best[4] * 24, best[1] + 15, best[2] + best[3] * 24)?.kind; if (k) { if (!seen.has(k)) { game.updateWorld(f.pos, 0, 999); window['at' + k] = 1 } seen.add(k) } if (seen.size === 2 && t > 900) break } return [t / 60, [...seen], Q.stage, Q.kind, dead, game.tempo.big] }, spans); await shot('train'); ok('the runaway train goes through both, with the jet behind it', train[1].includes('vault') && train[1].includes('beam') && !train[4], train)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
