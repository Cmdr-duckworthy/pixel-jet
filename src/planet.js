// A far world up close: its ground, its stones and arches, the dust in its air and the light. From far away the sky draws it as a ball (render.js, worlds.js).
// main.js calls stepPlanet() once per step and drawPlanet() once per picture; both do nothing while the moon is in the far slot
import * as THREE from 'three'
import { scene, camera, shade, lights, far, deepen, NOISE } from './render.js'
import { EN } from './space.js'
import { MOON, LUNE, aloft, under, lunar, dents, BOWL } from './lunar.js'
import { world, WORLDS, lands, landsAt, terrain, wet, TERRAIN, GROUND, AIRY, DEEP, ROOF, GAP, LAMPAT, gap } from './worlds.js'
import { hash } from './height.js'
import { grid } from './moonbase.js'
import { Build } from './jet.js'
import { box } from './life.js'

const { smoothstep, clamp } = THREE.MathUtils, LAMP = 'const vec3 LAMP=vec3(-.6735,.4997,-.5432);', from = { value: new THREE.Vector2() }
const BASIC = NOISE + EN + TERRAIN + BOWL, dig = 'for(int i=0;i<8;i++)if(dents[i].w>0.)'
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
  p=from+position.xz;vec2 o=p-cameraPosition.xz;float l=length(o),h=high(p),e=max(10.,l*.012);tall=h;nor=normalize(vec3(h-high(p+vec2(e,0.)),e,h-high(p+vec2(0.,e))));
  away=vec3(o.x,${MOON}.-cameraPosition.y+h-(1.-cos(l/${LUNE}.))*${LUNE}.*smoothstep(1000.,3500.,l),o.y);
  vec3 transformedNormal=mat3(viewMatrix)*nor;vec4 worldPosition=vec4(p.x,${MOON}.+h,p.y,1.);
  #include <shadowmap_vertex>
  gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*away,1.);}`,
  fragmentShader: `#include <common>
