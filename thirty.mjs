// The thirty of roster.js: that no two are alike, how they are sold, found and saved, and that each flies, turns and lands. node thirty.mjs [0 books, 1 flying, 2 barns and the list], needs a build in dist
import { fresh, PLANES, OLD, JOBS, clean, pack, unpack } from './src/career.js'
import { ROSTER as ALL, AFTER } from './src/roster.js'
import { JETS } from './src/flight.js'
const ROSTER = ALL.filter(p => !p.secret) // the hidden car is never sold
let fail = 0; const ok = (n, v, x = '') => { if (!v) fail++; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x)) }, want = n => process.argv[2] === undefined || +process.argv[2] === n
if (want(0)) {
  const of = t => ROSTER.filter(p => t.includes(p.tab)).length; ok('ten old, ten modern, ten for space, some in barns', AFTER === 68 && of('Props, heli') === 10 && of('Jets') === 10 && of('Space') === 10 && ROSTER.filter(p => p.barn).length === 4)
  const key = p => [p.thrust ?? 1, p.roll ?? 1, p.pitch ?? 1].join(); ok('no two fly alike', new Set(ROSTER.map(p => key(JETS[p.ride]))).size === 31)
  ok('each is for sale once, and has work', ROSTER.every(p => PLANES.filter(o => o.ride === p.ride).length === 1 && Object.values(JOBS).filter(j => j.rides.includes(p.ride)).length > 1), ROSTER.filter(p => Object.values(JOBS).filter(j => j.rides.includes(p.ride)).length < 2).map(p => p.name))
  const l = PLANES.find(p => p.ride === 34); ok('the Shrike is still the dearest', PLANES.every(p => p === l || p.cost < l.cost))
  const c = fresh(); ok('barn planes are hidden, the others are not', ROSTER.filter(p => !p.space).every(p => { const o = PLANES.find(o => o.ride === p.ride); return !o.open === !p.barn && (!o.open || !o.open(c)) }))
  c.own.push(35, ...ROSTER.map(p => p.ride)); c.barn = { s: 4099, p: [6, 1, 0, 2, 0, 0, 5, 3, 1, 4], k: [[], [], [], [], [], [], [1, 2, 3], [4], [], [7, 9]] }
  for (const at of [7, 35, 36, 65, 66]) { c.at = at; const u = unpack(pack(c)); ok('the save and its code keep them all, flying ' + at, clean(c) && u?.at === at && u.own.length === c.own.length && c.own.every(r => u.own.includes(r)) && u.barn.p.join() === c.barn.p.join() && u.barn.k[9].join() === '7,9', u) }
  const was = unpack('EYfitYkFkWZjNsHUFbTMcBsCaAmuQbUJT5RKhcetQEFj6634SRD1'); ok('a code from before them still works', was?.at === 35 && was.own.length === 6 && was.barn.p.join() === '6,4,2,1,0,3,0,0,0,0', was)
  const s = { ...fresh(), barn: { s: 9, p: [2, 0, 0, 0, 0, 0], k: [[], [], [], [], [], []] } }; ok('and so does a save', clean(s)?.barn.p.join() === '2,0,0,0,0,0,0,0,0,0')
}
if (want(1) || want(2)) {
  const src = (await import('fs')).readFileSync('planet.mjs', 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)), { chromium } = (await import('module')).createRequire('/opt/node-tools/')('playwright')
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), open = new Function('b', 'ok', cut('const open = async', 'const shot =') + '; return open')(b, ok)
  if (want(1)) {
    const p = await open(), out = []
    for (const { ride, name, space } of ROSTER.slice(0, 30)) { // the Halcyon has halcyon.mjs
      const r = await p.evaluate(([i, space]) => {
        game.setRide(i); const f = game.f, home = f.pos.clone(), wild = []; f.throttle = 1; let n = 0; const y = f.pos.y; steps(40); while (f.landed && n++ < 1500) { steps(1, f.speed > 45 ? 'KeyS' : undefined) } const off = n
        f.reset(V(0, 900, 0), 0); f.wheels = f.landed = false; f.throttle = 1; steps(500); const fast = f.speed, a = V(0, 0, -1).applyQuaternion(f.q); n = 0; game.keys.add(f.spec.steady ? 'KeyD' : 'KeyS'); while (n++ < 1500 && V(0, 0, -1).applyQuaternion(f.q).angleTo(a) < 1.5) steps(1); game.keys.clear(); game.draw()
        const turn = n; let up = 0; if (space) { f.reset(V(0, 150000, 0), 0); f.wheels = f.landed = false; f.throttle = 1; steps(200); up = f.speed; game.draw() }
        f.reset(home, 0); f.settle(0); f.throttle = 0; steps(30); return [off, Math.round(fast), turn, Math.round(up), f.landed, game.fx.player.hp > 0, isFinite(f.pos.length()), f.model?.o]
      }, [ride, space]); out.push([name, ...r]); ok(name + ' takes off, turns and stands', r[0] < 1500 && r[1] > 30 && r[2] < 1500 && r[4] && r[5] && r[6] && (!space || r[3] > 100), r)
    }
    console.log(out.map(r => `${r[0].padEnd(16)} off ${r[1]} speed ${r[2]} turn ${r[3]} space ${r[4]}`).join('\n')); const top = out.map(r => r[2]); ok('they are not all as fast', new Set(top).size > 20, top); await p.close()
  }
  if (want(2)) {
    const p = await open({}, true), g = (f, a) => p.evaluate(f, a)
    for (const [w, ride] of [[6, 36], [7, 37], [8, 44], [9, 45]]) {
      const r = await g(w => { rich({ own: [7, 2], at: 7, worlds: {} }); game.setRide(7); steps(5); const { pos } = game.f, at = pos.clone(), l = game.barns.places()[w]; game.career.data.barn.p[w] = 1; game.act('KeyJ'); for (let n = 0; n < 40 && !(game.barns.here && game.barns.which === w); n++) { game.updateWorld(V(l.x, 0, l.z), 0, 999); game.f.reset(V(l.x, 30, l.z + 20), 0); steps(1); game.draw() }
        const s = game.barns.here, go = (x, z) => { const f = game.f; f.reset(V(s.x + x, game.legs.floor(s.x + x, s.y + 3, s.z + z), s.z + z), 0); steps(2); game.draw() }; go(0, 18); game.act('KeyH'); for (let i = 0; i < 80; i++) { steps(1); game.draw() } game.barns.bits = 7; go(0, 5); game.act('KeyH'); const a = [game.ride], f = game.f; steps(5); f.throttle = 1; let n = 0; while (f.landed && n++ < 1500) steps(1, f.speed > 40 ? 'KeyS' : undefined); a.push(!f.landed && game.fx.player.hp > 0, f.sick)
        f.reset(at.setY(at.y + .1), 0); f.settle(0); f.throttle = 0; steps(90); a.push(game.career.data.barn.p[w]); for (let i = 0; i < 40 && game.story.open; i++) { document.getElementById('c-a').click(); steps(20) } return a }, w); ok('out of its barn and home: ' + ride, r.join() === ride + ',true,true,2', r)
    }
    await p.close(); const q = await open({}); const r = await q.evaluate(() => { const see = () => [...document.querySelectorAll('#t-pick label.old')].filter(l => getComputedStyle(l).display !== 'none').map(l => l.firstChild.value).join(); const a = [see()]; game.saved.tally = { oldA: 1, oldG: 1, oldI: 1, oldL: 1 }; document.getElementById('t-start').click(); a.push(see()); return a })
    ok('free flight lists what was found, and only that', r[0] === '' && r[1] === '23,32,36,45', r); await q.close()
  }
  await b.close()
}
console.log('failures', fail); process.exit(fail ? 1 : 0)
