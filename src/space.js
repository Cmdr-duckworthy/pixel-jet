// The edge of space. All of it hangs on one number, how high the camera is: the sky darkens and the stars come out by day, and below lies the
// Earth itself, drawn by the sky (render.js) and by the fog that far ground fades into, so the land melts into it without a seam.
// EARTH is the shader half and needs nothing from the scene. The other half is the glow around a hull that comes back down fast
import * as THREE from 'three'
import { MOON, aloft } from './lunar.js'
import { world } from './worlds.js'

// The coasts below are the real ones: the same sums as land() in height.js. Detail too fine for a pixel fades out, and far off, where all
// of that is gone, bigger continents take over. shortcut: near home the last few islands are missing
export const EN = /* glsl */`float eh(int x,int z,int s){uint h=(uint(x)*374761393u)^(uint(z)*668265263u)^(uint(s+1983)*1274126177u);h=(h^(h>>13))*1103515245u;return float((h^(h>>16))>>8)/16777216.;}
float en(vec2 p,int s){vec2 f=floor(p);int x=int(f.x),z=int(f.y);f=p-f;f=f*f*(3.-2.*f);return mix(mix(eh(x,z,s),eh(x+1,z,s),f.x),mix(eh(x,z+1,s),eh(x+1,z+1,s),f.x),f.y);}
`
export const EARTH = /* glsl */`
const float GLOBE=900000.; // a small planet, so that it curves
uniform float back; // how much further off than it is, for whoever comes in from far away: see come() in warp.js
bool moonside(){return cameraPosition.y>350000.;}
vec3 away(vec3 d){float a=1.326*(1.-smoothstep(3000.,90000.,cameraPosition.y-400000.));return vec3(d.x,sin(a)*d.z-cos(a)*d.y,-sin(a)*d.y-cos(a)*d.z);} // from the moon's side to the Earth's. Coming down, the sky leans over until the Earth hangs above the end of the strip
vec3 eye(){vec3 p=cameraPosition;if(moonside())p=vec3(p.x,900000.-p.y,-p.z);if(p.y>120000.)p.y=120000.*exp((p.y-120000.)/100800.);if(!moonside())p.y+=back;return p;} // seen from the Earth's side. Far out it falls away faster than you fly, or it would fill half the sky from the moon
float rise(){float h=eye().y;return h<1400.?0.:sqrt(h*(2.*GLOBE+h))/(GLOBE+h)*smoothstep(1400.,2900.,h);} // how far the horizon has sunk
${EN}vec3 ec(int c){return pow(vec3((c>>16)&255,(c>>8)&255,c&255)/255.,vec3(2.2));}
vec3 earth(vec3 c,vec3 d){ // c: the haze that hides it all from low down
  vec3 at=eye();float h=at.y,b=(GLOBE+h)*d.y,q=b*b-h*(2.*GLOBE+h);if(q<=0.)return c;
  q=sqrt(q);float t=-b-q,g=q/GLOBE,wide=t*.0024/max(g,.05);vec2 p=at.xz+d.xz*t; // g: how steeply it is seen, wide: ground under a pixel
  float a=.5,sum=0.,size=2600.;vec2 o=p/2600.;
  for(int i=1;i<5;i++){float k=smoothstep(.55,.15,wide/size);sum+=a*(k>0.?mix(.5,en(o,i),k):.5);o*=2.03;size/=2.03;a*=.5;}
  float home=1.-smoothstep(3200.,6200.,length(p-vec2(0.,-1500.))),lie=(sum/.9375-.42)*4.;lie+=((800.-p.x+420.*(en(vec2(p.y/620.,7.),9)-.5))/1300.-lie)*home;
  lie+=((en(p/31000.,91)*.65+en(p/9700.,92)*.35)-.53)*8.*smoothstep(25.,400.,wide);
  float far=smoothstep(130000.,260000.,h);if(far>0.)lie=mix(lie,(en(p/430000.+3.,111)*.6+en(p/150000.,112)*.28+en(p/60000.,113)*.12-.54)*7.,far); // from the moon only whole continents are left
  float wood=en(p/2300.,93)*.6+mix(en(p/700.,94),.5,smoothstep(100.,350.,wide))*.4,peak=smoothstep(.55,.85,en(p/3900.,100)*.75+wood*.25)*smoothstep(.5,1.3,lie),lit=1.-sky[12].x;
  if(far>0.){wood=mix(wood,en(p/210000.,114),far);peak*=1.-far;lit=mix(lit,smoothstep(-.12,.3,dot(vec3(d.x*t,GLOBE+h+d.y*t,d.z*t)/GLOBE,vec3(-.72,.42,.55))),far);}
  vec3 e;
  if(lie<0.){e=mix(ec(0x34608e),ec(0x24396a),smoothstep(-.1,-.9,lie));e=mix(e,ec(0x86ccc4),smoothstep(-.12,-.02,lie));}
  else{
    e=mix(mix(ec(0xb9a55c),ec(0x5a6b3f),smoothstep(.3,.5,wood)),ec(0x3d5443),smoothstep(.55,.75,wood));if(sky[13].z>0.)e=mix(ec(0x8fae56),ec(0x5a7a40),smoothstep(.35,.65,wood));
    e=mix(e,ec(0x686077),smoothstep(.1,.4,peak));e=mix(e,ec(0xf3e4e0),smoothstep(.55,.75,peak));
    if(sky[13].x>0.)e=mix(e,ec(0xdbd2d0),.85*smoothstep(.62,.42,wood));
  }
  e*=mix(vec3(.12,.15,.3),mix(vec3(1.),pow(sky[6],vec3(2.2)),.35),lit);
  if(lit<.7&&lie>.1){float w=max(170.,wide*2.),n=en(p/2100.,96);vec2 u=floor(p/w);if(eh(int(u.x),int(u.y),95)>1.18-n*.5)e+=ec(0xe08a35)*(1.-lit/.7);} // towns
  float puffs=en(p/5200.,97)*.55+en(p/2100.,98)*.3+mix(en(p/760.,99),.5,smoothstep(100.,350.,wide))*.15+(en(p/23000.,101)-.62)*.45;
  if(far>0.)puffs=mix(puffs,en(p/190000.+en(p.yx/260000.,115)*2.,116)*.3+en(p/76000.,117)*.42+en(p/33000.,118)*.28+.035,far);
  e=mix(e,mix(pow(sky[8],vec3(2.2)),mix(pow(sky[6],vec3(2.2)),vec3(1.)*lit,.5),smoothstep(.54,.62,puffs)),smoothstep(.53,.58,puffs)*.9);
  vec3 air=mix(c,vec3(.25,.45,.8)*max(lit,.12),smoothstep(3000.,20000.,h)*.6);
  return mix(c,mix(e,air,clamp(exp(-g*8.)+.05,0.,1.)),smoothstep(1400.,2900.,h));
}
vec3 heavens(vec3 c,vec3 low,float up){ // up: how far above the horizon. low: the colour down there, which is all that is left of the sky
  float k=smoothstep(5000.,26000.,cameraPosition.y);if(k<=0.)return c;
  float thin=max(1.,eye().y/100000.);vec3 s=low*exp(-up*40.*thin)+vec3(.04,.15,.5)*(1.-.75*sky[12].x)*exp(-up*11.*thin)+vec3(.006,.005,.012);
  return mix(c,s,k);
}`

