// The space planes' shield, and the hyperdrive rings never left standing out. node shield.mjs
let fail = 0; const ok = (n, v, x = '') => { if (!v) fail++; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x)) }
const src = (await import('fs')).readFileSync('planet.mjs', 'utf8'), cut = (a, b) => src.slice(src.indexOf(a), src.indexOf(b)), { chromium } = (await import('module')).createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), open = new Function('b', 'ok', cut('const open = async', 'const shot =') + '; return open')(b, ok)
const p = await open(), g = (f, a) => p.evaluate(f, a)
await g(() => {
  window.up = i => { game.setRide(i); const f = game.f; f.reset(V(0, 150000, 0), 0); f.wheels = f.landed = false; f.throttle = .5; game.fx.player.hp = 100; steps(20) }
  window.hit = n => game.fx.hurt(n, game.f, game.f.pos.clone().add(V(6, 1, 0).applyQuaternion(game.f.q)))
  window.lit = () => game.f.shell.filter(m => m.visible).length
})
let r
for (const i of [14, 18, 20, 21, 22]) { r = await g(i => { up(i); const l = [lit()]; hit(9); steps(1); l.push(lit() === game.f.shell.length && lit() > 0, game.fx.player.hp); steps(70); l.push(lit()); return l }, i); ok(`plane ${i}: a hit lights the skin for a moment and the hull is untouched`, r.join() === '0,true,100,0', r) }
r = await g(() => { up(14); game.shield.left = 60; for (let i = 0; i < 9; i++) hit(9); const l = [game.shield.left, game.fx.player.hp < 100, game.fx.news.text]; const was = game.fx.player.hp; hit(9); l.push(game.fx.player.hp < was); steps(120); l.push(game.shield.left); steps(400); l.push(game.shield.left); return l })
ok('it wears through, then grows back once left alone', r[0] === 0 && r[1] && r[2] === 'SHIELD DOWN' && r[3] && r[4] === 0 && r[5] === 60, r)
r = await g(() => { up(14); hit(400); return game.fx.player.hp }); ok('it is no help against a crash', r <= 0, r)
r = await g(() => { up(0); hit(10); return game.fx.player.hp }); ok('other planes have none', r < 100, r)
r = await g(() => { up(14); const l = []; for (const how of [() => { game.f.landed = true; game.f.v = 0; game.f.throttle = 0 }, () => up(14), () => game.setRide(0)]) { game.setRide(14); up(14); game.warp.out = 1; how(); steps(100); l.push(game.warp.out) } return l }); ok('the rings fold away whatever happens next', r.join() === '0,0,0', r)
await b.close(); console.log('failures', fail)
