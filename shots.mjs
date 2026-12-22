import { createRequire } from 'module'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const only = process.argv.slice(2)
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
const p = await b.newPage({ viewport: { width: 960, height: 540 } })
p.on('console', m => ['error', 'warning'].includes(m.type()) && !/GPU stall|swiftshader/i.test(m.text()) && console.log('CONSOLE', m.text().slice(0, 900)))
p.on('pageerror', e => console.log('PAGEERROR', e.message))
await p.addInitScript(() => { window.requestAnimationFrame = f => { window.__raf = f; return 1 } })
await p.goto(`file://${process.env.HOME}/jet/dist/index.html`); await p.evaluate(() => { game.play(); game.airborne() })
await p.evaluate(() => { game.auto = false; 
  window.run = (n, ...k) => { k.forEach(x => game.keys.add(x)); for (let i = 0; i < n; i++) game.step(); k.forEach(x => game.keys.delete(x)) }
  window.at = (x, y, z, h = 0) => { game.f.reset(game.f.pos.clone().set(x, y, z), h); game.cockpit = false; game.orbit.x = game.orbit.y = 0; run(150) ; game.f.reset(game.f.pos.clone().set(x, y, z), h); game.f.throttle=.6; run(40) }
})
const S = {
  start: () => { game.f.reset(game.f.pos.clone().set(1800,190,900), -.3); run(200) },
  level: () => { at(0, 230, 1000) },
  bank: () => { at(-300, 260, 600); run(22, 'KeyD'); run(45, 'KeyS') },
  roll: () => { at(-100, 200, 300); game.f.startBarrel(1); run(24) },
  rollend: () => { at(-100, 200, 300); game.f.startBarrel(1); run(75) },
  front: () => { at(-900, 330, 0); game.orbit.drag = true; game.orbit.x = 2.6; game.orbit.y = -.2; run(3) },
  below: () => { game.orbit.x = 1.2; game.orbit.y = -.8; run(3); game.orbit.drag = false },
  cockpit: () => { at(100, 200, -1700); game.cockpit = true; run(12, 'KeyD'); run(5, 'KeyS'); for (let i=0;i<110;i++) game.draw() },
  guns: () => { at(100, 130, -1900); game.f.throttle = .4; run(70, 'Space') },
  missile0: () => { at(100, 150, -1950); run(12, 'KeyW'); game.fx.fireMissile(game.f, game.aim); run(45) },
  missile1: () => { run(30) }, missile2: () => { run(50) }, 
  hit1: () => { at(330, 100, -2030); game.f.throttle=.2; game.fx.rearm(); game.fx.fireMissile(game.f, game.aim); let n=0; while(n++<200 && game.fx.shake<.5) run(1); run(14) },
  hit2: () => { run(35) }, hit3: () => { run(60) },
  hit4: () => { at(330, 130, -2320) },
  c0: () => { at(-20, 75, -2060); game.f.throttle=.15; run(8,'KeyW'); game.fx.rearm(); game.fx.fireMissile(game.f, game.aim); window.A=game.aim.clone(); let n=0; while(n++<200 && game.fx.shake<.5) run(1); run(8); window.log=[A.toArray().map(Math.round),A.distanceTo(game.f.pos)|0,[...game.edits.values()].reduce((a,e)=>a+e.blocks.size,0)] },
  c1: () => { run(22) }, c2: () => { run(25) }, c3: () => { run(40) },
  gc: () => { const cnt=()=>[...game.edits.values()].reduce((a,e)=>a+e.blocks.size,0); const a=cnt(); at(-140, 70, -2200); game.f.throttle=.15; run(70,'Space'); window.log=['gun blocks',cnt()-a] },
  persist: () => { const k=()=>JSON.stringify([...game.edits].map(([k,e])=>[k,e.blocks.size,e.trees.size,e.craters.length])); const a=k(); at(9000,300,9000); const gone=![...game.edits.keys()].some(k=>game.chunks.has(k)); at(-20,75,-2060); window.log=['chunks unloaded',gone,'same edits',a===k(),a] },
  gunhit: () => { game.orbit.zoom=0; at(100, 75, -2200); game.f.throttle=.2; run(75, 'Space') },
  gunhit2: () => { run(40, 'Space') },
  crater: () => { at(-200, 170, 1400); run(35,'KeyW'); game.fx.rearm(); game.fx.fireMissile(game.f, game.aim); run(110) },
  crater2: () => { at(-200, 200, 1300); run(10,'KeyW') },
  ab: () => { at(1500,200,300); game.f.throttle=1; run(60); run(20,'KeyD'); run(25,'KeyS') },
  crash: () => { at(100, 100, 700); run(60,'KeyW'); let n=0; while(!game.dead&&n++<300) run(1,'KeyW'); run(14) },
  respawn: () => { run(200) },
  far: () => { at(20000, 300, 15000) },
  aftermath: () => { at(100, 210, -1950); },
  base: () => { at(60, 90, 250) },
  mountains: () => { at(-1500, 420, 900) },
  coast: () => { at(900, 120, 400) },
  boom: () => { at(500, 200, 900); run(30,'KeyW'); game.cockpit=true; game.fx.rearm(); game.fx.fireMissile(game.f, game.aim); let n=0; while(n++<200 && game.fx.shake<.5) run(1); run(16); for (let i=0;i<110;i++) game.draw() },
  forestcity: () => { at(-500, 160, -2500, 1.4) },
}
for (const [n, fn] of Object.entries(S)) {
  if (only.length && !only.includes(n)) continue
  const r = await p.evaluate(`(${fn})(); { const t0=performance.now(); game.step(); const t1=performance.now(); game.draw(); const f=game.f; JSON.stringify({log:window.log,v:f.speed|0,alt:f.pos.y|0,bank:(f.bank*57.3)|0,g:+f.g.toFixed(1),dead:game.dead,stepMs:+(t1-t0).toFixed(1),...game.stats}) }`)
  console.log(n, r)
  const u = await p.evaluate(() => { game.draw(); const c = document.createElement('canvas'); c.width = 1280; c.height = 720; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(document.getElementById('gl'), 0, 0, 1280, 720); g.drawImage(document.getElementById('hud'), 0, 0, 1280, 720); return c.toDataURL('image/png') })
  ;(await import('fs')).writeFileSync(`/root/shots/${n}.png`.replace('/root', process.env.HOME), Buffer.from(u.split(',')[1], 'base64'))
}
if (!only.length) console.log('jet share of screen', await p.evaluate(() => {
  const out = {}, meas = n => { const j = game.jet, c = game.camera; let a=[9,-9,9,-9]; j.updateMatrixWorld(true)
    j.traverse(o => { if (!o.isMesh || !o.visible || o.parent !== j) return; const g=o.geometry.attributes.position; for (let i=0;i<g.count;i++){ const v=game.aim.clone().fromBufferAttribute(g,i).applyMatrix4(o.matrixWorld).project(c); a=[Math.min(a[0],v.x),Math.max(a[1],v.x),Math.min(a[2],v.y),Math.max(a[3],v.y)] } })
    out[n] = [((a[1]-a[0])*50).toFixed(1)+'% wide', ((a[3]-a[2])*50).toFixed(1)+'% high'].join(' ') }
  at(0,600,0); meas('level'); run(22,'KeyD'); meas('bank'); run(60,'KeyS'); meas('pull'); at(0,600,0); game.f.startBarrel(1); run(20); meas('roll'); run(15); meas('roll2')
  at(0,600,0); game.orbit.drag=true; game.orbit.x=1.57; run(1); meas('side'); game.orbit.x=3.1; run(1); meas('front'); game.orbit.y=1; run(1); meas('top'); game.orbit.x=game.orbit.y=0; game.orbit.zoom=-1; run(120); meas('zoom in'); game.orbit.zoom=1; run(120); meas('zoom out'); game.orbit.zoom=0; game.f.throttle=1; run(900); meas('fast'); return out }))

await b.close()