// Air too fast to get out of the way: a glowing glow, brightest at the nose. Like the vapour in jet.js it leaves the ink outline's marks alone
export const heatOf = f => { const v = f.speed, there = aloft(f.pos.y), y = f.pos.y - (there ? MOON : 0); if (v < 900 || f.landed || there && !world.card) return 0
  const air = (y > 2900 ? .15 * Math.exp((2900 - y) / 9000) : 1) * (there ? world.card.air : 1), k = Math.min(1, Math.max(0, (air * (v / 1000) ** 3 - .1) / .2)); return k * Math.min(1, (v - 900) / 200) }
// Space is empty, so nothing would show how fast you go. Specks of dust hang all round the camera and draw out into lines with speed
const MOTES = 90, BOX = 260, motes = Array.from({ length: MOTES * 3 }, () => Math.random() * BOX), dust = new THREE.LineSegments(new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOTES * 6), 3).setUsage(THREE.DynamicDrawUsage)), new THREE.LineBasicMaterial({ color: 0xc9d4e8, fog: false, depthWrite: false })); dust.frustumCulled = false; dust.visible = false; dust.renderOrder = 1
export function showDust(f, on, eye, scene) {
  if (!dust.parent) scene.add(dust); dust.visible = on && f.speed > 12; if (!dust.visible) return
  const l = Math.min(34, .4 + f.speed * .022) / f.speed, p = dust.geometry.attributes.position, a = p.array, { x: vx, y: vy, z: vz } = f.vel, wrap = (v, c) => ((v - c) % BOX + BOX * 1.5) % BOX - BOX / 2
  for (let i = 0, k = 0; i < MOTES * 3; i += 3) { const x = wrap(motes[i], eye.x), y = wrap(motes[i + 1], eye.y), z = wrap(motes[i + 2], eye.z); a[k++] = x; a[k++] = y; a[k++] = z; a[k++] = x - vx * l; a[k++] = y - vy * l; a[k++] = z - vz * l }
  dust.position.copy(eye); p.needsUpdate = true
}
// One glow for every vehicle, made from its own panels: heat piles up on whatever faces the way it is going and on the nose, and the same panels drawn out backwards, behind the vehicle, stream off as its tail
const glows = new WeakMap(), heat = { k: { value: 0 }, t: { value: 0 } }; let lit = null
const flame = (NOISE, uniforms, vertex, hot) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.ZeroFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { k: heat.k, t: heat.t, ...uniforms },
  vertexShader: vertex, fragmentShader: `uniform float k,t;varying vec3 p,e,ahead,axis;varying float u;${NOISE}\nvoid main(){${hot}
    gl_FragColor=vec4(h>.95?hex(0xfffdf5):h>.65?hex(0xffe9a0):h>.4?hex(0xf08a50):hex(0xd9542f),1.);}` })
