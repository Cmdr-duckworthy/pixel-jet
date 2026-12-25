// Explosions light the world, water throws up a column, a kill holds the picture, and power saver turns the costly part off. Run after npx vite build
import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
let fail = 0; const ok = (n, v, x = '') => { console.log(v ? 'ok  ' : 'FAIL', n, x); if (!v) fail++ }
const p = await b.newPage({ viewport: { width: 960, height: 540 } }); p.on('pageerror', e => ok('no page error', false, e.message)); p.on('console', m => m.type() === 'error' && ok('no console error', false, m.text().slice(0, 600)))
await p.addInitScript(() => { window.requestAnimationFrame = f => { window.next = f; return 1 } })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.waitForTimeout(1500)
await p.evaluate(() => { game.auto = false; game.play(0); game.airborne()
  window.run = (n, k) => { k && game.keys.add(k); for (let i = 0; i < n; i++) game.step(); k && game.keys.delete(k) }
  window.at = (x, y, z, h = 0) => { const v = () => game.f.pos.clone().set(x, y, z); game.f.reset(v(), h); run(120); game.f.reset(v(), h); game.f.throttle = .4; run(20) }
  window.blow = (x, y, z, r) => game.fx.explode(game.f.pos.clone().set(x, y, z), r, false) })
const shot = async (n, f) => { const r = await p.evaluate(`(()=>{${f};game.draw();const c=game.renderer.domElement,k=document.createElement('canvas');k.width=64;k.height=36;const g=k.getContext('2d');g.drawImage(c,0,0,64,36);const d=g.getImageData(0,0,64,36).data;let s=0;for(let i=0;i<d.length;i+=4)s+=d[i]-d[i+2];return s/2304})()`); await p.screenshot({ path: `${process.env.HOME}/shots/punch-${n}.png` }); return r }
const calm = await shot('0', `game.setClock(330);at(100,110,-1900);game.setClock(330);run(1)`)
const lit = await shot('night', `blow(100,30,-2400,60);run(4)`)
ok('a blast at night turns the city warm', lit > calm + 12, [calm, lit]); await shot('night2', 'run(22)')
ok('and the light is gone in under a second', await p.evaluate(() => { run(30); return game.flare.every((v, i) => i % 4 < 3 || v === 0) }))
await shot('day', `game.setClock(0);at(100,110,-1900);game.setClock(0);blow(100,30,-2400,60);run(4)`); await shot('day2', 'run(20)'); await shot('smoke', 'at(100,160,-900);blow(100,20,-2400,60);game.f.throttle=.3;run(330)')
await shot('water', `at(2600,60,3000);blow(2600,0,2700,40);run(16)`); await shot('water2', 'run(34)'); await shot('water3', 'run(70)')
await shot('guns', `game.setClock(330);at(100,95,-1960);game.setClock(330);run(40,'Space')`)
await shot('launch', `at(100,200,-1900);game.fx.rearm();game.fx.fireMissile(game.f,game.aim);run(17)`)
const held = await p.evaluate(() => { run(90); game.fx.held.gap = game.fx.held.t = 0; blow(game.f.pos.x, 30, game.f.pos.z - 200, 60); const t = game.fx.held.t; blow(game.f.pos.x, 30, game.f.pos.z - 200, 60); return [t, game.fx.held.gap] })
ok('a big blast holds the picture, briefly and not twice', held[0] > 0 && held[0] < .1 && held[1] > .5, held)
// The loop by hand, 60 a second
const pics = f => p.evaluate(f => { eval(f); game.auto = true; let t = window.clockNow ?? 1e6; const a = game.frames; for (let i = 0; i < 60; i++) window.next(t += 1000 / 60); window.clockNow = t; game.auto = false; return game.frames - a }, f)
await pics('game.airborne();run(100);game.fx.held.t=0'); const full = await pics('game.fx.held.t=0;game.fx.held.gap=9')
const set = (id, on) => p.evaluate(([id, on]) => { const e = document.getElementById(id); e.checked = on; e.onchange({ target: e }) }, [id, on])
await set('m-saver', true); const half = await pics('game.fx.held.t=0;game.fx.held.gap=9')
ok('power saver: 30 pictures instead of 60', full === 60 && half === 30, [full, half])
ok('least detail, no blast light', await p.evaluate(() => { blow(game.f.pos.x, 30, game.f.pos.z - 200, 60); return game.detail.level === 3 && game.flare[3] === 0 && game.flare[7] === 0 }))
await shot('saver', `game.setClock(0);at(100,110,-1900);game.setClock(0);blow(100,30,-2400,60);run(4)`)
ok('it is remembered', await p.evaluate(() => JSON.parse(localStorage.getItem('pixel-jet')).saver)); await set('m-saver', false)
ok('and off again puts everything back', await p.evaluate(() => { blow(game.f.pos.x, 30, game.f.pos.z - 200, 60); return game.detail.level === 0 && game.flare[3] + game.flare[7] > 0 }))
await set('m-calm', true); ok('calmer effects: weaker light, no hold', await p.evaluate(() => { game.flare.fill(0); game.fx.held.t = game.fx.held.gap = 0; blow(game.f.pos.x, 30, game.f.pos.z - 200, 60); return game.flare[3] < 320 && !game.fx.held.t })); await set('m-calm', false)
// A plane that is shot down, all the way to the ground
ok('kills run clean', await p.evaluate(() => { game.airborne(); at(0, 400, -1000); let n = 0; for (let i = 0; i < 6; i++) { game.setHeat(3); run(120); const e = game.fx.foes.find(e => !e.ground); if (e) { n++; e.by = 'GUNS'; e.hp = 0 } run(150) } return n }) > 0)
console.log('failures', fail); await b.close()
