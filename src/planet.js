// A far world up close: its ground, its stones and arches, the dust in its air and the light. From far away the sky draws it as a ball (render.js, worlds.js).
// main.js calls stepPlanet() once per step and drawPlanet() once per picture; both do nothing while the moon is in the far slot
import * as THREE from 'three'
import { scene, camera, shade, lights, far, deepen, isBuilt, NOISE } from './render.js'
import { EN } from './space.js'
import { MOON, LUNE, aloft, under, lunar, dents, BOWL } from './lunar.js'
import { world, WORLDS, lands, landsAt, terrain, wet, TERRAIN, GROUND, AIRY, DEEP, ROOF, GAP, LAMPAT, gap } from './worlds.js'
import { hash } from './height.js'
import { grid } from './moonbase.js'
import { Build } from './jet.js'
import { box } from './life.js'

const { smoothstep, clamp } = THREE.MathUtils, LAMP = 'const vec3 LAMP=vec3(-.6735,.4997,-.5432);', from = { value: new THREE.Vector2() }
const BASIC = NOISE + EN + TERRAIN + BOWL, dig = 'for(int i=0;i<2*four;i++)if(dents[i].w>0.)'
const ground = out => { const o = new THREE.Mesh(grid.geometry, new THREE.ShaderMaterial({ lights: true, defines: out ? { OUTSIDE: 1 } : {}, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 60, uniforms: { ...THREE.UniformsUtils.clone(THREE.UniformsLib.lights), from, dents: { value: dents }, ...far },
  vertexShader: `#include <common>
#include <shadowmap_pars_vertex>
uniform vec2 from;uniform vec4 dents[8];varying vec2 p;varying vec3 away,nor;varying float tall;${BASIC}
float high(vec2 p){
#ifdef OUTSIDE
float h=crust(p);
#else
float h=terrain(p);
#endif
${dig}h+=bowl(p-dents[i].xy,dents[i].z,dents[i].w/dents[i].z).z;return h;}
void main(){
  p=from+position.xz;vec2 o=p-cameraPosition.xz;float l=length(o),e=max(10.,l*.012);vec3 hs3=vec3(0.);for(int i=0;i<four-1;i++)hs3[i]=high(p+vec2(i==1?e:0.,i==2?e:0.));float h=hs3.x;tall=h;nor=normalize(vec3(h-hs3.y,e,h-hs3.z)); // one call in a loop: each one written out is a whole copy to build
  away=vec3(o.x,${MOON}.-cameraPosition.y+h-(1.-cos(l/${LUNE}.))*${LUNE}.*smoothstep(1000.,3500.,l),o.y);
  vec3 transformedNormal=mat3(viewMatrix)*nor;vec4 worldPosition=vec4(p.x,${MOON}.+h,p.y,1.);
  #include <shadowmap_vertex>
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*away,1.);}`,
  fragmentShader: `#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
uniform vec4 beam;uniform vec3 beamAt;varying vec2 p;varying vec3 away,nor;varying float tall;${BASIC}${LAMP}${GROUND}${AIRY}
void main(){
  float d=length(away);if(bayer(gl_FragCoord.xy)<smoothstep(2300.,2900.,d))discard;
  vec3 n=normalize(nor),v=away/d;float fine=smoothstep(900.,120.,d);
#ifdef OUTSIDE
  vec3 c;
#else
  vec3 raw=soil(p,state.x>.5&&slots.x!=10?tall-(${DEEP}.):tall,slots.x==10?0.:1.-n.y,fine),c=raw;
#endif
  float lit=max(dot(n,LAMP),0.)*getShadowMask();
  if(dye.a>0.)lit*=1.-.6*dye.a*smoothstep(.16,.1,abs(fract(p.y/9000.+sea.z*.004)-.5)); // the shadow of the ring, on its way across
  c*=lit*1.35*vec3(1.,.93,.84)*sunTone.rgb+hex(0xff8a50)*sunTone.a*.35*max(dot(n,LAMP2),0.)+(.3+.12*n.y)*mix(vec3(.5,.45,.6),mist.rgb*1.4,.5);
  float deep=smoothstep(-120.,-230.,tall);if(deep>0.&&state.x<.5){float g=en(p/34.,seed+51)*en(p/11.,seed+52);c+=hex(0x5fd8a0)*step(.42,g)*deep*.8+hex(0x3f9a80)*deep*.12;} // it lives where the wind does not reach
  
#ifdef OUTSIDE
if(gap(p)<0.)discard;c=tone(state.x>1.5?slots.y:5,p,tall,1.-n.y,fine)*dye.rgb*(lit*1.35*vec3(1.,.97,.92)*sunTone.rgb+.34+.12*n.y);if(state.x<1.5)c=mix(c,hex(0x3a6a94)*(lit+.4),smoothstep(700.,0.,gap(p))*.6);
#else
float wet=(1.-dive)*step(tall,sea.x+.6+step(.5,state.x)*${DEEP}.);vec3 w=sea_(p,fine);
if(state.x>.5){vec3 at=vec3(p.x,tall,p.y),l=vec3(floor(p.x/${GAP}.+.5)*${GAP}.,${LAMPAT}.,floor(p.y/${GAP}.+.5)*${GAP}.)-at;float day=smoothstep(40.,-120.,gap(p+LAMP.xz/LAMP.y*${ROOF - DEEP}.)),r=length(l);
  c=raw*(lit*day*1.3*vec3(1.,.97,.9)*sunTone.rgb+(state.x>1.5?0.:(dot(n,l/r)*.5+.5)*exp(-r/2600.)*2.2)*vec3(1.,.8,.52)+(.34+.2*n.y)*(state.x>1.5?mix(vec3(.5,.45,.6),mist.rgb*1.4,.5):vec3(.5,.8,1.)));c+=seaTone*.5*exp(-max(tall-(${DEEP}.)-sea.x,0.)/26.);}
if(slots.x==10){c=raw*(.3+1.05*max(dot(n,LAMP),0.)*(.6+.4*getShadowMask()));if(bayer(gl_FragCoord.xy)>smoothstep(60.,420.,d))discard;}else if(state.x<.5&&sea.x>-1e5)c+=seaTone*exp(-max(tall-sea.x,0.)/12.)*.8;
if(beam.w>0.){vec3 m=away-beamAt;float l=length(m);c*=1.+3.*smoothstep(.9,.975,dot(m/l,beam.xyz))*exp(-l/420.);}c+=glows(p)*(1.-wet);c=mix(c,w*(sea.y+lit*.5),wet);
#endif
if(light.z>0.)c=mix(c,tint[2]*.8,light.z*.85*smoothstep(26.,-30.,tall-step(.5,state.x)*${DEEP}.)*smoothstep(0.,500.,d)); // fog that has settled in the low places
  gl_FragColor=vec4(mix(c,airy(vec3(v.x,max(v.y,0.),v.z)),veil(upTo(cameraPosition.y),v,d)),1.);}` })); o.frustumCulled = false; o.receiveShadow = true; o.visible = false; scene.add(o); return o }
