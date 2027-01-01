// Behind the finished shield the Xtreme bores straight through mountains and goes through towns, and with it down it goes over them as before. node plough.mjs, needs a build in dist. Pictures in ~/shots
import { createRequire } from 'module'
import { writeFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await (await b.newContext({ viewport: { width: 1280, height: 720 } })).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 500)))
await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true; localStorage.setItem('pixel-jet', JSON.stringify({ tally: { xtreme: 1, xpart: 6 } })) })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
await p.evaluate(() => { game.play(67); game.auto = false; game.setHeat(0); game.quest.hold = true; game.real.on = false
  // the tallest rise within reach, and a level run at it from 700 short, well below its top
  let top = { h: 0 }; for (let x = -6000; x <= 6000; x += 100) for (let z = -6000; z <= 6000; z += 100) { const h = game.height(x, z); if (h > top.h) top = { x, z, h } }
  window.top_ = top
  window.fly = (shield, phone, speed = 140) => { const f = game.f, pad = game.pad, y = top.h * .55; game.resetWorld(); game.digs.length = 0; f.reset(f.pos.clone().set(top.x, y, top.z + 700), 0); game.updateWorld(f.pos, 0, 999); f.slowly = false; f.speed = 140; f.vel.set(0, 0, -140); f.throttle = f.lever = speed > 140 ? 1 : .8; f.od = speed > 140 ? 2 : 0; pad.throttle = f.throttle; pad.sliding = false; pad.on = pad.point = phone; pad.hands = false; pad.x = pad.y = 0
    let low = 1e9, high = -1e9; for (let i = 0; i < 2000 && f.pos.z > top.z - 500 && !game.dead; i++) { if (!shield) game.shield.left = 0; game.step(); low = Math.min(low, f.pos.y); high = Math.max(high, f.pos.y) }
    pad.on = pad.point = false; return { y, low, high, dead: !!game.dead, ground: top.h, now: game.ground(top.x, top.z), hp: game.fx.player.hp, past: f.pos.z < top.z - 400, tunnels: game.digs.length, over: game.height(top.x, top.z) } }
})
for (const [n, phone, v] of [['keys', false], ['phone', true], ['phone in overdrive', true, 900]]) {
  const r = await p.evaluate(([phone, v]) => fly(true, phone, v), [phone, v])
  ok(`${n}: level through a tunnel, the mountain still standing over it`, !r.dead && r.past && r.high - r.y < 30 && r.y - r.low < 30 && r.tunnels > 0 && r.over > r.y + 100 && r.hp === 100, r)
}
const shot = async n => writeFileSync(`${process.env.HOME}/shots/${n}.png`, Buffer.from((await p.evaluate(() => { game.draw(); return document.getElementById('gl').toDataURL() })).split(',')[1], 'base64'))
const run = (n, back) => p.evaluate(([n, back]) => { const f = game.f; if (back) { game.resetWorld(); game.digs.length = 0; f.reset(f.pos.clone().set(top_.x, top_.h * .55, top_.z + back), 0); game.updateWorld(f.pos, 0, 999); f.slowly = false; f.vel.set(0, 0, -140); f.throttle = .8 } for (let i = 0; i < n; i++) { game.step(); game.draw() } }, [n, back])
await run(70, 600); await shot('mouth'); await run(200); await shot('plough')
const turn = await p.evaluate(() => { const f = game.f; game.resetWorld(); game.digs.length = 0; f.reset(f.pos.clone().set(top_.x, top_.h * .55, top_.z + 400), 0); game.updateWorld(f.pos, 0, 999); f.slowly = false; f.vel.set(0, 0, -140); f.throttle = .8
  let low = 1e9, high = -1e9; for (let i = 0; i < 600 && !game.dead; i++) { if (i === 120) game.keys.add('ArrowRight'); if (i === 420) game.keys.delete('ArrowRight'); game.step(); low = Math.min(low, f.pos.y); high = Math.max(high, f.pos.y) } return { dead: !!game.dead, low, high, y: top_.h * .55, x: f.pos.x - top_.x, tunnels: game.digs.length } })
ok('turning inside the mountain: a new tunnel that way', !turn.dead && Math.abs(turn.x) > 100 && turn.tunnels > 1, turn)
const down = await p.evaluate(() => fly(false, true))
ok('shield down: it goes over, and the mountain stands', !down.dead && down.high - down.y > 30 && down.now > down.ground - 6, down)
const town = await p.evaluate(() => { const f = game.f; game.resetWorld(); f.reset(f.pos.clone().set(0, 30, 900), 0); game.updateWorld(f.pos, 0, 999); f.slowly = false; f.vel.set(0, 0, -140); f.throttle = .8
  let low = 1e9; for (let i = 0; i < 900 && !game.dead; i++) { game.step(); low = Math.min(low, f.pos.y) } return { dead: !!game.dead, low, z: f.pos.z, hit: [...game.edits.values()].reduce((n, e) => n + e.blocks.size + e.trees.size, 0) } })
ok('low through the land: nothing stops it', !town.dead && town.low > 3 && town.hit > 0, town)
console.log('failures', fail); await b.close()
