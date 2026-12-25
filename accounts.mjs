// Accounts against a local server that trusts a made-up Google key. It starts and stops the server itself: WRANGLER=/path/to/wrangler node accounts.mjs
// First: VITE_ROOMS=ws://127.0.0.1:8787 npx vite build --outDir dist-rooms
import { createRequire } from 'module'
import { createServer } from 'http'
import { readFileSync, mkdtempSync, writeFileSync } from 'fs'
import { spawn } from 'child_process'
import { generateKeyPairSync, createSign } from 'crypto'
const { chromium } = createRequire('/opt/node-tools/')('playwright'), wait = ms => new Promise(r => setTimeout(r, ms)), SERVER = 'http://127.0.0.1:8787'
const pair = generateKeyPairSync('rsa', { modulusLength: 2048 }), other = generateKeyPairSync('rsa', { modulusLength: 2048 }), CLIENT = readFileSync('src/account.js', 'utf8').match(/CLIENT = '([^']+)'/)[1]
const dir = mkdtempSync('/tmp/accounts-'); writeFileSync(dir + '/env', `TEST_KEYS='${JSON.stringify({ keys: [{ ...pair.publicKey.export({ format: 'jwk' }), kid: 'one' }] })}'\n`)
const start = () => spawn(process.env.WRANGLER ?? 'wrangler', ['dev', '--port', '8787', '--ip', '127.0.0.1', '--env-file', dir + '/env', '--persist-to', dir], { cwd: 'server', stdio: 'ignore', detached: true, env: { ...process.env, CI: '1', WRANGLER_SEND_METRICS: 'false' } })
let server = start(); const stop = () => { try { process.kill(-server.pid) } catch {} }; process.on('exit', stop)
const up = async () => { for (let i = 0; i < 80; i++) { try { await fetch(SERVER); return } catch { await wait(500) } } throw Error('the server did not start') }; await up()
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, typeof x === 'string' ? x : JSON.stringify(x)); if (!v) fail++ }
const b64 = o => Buffer.from(typeof o === 'string' ? o : JSON.stringify(o)).toString('base64url'), now = () => Math.floor(Date.now() / 1000)
function note(sub, more = {}, key = pair.privateKey, head = {}) { const a = b64({ alg: 'RS256', kid: 'one', ...head }) + '.' + b64({ iss: 'https://accounts.google.com', aud: CLIENT, sub, email: 'pilot@example.com', name: 'A Pilot', iat: now(), exp: now() + 3600, ...more }); return a + '.' + createSign('RSA-SHA256').update(a).sign(key).toString('base64url') }
const web = createServer((q, r) => { r.setHeader('content-type', 'text/html'); r.end(readFileSync('dist-rooms/index.html')) }).listen(0), home = `http://127.0.0.1:${web.address().port}/`, Origin = home.slice(0, -1)
const call = async (what, o, origin = Origin) => { const r = await fetch(`${SERVER}/account/${what}`, { method: 'POST', body: typeof o === 'string' ? o : JSON.stringify(o), headers: { Origin: origin } }); return [r.status, await r.json().catch(() => null)] }

