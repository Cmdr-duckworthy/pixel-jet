// Clouds with real depth. A small pass marches rays through a repeating block of noise and keeps three numbers per pixel: how lit, how thick, how far.
// A full-size quad inside the scene then colours them, breaks the edges into dither, and writes their distance, so jets, trails and smoke pass in front and behind like anything else.
import * as THREE from 'three'
import { HIGH } from './flight.js'
import { scene, camera, renderer, clock, cover, passes, early, skyUniform, NOISE, SKY, SUN, W, H } from './render.js'

export const sky = { clear: false, marches: 0, drift: 0, flash: new THREE.Vector4(0, 0, 0, 0) } // drift: how far the wind has carried them; flash: where lightning is lighting them up, and how much
export const glory = { at: { value: new THREE.Vector4() }, right: { value: new THREE.Vector3() }, ahead: { value: new THREE.Vector3() } } // this player's jet and how strong its shadow is, set by shine.js
const N = 32, SPAN = 8192 // SPAN: after this much drift everything repeats
const cells = (n, seed) => { // rounded blobs on an n by n by n grid that tiles
  const hash = (x, y, z, k) => { const s = Math.sin((x + n) % n * 127.1 + (y + n) % n * 311.7 + (z + n) % n * 74.7 + k * 53.3 + seed) * 43758.5453; return s - Math.floor(s) }
  const pts = new Float32Array(n ** 3 * 3); for (let i = 0; i < n ** 3; i++) for (let k = 0; k < 3; k++) pts[i * 3 + k] = hash(i % n, Math.floor(i / n) % n, Math.floor(i / n / n), k)
  return (x, y, z) => {
    x *= n; y *= n; z *= n; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let best = 9
    for (let c = -1; c < 2; c++) for (let b = -1; b < 2; b++) for (let a = -1; a < 2; a++) {
      const i = ((X + a + n) % n + (Y + b + n) % n * n + (Z + c + n) % n * n * n) * 3, dx = X + a + pts[i] - x, dy = Y + b + pts[i + 1] - y, dz = Z + c + pts[i + 2] - z
      best = Math.min(best, dx * dx + dy * dy + dz * dz)
    }
    return 1 - Math.min(1, Math.sqrt(best))
  }
}
const a = cells(4, 1), b = cells(8, 2), c = cells(13, 3), data = new Uint8Array(N ** 3 * 2)
for (let z = 0, i = 0; z < N; z++) for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const u = x / N, v = y / N, w = z / N; data[i++] = 255 * (a(u, v, w) * .65 + b(u, v, w) * .35); data[i++] = 255 * (b(u, w, v) * .45 + c(u, v, w) * .55) }
const noise = new THREE.Data3DTexture(data, N, N, N); Object.assign(noise, { format: THREE.RGFormat, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, wrapR: THREE.RepeatWrapping, needsUpdate: true })

{ // the same two looks at the noise as in puff() below, as one flat picture: the shadows the clouds throw
  const at = (x, y, z) => { const f = [x, y, z].map(k => k * N - .5); let s = 0; for (let i = 0; i < 8; i++) { const c = f.map((k, n) => Math.floor(k) + (i >> n & 1)), w = f.reduce((a, k, n) => a * (1 - Math.abs(k - c[n])), 1); s += w * data[((c[0] & N - 1) + (c[1] & N - 1) * N + (c[2] & N - 1) * N * N) * 2] } return s }
  for (let j = 0, n = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const x = (i + .5) / 128, z = (j + .5) / 128; cover.image.data[n++] = (at(x * 2, .37, z * 2) + at(x + .5, .71, z) * .6) / 1.6 }
  cover.needsUpdate = true
}