#include <packing>
#include <lights_pars_begin>
#include <shadowmap_pars_fragment>
#include <shadowmask_pars_fragment>
varying vec2 p;varying vec3 away,nor;varying float tall;${BASIC}${LAMP}${GROUND}${AIRY}
void main(){
  float d=length(away);if(bayer(gl_FragCoord.xy)<smoothstep(2300.,2900.,d))discard;
  vec3 n=normalize(nor),v=away/d;float fine=smoothstep(900.,120.,d);
  vec3 c=soil(p,tall,1.-n.y,fine);float lit=max(dot(n,LAMP),0.)*getShadowMask();
  c*=lit*1.35*vec3(1.,.93,.84)+(.3+.12*n.y)*mix(vec3(.5,.45,.6),mist.rgb*1.4,.5);
  float deep=smoothstep(-120.,-230.,tall);if(deep>0.&&state.x<.5){float g=en(p/34.,seed+51)*en(p/11.,seed+52);c+=hex(0x5fd8a0)*step(.42,g)*deep*.8+hex(0x3f9a80)*deep*.12;} // it lives where the wind does not reach
  
#ifdef OUTSIDE
if(gap(p)<0.)discard;c=tone(5,p,tall,1.-n.y,fine)*(lit*1.35*vec3(1.,.97,.92)+.34+.12*n.y);c=mix(c,hex(0x3a6a94)*(lit+.4),smoothstep(700.,0.,gap(p))*.6);
#else
float wet=step(tall,sea.x+.6+state.x*${DEEP}.);vec3 w=sea_(p,fine);
if(state.x>.5){vec3 at=vec3(p.x,tall,p.y),l=vec3(floor(p.x/${GAP}.+.5)*${GAP}.,${LAMPAT}.,floor(p.y/${GAP}.+.5)*${GAP}.)-at;float day=smoothstep(40.,-120.,gap(p+LAMP.xz/LAMP.y*${ROOF - DEEP}.)),r=length(l);
  c=soil(p,tall-(${DEEP}.),1.-n.y,fine)*(lit*day*1.3*vec3(1.,.97,.9)+(dot(n,l/r)*.5+.5)*exp(-r/2600.)*2.2*vec3(1.,.8,.52)+(.34+.2*n.y)*vec3(.5,.8,1.));c+=seaTone*.5*exp(-max(tall-(${DEEP}.)-sea.x,0.)/26.);}
if(slots.x==10){c=soil(p,tall,0.,fine)*(.3+1.05*max(dot(n,LAMP),0.)*(.6+.4*getShadowMask()));if(bayer(gl_FragCoord.xy)>smoothstep(60.,420.,d))discard;}else if(state.x<.5&&sea.x>-1e5)c+=seaTone*exp(-max(tall-sea.x,0.)/12.)*.8;
c=mix(c,w*(sea.y+lit*.5),wet);
#endif
  gl_FragColor=vec4(mix(c,airy(vec3(v.x,max(v.y,0.),v.z)),veil(cameraPosition.y-400000.,v,d)),1.);}` })); o.frustumCulled = false; o.receiveShadow = true; o.visible = false; scene.add(o); return o }
const land = ground(false), shell = ground(true) // shell: the outside of a hollow world

// What stands about. Paint that fades into this world's air instead of home's
export const stuff = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, emissive: 0x1a1416, fog: false })
stuff.onBeforeCompile = s => { Object.assign(s.uniforms, far); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vAir;').replace('#include <fog_vertex>', 'vAir=transpose(mat3(viewMatrix))*mvPosition.xyz;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vAir;${LAMP}${AIRY}`).replace('#include <fog_fragment>', '{float l=length(vAir);vec3 v=vAir/l;gl_FragColor.rgb=mix(gl_FragColor.rgb,airy(vec3(v.x,max(v.y,0.),v.z)),veil(cameraPosition.y-400000.,v,l));}') }
const CELL = 260, REACH = 6, MANY = (2 * REACH + 1) ** 2, ARCH = 60 // an arch is a half ring this wide before it is scaled
const copies = b => { const o = new THREE.InstancedMesh(b.mesh(stuff).geometry, stuff, MANY); o.count = 0; o.frustumCulled = false; o.castShadow = o.receiveShadow = true; o.visible = false; scene.add(o); return o }
function stone(cols, tall = 1) { const b = new Build(), P = (i, j) => { const a = i * 1.047, e = j * .52 - .3, r = Math.cos(e) * (1 + .3 * Math.sin(i * 2.4 + j)); return [Math.cos(a) * r, Math.sin(e) * tall * (1 + .15 * Math.sin(i * 1.7)), Math.sin(a) * r] }; for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) b.poly([P(i, j), P((i + 1) % 6, j), P((i + 1) % 6, j + 1), P(i, j + 1)], cols[(i + j) % cols.length]); return b }
const arch = () => { const b = new Build(), ring = (i, k) => { const a = i / 10 * Math.PI, w = 11 + 7 * Math.abs(Math.cos(a)) + 3 * Math.sin(i * 2.3), q = k * Math.PI / 3, R = ARCH + Math.cos(q) * w; return [Math.cos(a) * R, Math.sin(a) * R * 1.15 - 12, Math.sin(q) * w * .8] }; for (let i = 0; i < 10; i++) for (let k = 0; k < 6; k++) b.poly([ring(i, k), ring(i + 1, k), ring(i + 1, k + 1), ring(i, k + 1)], [0xb36852, 0x9a553f, 0x834c4c][(i + k) % 3]); return b }
const KINDS = { cinder: copies(stone([0x39303c, 0x242133, 0x55444c], 1.3)), rock: copies(stone([0x9a553f, 0x834c4c, 0xb36852])), shard: copies(stone([0xa1c0c6, 0x6e9eab, 0xc5cad6], 3.4)), pillar: copies(stone([0xf3e4e0, 0xdbd2d0, 0xcfada1], 2.6)), arch: copies(arch()) }
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = new THREE.Vector3(), P = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0), none = { kind: null }
export const planet = { clear: [], mood: null } // clear: places nothing may stand: [x, z, radius]
const seen = new Map()
function thing(i, k) { // what stands in one cell
  const key = i * 65536 + k, c = seen.get(key); if (c) return c
  const s = world.card.seed + 60, a = hash(i, k, s), x = (i + .5 + (hash(i, k, s + 1) - .5) * .6) * CELL, z = (k + .5 + (hash(i, k, s + 2) - .5) * .6) * CELL, r = hash(i, k, s + 3), g = landsAt(x, z); let o = none
  const kind = g === 1 ? a < .07 ? 'arch' : a < .5 ? 'rock' : null : g === 2 ? a < .06 ? 'rock' : null : g === 3 ? a < .13 ? 'pillar' : null : g === 4 ? a < .5 ? 'shard' : null : g > 6 ? g < 9 && a < .16 ? 'cinder' : null : world.card.hollow ? a < .3 ? 'shard' : null : a < .3 ? 'rock' : null
  if (kind && !world.card.gas && !wet(terrain(x, z)) && !planet.clear.some(([X, Z, R]) => Math.hypot(X - x, Z - z) < R)) o = { kind, x, z, y: MOON + lunar(x, z), a: r * 6.3, k: kind === 'arch' ? .9 + r * 1.3 : kind === 'shard' ? 3 + r * r * 16 : kind === 'pillar' ? 4 + r * 9 : 2 + r * r * r * 22 }
  if (seen.size > 2000) seen.clear(); seen.set(key, o); return o
}
export const forget = () => { seen.clear(); laid = '' }
export function hit(o) { // does a point lie inside something solid? Small stones only bump
  if (!world.i || o.y - MOON > 700) return false
  const I = Math.floor(o.x / CELL), K = Math.floor(o.z / CELL)
  for (let i = I - 1; i <= I + 1; i++) for (let k = K - 1; k <= K + 1; k++) { const t = thing(i, k); if (!t.kind) continue; const x = o.x - t.x, y = o.y - t.y, z = o.z - t.z
    if (t.kind === 'arch') { const c = Math.cos(t.a), s = Math.sin(t.a), u = (x * c - z * s) / t.k, w = (x * s + z * c) / t.k, r = Math.hypot(u, (y / t.k + 12) / 1.15); if (Math.abs(w) < 11 && Math.abs(r - ARCH) < 13 && y > -20) return true }
    else if (t.k > 5 && Math.hypot(x, z) < t.k * (t.kind === 'rock' || t.kind === 'cinder' ? .95 : .8) && y < t.k * (t.kind === 'rock' ? .85 : t.kind === 'shard' ? 3 : 2.3)) return true }
  return false
}
let laid = ''
function lay(c) { // stands them up around the camera, only when it has got somewhere else
  const I = Math.floor(c.x / CELL), K = Math.floor(c.z / CELL), key = world.i + ',' + I + ',' + K; if (key === laid) return; laid = key
  for (const m of Object.values(KINDS)) m.count = 0
  for (let i = I - REACH; i <= I + REACH; i++) for (let k = K - REACH; k <= K + REACH; k++) { const t = thing(i, k); if (!t.kind) continue; const m = KINDS[t.kind], n = m.count++; m.setMatrixAt(n, M.compose(P.set(t.x, t.y, t.z), Q.setFromAxisAngle(Y, t.a), S.setScalar(t.k))) }
  for (const m of Object.values(KINDS)) { m.instanceMatrix.needsUpdate = true; m.visible = m.count > 0 }
}
// Dust in the air. Here it falls up
const GRAINS = 320, dust = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ depthWrite: false, uniforms: { t: { value: 0 }, wind: { value: 0 }, ...far },
  vertexShader: `uniform float t,wind;varying float k;void main(){vec3 box=vec3(260.,150.,260.),q=position*box+vec3(-t*(6.+wind*120.),t*(5.+position.x*6.),-t*wind*70.);q=mod(q-cameraPosition+box*.5,box)-box*.5;float l=length(q);k=position.y;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*q,1.);gl_PointSize=l<14.||l>125.?0.:l<50.?2.:1.;}`,
  fragmentShader: `varying float k;uniform vec4 mist;void main(){gl_FragColor=vec4(mix(mist.rgb*1.25,vec3(.95,.9,.82),step(.8,k)),1.);}` }))
