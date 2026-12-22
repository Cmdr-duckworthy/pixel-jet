// The sound barrier: a cone of vapour and a crack as it is crossed, and windows that give way to a low pass.
// Only the speed and place of each jet matter, so in a room every game works it out for its friends too.
import * as THREE from 'three'
import { scene, NOISE } from './render.js'
import { chunks, shatter, BH } from './world.js'
import { chunksPool } from './fx.js'
import * as sfx from './audio.js'

export const SOUND = 216 // 660 knots
const cones = Array.from({ length: 4 }, () => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(.35, 1, .75, 28, 6, true).rotateX(-Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 1 } },
    vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `uniform float t;varying vec3 p;${NOISE}\nvoid main(){float a=atan(p.y,p.x),n=vn(vec2(a*2.5+9.,p.z*3.+t*5.)),z=p.z/.75+.5;if(bayer(gl_FragCoord.xy)>(1.-t)*(1.25*z+.1)*(.45+n)*smoothstep(1.,.85,z))discard;gl_FragColor=vec4(mix(hex(0xc9c6e0),vec3(1.),step(.5,n)),1.);}` }))
  o.visible = false; o.renderOrder = 2; scene.add(o); return { o, t: 1, on: null }
})
const jets = new Map(), p = new THREE.Vector3(); let turn = 0
// Returns true in the step this jet breaks the barrier
export function passSound(id, f, dt) {
  const v = f.vel.length(); let j = jets.get(id)
  if (!j) jets.set(id, j = { fast: v > SOUND, next: 0 })
  const cross = !j.fast && v > SOUND; j.fast = v > (j.fast ? SOUND - 14 : SOUND)
  if (cross) { const c = cones[turn = (turn + 1) % cones.length]; c.t = 0; c.on = f; sfx.sonic(f.pos) }
  if (j.fast && (j.next -= dt) <= 0) { j.next = .05; rattle(f) }
  return cross
}
export function stepCones(dt) {
  for (const c of cones) { c.o.visible = (c.t += dt / .9) < 1; if (!c.o.visible) continue; c.o.material.uniforms.t.value = c.t; c.o.quaternion.copy(c.on.q); c.o.position.set(0, 0, 1.5).applyQuaternion(c.on.q).add(c.on.pos); c.o.scale.setScalar(9 + 9 * Math.sqrt(c.t)) }
}
function rattle({ pos, vel }) { // glass from the wall that faces the jet
  for (const c of chunks.values()) if (Math.abs(c.cx * 480 + 240 - pos.x) < 330 && Math.abs(c.cz * 480 + 240 - pos.z) < 330) for (const b of c.buildings) {
    if (b.broken || b.alive < 1) continue
    p.set(THREE.MathUtils.clamp(pos.x, b.x, b.x1), THREE.MathUtils.clamp(pos.y, b.y, b.y + b.ny * BH), THREE.MathUtils.clamp(pos.z, b.z, b.z1)); if (p.distanceToSquared(pos) > 4900) continue
    shatter(c, b); sfx.glass(p)
    for (let i = 0; i < 12; i++) { const x = Math.random(), side = p.x === b.x || p.x === b.x1; chunksPool.add(side ? p.x : b.x + x * (b.x1 - b.x), b.y + Math.random() * b.ny * BH, side ? b.z + x * (b.z1 - b.z) : p.z, (pos.x - p.x) * .15 + vel.x * .06 + Math.random() * 8 - 4, 4 + Math.random() * 8, (pos.z - p.z) * .15 + vel.z * .06 + Math.random() * 8 - 4, { size: .5 + Math.random() * .8, life: 3.5, color: i % 3 ? 0xbfe4ee : 0xfffdf5, g: 34, spin: 9 }) }
  }
}
export const forget = () => jets.clear()
