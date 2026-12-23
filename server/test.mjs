// Checks the room server: run `npx wrangler dev` here, then `node test.mjs`.
const O='https://cmdr-duckworthy.github.io', U='ws://127.0.0.1:8787/'
const open=(path,origin=O)=>new Promise(r=>{const w=new WebSocket(U+path,{headers:{Origin:origin}});w.got=[];w.onmessage=e=>w.got.push(JSON.parse(e.data));w.onopen=()=>setTimeout(()=>r(w),150);w.onerror=()=>r(null);w.onclose=()=>{w.shut=true}})
const nap=n=>new Promise(r=>setTimeout(r,n)), ok=(n,v,x)=>console.log(v?'ok  ':'FAIL',n,x??'')
ok('other sites are refused',await open('AAAAA?make','https://evil.example')===null)
ok('bad codes are refused',await open('aa?make')===null)
const code=Array.from({length:5},()=>'ABCDEFGH'[Math.random()*8|0]).join(''), a=await open(code+'?make&name=A'), b=await open(code+'?name='+encodeURIComponent('<b>x'.repeat(9)))
ok('name cleaned',a.got.at(-1).name==='BXBXBXBXBX',a.got.at(-1)); const n=b.got.length
for(const m of ['nope','{}','[]','null','{"s":"x"}','{"s":[1,null]}','{"e":[["z",1]]}','{"e":[["__proto__",1]]}','{"e":[["x","a"]]}','{"s":['+'1,'.repeat(5000)+'1]}']) a.send(m)
a.send(new Uint8Array(9)); await nap(200); ok('junk is not passed on',b.got.length===n,b.got.slice(n))
a.send('{"e":[["x",1,2,3,40,1],["x",1,2,3,40,0],["f",1]],"evil":1}'); await nap(200); ok('events are passed on without extras',JSON.stringify(b.got.at(-1))==='{"i":1,"e":[["x",1,2,3,40,1],["x",1,2,3,40,0],["f",1]]}',JSON.stringify(b.got.at(-1)))
const c=await open(code); ok('only lasting damage is remembered',JSON.stringify(c.got[0].log)==='[["x",1,2,3,40,1]]',c.got[0].log)
await nap(1100); const k=b.got.length; for(let i=0;i<200;i++) a.send('{"s":[1]}'); await nap(300); ok('flooding is cut off',b.got.length-k<=31,b.got.length-k)
const d=await open(code+'?make'); ok('a code in use cannot be taken',d.got[0].no===4009)
for(const w of [a,b,c]) w.close(); await nap(400); const e=await open(code); ok('the room waits for people to come back',e.got[0].you===1&&e.got[0].log.length===1,JSON.stringify(e.got[0])); e.close(); await nap(200); process.exit()
