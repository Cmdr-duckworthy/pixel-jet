// Checks for the helicopter: hovering, roofs, the winch and its three calls. Saves pictures to ~/shots.
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }), g = (f, a) => p.evaluate(f, a)
p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1 })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
const shot = async n => writeFileSync(`${process.env.HOME}/shots/${n}.png`, Buffer.from((await g(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; for (const i of ['gl', 'hud']) g.drawImage(document.getElementById(i), 0, 0, 1280, 720); return c.toDataURL() })).split(',')[1], 'base64'))
await g(() => {
  game.play(12); game.auto = false; game.quest.hold = true
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.at = () => { const f = game.f; return { x: Math.round(f.pos.x), y: +f.pos.y.toFixed(1), z: Math.round(f.pos.z), v: Math.round(f.speed), landed: f.landed, dead: !!game.dead, hp: Math.round(game.fx.player.hp) } }
  window.put = (x, y, z) => { game.f.reset(game.f.pos.clone().set(x, y, z), 0); game.f.vel.set(0, 0, 0); game.updateWorld(game.f.pos, 0, 999) }
  window.held = new Set(); window.only = (...k) => { for (const x of held) game.keys.delete(x); held.clear(); for (const x of k) { game.keys.add(x); held.add(x) } }
  // A pilot of a kind: over the first person who is waiting, low enough for the hook, until nobody is left to pick up
  window.hoverOver = (q, high) => { const f = game.f, k = []; f.pos.x += (q.x - 1 - f.pos.x) * .03; f.pos.z += (q.z + .8 - f.pos.z) * .03; f.vel.x = f.vel.z = 0; if (f.pos.y > q.y + high + 2) k.push('KeyQ'); else if (f.pos.y < q.y + high - 2) k.push('KeyE'); only(...k); game.step() }
})
await g(() => run(60)); let s = await g(() => at()); ok('waits on the runway', s.landed && s.v === 0 && !s.dead, s); await shot('h-start')
await g(() => run(120)); s = await g(() => at()); ok('stays there with hands off', s.landed && !s.dead, s)
await g(() => run(180, 'KeyE')); s = await g(() => at()); ok('lifts straight up', !s.landed && s.y > 40 && Math.abs(s.z + 70) < 5, s)
await g(() => run(240)); const y = await g(() => at()); await g(() => run(120)); s = await g(() => at()); ok('hovers with hands off', s.v < 1 && Math.abs(s.y - y.y) < 1, s); await shot('h-hover')
await g(() => run(240, 'KeyW')); s = await g(() => at()); ok('flies forwards at about 250 knots', s.v > 75 && s.v < 95, s); await shot('h-fast')
await g(() => { game.cockpit = true; run(60, 'KeyW') }); await shot('h-cockpit'); await g(() => { game.cockpit = false; run(200) })
await g(() => { put(200, 60, -200); run(900, 'KeyQ') }); s = await g(() => at()); ok('comes down softly on open ground', s.landed && !s.dead && s.hp === 100, s)
await g(() => { put(1100, 40, -200); run(900, 'KeyQ') }); s = await g(() => [game.surface(1100, -200), at()]); ok('the sea is no place to land', s[0] > 0 || s[1].dead || s[1].x !== 1100, s)
await g(() => { while (game.dead) run(1); let best; put(100, 200, -2900); run(5); for (const c of game.chunks.values()) for (const b of c.buildings) if (b.ny > 5 && b.nx > 1 && b.nz > 1 && !(best?.ny >= b.ny) && Math.hypot(b.x - 100, b.z + 2900) < 500) best = b; window.tall = best; put((best.x + best.x1) / 2, best.y + best.ny * 12 + 30, (best.z + best.z1) / 2); run(600, 'KeyQ') })
s = await g(() => [at(), tall.y + tall.ny * 12]); ok('lands on a rooftop', s[0].landed && !s[0].dead && Math.abs(s[0].y - s[1] - 1.45) < .1, s); await shot('h-roof')
await g(() => run(120, 'KeyE')); s = await g(() => at()); ok('and leaves it again', !s.landed && !s.dead, s)
await g(() => { const V = game.f.pos.constructor; run(300, 'KeyQ'); window.stood = at(); game.fx.explode(new V((tall.x + tall.x1) / 2, tall.y + 20, (tall.z + tall.z1) / 2), 60); run(120) }); s = await g(() => [stood, at()]); ok('goes when the roof does', s[0].landed && !s[1].landed, s)
for (const [kind, x, z, high] of [['rooftop', 100, -2100, 30], ['flood', 1400, 900, 30], ['overboard', 1850, -100, 25]]) {
  const found = await g(([kind, x, z]) => { while (game.dead) run(1); game.showTitle(); game.play(12); game.quest.hold = true; let o = false; for (let i = 0; i < 12 && !o; i++) { put(x + i * 350, 250, z + i * 150); run(5); o = game.offer(game.f, kind) } game.answer(game.f); return [o, game.quest.kind, game.quest.count] }, [kind, x, z]); ok(kind + ' rings', found[0] && found[1] === kind, found)
  if (!found[0]) continue
  const r = await g(([kind, high]) => { const q = game.quest, f = game.f, m = q.mark.p.clone(); put(m.x + 40, m.y + 60, m.z + 40); run(30); window.total = q.count; game.act('KeyH'); let n = 0, best = 0
    const people = () => game.crew().filter(o => o.state === 'wait')
    while (people().length && n++ < 9000 && q.stage === 'go') { const o = people()[0]; hoverOver(game.winch.load ? { ...f.pos, y: o.p.y } : o.p, high); if (n === 100) game.shotA = true; best = Math.max(best, game.crew().filter(o => o.state === 'in').length); if (n === 220 || n > 220 && game.winch.load && !window.snapped?.[kind]) { (window.snapped ??= {})[kind] = 1; break } } return [total, n, q.stage, q.text] }, [kind, high]); await shot('h-' + kind)
  const w = await g(high => { const q = game.quest, f = game.f; let n = 0; while (game.crew().some(o => o.state !== 'in') && n++ < 12000 && q.stage === 'go') { const o = game.crew().find(o => o.state === 'wait'); if (o) hoverOver(o.p, high); else { only(); game.step() } } return { n, stage: q.stage, in: game.crew().filter(o => o.state === 'in').length, count: q.count, tag: q.mark.tag, hp: at().hp, text: q.text } }, high)
  ok(kind + ': everyone is winched up', w.stage === 'go' && w.in === r[0] && r[0] > 2 && w.tag === 'AIRSTRIP', [r, w])
  const e = await g(() => { const q = game.quest; put(80, 40, 0); let n = 0; while (q.stage === 'go' && n++ < 2400) { only('KeyQ'); game.step() } only(); return [q.stage, q.text, n, at()] }); ok(kind + ': set down safely', e[0] === 'bye' && /FRESH AIR|DRY GROUND|BOAT/.test(e[1]) && e[3].landed, e); if (kind === 'flood') await shot('h-home')
}
await g(() => { game.showTitle(); game.play(12, false, 0) }); s = await g(() => game.f.ride); console.log('race ride', s)
console.log('failures', fail); await b.close()
