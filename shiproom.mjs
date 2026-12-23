// Two battleships in a room: one berth each, both seen by both, and shells that hurt the other one. Needs the local server and dist-rooms, see rooms.mjs
import { createRequire } from 'module'
import { createServer } from 'http'
import { readFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(readFileSync('dist-rooms/index.html')) }).listen(0), home = `http://127.0.0.1:${web.address().port}/`
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const player = async url => { const p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400))); await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(url); return p }
const A = await player(home); await A.click('#t-together'); await A.uncheck('#t-police'); await A.setChecked('#t-pvp', true); await A.click('#t-create'); await A.waitForSelector('#t-pick:not([hidden])')
const B = await player(home + '#' + await A.evaluate(() => game.net.code)); await B.click('#t-join'); await B.waitForSelector('#t-pick:not([hidden])')
const both = async (n, f) => { let out; for (let i = 0; i < n; i++) { out = await Promise.all([A, B].map(p => p.evaluate(f))); await new Promise(r => setTimeout(r, 36)) } return out }
for (const p of [A, B]) await p.evaluate(() => { game.play(11); game.auto = false })
const see = await both(20, () => { for (let i = 0; i < 5; i++) game.step(); const o = [...game.net.players.values()][0]; return [game.f.pos.x, o?.p.x, o?.rides[11]?.o.visible, o?.ground, game.docks.free] })
ok('each has a berth and sees the other', see.every(s => s[2] && s[3] && !s[4]) && Math.abs(see[0][0] - see[1][1]) < 2 && Math.abs(see[0][0] - see[1][0]) > 25, see)
await A.evaluate(() => { game.f.reset(game.f.pos.clone().set(1500, 0, -2600), 0) }); await B.evaluate(() => { window.low = 100; game.f.reset(game.f.pos.clone().set(1900, 0, -2600), 0) })
const hit = await both(110, () => { const f = game.f, o = [...game.net.players.values()][0], dx = o.p.x - f.mount.pos.x, dz = o.p.z - f.mount.pos.z; if (window.low === undefined) { f.aimYaw = Math.atan2(dx, -dz); f.aimPitch = Math.atan2(10 - f.mount.pos.y, Math.hypot(dx, dz)) - f.tilt; game.act('KeyF') } for (let i = 0; i < 5; i++) game.step(); if (window.low !== undefined) low = Math.min(low, game.fx.player.hp, game.dead ? 0 : 100); return window.low ?? f.muzzles().length })
ok('a broadside hurts the other ship', hit[0] === 3 && hit[1] < 95, hit); await B.evaluate(() => game.draw()); await B.screenshot({ path: `${process.env.HOME}/shots/d-room.png` })
console.log('failures', fail); await b.close(); web.close(); process.exit(fail ? 1 : 0)
