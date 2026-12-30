// Trouble in space: solar storms, the Breakers and the police up there, and the people on the radio. Saves pictures to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.setDefaultTimeout(110000)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); p.on('console', m => m.type() === 'error' && !/vibrate/.test(m.text()) && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const g = (f, a) => p.evaluate(f, a), shot = async n => { await g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/st-${n}.png` }) }
await g(() => {
  game.weather.hold = 0; game.play(14); game.auto = false; window.hp = () => game.fx.player.hp
  window.run = (n, heal) => { for (let i = 0; i < n; i++) { if (heal) game.fx.player.hp = 100; game.step() } }
  window.up = (h = 0) => { game.f.reset(game.f.pos.clone().set(40000, 200000, 0), h); game.f.throttle = .5; game.fx.player.hp = 100; run(90) }
  window.face = k => { const f = game.f, v = game.gale.sun.clone().multiplyScalar(k); f.q.setFromUnitVectors(v.clone().set(0, 0, -1), v); f.flat.copy(f.q); f.was.copy(f.q); f.vel.copy(v).multiplyScalar(200) }
  window.quietly = () => { game.breakers.wait = game.gale.wait = 1e9 }
})
// Storm
await g(() => { up(); quietly(); game.gale.begin() }); const snow = await g(() => { run(300); return [game.gale.k, game.grit.value.y] }); ok('it snows on the picture before anything else happens', snow[0] === 0 && snow[1] > .1, snow); await shot('snow')
await g(() => { run(400, true); face(-1); run(20) }); await shot('storm'); await g(() => { game.gale.t = -1; game.gale.hold = 1 })
const burn = k => g(k => { up(); face(k); game.step(); game.fx.player.hp = 100; let cut = false; for (let i = 0; i < 1200; i++) { face(k); game.step(); cut ||= game.f.cut > 0 } return [Math.round(hp()), cut] }, k)
const nose = await burn(1), tail = await burn(-1); ok('nose to the sun it burns and knocks the power out', nose[0] < 75 && nose[1], nose); ok('tail to the sun it does neither', tail[0] === 100 && !tail[1], tail)
await g(() => { up(); for (let i = 0; i < 200; i++) { face(1); game.step() } }); await shot('storm-nose')
ok('it is over on the ground', await g(() => { game.gale.hold = null; game.gale.t = 20; game.begin(); run(5); return !game.gale.k && !game.grit.value.y }))
// Breakers
await g(() => { up(); quietly(); game.f.throttle = 1; run(200); game.tempo.quiet = 0; game.breakers.wait = 0 }); const fast = await g(() => game.f.speed)
const hook = await g(() => { let n = 0; while (!game.breakers.held && n < 1800) { run(1, true); n++ } run(60, true); return [n, game.breakers.held, game.fx.foes.length] }); ok('a cable is the first anybody hears of them', hook[0] < 1200 && hook[1] > 0 && hook[2] === hook[1], hook)
const slow = await g(() => { run(500, true); return [Math.round(game.f.speed), game.breakers.held] }); ok('cables hold it back', slow[0] < 700 && fast > 2000, [fast, slow]); await shot('hooked')
const saw = await g(() => { run(300, true); game.fx.player.hp = 100; run(240); return hp() }); ok('then they start to saw, and there is time to do something about it', saw < 97 && saw > 60, saw); await shot('saw')
const roll = await g(() => { const was = game.breakers.held; game.f.startBarrel(1); run(70, true); return [was, game.breakers.held] }); ok('a barrel roll tears them off', roll[1] < roll[0], roll)
const big = await g(() => { for (const e of game.breakers.crew.slice(0, 3)) { e.by = 'GUNS'; e.hp = 0 } run(5, true); const e = game.breakers.crew[3], came = e.o.visible; const said = [game.radio.who, game.radio.text, game.radio.cut]; run(500, true); return [came, said, game.breakers.held] }); ok('then the foreman comes', big[0] && big[1][2] && big[2] === 2, big); await shot('foreman')
ok('and a barrel roll does nothing to that cable', await g(() => { game.f.startBarrel(1); run(70, true); return game.breakers.held === 2 }))
ok('without a foreman they are gone', await g(() => { game.breakers.crew[3].hp = 0; run(3); return !game.breakers.on && !game.breakers.held && !game.fx.foes.length }))
// Police
const cops = await g(() => { up(); quietly(); game.setHeat(2); let most = 0, bird = 0; for (let i = 0; i < 25; i++) { run(60, true); const c = game.fx.foes.filter(e => e.cop); most = Math.max(most, c.length); bird += c.filter(e => e.bird || e.ground).length } const e = game.fx.foes.find(e => e.cop); return [most, bird, e?.name, game.heat.seen] }); ok('patrol craft come up, and no helicopters', cops[0] === 2 && !cops[1] && cops[2], cops)
await g(() => { const e = game.fx.foes.find(e => e.cop); if (e) { e.p.copy(game.f.pos).add({ x: 25, y: 8, z: -70 }); run(1) } }); await shot('patrol')
const shotAt = await g(() => { game.setHeat(2); let low = 100; for (let i = 0; i < 60; i++) { game.f.throttle = .3; game.fx.player.hp = 100; run(60); low = Math.min(low, hp()) } return low }); ok('and they can hit', shotAt < 100, shotAt)
const cut = await g(() => { up(); game.setHeat(3); game.f.throttle = 1; let n = 0; while (!game.cutter.holds && n++ < 60) run(60, true); const held = game.cutter.holds; run(400, true); return [n, held, Math.round(game.f.speed)] }); ok('from three stars a cutter holds you', cut[1] && cut[2] < 520, cut)
await g(() => { const c = game.cutter; c.p.copy(game.f.pos).addScaledVector(game.f.vel.clone().normalize(), 420).add({ x: 60, y: 60, z: 0 }); run(20, true) }); await shot('cutter')
ok('but not in a solar storm', await g(() => { game.gale.hold = 1; run(10, true); const h = game.cutter.holds; game.gale.hold = 0; run(1); game.gale.hold = null; return !h }))
const dead = await g(() => { const was = game.heat.points; game.cutter.hp = 0; run(3, true); return [game.cutter.o.visible, game.heat.points > was || game.heat.points >= 840, game.radio.text] }); ok('sinking one makes it worse', !dead[0] && dead[1], dead)
ok('they lose a ship that is gone', await g(() => { game.setHeat(1); run(200, true); for (let i = 0; i < 40 && game.heat.stars; i++) { game.f.pos.x += 40000; game.f.was.copy(game.f.q); run(60, true) } return !game.heat.stars }))
ok('blowing up things at the station is a crime', await g(() => { game.fx.explode(game.halo.station.p.clone(), 60); run(2); const s = game.heat.stars; game.setHeat(0); return s > 0 }))
// People
const people = await g(() => { game.setRide(0); game.f.reset(game.f.pos.clone().set(100, 260, -1300), 0); game.setHeat(3); run(400, true); const e = game.fx.foes.find(e => e.cop); const n = e.name; e.by = 'GUNS'; e.hp = 0; run(2, true); return [n, game.radio.who, game.radio.text, game.radio.cut] }); ok('who goes down is cut off on the radio', people[0] && people[0] === people[1] && people[3], people); await g(() => run(50, true)); await shot('last-words')
const got = await g(() => { game.setHeat(2); let n = 0; while (!game.fx.foes.some(e => e.cop) && n++ < 20) run(60, true); game.crash(); run(2); const s = game.fx.news.text; run(200); game.f.reset(game.f.pos.clone().set(100, 260, -1300), 0); game.setHeat(1); let who = ''; for (let i = 0; i < 20 && !who; i++) { run(60, true); who = game.fx.foes.find(e => e.cop)?.name ?? '' } return [s, who] }); ok('whoever got you comes back for you', got[1] && got[0] === got[1] + ' GOT YOU', got)
ok('nothing of it is left on the menu', await g(() => { game.showTitle(); return !game.grit.value.x && !game.grit.value.y && !game.gale.k && !game.breakers.on && !game.cutter.o.visible }))
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
