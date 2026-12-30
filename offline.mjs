// The game kept on phones: opens with no connection, changes only by its button, and computers always get the newest. node offline.mjs
import { createServer } from 'http'
import { readFileSync } from 'fs'
const D = process.env.HOME + '/jet/dist/', TYPE = { html: 'text/html', js: 'text/javascript', png: 'image/png', webmanifest: 'application/json' }
let bad = 0, version = 1, down = false, edge = null; const ok = (n, v, x = '') => { if (!v) bad++; console.log(v ? 'ok  ' : 'FAIL', n, v ? '' : JSON.stringify(x)) }
const site = createServer((q, r) => {
  if (down) return q.socket.destroy()
  const f = q.url.split('?')[0].slice(1) || 'index.html'; let body; try { body = readFileSync(D + f) } catch { r.writeHead(404); return r.end() }
  if (f === 'index.html') { const v = edge && !q.url.includes('?') ? edge : version; body = String(body).replace('<head>', `<head><meta name="v" content="${v}">`).replace(/(name="version" content=")[^"]*/, `$12026-01-0${v}T00:00:00.000Z`) } // edge: what the site's servers still hand out at the plain address
  r.writeHead(200, { 'Content-Type': TYPE[f.split('.').pop()] ?? 'text/plain', 'Cache-Control': 'max-age=600' }); r.end(body)
})
await new Promise(r => site.listen(0, '127.0.0.1', r)); const URL_ = `http://localhost:${site.address().port}/`
const { chromium } = (await import('module')).createRequire('/opt/node-tools/')('playwright'), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const open = async phone => { const p = await (await b.newContext({ viewport: { width: 844, height: 390 }, hasTouch: phone, isMobile: phone })).newPage(); await p.addInitScript(() => { window.requestAnimationFrame = () => 0 }); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 300))); return p }
const v = p => p.evaluate(() => document.querySelector('[name=v]').content), up = p => p.waitForFunction(() => window.game, null, { polling: 50 }), go = async (p, at = '') => { await p.goto(URL_ + at); await up(p) }

const p = await open(true); await go(p); await p.waitForFunction(() => !document.getElementById('m-update').hidden, null, { polling: 50 }); ok('a phone keeps it on the first visit', true)
version = 2; await go(p); ok('a new version does not come by itself', await v(p) === '1'); await p.reload(); await up(p); ok('nor by reloading', await v(p) === '1')
down = true; await go(p); ok('opens with no connection', await v(p) === '1'); await go(p, '?room=ABCDE'); ok('so does a link with something after it', await v(p) === '1'); await go(p, 'index.html'); ok('and index.html', await v(p) === '1')
await p.goto(URL_ + 'privacy.html'); ok('and the other pages', (await p.textContent('h1')) === 'Privacy policy'); await go(p)
const says = t => p.waitForFunction(t => document.getElementById('note').textContent.startsWith(t), t, { polling: 50 }).then(() => true, () => false)
await p.tap('#t-settings'); await p.evaluate(() => game.draw()); await p.locator('#m-update').scrollIntoViewIfNeeded(); await p.screenshot({ path: process.env.HOME + '/shots/offline.png' })
await p.tap('#m-update'); ok('a site that does not answer is not blamed on the connection', await says('The site could not')); await p.context().setOffline(true); await p.tap('#m-update'); ok('updating with no connection says so', await says('No connection')); await p.context().setOffline(false); await go(p); ok('and leaves the game whole', await v(p) === '1')
down = false; edge = 1; await p.evaluate(() => localStorage.setItem('mine', 'here')); await p.tap('#t-settings'); await p.tap('#m-update'); await p.waitForFunction(() => document.querySelector('[name=v]')?.content === '2', null, { polling: 100 }).catch(() => {}); await up(p)
ok('the button brings the new version, also while the old one is still handed out', await v(p) === '2'); edge = null; ok('Settings say which version it is', (await p.textContent('#m-version')).startsWith('Version 2 Jan'), await p.textContent('#m-version')); ok('and saves are still there', await p.evaluate(() => localStorage.getItem('mine')) === 'here')
down = true; await go(p); ok('which then opens with no connection too', await v(p) === '2'); down = false
await p.waitForFunction(() => !document.getElementById('m-update').hidden, null, { polling: 50 }); await p.tap('#t-settings'); await p.tap('#m-update'); ok('nothing new is said to be so', await says('You have the newest'))
await p.screenshot({ path: process.env.HOME + '/shots/offline-newest.png' }); await p.evaluate(() => { document.getElementById('menu').close(); game.play() }); ok('no button in the middle of a flight', await p.evaluate(() => getComputedStyle(document.getElementById('m-update')).display) === 'none')

const c = await open(false); await go(c); await c.waitForTimeout(1500); ok('a computer has no button and keeps nothing', await c.evaluate(async () => document.getElementById('m-update').hidden && !(await caches.keys()).length && !(await navigator.serviceWorker.getRegistrations()).length))
version = 3; await c.reload(); await up(c); ok('and gets the newest by itself', await v(c) === '3')
console.log('failures', bad); await b.close(); site.close(); site.closeAllConnections()
