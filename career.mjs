// Career mode: the books in Node, then the whole loop in the page: start, dust, land, get paid, buy, come back. By touch only and by controller only.
import { createRequire } from 'module'
import * as C from './src/career.js'
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
{
  const { career } = C, store = {}; let saves = 0; C.bind(store, () => saves++); ok('an old save without a career is left alone', career.data === null && !('career' in store)); C.write(); ok('and nothing is written into it', !('career' in store))
  C.begin(); C.pay(500); ok('pay', career.data.cash === 500 && saves > 1 && store.career.cash === 500); ok('cannot spend what is not there', !C.spend(501) && career.data.cash === 500 && C.spend(500) && career.data.cash === 0)
  career.job = { pay: 800, kind: 'race' }; ok('a crash with no money costs nothing, and no plane', C.wreck() === 0 && career.data.cash === 0 && career.data.own.join() === '7' && career.job.kind === 'race')
  C.pay(1000); career.job = { pay: 800, kind: 'race' }; ok('a crash is a tenth of the pay', C.wreck() === 80 && career.data.cash === 920); C.pay(4000); ok('buying takes the money once', C.buy(8) && career.data.cash === 920 && !C.buy(8) && career.data.own.join() === '7,8'); ok('no money no plane', !C.buy(0))
  career.job = { pay: 500, kind: 'dust' }; ok('half a field is half the pay, tidy rows a fifth more', C.settle(true, .5, .2) === 300 && C.settle(true) === 0); C.done()
  C.career.on = true; C.did('land'); C.patched(1, .5); C.flown(60); C.know('june', 1); C.write()
  const code = C.pack(career.data), back = C.unpack(code); ok('a save code comes back the same', JSON.stringify(back) === JSON.stringify(career.data)); ok('also with line breaks in it', !!C.unpack(code.replace(/(.{20})/g, '$1\n')))
  let slipped = 0; for (let i = 0; i < code.length; i++) { const c = code[i] === 'A' ? 'B' : 'A'; if (C.unpack(code.slice(0, i) + c + code.slice(i + 1))) slipped++ } ok('one wrong letter is refused everywhere', !slipped, slipped)
  const bad = [{ cash: -1 }, { cash: '9' }, { cash: 1e12 }, { v: 5 }, { own: [8] }, { own: [7, 7] }, { own: [7, 14] }, { hire: { magpie: { ride: 8 } } }, { hire: { june: { ride: 7 } } }, { at: 0 }, { day: .5 }, { log: { 7: { h: 1 } } }, { log: [] }, { met: { june: 99 } }, { met: { '<b>': 1 } }, { seen: ['<img>'] }, { seen: 'x' }].filter(x => C.unpack(C.pack({ ...career.data, ...x })))
  ok('hand edited codes are refused', !bad.length, JSON.stringify(bad)); ok('so is nonsense', [null, '', 'hello', 'PJ1..', 'PJ1.e30=.0'].every(x => C.unpack(x) === null)); ok('extra things are dropped', !('x' in C.clean({ ...career.data, x: 1 })))
  const f = new Uint8Array(192), n = C.mist(f, 60, 40), again = C.mist(f, 60, 40); ok('squares count once', n > 3 && again === 0 && C.mist(f, -50, -50) === 0, n)
  const g = new Uint8Array(192); let rows = 0; for (let z = 8; z < 96; z += 16) for (let x = 0; x <= 128; x += 2) rows += C.mist(g, x, z); ok('six straight rows cover the field', rows > 185 && rows <= 192, rows)
  C.begin(); let flights = 0; while (career.data.cash < 4000) { career.job = { pay: 500 }; C.settle(true, .9, .1); C.done(); flights++ } ok('about eight good flights to the P-51D', flights >= 7 && flights <= 10, flights); C.career.on = false
}
const { chromium } = createRequire('/opt/node-tools/')('playwright'), url = `file://${process.env.HOME}/jet/dist/index.html`
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const boot = () => {
  window.requestAnimationFrame = () => 1; document.hasFocus = () => true
  window.G = { id: 'Xbox Wireless Controller (045e)', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })), vibrationActuator: { playEffect: async () => {} } }
  window.plugged = false; navigator.getGamepads = () => [null, plugged ? G : null]; window.hold = (i, v = 1) => { G.buttons[i] = { pressed: v > .1, value: v } }
  window.run = n => { for (let i = 0; i < n; i++) { game.poll(); if (game.story.open) game.stepScene(1 / 60); else if (game.office.open) game.stepOffice(1 / 60); else game.step() } }; window.tap = i => { hold(i); run(1); hold(i, 0); run(1) }
  // What nobody can do for the test is fly: put the plane at the start of a row, straight and level
  window.row = i => { const j = game.career.job.at, z = j.z + 8 + i * 16, x = i % 2 ? j.x + 136 : j.x - 8, p = game.f.pos.clone().set(x, 0, z); p.y = Math.max(...[0, 32, 64, 96, 128].map(d => game.surface(j.x + d, z))) + 19; game.f.reset(p, i % 2 ? -Math.PI / 2 : Math.PI / 2); game.f.throttle = .6 }
  window.park = () => { game.f.reset(game.f.pos.clone().set(0, 0, -440), 0); game.f.pos.y = game.surface(0, -440) + game.f.spec.stand; game.f.settle(0) }
}
const watch = p => { p.on('pageerror', e => ok('no page error', false, e.message)); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text())) }
const wait = (p, f) => p.waitForFunction(f, null, { polling: 50, timeout: 8000 })
async function loop(how, size) {
  const c = await b.newContext({ viewport: size, ...(how === 'touch' ? { hasTouch: true, isMobile: true } : {}) }), p = await c.newPage(); watch(p); await p.addInitScript(boot); await p.goto(url, { timeout: 90000 }); const g = (f, a) => p.evaluate(f, a), name = `${how} ${size.width}x${size.height}`
  const press = async s => { // by pad: move along until it is the one that is picked, then the bottom button
    if (how === 'touch') return p.tap(s)
    await g(() => { plugged = true; run(2) }); const there = () => g(s => document.activeElement === document.querySelector(s), s); let i = 0; for (; i < 60 && !await there(); i++) await g(i => tap([13, 15, 12, 14][Math.floor(i / 15) % 4]), i); if (!await there()) return ok(`${name} can get to ${s}`, false, await g(() => document.activeElement.outerHTML.slice(0, 90))); await g(() => tap(0))
  }
  const talkThrough = async () => { for (let i = 0; i < 14 && await g(() => game.story.open); i++) { await (how === 'touch' ? p.tap('#c-a') : g(() => tap(0))); await p.waitForTimeout(190) } }
  await g(() => { game.auto = false }); await press('#t-career'); ok(`${name} the logbook opens`, await g(() => game.office.page === 'book' && !game.career.on)); await press('[data-do=start]'); ok(`${name} June meets you`, await g(() => game.story.open && /SIXTY YEARS/.test(document.getElementById('c-line').textContent)))
  await talkThrough(); ok(`${name} then the board`, await g(() => game.office.page === 'board' && game.career.on && game.ride === 7 && game.quest.hold && game.office.tickets.length === 2), await g(() => [game.office.page, game.career.on, game.ride, game.quest.hold, game.office.tickets?.length].join()))
  const fits = () => g(() => { const r = document.getElementById('office').getBoundingClientRect(); return r.left >= 0 && r.top >= 0 && r.right <= innerWidth && r.bottom <= innerHeight && [...document.querySelectorAll('#office footer button')].every(b => { const q = b.getBoundingClientRect(); return q.bottom <= innerHeight && q.right <= innerWidth && q.height >= 43 }) }); ok(`${name} the board fits`, await fits())
  await press('[data-do=fly]'); await g(() => run(120)); ok(`${name} the job rings and the sprayer is picked`, await g(() => !game.office.open && game.quest.stage && game.fx.AMMO[game.fx.sel].name === 'SPRAY'), await g(() => `${game.quest.stage} ${game.fx.AMMO[game.fx.sel].name}`))
  await g(() => { game.pad.auto = false; game.f.throttle = 1; run(400) }); ok(`${name} takes off`, await g(() => !game.f.landed && !game.dead))
  for (let i = 0; i < 6 && await g(() => game.quest.stage === 'go'); i++) {
    if (i === 2) { await g(() => { game.career.data.cash = 0; game.crash(); run(260) }); ok(`${name} a crash keeps the job, the marker and what is sprayed`, await g(() => !game.dead && game.f.landed && game.quest.stage === 'go' && game.quest.mark.tag === 'EAST FIELD' && game.dusting.work.share > .3), await g(() => `${game.quest.stage} ${game.quest.mark.tag} ${game.dusting.work.share}`)) }
    await g(i => row(i), i); { if (how === 'touch') { const q = await p.locator('#b-missile').boundingBox(); await p.touchscreen.tap(q.x + q.width / 2, q.y + q.height / 2); await g(() => run(144)) } else await g(() => { tap(2); run(144) }) } }
  const share = await g(() => [game.dusting.work.share, game.dusting.work.extra, game.dead]); ok(`${name} six rows spray most of the field`, share[0] > .75 && share[1] > .1, share.join())
  await g(() => { game.draw(); park(); run(90) }); const paid = await g(() => [game.career.data.cash, game.career.data.flights, game.career.data.day]); ok(`${name} paid for it after landing`, paid[0] > 400 && paid[0] <= 600 && paid[1] === 1 && paid[2] === 2, paid.join())
  await g(() => run(600)); ok(`${name} and the job is over`, await g(() => !game.career.job && !game.quest.stage))
  await g(() => { game.career.data.cash = 4100; park(); run(30) }); if (!await g(() => game.office.open)) { if (how === 'touch') { await g(() => game.draw()); await p.tap('#b-hover') } else await g(() => tap(13)) } ok(`${name} the job key opens the board at home`, await g(() => game.office.page === 'board'))
  await press('[data-do=hangar]'); await press('[data-plane="8"]'); ok(`${name} the hangar fits`, await fits()); await press('[data-do=buy]'); ok(`${name} bought`, await g(() => game.career.data.cash === 100 && game.career.data.own.includes(8))); await wait(p, () => game.story.open); await talkThrough(); await press('[data-do=buy]'); ok(`${name} and flown`, await g(() => !game.office.open && game.ride === 8 && game.career.on))
  if (how === 'pad') { await g(() => tap(9)); ok(`${name} the pause menu has no plane picker`, await g(() => getComputedStyle(document.getElementById('m-ride')).display === 'none')); await g(() => tap(1)) }
  await g(() => { const f = game.f; f.reset(f.pos.clone().set(0, 400, 0), 0); run(5); game.crash(); run(5) }); ok(`${name} a crash bills and keeps the plane`, await g(() => game.career.data.cash === 50 && game.career.data.own.length === 2), await g(() => game.career.data.cash))
  await p.reload(); await press('#t-career'); ok(`${name} still there after a reload`, await g(() => /Day 2, 1 job flown/.test(document.getElementById('office').textContent) && game.career.data.own.join() === '7,8' && game.career.data.at === 8)); ok(`${name} the logbook fits`, await fits())
  if (how === 'pad') { await g(() => tap(1)); ok(`${name} Back goes back`, await g(() => !game.office.open && document.activeElement.id === 't-career')) } else {
    await press('[data-do=code]'); const code = await p.inputValue('#o-code'); await p.fill('#o-code', code.slice(0, -1) + '!'); await press('[data-do=load]'); ok(`${name} a broken code changes nothing`, await g(() => /not right/.test(document.getElementById('o-note').textContent) && game.career.data.cash === 50))
    await p.fill('#o-code', code); await press('[data-do=load]'); ok(`${name} a good one asks first`, await g(() => /in place of/.test(document.getElementById('o-note').textContent))); await press('[data-do=swap]'); ok(`${name} and then takes over`, await g(() => game.office.page === 'book' && game.career.data.cash === 50))
  }
  await c.close()
}
async function free() { // the rest of the game does not notice
  const p = await b.newPage({ viewport: { width: 960, height: 540 } }); watch(p); await p.addInitScript(boot); await p.goto(url, { timeout: 90000 }); const g = f => p.evaluate(f)
  await g(() => { game.auto = false; game.play() }); ok('free flight has every plane and its own calls', await g(() => document.querySelectorAll('[name=ride]').length === 19 && !game.quest.hold && !game.career.on && getComputedStyle(document.getElementById('m-ride')).display !== 'none' && !('career' in JSON.parse(Object.values({ ...localStorage }).find(v => v[0] === '{') ?? '{}'))))
  await g(() => { game.showTitle(); document.getElementById('t-career').click(); document.querySelector('[data-do=start]').click(); game.story.open && (document.dispatchEvent(new Event('x')), game.stepScene(.1)) }); await g(() => { const s = document.getElementById('scene'); for (let i = 0; i < 2; i++) s.dispatchEvent(new Event('cancel', { cancelable: true })) }); ok('two presses skip the scene', await g(() => !game.story.open && game.office.page === 'board'))
  await p.keyboard.press('ArrowRight'); await p.keyboard.press('Enter'); ok('arrows and Enter pick a ticket', await g(() => document.querySelector('[data-ticket="1"]').ariaPressed === 'true')); await p.keyboard.press('Escape'); ok('Escape closes the board', await g(() => !game.office.open && game.career.on))
  const high = await g(() => { document.getElementById('scene').open || game.openOffice('board'); document.querySelector('[data-ticket="0"]').click(); document.querySelector('[data-do=fly]').click(); run(90); const from = up => { row(1); game.f.pos.y += up - 19; game.act('KeyF'); run(100); return game.dusting.work.share }; return [from(62), game.quest.stage, (row(3), run(400), game.dusting.work.share), from(110)] }); ok('spraying counts from sixty up, not from a hundred', high[0] > .08 && high[1] === 'go' && high[2] === high[3], high.join())
  await g(() => { document.getElementById('m-hangar').click() }); ok('the hangar key gives the job up and brings you home', await g(() => game.office.page === 'hangar' && !game.career.job && !game.quest.stage && game.f.landed)); await g(() => document.querySelector('[data-do=board]').click())
  // Race: Kestrel is ahead when you do nothing
  await g(() => { Object.assign(game.career.data, { flights: 3, cash: 0 }); game.career.data.seen.push('rival'); game.openOffice('board'); const i = game.office.tickets.findIndex(k => k.kind === 'race'); document.querySelector(`[data-ticket="${i}"]`).click(); document.querySelector('[data-do=fly]').click(); run(60) }); ok('a race against Kestrel', await g(() => game.race.on && game.career.job?.kind === 'race' && game.race.rival?.t > 20), await g(() => JSON.stringify([game.race.on, game.race.rival?.t])))
  await g(() => { game.race.last = null; const { race } = game; race.last = { t: 99, beat: true, won: true }; run(400) }); ok('paid for a win, and back home', await g(() => game.career.data.cash === 800 && game.race.home === -1 && game.office.page === 'board'), await g(() => `${game.career.data.cash} ${game.race.home}`))
  await g(() => { document.querySelector('[data-do=back]').click(); game.showTitle(); game.play() }); ok('leaving puts it all back', await g(() => !game.career.on && !game.quest.hold && game.ride === 0 && !document.body.classList.contains('career')), await g(() => [game.career.on, game.quest.hold, game.ride, document.body.className].join()))
  // Beaver: floats
  ok('the Beaver lands on water and stays on top', await g(() => { game.quest.hold = true; game.setRide(16); let x = 0, z = 0; for (let r = 900; r < 6000 && !x; r += 60) for (let a = 0; a < 6.28; a += .2) { const X = Math.sin(a) * r, Z = Math.cos(a) * r; if ([0, 100, 200, 300, 400].every(d => game.height(X, Z - d) < -4)) { x = X; z = Z; break } } const { f } = game; f.reset(f.pos.clone().set(x, 5, z), 0); f.throttle = 0; f.v = f.spec.vmin ?? 30; for (let i = 0; i < 900 && !(f.landed && f.speed < 3); i++) { game.f.throttle = 0; run(1) } window.why = [f.landed, game.dead, f.pos.y, f.speed]; return f.landed && !game.dead && f.pos.y < 6 }), await g(() => why.join()))
  await p.close()
}
const only = process.argv[2]
await Promise.all([!only || only === 'touch' ? loop('touch', { width: 402, height: 874 }) : 0, !only || only === 'pad' ? loop('pad', { width: 1000, height: 560 }) : 0, !only || only === 'free' ? free() : 0].map(x => Promise.resolve(x).catch(e => ok('ran to the end', false, e.message.slice(0, 400)))))
if (!only) await loop('touch', { width: 874, height: 402 }).catch(e => ok('ran to the end', false, e.message.slice(0, 400)))
await b.close(); console.log('failures', fail); process.exit(fail ? 1 : 0)
