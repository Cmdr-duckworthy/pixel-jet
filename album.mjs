// Photo mode fills the album with what is clearly in the picture, and nothing else. Pictures go to ~/shots.
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), S = process.env.HOME + '/shots/'
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, JSON.stringify(x)); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 }, acceptDownloads: true }); p.setDefaultTimeout(60000)
p.on('pageerror', e => ok('no page error', false, e.message)); await p.addInitScript(() => { document.hasFocus = () => true })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(400)
await p.evaluate(() => {
  game.auto = false; game.quest.hold = true; game.play(0); game.airborne()
  // Waits near a place until something of that page is there, then takes its picture from a little way off. away: looks the other way
  window.shoot = (id, x, z, { y = 160, steps = 30, set, away, nth = 0 } = {}) => {
    const page = game.PAGES.find(q => q[0] === id), look = document.getElementById('p-new'); set?.(); game.f.pos.set(x, y, z); game.updateWorld(game.f.pos, 0, 999); let at = null
    for (let i = 0; i < steps * 20 && !(i >= steps && at); i++) { game.f.pos.set(x, y, z); game.f.hp = 100; game.step(); at = page[2]().sort((a, b) => Math.hypot(a[0] - x, a[2] - z) - Math.hypot(b[0] - x, b[2] - z))[nth] }
    if (!at) return 'none about'
    document.getElementById('m-photo').onclick(); const c = game.photo, r = at[3]; c.fov = 55; c.pos.set(at[0] + r * 2.2, Math.max(game.surface(at[0] + r * 2.2, at[2] + r * 3) + 6, at[1] + r * .9), at[2] + r * 3); if (id === 'lights') { c.pos.copy(game.camera.position); at = page[2]()[0] }
    const d = [at[0] - c.pos.x, at[1] - c.pos.y, at[2] - c.pos.z]; c.yaw = Math.atan2(-d[0], -d[2]) + (away ? Math.PI : 0); c.pitch = Math.atan2(d[1], Math.hypot(d[0], d[2])); game.draw(); document.getElementById('p-save').click(); const s = look.textContent; if (!s) window.why = [at, c.pos.toArray(), game.camera.position.toArray(), [.2, .4, .6, .8].map(u => { const q = c.pos.clone().lerp({ x: at[0], y: at[1], z: at[2] }, u); return [game.surface(q.x, q.z, q.y) | 0, q.y | 0, !!game.blockAt(q.x, q.y, q.z), game.lifeAt(q.x, q.y, q.z)?.kind] })]; document.getElementById('p-done').click(); return s
  }
})
const shoot = async (...a) => { const s = await p.evaluate(a => shoot(...a), a); if (process.env.WHY && !s) console.log(JSON.stringify(await p.evaluate('window.why'))); return s }, book = () => p.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('pixel-jet-album') ?? '{}')))
ok('looking away finds nothing', !(await shoot('whale', 2950, -900, { away: true })).includes('Whales'))
ok('whales', (await shoot('whale', 2950, -900)).includes('Whales'), await book())
ok('a second picture is not new', !(await shoot('whale', 2950, -900)).includes('Whales'))
const carrier = [1850, -700]
ok('deck crew', (await shoot('crew', ...carrier, { nth: 6 })).includes('Deck crew'), await book())
const war = await p.evaluate(() => { const s = game.fleet.find(s => s.on); return [s.x, s.z] }); { const s = await shoot('warship', ...war); ok('warship', s.includes('Warship') || (await book()).includes('warship')) } // one may already have been in the background of the whales
const st = await p.evaluate(() => [game.stops[0][0], game.stops[0][2]]); ok('train', (await shoot('train', ...st, { y: 260 })).includes('Train'))
const farm = await p.evaluate(() => { for (let i = 0; i < 60; i++) { const x = (i % 8) * 900 - 3000, z = (i >> 3) * 900 - 3000; game.f.pos.set(x, 200, z); game.updateWorld(game.f.pos, 0, 999); for (const c of game.chunks.values()) if (c.sites.farm) return [c.sites.farm.x + 170, c.sites.farm.z + 48] } }); ok('cows', (await shoot('cow', ...farm)).includes('Cows'), farm)
await p.evaluate(() => { game.volcano.hold = 30 }); ok('volcano', (await shoot('volcano', 4200, -2700, { y: 400 })).includes('Volcano')); await p.evaluate(() => { game.volcano.hold = null })
await p.evaluate(() => { game.wild.hold.spout = [3000, 0] }); ok('tornado', (await shoot('tornado', 2600, 0)).includes('Tornado')); await p.evaluate(() => { delete game.wild.hold.spout })
await p.evaluate(() => { game.weather.hold = 1 }); ok('lightning', (await shoot('lightning', 1800, 900, { steps: 40 })).includes('Lightning'))
const late = await p.evaluate(() => { let i = 0; while (!(game.weather.strike.age > .8 && game.weather.strike.age < 1.2) && i++ < 2000) game.step(); const was = game.PAGES.find(q => q[0] === 'lightning')[2]().length; document.getElementById('m-photo').onclick(); const now = game.PAGES.find(q => q[0] === 'lightning')[2]().length; document.getElementById('p-done').click(); game.weather.hold = null; return [was, now] }); ok('the last lightning shows again in photo mode', !late[0] && late[1] > 0, late)
await p.evaluate(() => { game.setClock(700); for (let t = 0; t < 1200 && game.clock.dark < .9; t += 5) game.setClock(t); game.wild.hold.lights = 1 }); ok('northern lights', (await shoot('lights', 0, 3000, { y: 500 })).includes('Northern')); await p.evaluate(() => { delete game.wild.hold.lights; game.setClock(0) })
const secret = await shoot('s1', 2500, -5800); ok('a secret is counted and not named', /secret/i.test(secret))
const list = await book(); ok('all of it is kept', list.length >= 10, list)
const size = await p.evaluate(() => localStorage.getItem('pixel-jet-album').length); ok('small enough to keep', size / list.length < 16000, Math.round(size / list.length))
await p.evaluate(() => { game.showTitle(); game.auto = true }); await p.waitForTimeout(400); await p.screenshot({ path: S + 'album-title.png' }); await p.click('#t-album'); await p.waitForTimeout(300)
ok('the count matches', (await p.textContent('#a-count')).startsWith(list.length + ' of 21'), await p.textContent('#a-count')); ok('nothing gives the secrets away', !/rock|cave|saucer|serpent|ufo|monster/i.test(await p.textContent('#album')))
await p.screenshot({ path: S + 'album.png' }); await p.keyboard.press('Escape'); ok('Esc closes it', !await p.evaluate(() => document.getElementById('album').open))
await p.setViewportSize({ width: 844, height: 340 }); await p.waitForTimeout(300); await p.screenshot({ path: S + 'album-title-phone.png' }); await p.click('#t-album'); await p.waitForTimeout(200); await p.screenshot({ path: S + 'album-phone.png' }); await p.click('#a-close')
await p.reload(); await p.waitForTimeout(400); await p.click('#t-album'); ok('still there after a reload', (await p.textContent('#a-count')).startsWith(list.length + ' '))
console.log('failures', fail); await b.close()