const land = ground(false), shell = ground(true) // shell: the outside of a hollow world

// What stands about. Paint that fades into this world's air instead of home's
export const stuff = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, emissive: 0x1a1416, fog: false })
stuff.onBeforeCompile = s => { Object.assign(s.uniforms, far); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAir;').replace('#include <fog_vertex>', 'vAir=transpose(mat3(viewMatrix))*mvPosition.xyz;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAir;${LAMP}${AIRY}`).replace('#include <fog_fragment>', '{float l=length(vAir);vec3 v=vAir/l;gl_FragColor.rgb=mix(gl_FragColor.rgb,airy(vec3(v.x,max(v.y,0.),v.z)),veil(upTo(cameraPosition.y),v,l));}') }
{ const o = new Build().poly([[0, 0, 0], [0, 0, 0], [0, 0, 0]], 0).mesh(stuff); o.receiveShadow = true; o.visible = false; scene.add(o) } // never seen: the colony and the towns are built out of this without copies, and warm() should know
const CELL = 260, REACH = 6, MANY = (2 * REACH + 1) ** 2, ARCH = 60 // an arch is a half ring this wide before it is scaled
const copies = b => { const o = new THREE.InstancedMesh(b.mesh(stuff).geometry, stuff, MANY); o.setColorAt(0, new THREE.Color()); o.count = 0; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.visible = false; scene.add(o); return o }
function stone(cols, tall = 1) { const b = new Build(), P = (i, j) => { const a = i * 1.047, e = j * .52 - .3, r = Math.cos(e) * (1 + .3 * Math.sin(i * 2.4 + j)); return [Math.cos(a) * r, Math.sin(e) * tall * (1 + .15 * Math.sin(i * 1.7)), Math.sin(a) * r] }; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) b.poly([P(i, j), P((i + 1) % 6, j), P((i + 1) % 6, j + 1), P(i, j + 1)], cols[(i + j) % cols.length]); return b }
const arch = () => { const b = new Build(), ring = (i, k) => { const a = i / 10 * Math.PI, w = 11 + 7 * Math.abs(Math.cos(a)) + 3 * Math.sin(i * 2.3), q = k * Math.PI / 3, R = ARCH + Math.cos(q) * w; return [Math.cos(a) * R, Math.sin(a) * R * 1.15 - 12, Math.sin(q) * w * .8] }; for (let i = 0; i < 10; i++) for (let k = 0; k < 6; k++) b.poly([ring(i, k), ring(i + 1, k), ring(i + 1, k + 1), ring(i, k + 1)], [0xb36852, 0x9a553f, 0x834c4c][(i + k) % 3]); return b }
const crystal = () => { const b = new Build(); for (const [x, z, r, h, c] of [[0, 0, 1, 7, 0], [1.5, .6, .6, 4.2, 1], [-1.2, 1, .7, 5, 2], [.3, -1.5, .5, 3.4, 1]]) for (let i = 0; i < 5; i++) { const P = (i, k, y) => { const a = i * 1.257; return [x * (1 + y * .08) + Math.cos(a) * r * k, y, z * (1 + y * .08) + Math.sin(a) * r * k] }, col = [0x9a7ad8, 0x7fd8e8, 0xe8a0d0][(c + i) % 3]; b.poly([P(i, .8, -.6), P(i + 1, .8, -.6), P(i + 1, 1, h * .75), P(i, 1, h * .75)], col).poly([P(i, 1, h * .75), P(i + 1, 1, h * .75), P(0, 0, h)], 0xe8f6ff) } return b }
const cap = () => { const b = new Build(), ring = (i, r, y) => { const a = i * Math.PI / 5; return [Math.cos(a) * r, y, Math.sin(a) * r] }; for (let i = 0; i < 10; i++) { b.poly([ring(i, .2, -.4), ring(i + 1, .2, -.4), ring(i + 1, .13, 1.7), ring(i, .13, 1.7)], i % 2 ? 0xe3cdbb : 0xf3e4e0); b.poly([ring(i, 1, 1.5), ring(i + 1, 1, 1.5), ring(i + 1, .13, 1.72), ring(i, .13, 1.72)], i % 2 ? 0x7fe8c0 : 0x5fc9a8); for (const [r, y, R, Y, c] of [[1, 1.5, .84, 1.95, 0xb04a5a], [.84, 1.95, .45, 2.3, i % 3 ? 0xc85a60 : 0xf3e4cf], [.45, 2.3, 0, 2.42, 0xc85a60]]) b.poly([ring(i, r, y), ring(i + 1, r, y), ring(i + 1, R, Y), ring(i, R, Y)], c) } return b }
const bloom = () => { const b = new Build(); for (let i = 0; i < 7; i++) { const a = i * .8976, c = Math.cos(a), s = Math.sin(a), P = (r, y, w) => [c * r - s * w, y, s * r + c * w]; b.poly([P(.1, 0, -.08), P(.1, 0, .08), P(.7, .9, .26), P(.7, .9, -.26)], 0x4a7a5a).poly([P(.7, .9, -.26), P(.7, .9, .26), P(1.3, 1.05, 0)], i % 2 ? 0xe88ab0 : 0xf0c860) } b.poly([0, 1, 2, 3, 4].map(i => [Math.cos(i * 1.257) * .16, .7, Math.sin(i * 1.257) * .16]), 0xffe9a0); return b }
export const me = { value: new THREE.Vector3() }, KINDS = { cinder: copies(stone([0x39303c, 0x242133, 0x55444c], 1.3)), rock: copies(stone([0x9a553f, 0x834c4c, 0xb36852])), shard: copies(stone([0xa1c0c6, 0x6e9eab, 0xc5cad6], 3.4)), pillar: copies(stone([0xf3e4e0, 0xdbd2d0, 0xcfada1], 2.6)), arch: copies(arch()), crystal: copies(crystal()), cap: copies(cap()), bloom: copies(bloom()) }
{ // these shut when somebody flies over them
  const m = KINDS.bloom.material = stuff.clone(), was = stuff.onBeforeCompile; m.customProgramCacheKey = () => 'bloom'; m.onBeforeCompile = s => { was(s); s.uniforms.me = me; s.vertexShader = 'uniform vec3 me;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nfloat shy=smoothstep(60.,230.,distance(instanceMatrix[3].xyz,me));transformed.xz*=mix(.22,1.,shy);transformed.y*=mix(1.5,1.,shy);') }
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), none = { kind: null }
export const planet = { deep: 0, clear: [], mood: null, dark: false, who: null } // clear: places nothing may stand: [x, z, radius]
const seen = new Map()
const PLENTY = { 1: [.42, 'rock', .07, 'arch'], 2: [.06, 'rock'], 3: [.13, 'pillar'], 4: [.5, 'shard'], 5: [.12, 'shard'], 6: [.3, 'shard'], 7: [.16, 'cinder'], 8: [.16, 'cinder'], 12: [.04, 'crystal'], 13: [.72, 'crystal'], 14: [.5, 'cap'], 15: [.32, 'arch', .5, 'rock'] } // how often there is what on each land
const made = (c, g, a, r) => { const [n, one, m = 0, two] = PLENTY[g] ?? [.24, 'rock']; return a < n ? one : a < n + m ? two : c.life === 'bloom' && a > .72 ? 'bloom' : null }
function thing(i, k) { // what stands in one cell
  const key = i * 65536 + k, c = seen.get(key); if (c) return c
  const s = world.card.seed + 60, a = hash(i, k, s), x = (i + .5 + (hash(i, k, s + 1) - .5) * .6) * CELL, z = (k + .5 + (hash(i, k, s + 2) - .5) * .6) * CELL, r = hash(i, k, s + 3), g = landsAt(x, z); let o = none
  const card = world.card, kind = card.star ? made(card, g, a, r) : g === 1 ? a < .07 ? 'arch' : a < .5 ? 'rock' : null : g === 2 ? a < .06 ? 'rock' : null : g === 3 ? a < .13 ? 'pillar' : null : g === 4 ? a < .5 ? 'shard' : null : g > 6 ? g < 9 && a < .16 ? 'cinder' : null : world.card.hollow ? a < .3 ? 'shard' : null : a < .3 ? 'rock' : null
  if (kind && !world.card.gas && !wet(terrain(x, z)) && !planet.clear.some(([X, Z, R]) => Math.hypot(X - x, Z - z) < R)) o = { kind, x, z, y: MOON + lunar(x, z) + (card.rule === 'float' && kind !== 'arch' && kind !== 'bloom' ? 24 + r * 150 : 0), a: r * 6.3, k: kind === 'arch' ? .9 + r * 1.3 : kind === 'crystal' ? 5 + r * r * 13 : kind === 'cap' ? 18 + r * r * 62 : kind === 'bloom' ? 7 + r * 9 : kind === 'shard' ? 3 + r * r * 16 : kind === 'pillar' ? 4 + r * 9 : 2 + r * r * r * 22 }
  if (seen.size > 2000) seen.clear(); seen.set(key, o); return o
}
export const forget = () => { seen.clear(); laid = '' }
export function hit(o) { // does a point lie inside something solid? Small stones only bump
  if (!world.i || o.y - MOON > 700) return false
  const I = Math.floor(o.x / CELL), K = Math.floor(o.z / CELL)
  for (let i = I - 1; i <= I + 1; i++) for (let k = K - 1; k <= K + 1; k++) { const t = thing(i, k); if (!t.kind) continue; const x = o.x - t.x, y = o.y - t.y, z = o.z - t.z
    if (t.kind === 'bloom' || y < -t.k * .8 && t.kind !== 'arch') continue; if (t.kind === 'cap') { if (Math.hypot(x, z) < t.k * (y > t.k * 1.5 ? .95 : .2) && y < t.k * 2.3) return true } else if (t.kind === 'arch') { const c = Math.cos(t.a), s = Math.sin(t.a), u = (x * c - z * s) / t.k, w = (x * s + z * c) / t.k, r = Math.hypot(u, (y / t.k + 12) / 1.15); if (Math.abs(w) < 11 && Math.abs(r - ARCH) < 13 && y > -20) return true }
    else if (t.k > 5 && Math.hypot(x, z) < t.k * (t.kind === 'rock' || t.kind === 'cinder' ? .95 : .8) && y < t.k * (t.kind === 'rock' ? .85 : t.kind === 'shard' ? 3 : t.kind === 'crystal' ? 6 : 2.3)) return true }
  return false
}
const paint = new THREE.Color()
let laid = ''
function lay(c) { // stands them up around the camera, only when it has got somewhere else
  for (const m of Object.values(KINDS)) m.visible = m.count > 0 // drawing anything starts with putting it all away
  const I = Math.floor(c.x / CELL), K = Math.floor(c.z / CELL), key = world.i + ',' + I + ',' + K; if (key === laid) return; laid = key
  for (const m of Object.values(KINDS)) m.count = 0; paint.setRGB(...far.dye.value.toArray().slice(0, 3))
  for (let i = I - REACH; i <= I + REACH; i++) for (let k = K - REACH; k <= K + REACH; k++) { const t = thing(i, k); if (!t.kind) continue; const m = KINDS[t.kind], n = m.count++; m.setMatrixAt(n, M.compose(P.set(t.x, t.y, t.z), Q.setFromAxisAngle(Y, t.a), S.setScalar(t.k))); m.setColorAt(n, paint) }
  for (const m of Object.values(KINDS)) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.visible = m.count > 0 }
}
// Dust in the air. Here it falls up
const GRAINS = 320, dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { t: { value: 0 }, wind: { value: 0 }, ...far },
  vertexShader: `uniform float t,wind;varying float k;void main(){vec3 box=vec3(260.,150.,260.),q=position*box+vec3(-t*(6.+wind*120.),t*(5.+position.x*6.),-t*wind*70.);q=mod(q-cameraPosition+box*.5,box)-box*.5;float l=length(q);k=position.y;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*q,1.);gl_PointSize=l<14.||l>125.?0.:l<50.?2.:1.;}`,
  fragmentShader: `varying float k;uniform vec4 mist;void main(){gl_FragColor=vec4(mix(mist.rgb*1.25,vec3(.95,.9,.82),step(.8,k)),1.);}` }))