// the skin of the vehicle glows where it meets the air
const skinGlow = (NOISE, z0, span) => flame(NOISE, { z0: { value: z0 }, span: { value: span } },
  `attribute vec4 skin;uniform float z0,span;varying vec3 p,e,ahead;varying float u;void main(){p=skin.xyz;u=clamp((p.z-z0)/span,0.,1.);vec4 v=modelViewMatrix*vec4(position,1.);v.xyz-=normalize(v.xyz)*.12;e=v.xyz;ahead=normalize(normalMatrix*vec3(0.,0.,-1.));gl_Position=projectionMatrix*v;}`,
  `float n=vn(vec2(p.x*3.+p.y*4.+9.,p.z*.8-t*30.));vec3 f=normalize(cross(dFdx(e),dFdy(e)));if(dot(f,e)>0.)f=-f;float h=k*(min(1.,max(dot(f,ahead),0.)*2.1)*(1.3-u*.6)+smoothstep(.3,0.,u))*(.55+n*.8);if(bayer(gl_FragCoord.xy)>h*.75)discard;`)
// the tail streams straight back off the vehicle's own outline as seen head on, so it is flat and wide behind wings and boxy behind a car
const outline = (parts, size) => {
  const rear = new Map(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), q = new THREE.Vector3()
  for (const m of parts) { // the rearmost point of the surface in every cell of a head-on grid
    m.updateMatrix(); const pos = m.geometry.attributes.position, ix = m.geometry.index
    for (let i = 0, n = ix ? ix.count : pos.count; i < n; i += 3) {
      for (const [j, v] of [a, b, c].entries()) v.fromBufferAttribute(pos, ix ? ix.getX(i + j) : i + j).applyMatrix4(m.matrix)
      const steps = Math.min(60, Math.ceil(Math.max(a.distanceTo(b), a.distanceTo(c), b.distanceTo(c)) / size * 1.5) || 1)
      for (let s = 0; s <= steps; s++) for (let t = 0; t <= steps - s; t++) {
        q.copy(a).multiplyScalar(1 - (s + t) / steps).addScaledVector(b, s / steps).addScaledVector(c, t / steps)
        const x = Math.round(q.x / size), y = Math.round(q.y / size), key = x + ',' + y, had = rear.get(key)
        if (!had || q.z > had.z) rear.set(key, { x, y, z: q.z })
      }
    }
  }
  return [...rear.values()].filter(({ x, y }) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([i, j]) => !rear.has(x + i + ',' + (y + j))))
}
const tailOf = (NOISE, parts, { min, max }) => {
  const long = (max.z - min.z) * 1.5, size = Math.max(max.x - min.x, max.y - min.y) / 48, cx = (min.x + max.x) / 2, cy = (min.y + max.y) / 2
  const at = [], tag = []
  for (const [i, c] of outline(parts, size).entries()) {
    const x = c.x * size, y = c.y * size, seed = (i * .618) % 1, end = c.z + long * (.45 + .55 * seed)
    for (const [w, h] of [[size * .55, 0], [0, size * .55]]) { // two crossed strips, so it shows from any side
      const ex = x + (cx - x) * .12, ey = y + (cy - y) * .12
      const v = [[x - w, y - h, c.z, 0], [x + w, y + h, c.z, 0], [ex, ey, end, 1], [x + w, y + h, c.z, 0], [ex, ey, end, 1], [ex, ey, end, 1]]
      for (const [px, py, pz, u] of v.slice(0, 3)) { at.push(px, py, pz); tag.push(u, seed) }
    }
  }
  const geo = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('tag', new THREE.Float32BufferAttribute(tag, 2))
  const m = new THREE.Mesh(geo, flame(NOISE, {},
    `attribute vec2 tag;varying vec3 p,e,ahead;varying float u;void main(){u=tag.x;p=vec3(tag.y,position.z,0.);vec4 v=modelViewMatrix*vec4(position,1.);e=v.xyz;ahead=normalize(normalMatrix*vec3(0.,0.,1.));gl_Position=projectionMatrix*v;}`,
    `float side=smoothstep(.05,.5,length(cross(normalize(ahead),normalize(e))));float n=vn(vec2(p.x*37.,p.y*.7-t*26.)),h=k*(1.-u)*(1.-u*.5)*(.22+n*n*1.5)*(.4+.6*side);if(bayer(gl_FragCoord.xy)>h*.8)discard;`))
  m.renderOrder = 3; return m
}
const build = (o, NOISE) => {
  const skinned = o.children.filter(m => m.geometry?.attributes.skin && !m.userData.gear), hull = skinned[0]?.geometry; if (!hull) return []
  hull.computeBoundingBox(); const box = hull.boundingBox, skin = skinGlow(NOISE, box.min.z, box.max.z - box.min.z)
  const made = skinned.map(of => { const m = new THREE.Mesh(of.geometry, skin); m.renderOrder = 3; of.add(m); return m }), tail = tailOf(NOISE, skinned, box); o.add(tail)
  return [...made, tail].map(m => { m.frustumCulled = false; m.userData.gear = true; m.visible = false; return m })
}
export function stepGlow(dt, f, o, NOISE) { // o: the vehicle's model. Returns how hot it is, 0 to 1
  const hot = o ? heatOf(f) : 0, k = heat.k
  if (lit && lit !== o) { for (const m of glows.get(lit)) m.visible = false; lit = null; k.value = 0 }
  if (!o || !hot && !lit) return 0
  if (!glows.has(o)) glows.set(o, build(o, NOISE))
  k.value += (hot - k.value) * Math.min(1, dt * 3); heat.t.value = (heat.t.value + dt) % 100
  const on = k.value > .03; for (const m of glows.get(o)) m.visible = on
  lit = on || hot ? o : null; return on ? k.value : 0
}
