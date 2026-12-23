import { createRequire } from 'module'
import fs from 'fs'
const { chromium } = createRequire('/opt/node-tools/')('playwright')
const b = await chromium.launch({ args: ['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--js-flags=--expose-gc'] })
const c = await b.newContext({ viewport:{width:874,height:402}, hasTouch:true, isMobile:true, deviceScaleFactor:3 }), p = await c.newPage(); p.on('pageerror',e=>console.log(e.message))
await p.goto(`file://${process.env.HOME}/jet/${process.argv[2]||'dist'}/index.html`); await p.waitForTimeout(800)
const cdp = await c.newCDPSession(p); await cdp.send('Profiler.enable'); await cdp.send('Profiler.setSamplingInterval',{interval:200}); 
await p.evaluate(()=>{game.play(0);game.airborne();game.auto=false;game.setWar?.(true)})
await cdp.send('Profiler.start')
const r = await p.evaluate(()=>{ // stub gl draw calls so only the game's own work is timed
  const gl=game.renderer.getContext(); let bytes=0,ups=0; for(const n of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])gl[n]=()=>{}
  for(const n of ['bufferSubData','bufferData','texSubImage2D','texImage2D']){const o=gl[n].bind(gl);gl[n]=(...a)=>{ups++;for(const x of a)if(x&&x.byteLength)bytes+=(n==='bufferSubData'&&a[4]?a[4]*x.BYTES_PER_ELEMENT:x.byteLength);return o(...a)}}
  const S=[],D=[];const q=(a,k)=>{a=[...a].sort((x,y)=>x-y);return +a[Math.floor((a.length-1)*k)].toFixed(2)}
  const f=game.f; f.reset(f.pos.clone().set(100,180,-1800),0)
  const mem0=performance.memory?.usedJSHeapSize; let calls=0,tri=0
  for(let i=0;i<1500;i++){ if(i===700)f.reset(f.pos.clone().set(100,190,-2300),0); if(i%40===0&&i<1200&&!game.dead){game.fx.swapTo?.(i%3);dispatchEvent(new KeyboardEvent('keydown',{code:'KeyF'}))} game.keys[i%60<20?'add':'delete']('Space'); if(f.pos.y<150)f.pos.y=180
    let t=performance.now(); game.step(); S.push(performance.now()-t); t=performance.now(); game.draw(); D.push(performance.now()-t); calls=Math.max(calls,game.stats.calls);tri=Math.max(tri,game.stats.triangles)}
  return {step:[q(S,.5),q(S,.95),q(S,.99),q(S,1)],draw:[q(D,.5),q(D,.95),q(D,.99),q(D,1)],calls,tri,KBperFrame:bytes/1500/1024|0,ups:ups/1500|0,detail:game.detail.level}})
const {profile}=await cdp.send('Profiler.stop'); console.log(JSON.stringify(r))
const self={},dt=profile.timeDeltas,by=new Map(profile.nodes.map(n=>[n.id,n]));profile.samples.forEach((s,i)=>{const n=by.get(s),k=n.callFrame.functionName+':'+n.callFrame.lineNumber+':'+n.callFrame.columnNumber;self[k]=(self[k]||0)+dt[i]/1000})
console.log(Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,28).map(([k,v])=>v.toFixed(0)+'ms '+k).join('\n'))
await b.close()