dust.geometry.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: GRAINS * 3 }, (_, i) => hash(i, 7, 3)), 3)); dust.frustumCulled = false; dust.visible = false; scene.add(dust)

const col = new THREE.Color(), mix = new THREE.Color(), mood = { c: new THREE.Color(0xcf9478), thick: 5, wind: .3 }
export function dress(i) { // the sky and the ground of world i, before anybody gets there
  const c = WORLDS[i]; if (!c) return; far.seed.value = c.seed; far.slots.value.set(...c.ground); far.thick.value = Math.min(1, c.air * 2.2); [c.low, c.high, c.halo, c.rim].forEach((h, k) => far.tint.value[k].set(h)); far.state.value.set(+!!c.hollow, 0); const [tone, high, glow] = c.sea ?? [0, -1e6, 0]; far.seaTone.value.set(tone); far.sea.value.set(high, glow, 0, c.cap ?? 1)
}
export const hidePlanet = () => { land.visible = shell.visible = dust.visible = false; for (const m of Object.values(KINDS)) m.visible = false }
export function drawPlanet(now, dt = 1 / 60) {
  const c = camera.position, h = c.y - MOON; far.on.value = +!!world.i; deepen(aloft(c.y) && (!!world.i || far.trip.value > 0))
  if (!world.i || !aloft(c.y)) return hidePlanet()
  const card = world.card, inside = under(c.y); far.state.value.y = +inside; far.sea.value.z = now % 3600
  const w = lands(c.x, c.z); let rest = 1, thick = 0, wind = 0; col.setRGB(0, 0, 0)
  card.mist.forEach(([m, k, b], i) => { rest -= w[i]; col.add(mix.set(m).multiplyScalar(w[i])); thick += k * w[i]; wind += b * w[i] }); if (rest > 0) { const [m, k, b] = card.mist[0]; col.add(mix.set(m).multiplyScalar(rest)); thick += k * rest; wind += b * rest }
  const s = planet.snap ? 1 : 1 - Math.exp(-dt * .9); planet.snap = false; mood.c.lerp(col, s); mood.thick += (thick - mood.thick) * s; mood.wind += (wind - mood.wind) * s // the weather changes on the way
  far.mist.value.set(mood.c.r, mood.c.g, mood.c.b, mood.thick * (inside ? 1 : card.hollow ? .3 : 1 - .45 * smoothstep(h, 300, 2500)))
  if (card.gas && h < 60) { const k = Math.min(1, (60 - h) / 700); far.mist.value.set(mood.c.r * (1 - k * .62), mood.c.g * (1 - k * .74), mood.c.b * (1 - k * .8), mood.thick * (2 + k * 9)) } // under the cloud tops it gets browner and thicker
  const low = 1 - smoothstep(h, 1500, 9000); lights.sun.color.lerp(mix.set(0xffe6cc), low); lights.sun.intensity += (3.1 - lights.sun.intensity) * low; lights.air.color.lerp(mix.copy(mood.c).lerp(col.set(0xd8c8d0), .4), low); lights.air.groundColor.lerp(mix.set(0x8a5a48), low); lights.air.intensity += (2.1 - lights.air.intensity) * low
  land.visible = h < 2900 && (!card.hollow || gap(c.x, c.z) < 2900); shell.visible = !!card.hollow && h < 2900 && !inside; if (h >= 2900) return hidePlanet()
  from.value.set(Math.round(c.x / 128) * 128, Math.round(c.z / 128) * 128); shade.on = true; lay(c)
  dust.visible = h < 900; dust.material.uniforms.t.value = now % 3600; dust.material.uniforms.wind.value = mood.wind
}