// Holes: a jet leaves a tunnel, an explosion a round gap, and both close over by themselves. Each is a straight piece with a width at either end that shrinks with age, so a level flight of any length is a single piece.
// Kept in the clouds' own drifting space, made only inside a cloud, and only those in view are drawn, so clear sky costs nothing.
const HOLES = 20, LIFE = 10, WIDE = 44
export const holes = []
const trails = new Map(), step = new THREE.Vector3(), go = new THREE.Vector3(), chord = new THREE.Vector3(); let now = 0
export const cloudy = ({ x, y, z }) => { // coarse and generous: is there cloud about here?
  if (y < 430 - clock.storm * 60 || y > 800 + clock.storm * 320) return false
  const at = (size, off, row) => data[((Math.floor(((x + sky.drift) / size + off) * N) & N - 1) + row * N + (Math.floor(z / size * N) & N - 1) * N * N) * 2] / 255
  return at(4096, 0, 11) + at(8192, .5, 22) * .6 > .66 - clock.storm * .22
}
const hole = (p, wide, k) => { const h = { a: p.clone(), b: p.clone(), ta: now, tb: now, wide, k }; holes.push(h); if (holes.length > 90) holes.shift(); return h }
export const punchHole = (p, r) => { if (cloudy(p)) hole(step.copy(p).setX(p.x + sky.drift), 25 + r * 2, null) }
export function holdHole(h, p, wide) { // the Tsar Bomba keeps the sky open round its cloud. h: what the last call gave back
  const i = holes.indexOf(h); if (i >= 0) holes.splice(i, 1); h = hole(step.copy(p).setX(p.x + sky.drift), wide, null); h.ta = h.tb = now - .25; return h // past its opening, so that it is as wide as it says
}
export function stepHoles(dt, planes) { // planes: everyone in the air, { k, p }
  now += dt; while (holes.length && now - holes[0].tb > LIFE) holes.shift()
  for (const { k, p } of planes) {
    let h = trails.get(k); if (!cloudy(p)) { if (h) trails.delete(k); continue }
    step.copy(p); step.x += sky.drift
    if (h && (now - h.tb > .5 || step.distanceTo(h.b) > 150)) h = null // away for a while, or put somewhere else
    if (h) {
      go.subVectors(step, h.b); chord.subVectors(h.b, h.a)
      if (chord.length() * chord.angleTo(go) > 40 && go.lengthSq() > .01) trails.set(k, h = hole(h.b, WIDE, k)) // bent too far to pass for straight
      h.b.copy(step); h.tb = now
    } else trails.set(k, hole(step, WIDE, k))
  }
}
const ha = Array.from({ length: HOLES }, () => new THREE.Vector4()), hb = ha.map(() => new THREE.Vector4()), ahead = new THREE.Vector3(), from = new THREE.Vector3()
function seen() { // hands the holes in view to the shader, newest first, and says how many
  let n = 0; camera.getWorldDirection(ahead)
  for (let i = holes.length; i-- && n < HOLES;) {
    const h = holes[i], w = t => h.wide * (1 - (now - t) / LIFE) * (h.k === null ? Math.min(1, (now - t) / .25) : 1), a = w(h.ta), b = w(h.tb), r = Math.max(a, b) * 1.7
    if (r < 2) continue
    const da = from.copy(h.a).setX(h.a.x - sky.drift).sub(camera.position).dot(ahead), db = from.copy(h.b).setX(h.b.x - sky.drift).sub(camera.position).dot(ahead)
    if (Math.max(da, db) < 30 - r || Math.min(da, db) > 2700 + r) continue
    ha[n].set(h.a.x - sky.drift, h.a.y, h.a.z, a); hb[n++].set(h.b.x - sky.drift, h.b.y, h.b.z, b)
  }
  return n
}

