// The graphics card: nothing big is left to build on the way down to a world, no loop in the ground is written out, and the game rests when the card lets go and goes on after. Needs a build in dist
import { createRequire } from 'module'
import { readFileSync } from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
let fail = 0; const ok = (n, c, x) => { console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); if (!c) fail++ }
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await (await b.newContext({ viewport: { width: 640, height: 360 } })).newPage(); p.on('pageerror', e => ok('no errors', false, e.stack.slice(0, 400)))
await p.addInitScript(() => { document.hasFocus = () => true; const G = WebGL2RenderingContext.prototype, { shaderSource, attachShader, linkProgram } = G; window.big = []; G.shaderSource = function (s, t) { s.long = t.length; return shaderSource.call(this, s, t) }; G.attachShader = function (q, s) { q.long = (q.long ?? 0) + s.long; return attachShader.call(this, q, s) }; G.linkProgram = function (q) { if (q.long > 50000) big.push(q.long); return linkProgram.call(this, q) } })
await p.goto('file://' + process.cwd() + '/dist/index.html'); await p.waitForFunction(() => window.game?.frames > 3 || window.game?.title)
const src = readFileSync('src/worlds.js', 'utf8') + readFileSync('src/planet.js', 'utf8'); ok('loops in the far ground end at a uniform', !/for\(int \w+=\d+;\w+<\d+;/.test(src), src.match(/for\(int \w+=\d+;\w+<\d+;/)?.[0])
let r = await p.evaluate(async () => { // a colony ship sent to the red world in free flight, all the way down
  const $ = i => document.getElementById(i), steps = n => { for (let i = 0; i < n; i++) game.step() }; game.auto = false; game.play(22); game.setHeat(0); game.quest.hold = true; game.meteors.wait = 1e9; steps(5); game.draw(); await new Promise(r => setTimeout(r, 6000)); game.draw(); big.length = 0
  game.openMenu('map'); const c = game.chart; c.stars = false; c.id = 0; c.i = 1; $('s-level').click(); $('s-level').click(); $('s-send').click(); $('menu').close(); steps(60); game.act('KeyH'); let n = 0; while (game.gun.on && n++ < 4000) { steps(1); if (n % 40 === 0) game.draw() }
  const s = game.convoy, f = game.f; n = 0; while (s.stage === 2 && n++ < 3000) { f.pos.copy(s.p); f.pos.x += 260; f.pos.y += 120; f.vel.copy(s.v); f.speed = f.vel.length(); if (n % 30 === 0) { s.u += .02; game.draw() } steps(1) } const at = s.stage; n = 0; while (game.raise.n && n++ < 4000) { steps(1); if (n % 60 === 0) game.draw() } steps(60); game.draw(); return [at, game.raise.n, game.known(1, 0).col, big.slice()] })
ok('the ship lands and nothing big had to be built on the way', r[0] === 4 && r[1] === 0 && r[2] === 8 && !r[3].length, r)
r = await p.evaluate(async () => { game.auto = true; const x = $gl().getExtension('WEBGL_lose_context'), wait = s => new Promise(r => setTimeout(r, s)), y = () => game.f.pos.x + game.f.pos.y + game.f.pos.z + game.frames; function $gl() { return document.getElementById('gl').getContext('webgl2') }
  x.loseContext(); await wait(100); const a = y(); await wait(500); const still = y() === a && game.resting(); x.restoreContext(); let n = 0; do await wait(100); while (game.resting() && n++ < 200); await wait(1500); return [still, game.resting(), y() !== a] })
ok('it rests while the card is gone and goes on by itself after', r.join() === 'true,false,true', r)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
