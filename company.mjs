// The air company: the books, the board and the hired pilots in Node, then every kind of ticket in the page. `node company.mjs books` for the first half only.
import { createRequire } from 'module'
import * as C from './src/career.js'
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, typeof x === 'string' ? x : JSON.stringify(x)); if (!v) fail++ }
const place = () => ({ x: 0, z: 0, name: 'Somewhere' })
{
  const { career, PLANES, JOBS } = C; C.bind({}, () => {}); C.career.on = true
  // Somebody who takes the best ticket, wins nine out of ten, crashes one in twenty and buys the next plane on the way as soon as they can
  let sum = [], at = {}; for (let life = 0; life < 20; life++) {
    C.begin(); let n = 0, r = life * 7919 + 1; const rnd = () => (r = r * 16807 % 2147483647) / 2147483647
    for (const who of ['june', 'toby', 'kestrel', 'magpie', 'finch']) C.know(who, 0)
    while (career.data.at !== 1 && n < 300) {
      const want = C.next(career.data); if (want && want.cost <= career.data.cash) { C.buy(want.ride); (at[want.name] ??= []).push(n) } if (career.data.at === 1 && career.data.own.includes(1)) break
      if (n > 12) { const s = C.spare()[0]; if (s !== undefined) C.hire('magpie', s) }
      const t = C.board(place).filter(t => t.ride !== undefined).sort((a, b) => b.pay - a.pay)[0]; career.data.at = t.ride; career.job = { ...t }; n++
      if (rnd() < .05) C.wreck(); else { C.settle(rnd() < .9, t.kind === 'dust' ? .9 : 1, t.kind === 'dust' ? .1 : 0); C.done() }
    }
    sum.push(n - at['P-51D'].at(-1))
  }
  const mean = l => l.reduce((a, b) => a + b, 0) / l.length; console.log(Object.fromEntries(Object.entries(at).map(([k, l]) => [k, mean(l)]))); ok('about 48 flights from the P-51D to the fast jet, give or take a quarter', mean(sum) > 36 && mean(sum) < 60, mean(sum))
  const every = new Set(); for (const p of PLANES) { C.begin(); for (const who of ['june', 'toby', 'kestrel', 'otis', 'vale']) C.know(who, 0); career.data.moon = p.ride === 14 ? 6 : 0; career.data.up = p.ride === 14 || p.ride === 18 ? 6 : 2; career.data.own = [...new Set([7, p.ride])]; career.data.at = p.ride; career.data.flights = 20
    let some = 0; for (let d = 1; d < 60; d++) { career.data.day = d; const l = C.board(place); if (l.some(t => t.ride === p.ride)) some++; if (l.some(t => t.ride !== undefined && !career.data.own.includes(t.ride)) || !l.length || l.length > 4) ok('nothing on the board that cannot be flown', false, p.name); for (const t of l) if (t.ride !== undefined) every.add(t.kind) }
    if (some < 45) ok(`${p.name} has work most days`, false, some) }
  C.begin(); career.data.own = [7, 14, 18]; career.data.at = 14; career.data.flights = 20; career.data.up = career.data.moon = 6; for (let col = 0; col < 9; col++) for (let d = 1; d < 4; d++) { career.data.worlds = { 1: { name: 'RUST', scan: 7, beacon: [0, 0], col } }; career.data.day = d; for (const t of C.board(place)) every.add(t.kind) }
  for (const drive of [0, 4]) { Object.assign(career.data, { drive, day: 2, worlds: Object.fromEntries([1, 2, 3, 4].map(i => [i, { name: 'RUST', scan: 7, beacon: [0, 0], col: 8 }])), sys: { 5: { n: 1, left: 1, worlds: { 1: { name: 'FAR', scan: 7, beacon: [0, 0], col: 0 } } } } }); for (const t of C.board(place)) every.add(t.kind) }
  ok('every kind of ticket turns up', Object.keys(JOBS).every(k => k === 'join' || every.has(k)), Object.keys(JOBS).filter(k => k !== 'join' && !every.has(k))) // join waits for a station of your own: builder.mjs
  C.begin(); career.data.own = [7, 8, 12, 13]; career.data.at = 12; career.data.flights = 20; ok('the Ag Cat and the plane in use stay', C.spare().join() === '8,13' && !C.hire('magpie', 7) && !C.hire('magpie', 12)); ok('hired', C.hire('magpie', 13) && !C.hire('finch', 13) && !C.hire('magpie', 8))
  let out = false; for (let d = 1; d < 40; d++) { career.data.day = d; out ||= C.board(place).some(t => t.ride === 13) } ok('a plane that is out gets no tickets', !out)
  career.job = { pay: 2500 }; const got = C.settle(true); C.done(); ok('a share for a finished job', got === 2500 && career.wages === 1000 && career.data.cash === 3500, [got, career.data.cash]); career.job = { pay: 2500 }; C.settle(false); C.done(); ok('none for a lost one', career.data.cash === 3500)
  C.recall('magpie'); ok('still out until the next job is over', C.away(13)); const code = C.pack(career.data); ok('the code knows who is out', JSON.stringify(C.unpack(code)?.hire) === JSON.stringify(career.data.hire)); career.job = { pay: 100 }; C.settle(true); C.done(); ok('and back', !C.away(13) && C.spare().includes(13) && career.data.cash === 3600, career.data.cash)
  const old = C.fresh(); old.v = 1; delete old.hire; ok('a release 1 save still opens', C.clean(old)?.v === 5)
}
if (process.argv[2] !== 'books') {
  const { chromium } = createRequire('/opt/node-tools/')('playwright'), b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), only = process.argv[2]
  // A page of its own for each group, three at a time
  const open = async () => {
    const p = await b.newPage({ viewport: { width: 640, height: 360 } }); p.on('pageerror', e => ok('no page error', false, e.message)); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text()))
    await p.addInitScript(() => { window.requestAnimationFrame = () => 1; document.hasFocus = () => true }); await p.goto(`file://${process.env.HOME}/jet/dist/index.html`)
    await p.evaluate(() => {
      game.auto = false; document.getElementById('t-career').click(); document.querySelector('[data-do=start]').click(); window.quiet = async () => { for (let i = 0; i < 20 && game.story.open; i++) { document.getElementById('c-a').click(); await new Promise(r => setTimeout(r, 190)) } document.getElementById('office').close() }
    }); await p.evaluate(() => quiet()); await p.evaluate(() => {
      const c = game.career; for (const s of ['kestrel-hello', 'bought', 'crash', 'rival']) c.data.seen.push(s); window.Q = game.quest
      window.run = n => { for (let i = 0; i < n; i++) { game.fx.player.hp = 100; game.step() } }
      window.put = (x, high, z, yaw = 0) => { const v = game.f.pos.clone().set(x, Math.max(0, game.height(x, z)) + high, z); game.f.reset(v, yaw); game.f.throttle = .6; game.updateWorld(v, 0, 999) }
      window.take1 = ([kind, ride, day = 2, rival = false]) => { // the ticket the board would make, flown until somebody answers
        const d = c.data; for (const s of game.fleet) game.life.dead.delete(s.k); if (!d.own.includes(ride)) d.own.push(ride); d.cash = 0; let at; for (d.day = day; !(at = game.where(kind, 0, d.day, ride)) && d.day < day + 30;) d.day++; c.over = false
        game.flyJob({ kind, at, ride, pay: 1000, title: kind, who: 'june', rival }); let n = 0; while (Q.stage !== 'go' && c.job && n++ < 45) run(65); return [Q.stage, Q.kind, Q.mark.tag, n] }
      window.over = () => { run(3); if (!game.f.landed && !game.f.tank) put(-600, 900, 600); const r = [d().cash, Q.stage, Q.won, Q.text]; let n = 0; while (c.job && n++ < 12) run(100); run(200); return [...r, d().cash, !c.job && !Q.stage && !game.dead] }; const d = () => c.data
      window.near = (r, a = career1().at) => put(a.x, r, a.z + r); window.career1 = () => c.job; window.dead = e => { e.hp = 0 }
    }); return p
  }
  // What nobody can do for the test is fly well: these put the plane where it should be and let it do the work from there
  const foes = `let n = 0; while (Q.stage === 'go' && n++ < 60) { put(Q.mark.p.x + 300, 160, Q.mark.p.z + 300); run(30); for (const e of game.craft()) if (!e.wing) e.hp = 0; run(30) } n`
  const drops = (first, high = 130) => `let n = 0; while (Q.stage === 'go' && n++ < 7) { const a = career1().at; put(a.x + n * 9 - 30, ${high}, a.z + ${first}); run(2); game.act('KeyF'); run(${high * 5}) } [n, game.cargo.map(c => c.kind + c.state + c.wet)]`
  const groups = [
    [['mail', 8, `const pick = Q.mark.p.clone(); put(pick.x, 100, pick.z); game.f.pos.copy(pick); run(3); const have = Q.mark.tag; put(Q.mark.p.x, 40, Q.mark.p.z + 60); for (let i = 0; i < 40 && Q.stage === 'go'; i++) { put(Q.mark.p.x, 40, Q.mark.p.z + 80 - i * 4); run(2); game.act('KeyF'); run(60) } have`],
     ['attack', 8, foes], ['attack', 1, foes], ['front', 10, `window.tanks = 0; for (let i = 0; i < 4; i++) { put(Q.mark.p.x + 300, 160, Q.mark.p.z + 300); run(30) } tanks = game.craft().filter(e => e.hp > 0 && !e.cop).map(e => !!e.ground); ${foes}; tanks`], ['front', 2, foes], ['wreck', 9, `near(100); run(200); let n = 0; for (const c of game.chunks.values()) for (const b of c.buildings) if (b.alive && Math.hypot(b.x - career1().at.x, b.z - career1().at.z) < 200) { const h = game.blockAt(b.x + 5, b.y + 5, b.z + 5); if (h) { game.killBlock(h, () => {}, true); n++ } } run(20); n`]],
    [['supply', 13, drops(100)], ['jump', 13, drops(100)], ['haul', 13, `const m = Q.mark.p; put(m.x, 1.95, m.z + 20); game.f.pos.y = game.height(m.x, m.z + 20) + game.f.spec.stand; game.f.settle(0); game.f.throttle = 0; run(60); [game.f.landed, game.f.speed, Q.stage]`], ['haul', 6, `const m = Q.mark.p; put(m.x, 1.95, m.z + 20); game.f.pos.y = game.height(m.x, m.z + 20) + game.f.spec.stand; game.f.settle(0); run(60); Q.stage`],
     ['ship', 11, `game.fleet.forEach(s => game.life.dead.set(s.k, game.life.t + 200)); 1`], ['ship', 1, `game.fleet.forEach(s => game.life.dead.set(s.k, game.life.t + 200)); 1`], ['airship', 6, `game.life.dead.set('zep', game.life.t + 200); 1`], ['warTrain', 10, `game.life.dead.set('armour', game.life.t + 200); 1`]],
    ...[1, 2, 3].map(day => [['fire', 17, `const H = (s, a) => Math.max(...[-60, 100, 200, 300, 400].map(d => game.height(s.x + Math.sin(a) * d, s.z - Math.cos(a) * d))), S = () => game.jobs.blaze.state.spots, was = S().length; let n = 0, most = was; while (Q.stage === 'go' && n++ < 26) { const s = S()[0]; if (!s) { run(30); continue } const y = [0, 1, 2, 3, 4, 5, 6, 7].map(i => i * .785).sort((a, b) => H(s, a) - H(s, b))[0]; put(s.x - Math.sin(y) * 60, 70, s.z + Math.cos(y) * 60, y); game.f.throttle = .5; run(4); game.fx.topUp(); game.fx.topUp(); game.fx.topUp(); game.act('KeyF'); run(150); most = Math.max(most, S().length) } [was, most, n]`, day]]),
    [['rescue', 12, ''], ['rescue', 12, '', 3], ['escort', 0, ''], ['runaway', 10, ''], ['runaway', 8, ''], ['wreck', 3, ''], ['wreck', 2, '', 5]],
    [['mail', 8, `const a = career1().pay; run(60); const p = Q.mark.p; put(p.x, 60, p.z); run(5); const b = career1().pay; Q.won = true; [a, b]`, 2, true], ['wreck', 9, `let n = 0; while (Q.stage === 'go' && n++ < 200) { put(0, 300, 1500); run(60) } [n, Q.text]`, 2, true]],
  ]
  let left = groups.map((l, i) => [l, i]).filter(([, i]) => only === undefined || +only === i)
  await Promise.all([0, 1, 2].map(async () => { while (left.length) {
    const [list, i] = left.shift(), p = await open()
    for (const [kind, ride, fly, day, rival] of list) {
      const t0 = Date.now(), t = await p.evaluate(a => take1(a), [kind, ride, day, rival]), name = `${kind} with ride ${ride}${day ? ` day ${day}` : ''}`; if (t[0] !== 'go') { ok(name + ' starts', false, t); await p.evaluate(() => { game.crash(); run(300) }); continue }
      if (!fly) { ok(name + ' starts', true, t); ok('a crash costs a tenth and the job goes on', await p.evaluate(() => { const was = career1().pay; game.crash(); run(300); const j = career1(), yes = j?.pay === was - 100 || !!j && game.career.data.cash === 0; document.getElementById('m-hangar').click(); document.getElementById('office').close(); return yes && !career1() })); continue } // flown to the end in heli.mjs, missions.mjs and quests.mjs
      const how = await p.evaluate(async code => { const f = new Function('return eval(' + JSON.stringify(code) + ')'); try { return f() } catch (e) { return e.stack } }, fly)
      if (rival) { if (kind === 'mail') { ok('first to a wanted ticket pays a fifth more', how[0] === 1000 && how[1] === 1200, how); await p.evaluate(() => { game.crash(); run(300) }) } else { const r = await p.evaluate(() => over()); ok('too slow and Kestrel has it', /TOO SLOW/.test(r[3]) && r[4] === 0 && r[5], [how, r]) } continue }
      const r = await p.evaluate(() => over()); ok(name + ' pays once', r[0] === 1000 && r[4] === 1000 && r[5], [t, how, r, Date.now() - t0]); if (kind === 'front' && ride === 10) ok('only tanks on the road', how.length > 1 && how.every(Boolean), how)
    }
    await p.close()
  } })); await b.close()
}
console.log('failures', fail); process.exit(fail ? 1 : 0)
