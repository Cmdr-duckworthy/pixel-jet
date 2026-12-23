// Checks for the C-130 and what it drops: tanks that fight, supplies, skydivers. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => writeFileSync(`${process.env.HOME}/shots/c-${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; for (const e of document.querySelectorAll('#screen canvas')) x.drawImage(e, 0, 0, 1280, 720); return c.toDataURL().split(',')[1] })), 'base64'))
await g(() => {
  game.play(13); game.auto = false; game.quest.hold = true; game.setHeat(0); game.turnSeason(3)
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.at = () => { const f = game.f; return { x: Math.round(f.pos.x), y: Math.round(f.pos.y), z: Math.round(f.pos.z), v: Math.round(f.speed), landed: f.landed, dead: !!game.dead } }
  window.put = (x, y, z) => { const f = game.f; f.reset(f.pos.clone().set(x, y, z), 0); f.vel.set(0, 0, -95); f.speed = 95; game.updateWorld(f.pos, 0, 999) }
  window.level = n => { for (let i = 0; i < n; i++) { game.f.pos.y = Math.max(game.f.pos.y, 180); game.step() } }
  window.out = kind => game.cargo.filter(c => c.kind === kind && c.state)
})
await g(() => run(60)); let s = await g(() => at()); ok('waits on the runway', s.landed && !s.dead, s); await shot('start')
await g(() => { game.act('KeyF'); run(60) }); s = await g(() => game.cargo.length); ok('nothing goes out on the ground', s === 0, s)
await g(() => run(700, 'KeyE')); s = await g(() => at()); ok('takes off', !s.landed && !s.dead || s.v > 60, s)
// Tanks
await g(() => { put(300, 200, 700); game.act('Digit1'); run(40); game.act('KeyF'); run(34) }); s = await g(() => [game.f.ramp, out('tank').length]); ok('the ramp opens and a tank slides out', s[0] > .5 && s[1] === 1, s); await shot('ramp')
await g(() => run(55)); await shot('tank'); await g(() => run(700)); s = await g(() => out('tank').map(c => [c.state, c.hp, c.wet, Math.round(c.p.y - game.surface(c.p.x, c.p.z))])); ok('it lands in one piece', s[0]?.[0] === 'down' && s[0][1] > 0 && !s[0][2] && s[0][3] < 5, s)
s = await g(() => { const c = out('tank')[0], e = game.spawn(game.f, 300, true); e.p.copy(c.p); e.p.y += 90; e.p.z -= 260; let took = false, n = 0; const f = game.f.pos.clone(); while (e.hp > 0 && c.hp > 0 && n++ < 2400) { game.f.pos.set(c.p.x + 700, c.p.y + 300, c.p.z); game.f.vel.set(0, 0, -95); took ||= e.prey === c; game.step() } return { e: e.hp, c: c.hp, took, n, dead: !!game.dead, stars: game.heat.stars } })
ok('it fights the police, and they go for it', s.took && (s.e < 10 || s.c < 110), s)
s = await g(() => { const c = out('tank')[0]; if (!c) return 'gone'; c.hp = 0; run(700); return [c.state, out('tank').length] }); ok('a lost tank burns out and is cleared away', s === 'gone' || s[1] === 0, s)
// Over a city it comes down in the street
s = await g(() => { while (game.dead) run(1); put(100, 330, -2550); game.act('KeyF'); run(200); put(100, 330, -2900); run(5); for (let i = 0; i < 700; i++) { game.f.pos.set(100, 330, -2900); game.step() } return out('tank').map(c => [c.state, !!game.blockAt(c.p.x, c.p.y + 1, c.p.z), c.wet]) }); ok('in a city it finds open ground', s.length > 0 && s.every(c => c[0] === 'down' && !c[1]), s)
// Supplies over a town
s = await g(() => { let h; for (let r = 1; r < 9 && !h; r++) for (let i = -r; i <= r && !h; i++) for (let k = -r; k <= r && !h; k++) h = game.hamlet?.(i, k); window.home = h; if (!h) return 'no town'; put(h.x + 45, game.surface(h.x, h.z) + 130, h.z + 170); game.act('Digit2'); run(40); const was = game.rush.score; game.act('KeyF'); run(30); window.y = game.f.pos.y; return h.x })
await g(() => run(60)); await shot('crate'); s = await g(() => { for (let i = 0; i < 700; i++) { game.f.pos.set(home.x, y + 120, home.z); game.f.vel.set(0, 0, -90); game.f.q.set(0, 0, 0, 1); game.step() } return [out('crate').map(c => c.state), game.rush.score, game.fx.news?.text] }); ok('supplies for a town score', s[0][0] === 'down' && s[1] > 0, s)
// Skydivers
await g(() => { put(300, 700, 700); game.act('Digit3'); run(40); game.act('KeyF'); run(150) }); s = await g(() => out('diver').length); ok('six skydivers jump', s === 6, s); await shot('divers')
await g(() => run(100)); await shot('divers2'); s = await g(() => { const f = game.f, p = f.pos.clone(); for (let i = 0; i < 3600 && out('diver').some(c => c.state === 'fall'); i++) { f.pos.copy(p); f.vel.set(0, 0, -90); f.q.set(0, 0, 0, 1); game.step() } return out('diver').map(c => [c.state, c.wet]) }); ok('and all of them come down', s.length === 6 && s.every(c => c[0] === 'down'), s)
await g(() => { game.cockpit = true; put(300, 400, 700); run(60) }); await shot('seat')
await g(() => { game.act('KeyF'); game.showTitle() }); s = await g(() => game.cargo.filter(c => c.state).length); ok('the menu clears it all away', s === 0, s)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
