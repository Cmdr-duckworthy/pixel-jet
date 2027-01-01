// The DeLoreans' own fire, out of the two black pipes at the back, or the Xtreme's two finned vents above them: blue at the root, a hard white heart with a bright knot for every step of overdrive, and licks that curl round it. Lift off and it spits
import * as THREE from 'three'
import { NOISE } from './render.js'
import * as sfx from './audio.js'

const SIDES = 16, ROWS = 28
const tube = slots => { // x and y: the way out from the middle, z: how far along, 0 to 1, slot: which gap between the fins it starts in, from the middle one
  const g = new THREE.BufferGeometry(), at = [], slot = [], idx = []
  for (const n of slots) for (let i = 0, from = at.length / 3; i <= ROWS; i++) for (let j = 0; j < SIDES; j++) { const a = j / SIDES * Math.PI * 2; at.push(Math.cos(a), Math.sin(a), i / ROWS); slot.push(n); if (i < ROWS) { const p = from + i * SIDES + j, q = from + i * SIDES + (j + 1) % SIDES; idx.push(p, q, p + SIDES, q, q + SIDES, p + SIDES) } }
  g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); g.setAttribute('slot', new THREE.Float32BufferAttribute(slot, 1)); g.setIndex(idx); return g
}
const SHAPE = 'uniform float t,ab,od;float knot(float u){return abs(fract(u*(1.5+od)-t*.4)-.5)*2.;}'
const fire = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, ab: { value: 0 }, od: { value: 0 }, len: { value: 1 }, wid: { value: .2 }, root: { value: .15 }, thin: { value: 1 }, meet: { value: 1 }, cold: { value: 0 } },
  vertexShader: `uniform float len,wid,root,thin,meet;attribute float slot;varying vec3 n,e,p;${SHAPE}\nvoid main(){p=position;float u=p.z,k=knot(u),join=smoothstep(.08,.65,u)*meet,r=mix(root,wid,thin<1.?join:smoothstep(0.,.14,u))*pow(1.-u,.55)*(1.-ab*.42*(1.-k)*smoothstep(0.,.2,u))*(1.+.14*sin(atan(p.y,p.x)*3.+u*17.-t*38.)*u);
    vec2 q=mix(p.xy/max(abs(p.x),abs(p.y)),p.xy,thin<1.?join:1.)*r;q.y=q.y*mix(thin,1.05,thin<1.?join:0.)+slot*.25*(1.-join);vec2 c=vec2(sin(u*8.-t*27.),cos(u*7.-t*23.))*u*u*wid*.5;vec4 m=modelViewMatrix*vec4(q+c,u*len,1.);n=normalMatrix*vec3(p.xy,.15);e=-m.xyz;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform float cold;varying vec3 n,e,p;${NOISE}\n${SHAPE}
  void main(){float u=p.z,k=knot(u),a=atan(p.y,p.x),lick=vn(vec2(abs(a)*2.2+u*5.,u*7.-t*15.)),f=abs(dot(normalize(n),normalize(e)))-u*.55+(lick-.5)*.7+ab*(k*k*k-.35)*.75*(1.-u*.5);
    if(bayer(gl_FragCoord.xy)>(1.-u)*2.6+lick*.9-.35)discard;float blue=max(cold,step(u+lick*.08,.15)),hot=step(3.5,od);
    vec3 core=hex(0xfffdf5),sheath=mix(mix(hex(0xffe9a0),hex(0x9fdcff),max(blue,step(.5,od)*step(u,.55))),hex(0x9fdcff),hot),tail=mix(mix(hex(0xf08a50),hex(0x4f8cff),max(blue,hot*step(u,.7))),hex(0xf0e953),step(4.5,od)*step(.45,lick)*(1.-cold));
    gl_FragColor=vec4(f>.5?core:f>.12?sheath:tail,1.);}` })
export function exhaust(time) { // time: the Xtreme's, longer and with overdrive
  const mat = fire(), shape = tube(time ? [-1, 0, 1] : [0]), { t: clock, ab: burner, od, len, wid, cold, root } = mat.uniforms, m = (time ? [-.78, .78] : [-.7, .7]).map(x => { const o = new THREE.Mesh(shape, mat); o.position.set(x, time ? .985 : -.3, time ? 3.8 : 3.98); o.frustumCulled = false; return o })
  // the Xtreme's: a flat sheet out of every gap between the fins, which join further back
  if (time) { root.value = .27; mat.uniforms.thin.value = .24 }
  let slow = 0, spit = 0, kick = 0, was = 0, last = 0
  return { m, step(f, t, power, ab, space) {
    const dt = Math.max(0, Math.min(.1, t - last)), step = f.od | 0; last = t; clock.value = t % 100
    if (slow > .8 && power < .55 && !(f.cut > 0)) { spit = .5; slow = 0; sfx.pops(f.pos) } // lifted off: unburnt fuel
    slow += (power - slow) * Math.min(1, dt * 4); spit = Math.max(0, spit - dt); if (step > was) kick = 1; was = step; kick = Math.max(0, kick - dt * 2.2)
    const bang = spit > 0 && Math.sin(spit * 57) > 0 ? 1 : 0, shake = .9 + .1 * Math.sin(t * 61)
    od.value += (step - od.value) * Math.min(1, dt * 9); mat.uniforms.meet.value = Math.min(1, Math.max(0, power - .45) * 2.2); burner.value = Math.max(ab, bang * .6); cold.value = +!!space
    len.value = Math.max((.5 + power * 1.7 + ab * 2 + od.value * 2 + kick * 4) * (time ? 1 : .72), bang * 2.6) * shake * (space ? 1.4 : 1); wid.value = (root.value + power * .07 + ab * .08 + od.value * .045 + kick * .22 + bang * .2) * (time ? 1 : .95)
    for (const o of m) o.scale.setScalar(f.cut > 0 || f.sit || f.landed && f.speed < 1 && power < .1 ? .001 : 1) // switched off, or standing with its doors open
  } }
}
