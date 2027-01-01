// The space planes' shield: takes hits before the hull does and grows back when left alone. Nothing shows until it is struck, then the plane's own skin lights up blue round the spot
import * as THREE from 'three'
import { NOISE, SUN, clock, camera } from './render.js'
import * as sfx from './audio.js'

// The last car's: panels standing at a slant that open where it is struck, from the middle out. g: how far open, 0 to 1. A negative red: nothing there
export const PANELS = `vec3 panel(vec3 p,float g){vec2 s=vec2(p.x+p.y,p.z);s.x+=s.y*.55;vec2 c=floor(s),k=abs(fract(s)-.5)*2.;float m=max(k.x,k.y),o=clamp(g*1.5-hs(c)*.45,0.,.94);
  return m>o||o<.08?vec3(-1.):m>o*.76?hex(0xf6c985):m>o*.42?hex(0xf0e953):hex(0xf7f5ba);}`
const FULL = 60, REST = 3, GROW = 12, GLOW = .8, SPOTS = 6 // hull points it holds, seconds before it grows, points a second, how long a hit glows
export const shield = { left: FULL, rest: 0 }, full = f => f?.spec?.guard ?? FULL
const spots = Array.from({ length: SPOTS }, () => new THREE.Vector4(0, 0, 0, 9)), a = new THREE.Vector3(), q = new THREE.Quaternion() // where, on the plane, and how long ago
const skin = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, uniforms: { spots: { value: spots }, last: { value: 0 } },
  vertexShader: 'uniform float last;attribute vec4 skin;varying vec3 p;void main(){p=skin.xyz;vec4 v=modelViewMatrix*vec4(position,1.);vec3 n=normalize(normalMatrix*normal);v.xyz+=n*(dot(n,v.xyz)>0.?-1.:1.)*(last>.5?.34:.22);gl_Position=projectionMatrix*v;}', // lifted off the skin towards whoever is looking
  fragmentShader: `uniform vec4 spots[${SPOTS}];varying vec3 p;uniform float last;${NOISE}\n${PANELS}
  void main(){float g=0.,e=0.;for(int i=0;i<${SPOTS};i++){float u=spots[i].w/${GLOW};if(u>=1.)continue;float d=distance(p,spots[i].xyz),r=2.4+u*5.;g=max(g,(1.-u*u)*smoothstep(r,r*.45,d));e=max(e,(1.-u)*step(abs(d-r),.35));}
    if(last>.5){vec3 q=panel(p*1.25,g*1.2);if(q.r<0.)discard;gl_FragColor=vec4(q,.5);return;}
    vec2 c=vec2(p.x+p.y,p.z)*1.1;c.x+=step(1.,mod(floor(c.y),2.))*.5;vec2 k=abs(fract(c)-.5);float line=step(.38,max(k.x,k.y));
    if(bayer(gl_FragCoord.xy)>max(g*(.8+line),e*1.1))discard;gl_FragColor=vec4(g>.85&&line<.5?hex(0xd8f0ff):line>.5||e>.3?hex(0x6ab0ff):hex(0x2f6ff0),.5);}` })
// The last car's between hits: nothing but the sun on it, yellow where it bounces off towards the camera and along the edges that face it. Leaves the alpha alone, so no ink round it
const glint = new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, transparent: true, forceSinglePass: true, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor, uniforms: { sun: { value: new THREE.Vector3() }, lit: { value: 1 } },
  vertexShader: 'attribute vec4 skin;varying vec3 e,n,r;void main(){vec4 v=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);if(dot(n,v.xyz)>0.)n=-n;r=normalize(normalMatrix*(skin.xyz*vec3(.5,1.,.2)));v.xyz+=n*.34;e=-v.xyz;gl_Position=projectionMatrix*v;}',
  fragmentShader: `uniform vec3 sun;uniform float lit;varying vec3 e,n,r;
  void main(){vec3 E=normalize(e),N=normalize(n+r*.6);float edge=pow(1.-abs(dot(normalize(n),E)),3.)*max(dot(N,sun),0.);
    gl_FragColor=vec4(.88,.8,.09,lit*(pow(max(dot(N,normalize(E+sun)),0.),50.)*.55+edge*.3+.012));}` })
export function setupShield(ride) { // over every part of the plane that has skin, so it moves with the flaps
  const parts = ride.f.shell = []; ride.model.o.traverse(o => { if (o.geometry?.attributes.skin) parts.push(o) })
  for (const [i, o] of parts.entries()) { const m = new THREE.Mesh(o.geometry, skin); m.userData.gear = true; m.visible = false; m.renderOrder = 3; o.add(m); parts[i] = m }
}
export function absorb(n, f, from) { // what gets through to the hull
  if (!f?.shell) return n
  const last = full(f) > 1000; skin.uniforms.last.value = +last; shield.rest = last ? 1 : REST; if (shield.left <= 0) return n
  light(f, from)
  const through = Math.max(0, n - shield.left); shield.left = Math.max(0, shield.left - n)
  if (shield.left) sfx.beep(520 + shield.left / full(f) * 540, .07, .07); else sfx.drain()
  return through
}
export function press(f, from) { if (f.shell && !(spots.some(s => s.w < .12))) { skin.uniforms.last.value = +(full(f) > 1000); light(f, from) } } // leaning on something: it shows, and costs nothing
function light(f, from) { // the skin round the spot nearest to where it came from
  a.subVectors(from, f.pos).applyQuaternion(q.copy(f.q).invert()); let best = 1e9, x, y, z
  for (const { geometry: { attributes: { skin: s } } } of f.shell) for (let i = 0; i < s.count; i++) { const d = (s.getX(i) - a.x) ** 2 + (s.getY(i) - a.y) ** 2 + (s.getZ(i) - a.z) ** 2; if (d < best) { best = d; x = s.getX(i); y = s.getY(i); z = s.getZ(i) } }
  spots.reduce((o, s) => s.w > o.w ? s : o).set(x, y, z, 0)
}
export function stepShield(dt, f) {
  if (!f.shell) return
  if ((shield.rest -= dt) <= 0) shield.left = Math.min(full(f), shield.left + (full(f) > 1000 ? full(f) : GROW * full(f) / FULL) * dt)
  let lit = false; for (const s of spots) { s.w += dt; lit ||= s.w < GLOW }
  const shine = !lit && full(f) > 1000 && shield.left > 0
  if (shine) { glint.uniforms.sun.value.copy(SUN).transformDirection(camera.matrixWorldInverse); glint.uniforms.lit.value = 1 - clock.dark * .7 }
  for (const m of f.shell) { m.visible = lit || shine; m.material = lit ? skin : glint }
}
export function freshShield(f) { shield.left = full(f); shield.rest = 0; for (const s of spots) s.w = 9 }
