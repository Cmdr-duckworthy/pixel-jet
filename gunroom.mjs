// The gunner plane in a room: its gunner hurts another player where the rules allow it, never where they don't, and the other player sees it turn and fire. Needs the local server and dist-rooms, see rooms.mjs
import { createRequire } from 'module'
import { createServer } from 'http'
import { readFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(readFileSync('dist-rooms/index.html')) }).listen(0), home = `http://127.0.0.1:${web.address().port}/`
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const player = async url => { const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(url); return p }
for (const pvp of [true, false]) {
  const A = await player(home); await A.click('#t-together'); await A.uncheck('#t-police'); await A.setChecked('#t-pvp', pvp); await A.click('#t-create'); await A.waitForSelector('#t-pick:not([hidden])')
  const B = await player(home + '#' + await A.evaluate(() => game.net.code)); await B.click('#t-join'); await B.waitForSelector('#t-pick:not([hidden])')
  await A.evaluate(() => { game.play(9); game.auto = false }); await B.evaluate(() => { game.play(0); game.auto = false; window.low = 100; window.turned = 0; window.fired = 0 })
  for (let i = 0; i < 90; i++) { // B hangs behind A. Held in place, so both are always where the test wants them
    await Promise.all([A, B].map((p, k) => p.evaluate(k => { const f = game.f; for (let i = 0; i < 5; i++) { f.pos.set(k * 30, 600 + k * 30, 600 + k * 180); f.q.set(0, 0, 0, 1); f.vel.set(0, 0, -100); f.landed = false; game.step() }
      if (k) { low = Math.min(low, game.fx.player.hp); const o = [...game.net.players.values()][0], c = o?.rides[9]?.crew; if (c) { turned = Math.max(turned, Math.abs(c.head.rotation.y - Math.PI)); fired += o.crew } } }, k))); await new Promise(r => setTimeout(r, 36))
  }
  const s = await B.evaluate(() => [low, turned, fired]), n = pvp ? 'shoots another player, who sees it' : 'leaves a friend alone'
  ok(n, pvp ? s[0] < 100 && s[2] > 0 : s[0] === 100 && !s[2], s); await A.close(); await B.close()
}
console.log('failures', fail); await b.close(); web.close(); process.exit(fail ? 1 : 0)
