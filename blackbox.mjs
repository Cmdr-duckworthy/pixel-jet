// The black box: the last 30 seconds flown again, the world put back exactly as it was, saved flights. Pictures go to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), S = process.env.HOME + '/shots/'
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const c = await b.newContext({ viewport: { width: 960, height: 540 } }), p = await c.newPage(), g = (f, a) => p.evaluate(f, a); p.setDefaultTimeout(60000)
p.on('pageerror', e => ok('no page error', false, e.message + (e.stack ?? '').slice(0, 300))); await p.addInitScript(() => { document.hasFocus = () => true })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(400)
await g(() => {
  game.auto = false; game.quest.hold = true; game.play(0); game.airborne(); const V = game.f.pos.constructor; window.V = V; window.path = []
  window.run = (n, each) => { for (let i = 0; i < n; i++) { each?.(i); game.step(); path.push([game.time(), ...game.f.pos.toArray()]) } }
  window.world = () => JSON.stringify([...game.edits].filter(([, e]) => e.blocks.size || e.craters.length || e.trees.size).map(([k, e]) => [k, [...e.blocks.keys()].sort((a, b) => a - b), e.craters.length, [...e.trees.keys()].sort((a, b) => a - b)]).sort())
  window.alive = () => { for (const c of game.chunks.values()) for (const b of c.buildings) if (b.x === home.x && b.z === home.z) return b.alive } // of the building that is hit
})
ok('nothing to show at first', await g(() => { document.getElementById('m-box').onclick(); return !game.tape.on && /Fly a little/.test(document.getElementById('note').textContent) }))
// An old hole, then half a minute with a building blown up, a missile, guns, an enemy shot down and a roll
await g(() => {
  let best = null; for (const c of game.chunks.values()) for (const b of c.buildings) if (b.ny > 6 && b.nx * b.nz < 40 && (!best || b.ny > best.b.ny)) best = { c, b }
  window.home = best.b; const t = best.b; game.f.reset(new V(t.x, 210, t.z + 1500), 0); game.updateWorld(game.f.pos, 0, 999); game.fx.explode(new V(t.x + 200, 5, t.z + 60), 50); run(2100, i => { if (i % 400 === 0) { game.f.pos.y = Math.max(game.f.pos.y, 210) } if (i === 300) { window.before = world();  } })
  game.f.reset(new V(t.x + 30, 190, t.z + 1500), 0); game.updateWorld(game.f.pos, 0, 999); path.length = 0; window.foe = game.spawn(game.f, 300); game.callWing(game.f)
  window.whole = [world(), alive()]
  game.levelling.on = true // nobody is at the stick
  run(1500, i => {
    if (i === 60) game.keys.add('Space'); if (i === 110) game.keys.delete('Space'); if (i === 200) game.f.startBarrel(1)
    if (i === 300) game.fx.explode(new V(t.x + 5, t.y + 30, t.z + 5), 60); if (i === 330) { game.aim.set(t.x + 150, 5, t.z + 100); game.fx.fireMissile(game.f.mount, game.aim, null) }
    if (i === 420) { foe.by = 'GUNS'; foe.hp = 0 }
  })
  window.after = [world(), alive()]; window.dead = [...game.life.dead].length; window.pos = game.f.pos.toArray(); window.told = 0; game.fx.share.to = () => { told++ }
})
const open = await g(() => { const s = performance.now(), r = window.rec = game.snapshot('Test'); const a = performance.now(); game.watchFlight(r); return [Math.round(a - s), Math.round(performance.now() - a), r.frames.length, r.edits.length, r.booms.length, r.cast.length, +(game.tape.to - game.tape.from).toFixed(1)] }); console.log('     snapshot ms, open ms, frames, edits, booms, cast, seconds', open)
ok('about half a minute', open[6] > 23 && open[6] < 31, open[6]); ok('nothing real moves or is told to friends', await g(() => told === 0 && game.f.pos.toArray().join() === pos.join()))
ok('the wingman is in it', await g(() => { const i = rec.cast.findIndex(c => c.coat?.name === 'Magpie'); let n = 0; for (const k of rec.frames) for (let j = 0; j < k.row.length; j += 32) if (k.row[j] === i) n++; return i > 0 && n > 300 && game.wing.men[0].o.visible === false }))
const shot = async name => { await g(() => game.draw()); await p.screenshot({ path: S + name }) }
ok('the building stands again at the start', await g(() => alive() === whole[1] && world() === whole[0]), await g(() => [alive(), whole[1], after[1]]))
await shot('box-start.png')
// Flown again: where the jet is, against where it really was
const far = await g(() => { let worst = 0, sum = 0, n = 0; while (game.tape.playing && n < 3000) { game.step(); n++; const u = game.tape.u; let i = path.findIndex(q => q[0] >= u); if (i < 1) continue; const a = path[i - 1], b = path[i], w = (u - a[0]) / (b[0] - a[0]), d = Math.hypot(...[1, 2, 3].map(k => a[k] + (b[k] - a[k]) * w - game.tape.eye.toArray()[k - 1])); worst = Math.max(worst, d); sum += d; if (n === 380) window.mid = [alive(), game.tape.eye.toArray()] } return { worst: +worst.toFixed(2), mean: +(sum / n).toFixed(3), steps: n } })
ok('flies the same path', far.worst < 1.5 && far.mean < .15, far); ok('ends with the same ruins', await g(() => world() === after[0] && alive() === after[1]), await g(() => [alive(), after[1]]))
await g(() => { const h = game.tape; let u = path[300][0]; game.seekTape(u - .1); h.playing = true; h.yaw += 1.1; h.dist = 90; for (let i = 0; i < 60; i++) game.step() }); await shot('box-blast.png')
ok('back to before it fell', await g(() => { game.seekTape(path[290][0]); return alive() === whole[1] }), await g(() => [alive(), whole[1]]))
ok('missile and enemy are there', await g(() => { game.seekTape(path[350][0]); return game.fx.flying.some(e => e.o.visible) }))
await g(() => { game.seekTape(path[215][0]); game.tape.dist = 34; game.tape.yaw += 2; game.tape.playing = true; for (let i = 0; i < 12; i++) game.step() }); await shot('box-roll.png')
const ms = await g(() => { game.seekTape(game.tape.from); game.tape.playing = true; const s = performance.now(); for (let i = 0; i < 600; i++) game.step(); return (performance.now() - s) / 600 }); console.log('     ms a step while playing', ms.toFixed(2))
// The bar
await g(() => { game.auto = true }); await p.waitForTimeout(300); await p.keyboard.press('Space'); await p.waitForTimeout(150); ok('Space pauses', await g(() => !game.tape.playing)); const u0 = await g(() => game.tape.u); await p.keyboard.press('ArrowRight'); ok('arrows jump a second', Math.abs(await g(() => game.tape.u) - u0 - 1) < .01)
const yaw = await g(() => game.tape.yaw); await p.mouse.move(400, 200); await p.mouse.down(); await p.mouse.move(600, 230, { steps: 4 }); await p.mouse.up(); await p.mouse.wheel(0, 200); ok('drag turns', Math.abs(await g(() => game.tape.yaw) - yaw) > .5)
await g(() => { const s = document.getElementById('x-time'); s.value = 500; s.oninput() }); ok('the slider goes anywhere', await g(() => Math.abs((game.tape.u - game.tape.from) / (game.tape.to - game.tape.from) - .5) < .02))
await p.click('#x-save'); await p.waitForFunction(() => /Saved|not/.test(document.getElementById('x-save').textContent)); ok('saves it', /Saved/.test(await p.textContent('#x-save')), await p.textContent('#x-save'))
await p.click('#x-done'); await p.waitForTimeout(300); await g(() => { game.auto = false })
ok('back in the pause menu with the world as it was', await g(() => !game.tape.on && document.getElementById('menu').open && world() === after[0] && alive() === after[1] && [...game.life.dead].length === dead && game.f.pos.toArray().join() === pos.join() && game.jet.visible), await g(() => [alive(), after[1], [...game.life.dead].length, dead]))
ok('flying on works', await g(() => { document.getElementById('menu').close(); run(120); return game.f.pos.distanceTo(new V(...pos)) > 100 }))
const cost = await g(() => { const f = game.f; let a = performance.now(); for (let i = 0; i < 4000; i++) game.recordTape(1, f, 0, game.model, null, game.input, true, false, []); return (performance.now() - a) / 4000 }); ok('recording costs next to nothing', cost < .03, cost.toFixed(4) + ' ms a step')
// Another day, from the album
await p.reload(); await p.waitForTimeout(500); await p.click('#t-album'); await p.waitForTimeout(400); await p.screenshot({ path: S + 'box-shelf.png' }); ok('it is on the shelf', /Test/.test(await p.textContent('#a-shelf')), await p.textContent('#a-shelf'))
await p.click('#a-shelf button'); await p.waitForTimeout(1200); ok('plays from the main menu', await g(() => game.tape.on && game.tape.playing && game.tape.u > game.tape.from) && !await p.isVisible('#title'))
await p.setViewportSize({ width: 390, height: 780 }); await p.waitForTimeout(400); await p.screenshot({ path: S + 'box-phone.png' }); await p.keyboard.press('Escape'); await p.waitForTimeout(300); ok('Esc goes back to the main menu', await p.isVisible('#t-make') && await g(() => !game.tape.on))
await p.click('#t-album'); await p.waitForTimeout(300); await p.click('#a-shelf button:last-child'); ok('asks before deleting', await p.isVisible('#a-flights')); await p.click('#a-shelf button:last-child'); await p.waitForSelector('#a-flights', { state: 'hidden' }).catch(() => ok('deleted', false))
console.log('failures', fail); await b.close()