const PUFF = `float low,high;
float puff(vec3 p,bool fine){
  float h=(p.y-low)/(high-low);if(h<0.||h>1.)return 0.;
  vec3 q=vec3(p.x+drift,p.y,p.z);
  float c=texture(n3,vec3(q.x/4096.,.37,q.z/4096.)).r+texture(n3,vec3(q.x/8192.+.5,.71,q.z/8192.)).r*.6; // where the clouds are
  c=smoothstep(.62-storm*.22,.92-storm*.24,c);if(c<.02)return 0.;
  float s=texture(n3,vec3(q.x,q.y*1.25,q.z)/1024.).r;if(fine)s=s*.72+texture(n3,vec3(q.x,q.y*1.1,q.z)/341.3333).g*.34;
  float top=mix(.25,1.,c);
  return clamp((s+c*.45-.72-smoothstep(top*.35,top,h)*.55)*9.,0.,1.)*smoothstep(0.,.05,h-storm*(.3-s*.45));
}
void layer(){low=mix(430.,370.,storm);high=mix(800.,1120.,storm);}`
const RAY = 'varying vec3 ray;uniform mat4 unproject,world;void main(){vec4 v=unproject*vec4(position.xy,1.,1.);ray=mat3(world)*(v.xyz/v.w);gl_Position=vec4(position.xy,0.,1.);}'
const shared = { unproject: { value: camera.projectionMatrixInverse }, world: { value: camera.matrixWorld }, storm: { value: 0 }, flash: { value: sky.flash } }
const small = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, depthBuffer: false })
const march = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({
  depthTest: false, depthWrite: false, blending: THREE.NoBlending,
  vertexShader: `precision highp sampler3D;varying float inside;uniform sampler3D n3;uniform vec3 eye;uniform float drift,storm;${PUFF}${RAY.replace('main(){', 'main(){layer();inside=0.;for(int i=0;i<8;i++)inside+=puff(eye+60.*(vec3(i&1,(i>>1)&1,i>>2)*2.-1.),false)/8.;')}`,
  uniforms: { ...shared, n3: { value: noise }, eye: { value: new THREE.Vector3() }, drift: { value: 0 }, light: { value: new THREE.Vector3() }, steps: { value: 32 }, holes: { value: 0 }, ha: { value: ha }, hb: { value: hb } },
  fragmentShader: `precision highp sampler3D;varying vec3 ray;varying float inside;uniform sampler3D n3;uniform vec3 eye,light;uniform float drift,storm,steps;uniform vec4 flash;uniform int holes;uniform vec4 ha[${HOLES}],hb[${HOLES}];${NOISE}
  ${PUFF}
  vec2 span; // the stretch of this ray that comes close to any hole
  void reach(vec3 d){
    span=vec2(1e5,-1.);
    for(int i=0;i<holes;i++){
      vec3 u=hb[i].xyz-ha[i].xyz,w=eye-ha[i].xyz;float r=max(ha[i].w,hb[i].w)*1.7,b=dot(d,u),c=dot(u,u),e=dot(d,w),n=c-b*b;
      float s=n>1.?clamp((dot(u,w)-b*e)/n,0.,1.):0.,t=max(s*b-e,0.);if(c>1.)s=clamp((dot(u,w)+t*b)/c,0.,1.);t=max(s*b-e,0.);
      if(length(w+d*t-u*s)>r)continue;
      float side=r*sqrt(c/max(n,c*1e-4)+1.);if(c<1.)side=r; // the flatter it crosses, the longer it stays inside
      span=vec2(min(span.x,max(t-side,min(-e,b-e)-r)),max(span.y,min(t+side,max(-e,b-e)+r)));
    }
  }
  float carve(vec3 p,float m){
    float gone=0.,lip=0.;
    for(int i=0;i<holes;i++){
      vec3 u=hb[i].xyz-ha[i].xyz,w=p-ha[i].xyz;float c=dot(u,u),s=clamp(dot(w,u)/max(c,1.),0.,1.),r=mix(ha[i].w,hb[i].w,s);if(r<2.)continue;
      w-=u*s;float x=length(w)/r;if(x>1.7)continue;
      x+=.16*sin(atan(w.y,w.x+w.z)*3.+s*sqrt(c)*.045+r*.25); // ridges that wind round the wall and turn as it closes
      gone=max(gone,1.-smoothstep(.7,1.,x));lip=max(lip,smoothstep(.8,1.05,x)*(1.-smoothstep(1.15,1.6,x)));
    }
    return clamp(m*(1.+lip*.7),0.,1.)*(1.-gone);
  }
  void main(){
    layer();
    vec3 d=normalize(ray);float t0=0.,t1=2700.;
    if(abs(d.y)<1e-3)d.y=1e-3;
    float a=(low-eye.y)/d.y,b=(high-eye.y)/d.y;t0=max(min(a,b),0.);t1=min(max(a,b),2700.);
    float t=t0,thick=0.,lit=0.,far=2700.,glow=0.;
    if(t1>t0){
      reach(d);
      float grow=.075*32./steps;t+=(12.+t*grow)*bayer(gl_FragCoord.xy);
      for(int i=0;i<40;i++){
        if(float(i)>=steps||t>t1||thick>.96)break;
        vec3 p=eye+d*t;float len=12.+t*grow,m=puff(p,true);if(m>.01&&t>span.x&&t<span.y)m=carve(p,m);
        if(m>.01){
          float sh=puff(p+light*45.,false)*.8+puff(p+light*110.,false)*.5; // what stands between here and the light
          float h=(p.y-low)/(high-low),l=exp(-sh*1.9)*.75+h*.45*(1.-storm*.4);
          float o=(1.-exp(-m*len*.034))*smoothstep(30.,230.+storm*350.,t)*(1.-thick); // thins out around you, and all of it turns to a veil while you are inside, so nobody is blind for long
          lit+=l*o;vec3 e=p-flash.xyz;glow+=o*flash.w*exp(-dot(e,e)/160000.);thick+=o;if(thick>.3&&far>2699.)far=t;
        }
        t+=len*(m>.01?.75:1.15);
      }
    }
    gl_FragColor=vec4(thick>0.?lit/thick:0.,thick*(1.-.55*smoothstep(0.,.5,inside)),far,thick>0.?glow/thick:0.);
  }`,
}))
march.frustumCulled = false
const marchScene = new THREE.Scene().add(march)
early.push(() => { renderer.setRenderTarget(small); renderer.compile(marchScene, camera); renderer.setRenderTarget(null) })
const show = new THREE.Mesh(march.geometry, new THREE.ShaderMaterial({
  transparent: true, blending: THREE.NoBlending, vertexShader: RAY, uniforms: { ...shared, glory: glory.at, side: glory.right, nose: glory.ahead, sky: skyUniform, t: { value: small.texture }, size: { value: new THREE.Vector2() }, deep: { value: new THREE.Vector2() }, ahead: { value: new THREE.Vector3() }, stale: { value: false }, then: { value: new THREE.Matrix4() } },
  fragmentShader: `varying vec3 ray;uniform sampler2D t;uniform vec2 size,deep;uniform vec3 ahead;uniform float storm;uniform vec4 flash;uniform bool stale;uniform mat4 then;uniform vec4 glory;uniform vec3 side,nose;${NOISE}${SKY}
  vec2 past(vec3 p){vec4 q=then*vec4(p,1.);return q.xy/q.w*.5+.5;}
  void main(){
    vec3 d=normalize(ray);vec2 uv=gl_FragCoord.xy/size;
    if(stale){uv=past(d*2700.);uv=past(d*texture2D(t,uv).b);} // last frame's clouds, moved to where they are seen from here
    vec4 c=texture2D(t,uv),n=texelFetch(t,ivec2(uv*vec2(textureSize(t,0))),0);
    float b=bayer(gl_FragCoord.xy);if(n.z>2699.||smoothstep(.3,.62,c.g)<b)discard;
    float s=dot(d,sky[10]),mo=dot(d,sky[11]),dark=sky[12].x,near=smoothstep(.1,.95,max(s,mo*dark));
    vec3 lit=pow(mix(sky[6],sky[7],near),vec3(2.2)),dim=pow(mix(sky[8],sky[9],smoothstep(.1,.9,s)),vec3(2.2));
    float l=floor(clamp(n.r,0.,1.2)*5.+(b-.5)*.7+.5)/5.; // a few flat tones, dithered into each other
    vec3 k=mix(dim*.62,dim,smoothstep(.1,.45,l));k=mix(k,lit,smoothstep(.45,.8,l));k=mix(k,mix(lit,vec3(1.),.45*(1.-dark)),smoothstep(.85,1.05,l));
    if(glory.w>0.){ // the jet's shadow, with the ring that light bent in the droplets draws round it
      const vec3 L=vec3(${SUN.toArray().map(v => v.toFixed(4))});vec3 q=cameraPosition+d*n.z-glory.xyz;float a=-dot(q,L);
      if(a>15.){vec3 e=q+L*a;float r=length(e)/(9.+a*.075),show=glory.w*(1.-smoothstep(500.,1100.,a));
        if(r<2.4){float x=abs(dot(e,side)),z=dot(e,nose);
          k=mix(k,hex(0xfffdf5),show*.5*smoothstep(1.1,.2,r));k=mix(k,hex(0x7cc7c4),show*.6*smoothstep(.3,0.,abs(r-1.05)));k=mix(k,hex(0xffe9a0),show*.7*smoothstep(.28,0.,abs(r-1.4)));k=mix(k,hex(0xe89aae),show*.75*smoothstep(.35,0.,abs(r-1.8)));
          if(x<1.5&&abs(z)<8.||x<6.5&&abs(z+1.+x*.35)<2.3)k=mix(k,dim*.45,show*.85);}}
    }
    k*=mix(vec3(1.),vec3(.78,.8,.86),storm);k+=vec3(.75,.8,1.)*n.a;
    k=mix(k,skyCol(d),smoothstep(900.,2650.,n.z)*.85);
    gl_FragColor=vec4(bank(k,d,n.z),1.);
    float z=n.z*dot(d,ahead);gl_FragDepth=clamp((deep.x*z-deep.y)/z*.5+.5,0.,1.);
  }`,
}))
show.frustumCulled = false; show.renderOrder = -5; scene.add(show)