// The server by itself
for (const [n, t] of [['made up', 'a.b.c'], ['signed by somebody else', note('1', {}, other.privateKey)], ['too old', note('1', { exp: now() - 5 })], ['for another site', note('1', { aud: 'x' })], ['from another sender', note('1', { iss: 'https://example.com' })], ['without a signature', note('1', {}, pair.privateKey, { alg: 'none' })], ['missing', undefined]]) ok(`a sign-in that is ${n} is refused`, (await call('in', { credential: t }))[0] === 401)
{ const t = note('1').split('.'); t[1] = b64({ ...JSON.parse(Buffer.from(t[1], 'base64url')), sub: '2' }); ok('a changed number is refused', (await call('in', { credential: t.join('.') }))[0] === 401) }
ok('another site is refused', (await call('in', { credential: note('1') }, 'https://example.com'))[0] === 403)
const [, a] = await call('in', { credential: note('1') }), [, b2] = await call('in', { credential: note('1') }), [, c] = await call('in', { credential: note('2') })
ok('one account for one player, a key for each device', a.token.slice(0, 64) === b2.token.slice(0, 64) && a.token !== b2.token && a.token.slice(0, 64) !== c.token.slice(0, 64) && a.n === 0 && a.data === null)
ok('a save goes in', (await call('put', { token: a.token, base: 0, data: '{"paint":3}' }))[1]?.n === 1); { const [s, o] = await call('get', { token: b2.token }); ok('and comes out on the other device', s === 200 && o.data === '{"paint":3}' && o.n === 1) }
{ const [s, o] = await call('put', { token: b2.token, base: 0, data: '{"paint":4}' }); ok('an older base is refused and the newer save comes back', s === 409 && o.data === '{"paint":3}') }
for (const [n, d] of [['too big', JSON.stringify({ name: 'x'.repeat(61000) })], ['not JSON', '{'], ['a list', '[]'], ['nothing', 'null'], ['full of other things', '{"photos":1}'], ['no text', 5]]) ok(`a save that is ${n} is refused`, (await call('put', { token: a.token, base: 1, data: d }))[0] === 400)
{ const kept = readFileSync('src/account.js', 'utf8').match(/for \(const k of (\['career'[^\]]*\])/)[1].replace(/'/g, '"'), all = JSON.stringify(Object.fromEntries([...JSON.parse(kept), 'race'].map(k => [k, 1]))); const [s] = await call('put', { token: c.token, base: 0, data: all }); ok('everything the game sends along is let in', s === 200, s) }
ok('garbage is refused', (await call('put', 'nonsense'))[0] === 400 && (await call('put', 'null'))[0] === 400); ok('a wrong key is refused', (await call('get', { token: a.token.slice(0, 65) + '0'.repeat(64) }))[0] === 401 && (await call('get', { token: 'x' }))[0] === 401)
{ const [, { code }] = await call('code', { token: a.token }); const [s, o] = await call('use', { code: code.toLowerCase().slice(0, 4) + ' ' + code.slice(4) }); ok('a code signs another device in', /^[A-Z2-9]{8}$/.test(code) && s === 200 && o.token.slice(0, 64) === a.token.slice(0, 64) && o.data === '{"paint":3}', code); ok('once', (await call('use', { code }))[0] === 404); ok('a made-up code does nothing', (await call('use', { code: 'ABCDEFGH' }))[0] === 404) }
ok('signing out ends that key alone', (await call('out', { token: b2.token }))[0] === 200 && (await call('get', { token: b2.token }))[0] === 401 && (await call('get', { token: a.token }))[0] === 200)
await call('gone', { token: a.token }); ok('deleting ends every key', (await call('get', { token: a.token }))[0] === 401); { const [, o] = await call('in', { credential: note('1') }); ok('and leaves nothing', o.n === 0 && o.data === null && o.old === null) }
{ let last = 200; for (let i = 0; i < 45 && last === 200; i++) last = (await call('get', { token: c.token }))[0]; ok('too many calls are turned away', last === 429) }

// Two devices
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
async function device(size = [960, 540], touch = false) {
  const p = await (await b.newContext({ viewport: { width: size[0], height: size[1] }, hasTouch: touch, isMobile: touch, deviceScaleFactor: touch ? 2 : 1 })).newPage(); p.on('pageerror', e => ok('no page error', false, e.stack.slice(0, 400)))
  await p.route('https://accounts.google.com/**', r => r.fulfill({ contentType: 'text/javascript', body: `window.google = { accounts: { id: { initialize(o) { window.asked = o }, renderButton(at) { at.innerHTML = '<div style="width:220px;height:40px;background:#202124;color:#fff;font:14px/40px sans-serif;text-align:center">Sign in with Google</div>' }, disableAutoSelect() { window.forgot = true } } } }` }))
  await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(home, { timeout: 60000 }); await p.waitForFunction(() => window.game?.account, null, { polling: 50 }); p.g = (f, a) => p.evaluate(f, a)
  p.shot = async n => { await p.g(() => game.draw()); await p.screenshot({ path: `${process.env.HOME}/shots/acc-${n}.png` }) }
  p.sign = async sub => { await p.g(() => document.querySelector('[data-do=close]')?.click()); await p.click('#t-account'); await p.waitForFunction(() => window.asked, null, { polling: 50 }); await p.g(t => window.asked.callback({ credential: t }), note(sub)); await p.waitForFunction(() => game.account.in, null, { polling: 50 }); await wait(400) }
  p.save = () => p.g(() => JSON.parse(localStorage.getItem('pixel-jet') ?? '{}')); p.cash = (cash, day = 3) => p.g(([cash, day]) => { const c = game.career.data ??= { v: 5, worlds: {}, finds: [], up: 0, moon: 0, spot: [0, 0], ch: 1, flights: 0, at: 7, own: [7], log: {}, met: {}, seen: ['arrival'], hire: {} }; Object.assign(c, { cash, day }); game.saved.career = c; localStorage.setItem('pixel-jet', JSON.stringify(game.saved)) }, [cash, day]); p.line = () => p.textContent('#c-line')
  return p
}
const A = await device(); await A.cash(5000); ok('Google is asked only once the page is opened', !await A.g(() => window.asked)); await A.click('#t-account'); await A.waitForFunction(() => window.asked, null, { polling: 50 }); await A.shot('out'); await A.g(() => document.querySelector('[data-do=close]').click())
await A.sign('77'); ok('signed in, and the career has gone along', (await A.line()).startsWith('You are signed in') && await A.g(() => game.account.n) === 1, await A.line()); await A.shot('in')
ok('the key is kept, nothing about the player', !/pilot|example|Pilot/.test(await A.g(() => localStorage.getItem('pixel-jet-account'))))
const B = await device([390, 844], true); await B.sign('77'); ok('an empty phone gets the career without a question', (await B.save()).career?.cash === 5000 && !await B.g(() => game.account.clash)); await B.shot('in-up')
await A.click('[data-do=code]'); await A.waitForSelector('#account output'); await A.shot('code'); const code = await A.textContent('#account output')
const C = await device([844, 390], true); await C.click('#t-account'); await C.shot('out-side'); await C.fill('#c-code', code); await C.click('[data-do=use]'); await C.waitForFunction(() => game.account.in, null, { polling: 50 }); await wait(400); ok('a code does the same as Google', (await C.save()).career?.cash === 5000)
await B.cash(9000, 4); await B.g(() => game.account.send()); await A.g(() => game.account.pull()); ok('the newer save comes over when only one side changed', (await A.save()).career.cash === 9000)
await A.cash(20000, 6); await A.g(() => game.account.send()); await B.cash(12000, 5); await B.g(() => game.account.pull()); ok('two changed careers: the player is asked', await B.g(() => !!game.account.clash) && await B.locator('#account .card').count() === 2, await B.textContent('#c-body')); await B.shot('clash-up')
await B.g(() => game.account.send()); ok('nothing is sent over it before that', (await B.save()).career.cash === 12000); await B.click('[data-do=there]'); await wait(500); ok('the account is chosen', (await B.save()).career.cash === 20000)
await B.click('[data-do=old]'); ok('the other one is kept', (await B.textContent('#c-body')).includes('12,000')); await B.shot('old-up'); await B.click('[data-do=swap]'); await wait(500); ok('and can be fetched back', (await B.save()).career.cash === 12000)
await C.cash(1, 2); await C.g(() => game.account.pull()); await C.shot('clash-side'); await C.click('[data-do=here]'); await wait(500); ok('this device is chosen', (await C.save()).career.cash === 1); await A.g(() => game.account.pull()); ok('and the others follow', (await A.save()).career.cash === 1)
// Records on both sides
await A.g(() => { game.saved.best = [500, 0, 0, 0]; game.saved.tally = { ...game.saved.tally, x: 5 } }); await A.g(() => game.account.send()); await C.g(() => { game.saved.best = [100, 900, 0, 0] }); await C.g(() => game.account.pull()); ok('the better of both records stays', (await C.save()).best.slice(0, 2).join() === '500,900', (await C.save()).best); await A.g(() => game.account.pull()); ok('on every device', (await A.save()).best.slice(0, 2).join() === '500,900')
// Offline
stop(); await wait(1500); await A.cash(777, 7); await A.g(() => game.account.send()); ok('no connection: the game goes on and says so', (await A.save()).career.cash === 777 && (await A.textContent('#c-word')).startsWith('No connection')); await A.shot('offline'); server = start(); await up(); await A.g(() => game.account.send()); await C.g(() => game.account.pull()); ok('it goes along later', (await C.save()).career.cash === 777)
// Not while flying
await C.click('[data-do=close]'); await A.cash(888, 8); await A.g(() => game.account.send()); await C.g(() => { document.getElementById('t-start').click(); document.getElementById('t-play')?.click() }); await wait(300); await C.g(() => game.account.pull()); ok('a newer save waits while somebody flies', await C.g(() => game.account.wait) && (await C.save()).career.cash === 777)
// A save that is not right
{ const token = await A.g(() => JSON.parse(localStorage.getItem('pixel-jet-account')).token); await call('put', { token, base: await A.g(() => game.account.n), data: '{"career":{"v":5,"cash":-1}}' }); await A.g(() => game.account.pull()); ok('a broken save is not taken over', (await A.save()).career.cash === 888); await call('put', { token, base: await A.g(() => game.account.n) + 1, data: JSON.stringify({ career: (await A.save()).career }) }); await A.g(() => game.account.pull()) }
// The controller and keys: every button can be reached
await A.g(() => document.querySelector('[data-do=close]')?.click()); await A.click('#t-account'); await wait(300); ok('the first button has the focus', await A.g(() => document.activeElement.closest('#account') !== null))
await A.click('[data-do=sure]'); await A.shot('sure'); await A.click('[data-do=gone]'); await wait(500); ok('deleted, and the game stays here', !await A.g(() => game.account.in) && (await A.save()).career.cash === 888 && (await A.textContent('#c-word')).startsWith('Your account is deleted'))
await C.g(() => game.account.pull()); ok('the other devices are signed out and keep their game', !await C.g(() => game.account.in) && !!(await C.save()).career)
await A.sign('77'); await A.click('[data-do=out]'); await wait(500); ok('sign out', !await A.g(() => game.account.in) && await A.g(() => window.forgot) && await A.g(() => !localStorage.getItem('pixel-jet-account')))
for (const p of [A, B, C]) ok('nothing sticks out', await p.g(() => document.documentElement.scrollWidth <= innerWidth))
await b.close(); web.close(); stop(); console.log('failures', fail); process.exit(fail ? 1 : 0)
