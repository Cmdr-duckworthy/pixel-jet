// The log: a game that can't start says so and shows it, and one that runs has it under Settings. Needs a build in dist
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
let fail = 0; const ok = (n, c, x) => { console.log(c ? 'ok  ' : 'FAIL', n, c ? '' : JSON.stringify(x)); if (!c) fail++ }
const b = await chromium.launch({ args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] }), url = 'file://' + process.cwd() + '/dist/index.html'
let p = await b.newPage(); await p.addInitScript(() => { const g = HTMLCanvasElement.prototype.getContext; HTMLCanvasElement.prototype.getContext = function (t, ...a) { return /webgl/.test(t) ? null : g.call(this, t, ...a) } })
await p.goto(url); await p.waitForSelector('#log[open]'); let t = await p.inputValue('#log textarea'); ok('no graphics: it says so and shows the log', /NO WEBGL2/.test(t) && /CRASH: .*WebGL/.test(t) && /could not start/.test(await p.textContent('#log p')), t); await p.close()
p = await b.newPage(); await p.goto(url); await p.waitForFunction(() => window.game); t = await p.evaluate(() => { console.error('a test'); game.play(0); game.draw(); game.openMenu?.('settings'); showLog(); return document.querySelector('#log textarea').value })
ok('running: errors are in it, with where they happened', /graphics ANGLE/.test(t) && /error: a test \[.*ride 0, world 0/.test(t) && /error 0/.test(t), t)
console.log('failures', fail); await b.close(); process.exit(fail ? 1 : 0)