dust.geometry.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: GRAINS * 3 }, (_, i) => hash(i, 7, 3)), 3)); dust.frustumCulled = false; dust.visible = false; scene.add(dust)

const col = new THREE.Color(), mix = new THREE.Color(), mood = { c: new THREE.Color(0xcf9478), thick: 5, wind: .3 }
export function dress(i) { // the sky and the ground of world i, before anybody gets there
  const c = WORLDS[i]; if (!c) return; far.seed.value = c.seed; far.slots.value.set(...c.ground); far.thick.value = Math.min(1, c.air * 2.2); [c.low, c.high, c.halo, c.rim].forEach((h, k) => far.tint.value[k].set(h)); far.state.value.set(c.isles ? 2 : +!!c.hollow, 0); far.light.value.set(c.glow ?? 0, c.aurora ?? 0, c.low_ ?? 0, +!!c.rift); far.dye.value.set(...c.dye ?? [1, 1, 1], c.ring ?? 0); far.sunTone.value.set(...c.sun ?? [1, 1, 1], c.second ?? 0); far.twin.value.set(...c.twin ?? [0, 0, 0, 0]); const [tone, high, glow] = c.sea ?? [0, -1e6, 0]; far.seaTone.value.set(tone); far.sea.value.set(high, glow, 0, c.cap ?? 1)
}
export const hidePlanet = () => { land.visible = shell.visible = dust.visible = false; for (const m of Object.values(KINDS)) m.visible = false }
export function drawPlanet(now, dt = 1 / 60) {
  const c = camera.position, h = c.y - MOON; far.on.value = planet.dark ? 2 : +!!world.i; deepen(planet.dark || aloft(c.y) && (!!world.i || far.trip.value > 0))
  if (!world.i || !aloft(c.y)) return hidePlanet()
  const card = world.card, inside = under(c.y); far.state.value.y = +inside; far.sea.value.z = now % 3600
  const w = lands(c.x, c.z); let rest = 1, thick = 0, wind = 0; col.setRGB(0, 0, 0)
  card.mist.forEach(([m, k, b], i) => { rest -= w[i]; col.add(mix.set(m).multiplyScalar(w[i])); thick += k * w[i]; wind += b * w[i] }); if (rest > 0) { const [m, k, b] = card.mist[0]; col.add(mix.set(m).multiplyScalar(rest)); thick += k * rest; wind += b * rest }
  const s = planet.snap ? 1 : 1 - Math.exp(-dt * .9); planet.snap = false; mood.c.lerp(col, s); mood.thick += (thick - mood.thick) * s; mood.wind += (wind - mood.wind) * s // the weather changes on the way
  far.mist.value.set(mood.c.r, mood.c.g, mood.c.b, mood.thick * (inside && !card.isles ? 1 : card.hollow && !card.isles ? .3 : 1 - .45 * smoothstep(h, 300, 2500)))
  if (card.gas && h < 60) { const k = Math.min(1, (60 - h) / 700); far.mist.value.set(mood.c.r * (1 - k * .62), mood.c.g * (1 - k * .74), mood.c.b * (1 - k * .8), mood.thick * (2 + k * 9)) } // under the cloud tops it gets browner and thicker
  if (planet.deep) { const [r, g, b] = far.seaTone.value.toArray(), k = .55 - planet.deep * .3; far.mist.value.set(r * k, g * k, b * k, 26) } // under the sea
  const low = 1 - smoothstep(h, 1500, 9000); lights.sun.color.lerp(mix.set(0xffe6cc).multiply(paint.setRGB(...far.sunTone.value.toArray().slice(0, 3))), low); lights.sun.intensity += (3.1 - lights.sun.intensity) * low; lights.air.color.lerp(mix.copy(mood.c).lerp(col.set(0xd8c8d0), .4), low); lights.air.groundColor.lerp(mix.set(0x8a5a48), low); lights.air.intensity += (2.1 - lights.air.intensity) * low
  land.visible = h < 2900 && (!card.hollow || card.isles || gap(c.x, c.z) < 2900) && isBuilt(land.material); shell.visible = !!card.hollow && h < 2900 && !inside && isBuilt(shell.material); if (h >= 2900) return hidePlanet()
  from.value.set(Math.round(c.x / 128) * 128, Math.round(c.z / 128) * 128); shade.on = true; lay(c); if (planet.who) me.value.copy(planet.who)
  dust.visible = h < 900; dust.material.uniforms.t.value = now % 3600 * (card.rule === 'rain' ? 9 : 1); dust.material.uniforms.wind.value = mood.wind
}
