// The card at every railgun: opened by itself, turned and fired by touch, controller and keys, ??? for what nobody has seen, and every trip there and back. node railcards.mjs [keys|pad|side|up] for one part
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright'), S = process.env.HOME + '/shots/rc-'
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }); let fail = 0
const ok = (n, y, x = '') => { console.log(y ? 'ok  ' : 'FAIL', n, typeof x === 'string' ? x : JSON.stringify(x)); if (!y) fail++ }
const VIEW = { side: { viewport: { width: 844, height: 390 }, hasTouch: true, isMobile: true }, up: { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true } }
async function part(kind) {
  const c = await b.newContext(VIEW[kind] ?? { viewport: { width: 1280, height: 720 } }), p = await c.newPage(), g = (f, a) => p.evaluate(f, a); p.on('pageerror', e => ok('no errors ' + kind, false, e.message))
  await p.goto('file:///root/jet/dist/index.html'.replace('/root', process.env.HOME)); await p.waitForTimeout(1200)
  await g(() => {
    game.auto = false; game.play(14); const V = game.f.pos.constructor
    window.steps = (n, ...k) => { for (const x of k) game.keys.add(x); for (let i = 0; i < n; i++) game.step(); for (const x of k) game.keys.delete(x) }
    window.moon = () => { game.visit(0); const f = game.f; f.reset(new V(0, 400000 + f.spec.stand, 300), 0); f.settle(0); f.landed = true; steps(5); game.draw(); game.draw() }
    window.halo = () => { game.visit(0); steps(5); const { place, station } = game.halo, f = game.f; f.reset(place(0, f.spec.stand, 300), station.a); f.settle(station.a); steps(5); game.draw(); game.draw() }
    window.ride = () => { const n = { sec: 0, top: 0 }; while (game.gun.on && !game.dead && n.sec++ < 3000) { steps(1); n.top = Math.max(n.top, game.f.speed / 222) } return { sec: n.sec / 60, top: Math.round(n.top), dead: !!game.dead, world: game.globe.i, y: Math.round(game.f.pos.y) } }
    window.state = () => ({ on: game.card.on, i: game.card.i, list: game.card.list.join(), fired: game.gun.on, to: game.gun.to })
    window.key = k => { dispatchEvent(new KeyboardEvent('keydown', { code: k })); dispatchEvent(new KeyboardEvent('keyup', { code: k })); steps(1); game.draw() }
  })
  await g(() => halo()); let s = await g(() => state()); ok(kind + ': it opens by itself at Halo, on the moon', s.on && s.i === 1 && s.list === '0,-1,1,2,3,4' && !s.fired, s); await p.screenshot({ path: S + kind + '-halo.png' })
  if (kind === 'keys') {
    s = await g(() => { key('ArrowRight'); const r = state(), w = game.known(1).scan; return { ...r, w, hits: game.fx.flying.length } }); ok('an arrow key turns it to a world nobody knows', s.i === 2 && s.w === 0, s); await p.screenshot({ path: S + 'blind.png' })
    s = await g(() => { key('Escape'); const shut = state().on; steps(30); const still = state().on; key('KeyH'); steps(2); return [shut, still, state().on, menu.open] }); ok('Escape puts it away, H brings it back', s.join() === 'false,false,true,false', s)
    s = await g(() => { game.card.i = 0; key('Space'); return state() }); ok('it does not fire at the ground it stands on', !s.fired && s.on, s)
    s = await g(() => { game.card.i = 1; key('Space'); const n = state(); return { n, ...ride() } }); ok('Halo to the moon at Mach 300', s.n.fired && s.top === 300 && !s.dead && !s.world && s.y > 400000 && s.sec > 9 && s.sec < 14, s)
    s = await g(() => { moon(); const i = state().i; key('Enter'); return { i, ...ride() } }); ok('and home again', s.i === 0 && s.top === 300 && !s.dead && s.y < 200000 && s.sec < 15, s)
    s = await g(() => { halo(); game.card.i = 2; key('Space'); return ride() }); ok('Halo to the second planet at Mach 850', s.top === 850 && s.world === 1 && !s.dead && s.y > 415000 && s.sec > 12 && s.sec < 16, s)
    s = await g(() => { moon(); game.known(1).scan = 3; game.card.i = 2; game.draw(); key('Space'); steps(420); game.draw(); return { u: game.gun.u } }); ok('half way it says how far it is', s.u > .3 && s.u < .8, s); await p.screenshot({ path: S + 'way.png' })
    s = await g(() => ride()); ok('the moon to the second planet', s.top === 850 && s.world === 1 && !s.dead, s)
    s = await g(() => { moon(); steps(200, 'KeyE'); return [state().on, state().fired, game.f.speed > 20] }); ok('rolling off puts it away', s.join() === 'false,false,true', s)
    const look = y => g(y => { game.visit(0); const f = game.f, V = f.pos.constructor; f.reset(new V(0, y, 0), 0); f.q.setFromAxisAngle(new V(1, 0, 0), -1.45); f.space = true; f.landed = false; f.vel.set(0, 0, -800).applyQuaternion(f.q); f.speed = 800; for (let i = 0; i < 200; i++) { f.throttle = .3; steps(1) } game.draw(); const a = !!game.scan.box; for (let i = 0; i < 600; i++) { f.throttle = .02; steps(1) } game.draw(); return [a, !!game.scan.box] }, y)
    s = await look(445000); ok('the moon shows its card on the way in, once', s.join() === 'true,false', s); s = await look(260000); ok('so does home', s.join() === 'true,false', s)
    s = await g(() => { game.gun.free = false; halo(); const r = state().on; game.gun.free = true; return r }); ok('no card without a railgun', !s)
  } else if (kind === 'pad') {
    await g(() => { window.G = { id: 'Xbox 360 Controller (XInput STANDARD GAMEPAD)', connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; navigator.getGamepads = () => [G]; window.hit = i => { G.buttons[i] = { pressed: true, value: 1 }; game.poll(); steps(1); G.buttons[i] = { pressed: false, value: 0 }; game.poll(); steps(1) }; game.poll(); game.poll() })
    s = await g(() => { const r = []; hit(15); r.push(state().i); hit(14); hit(14); r.push(state().i); hit(1); r.push(state().on); hit(13); steps(2); r.push(state().on); return r }); ok('d-pad turns it, B puts it away, d-pad down brings it back', s.join() === '2,0,false,true', s)
    s = await g(() => { game.card.i = 1; hit(0); return { ...state(), shots: game.fx.flying.filter(m => m.life > 0).length } }); ok('A fires it', s.fired && s.to === 0 && !s.on, s)
  } else {
    const box = () => p.locator('#b-rail').boundingBox(), tap = async (x, y) => { const r = await box(); await p.touchscreen.tap(r.x + r.width * x, r.y + r.height * y); await g(() => { steps(2); game.draw() }) }
    const r = await box(); ok(kind + ': on the screen and big enough', r.x >= 0 && r.y >= 0 && r.x + r.width <= VIEW[kind].viewport.width && r.height > 120, r)
    const over = await g(r => [...document.querySelectorAll('#pad button,#b-comms,#throttle')].filter(e => e.offsetParent && !e.hidden).filter(e => { const q = e.getBoundingClientRect(); return q.left < r.x + r.width && q.right > r.x && q.top < r.y + r.height && q.bottom > r.y }).map(e => e.id), r); ok(kind + ': no button under it', !over.length, over)
    await tap(.9, .3); ok(kind + ': its side turns it', await g(() => state().i === 2)); await p.screenshot({ path: S + kind + '-blind.png' })
    await g(() => { const e = document.getElementById('b-rail'), q = e.getBoundingClientRect(), o = (n, x) => e.dispatchEvent(new PointerEvent(n, { pointerId: 1, clientX: x, clientY: q.top + 40, bubbles: true })); e.setPointerCapture = () => {}; o('pointerdown', q.left + 40); o('pointerup', q.left + 160); steps(2); game.draw() }); ok(kind + ': so does a swipe', await g(() => state().i === 1))
    await tap(.5, .9); s = await g(() => ({ ...state(), ...ride() })); ok(kind + ': its foot fires', s.fired && !s.dead && s.y > 400000, s)
  }
  await c.close()
}
await Promise.all((process.argv[2] ? [process.argv[2]] : ['keys', 'pad', 'side', 'up']).map(part)); await b.close(); console.log('failures', fail); process.exit(fail ? 1 : 0)