const LEVELS = [[2, 32], [2, 24], [3, 20], [4, 14]] // how much smaller than the picture, and how many steps, for each level of detail
const then = new THREE.Matrix4(), shift = new THREE.Matrix4(), eyeThen = new THREE.Vector3(), aheadThen = new THREE.Vector3(), turnThen = new THREE.Quaternion(), turn = new THREE.Quaternion(); let age = 9 // pictures drawn since the last march
passes.push(level => {
  show.visible = camera.position.y < HIGH && !sky.clear; if (!show.visible) return
  const [k, steps] = LEVELS[level], w = Math.ceil(W / k), h = Math.ceil(H / k), u = march.material.uniforms, v = show.material.uniforms, s = skyUniform.value, m = camera.projectionMatrix.elements
  camera.updateMatrixWorld(); camera.getWorldDirection(v.ahead.value); shared.storm.value = clock.storm
  v.size.value.set(W, H); v.deep.value.set(-m[10], -m[14])
  // Phones march every other frame, to save battery, and shift the last result in between. Never across a jump of the camera. While the view hardly changes, and no hole or lightning does either, one march lasts four frames
  const far = eyeThen.distanceTo(camera.position), n = seen(), spun = turnThen.angleTo(turn.setFromRotationMatrix(camera.matrixWorld)), calm = !n && !sky.flash.w && far < 12 && spun < .03
  const fresh = !(level > 0 && age < (calm ? 3 : 1) && small.width === w && small.height === h && far < 30 && aheadThen.dot(v.ahead.value) > .98); age = fresh ? 0 : age + 1
  v.stale.value = !fresh; if (!fresh) return v.then.value.copy(then).multiply(shift.makeTranslation(camera.position))
  then.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse); eyeThen.copy(camera.position); aheadThen.copy(v.ahead.value); turnThen.copy(turn)
  if (small.width !== w || small.height !== h) small.setSize(w, h)
  u.eye.value.copy(camera.position); u.steps.value = steps; u.drift.value = sky.drift % SPAN; u.holes.value = n
  const moon = s[31] < 0; u.light.value.set(s[moon ? 33 : 30], Math.max(.45, s[moon ? 34 : 31]), s[moon ? 35 : 32]).normalize()
  renderer.setRenderTarget(small); renderer.render(marchScene, camera); sky.marches++
})
