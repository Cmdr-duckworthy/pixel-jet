// The DeLoreans' own fire, out of the two black pipes at the back, or the Xtreme's two finned vents above them: blue at the root, a hard white heart with a bright knot for every step of overdrive, and licks that curl round it. Lift off and it spits
import * as THREE from 'three'
import { NOISE } from './render.js'
import * as sfx from './audio.js'

const SIDES = 10, ROWS = 28, tube = new THREE.BufferGeometry() // x and y: the way out from the middle, z: how far along, 0 to 1
{ const at = [], idx = []; for (let i = 0; i <= ROWS; i++) for (let j = 0; j < SIDES; j++) { const a = j / SIDES * Math.PI * 2; at.push(Math.cos(a), Math.sin(a), i / ROWS); if (i < ROWS) { const p = i * SIDES + j, q = i * SIDES + (j + 1) % SIDES; idx.push(p, q, p + SIDES, q, q + SIDES, p + SIDES) } }
  tube.setAttribute('position', new THREE.Float32BufferAttribute(at, 3)); tube.setIndex(idx) }
const SHAPE = 'uniform float t,ab,od;float knot(float u){return abs(fract(u*(1.5+od)-t*.4)-.5)*2.;}'
const fire = () => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, ab: { value: 0 }, od: { value: 0 }, len: { value: 1 }, wid: { value: .2 }, root: { value: .15 }, cold: { value: 0 } },
  vertexShader: `uniform float len,wid,root;varying vec3 n,e,p;${SHAPE}\nvoid main(){p=position;float u=p.z,k=knot(u),r=mix(root,wid,smoothstep(0.,.14,u))*pow(1.-u,.55)*(1.-ab*.42*(1.-k))*(1.+.14*sin(atan(p.y,p.x)*3.+u*17.-t*38.)*u);
    vec2 c=vec2(sin(u*8.-t*27.),cos(u*7.-t*23.))*u*u*wid*.5;vec4 m=modelViewMatrix*vec4(p.xy*r+c,u*len,1.);n=normalMatrix*vec3(p.xy,.15);e=-m.xyz;gl_Position=projectionMatrix*m;}`,
  fragmentShader: `uniform float cold;varying vec3 n,e,p;${NOISE}\n${SHAPE}
  void main(){float u=p.z,k=knot(u),a=atan(p.y,p.x),lick=vn(vec2(abs(a)*2.2+u*5.,u*7.-t*15.)),f=abs(dot(normalize(n),normalize(e)))-u*.55+(lick-.5)*.7+ab*(k*k*k-.35)*.75*(1.-u*.5);
    if(bayer(gl_FragCoord.xy)>(1.-u)*2.6+lick*.9-.35)discard;float blue=max(cold,step(u+lick*.08,.15)),hot=step(3.5,od);
    vec3 core=hex(0xfffdf5),sheath=mix(mix(hex(0xffe9a0),hex(0x9fdcff),max(blue,step(.5,od)*step(u,.55))),hex(0x9fdcff),hot),tail=mix(mix(hex(0xf08a50),hex(0x4f8cff),max(blue,hot*step(u,.7))),hex(0xf0e953),step(4.5,od)*step(.45,lick)*(1.-cold));
    gl_FragColor=vec4(f>.5?core:f>.12?sheath:tail,1.);}` })
export function exhaust(time) { // time: the Xtreme's, longer and with overdrive
  const mat = fire(), { t: clock, ab: burner, od, len, wid, cold, root } = mat.uniforms, m = (time ? [-.78, .78] : [-.7, .7]).map(x => { const o = new THREE.Mesh(tube, mat); o.position.set(x, time ? .98 : -.3, time ? 3.7 : 3.98); o.frustumCulled = false; return o })
  // the Xtreme's root fills the vent at full power, and its fins cut it into slices
  let slow = 0, spit = 0, kick = 0, was = 0, last = 0
  return { m, step(f, t, power, ab, space) {
    const dt = Math.max(0, Math.min(.1, t - last)), step = f.od | 0; last = t; clock.value = t % 100
    if (slow > .8 && power < .55 && !(f.cut > 0)) { spit = .5; slow = 0; sfx.pops(f.pos) } // lifted off: unburnt fuel
    slow += (power - slow) * Math.min(1, dt * 4); spit = Math.max(0, spit - dt); if (step > was) kick = 1; was = step; kick = Math.max(0, kick - dt * 2.2)
    const bang = spit > 0 && Math.sin(spit * 57) > 0 ? 1 : 0, shake = .9 + .1 * Math.sin(t * 61)
    if (time) root.value = .19 + power * .1; od.value += (step - od.value) * Math.min(1, dt * 9); burner.value = Math.max(ab, bang * .6); cold.value = +!!space
    len.value = Math.max((.5 + power * 1.7 + ab * 2 + od.value * 2 + kick * 4) * (time ? 1 : .72), bang * 2.6) * shake * (space ? 1.4 : 1); wid.value = (root.value + power * .07 + ab * .08 + od.value * .045 + kick * .22 + bang * .2) * (time ? 1 : .95)
    for (const o of m) o.scale.set(1, time ? 1.4 : 1, 1).multiplyScalar(f.cut > 0 ? .001 : 1)
  } }
}
