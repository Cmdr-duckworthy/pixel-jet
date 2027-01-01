import * as THREE from 'three'
import { scene, NOISE } from './render.js'
import { surface, smashWindows, BH } from './world.js'
import { shards } from './fx.js'
import { setOff } from './alarms.js'
import * as sfx from './audio.js'
// Breaking the sound barrier: a cone of vapour and a double crack, and glass that does not survive a low pass.
// Every game works it out for itself from how fast each jet goes, so rooms need no messages.
export const MACH = 222
const LASTS = 1.1, REACH = 105, jets = new Map(), p = new THREE.Vector3()
const shape = new THREE.CylinderGeometry(1.1, 7.6, 6.5, 28, 6, true).rotateX(-Math.PI / 2).translate(0, 0, 1.2) // narrow end forwards
function cone() {
  const o = new THREE.Mesh(shape, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 0 } },
    vertexShader: 'varying float a;varying vec3 p;void main(){p=position;a=(position.z+2.05)/6.5;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t;varying float a;varying vec3 p;${NOISE}\nvoid main(){float n=vn(vec2(atan(p.y,p.x)*2.5+9.,p.z*.5+t*5.));if(bayer(gl_FragCoord.xy)>(1.-t)*(.18+n*.85)*smoothstep(-.1,.75,a)*(1.-smoothstep(.93,1.,a)*.4))discard;gl_FragColor=vec4(hex(n>.5?0xfffdf5:0xdbd2d0),1.);}` }))
  o.visible = false; o.renderOrder = 2; scene.add(o); return o
}
export function stepSonic(dt, me, others, inside, felt) { // me: this player's vehicle, null while it is gone. felt(): the pilot's own bang
  const list = me ? [me, ...others] : others
  for (const [f, s] of jets) if (!list.includes(f)) { s.o.removeFromParent(); s.o.material.dispose(); jets.delete(f) }
  for (const f of list) {
    const v = f.tank || f.landed || !f.vel ? 0 : f.vel.length(); let s = jets.get(f)
    if (!s) jets.set(f, s = { o: cone(), t: 9, fast: v > MACH, wait: 0 }) // seen first when already fast: no bang
    if (!s.fast && v > MACH) { s.fast = true; s.t = 0; f === me ? (sfx.sonic(), felt()) : sfx.sonic(f.pos) } else if (v < MACH - 22) s.fast = false
    s.t += dt; const k = s.t / LASTS, u = s.o.material.uniforms.t
    s.o.visible = k < 1 && !(f === me && inside)
    if (s.o.visible) { u.value = k; s.o.position.copy(f.pos); s.o.quaternion.copy(f.q); s.o.scale.setScalar(.75 + .5 * Math.sqrt(k)) }
    if (v > MACH && (s.wait -= dt) <= 0) { s.wait = .05; const up = f.pos.y - surface(f.pos.x, f.pos.z); if (up < 700 && (s.n = (s.n ?? 0) + 1) % 4 === 0) setOff(f.pos, 190); if (up < 220) smashWindows(f.pos, REACH, b => { shards(b, f.vel); sfx.glass(p.set(b.x, b.y + b.ny * BH / 2, b.z)) }) }
  }
}
