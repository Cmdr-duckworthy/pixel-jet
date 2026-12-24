// What the three planes in trio.js can do that no other can: leap, swim, and live off heat. The leap itself is in flight.js
// main.js calls stepKnack() before the plane moves, and drawKnack() once per picture
import * as THREE from 'three'
import { scene, camera, NOISE, far } from './render.js'
import { MOON, aloft, lunar } from './lunar.js'
import { world, dive, seaTop, wet } from './worlds.js'
import { planet } from './planet.js'
import { say, puff, spark, jolt, buzz } from './fx.js'
import * as sfx from './audio.js'

const { clamp } = THREE.MathUtils, R = () => Math.random() - .5
export const lava = () => (world.card?.sea?.[2] ?? 0) > 1.2 && !world.card.hollow
export const sunk = (y = camera.position.y) => dive.on && aloft(y) && y < MOON + seaTop() - .01
export function stepKnack(dt, f, held) { // held: the trigger, on the ground
  f.gauge = null; dive.on = !!f.spec.swim && !!world.card?.sea && !lava(); f.push = false
  if (f.spec.hop) { f.push = held && f.landed; if (f.charge > .02) f.gauge = ['LEAP', f.charge]; if (f.sprung) { f.sprung = false; sfx.whoosh(); sfx.clunk(); jolt(.5); buzz(60, 1); for (let i = 0; i < 12; i++) puff(f.pos.x + R() * 8, f.pos.y - 2.5, f.pos.z + R() * 8, 2.4, 1.2, 0xa1a0ac, .6) } }
  if (f.spec.swim) {
    const was = f.sunk; f.sunk = sunk(f.pos.y); if (was !== f.sunk && !f.landed) { sfx.whoosh(); jolt(.6); buzz(60); const y = MOON + seaTop(); for (let i = 0; i < 16; i++) { puff(f.pos.x + R() * 9, y + 1, f.pos.z + R() * 9, 2.6, 1.1, 0x9fe8e0, 2); spark(f.pos.x, y + 1, f.pos.z, R() * 40, 12 + Math.random() * 26, R() * 40, { size: .7, life: .9, g: 24, color: 0xbff4ec }) } }
    if (f.sunk) { f.limit = Math.min(f.limit, 85); if (Math.random() < .25) puff(f.pos.x + R() * 2, f.pos.y + .5, f.pos.z + R() * 2, .5, 1.2, 0xbff4ec, 3) }
  }
  if (f.spec.warm) {
    f.burst = Math.max(0, (f.burst ?? 0) - dt); f.store ??= 0; const h = f.pos.y - MOON - (world.card?.sea?.[1] ?? 0)
    if (aloft(f.pos.y) && lava() && h < 260 && wet(lunar(f.pos.x, f.pos.z))) { const k = 1 - clamp(h / 260, 0, 1); if (!f.landed) f.pos.y += 15 * k * dt; f.store = Math.min(1, f.store + dt * (.25 + k) / 9) } // hot air holds it up and warms it through
    if (f.burst > 0) { f.limit = Infinity; jolt(.12) } if (f.store > .01) f.gauge = ['HEAT', f.store]
  }
}
export const canBurst = f => !!f.spec.warm && !f.landed && f.store > .25 && !(f.burst > 0)
export function burst(f) { f.burst = 1.5 + f.store * 4; f.store = 0; f.kick = .9; say('HEAT OUT'); sfx.ignite(); sfx.whoosh(); jolt(1); buzz(120, 1) }

// Under the sea: its skin from below, what glows down there, and the beam
const tint = new THREE.Color(), skin = new THREE.Mesh(new THREE.PlaneGeometry(3000, 3000, 1, 1).rotateX(Math.PI / 2), new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: { value: 0 }, tone: far.seaTone, eye: { value: new THREE.Vector3() } }, vertexShader: 'varying vec3 w;void main(){vec4 q=modelMatrix*vec4(position,1.);w=vec3(position.x,0.,position.z);gl_Position=projectionMatrix*viewMatrix*q;}',
  fragmentShader: `uniform float t;uniform vec3 tone,eye;varying vec3 w;${NOISE}\nvoid main(){vec2 p=(w.xz+eye.xz);float n=vn(p/38.+vec2(t*.3,t*.2))*.6+vn(p/13.-vec2(t*.5,0.))*.4,d=length(w.xz);if(bayer(gl_FragCoord.xy)<smoothstep(250.,900.,d))discard;gl_FragColor=vec4(tone*(.5+.6*step(.52,n)+1.1*step(.68,n)),1.);}` })); skin.visible = false; skin.frustumCulled = false
const N = 46, BOX = 260, jelly = Array.from({ length: N }, () => ({ x: R() * BOX * 2, y: R() * BOX * 2, z: R() * BOX * 2, s: .5 + Math.random() ** 2 * 3, a: Math.random() * 6 })), bell = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 7, 4, 0, Math.PI * 2, 0, Math.PI * .55), new THREE.MeshBasicMaterial({ color: 0xffffff, side: THREE.DoubleSide, fog: false }), N); bell.visible = false; bell.frustumCulled = false; jelly.forEach((_, i) => bell.setColorAt(i, tint.set([0x7ff4dc, 0x5fc8e8, 0xf09ac8, 0xbff4a0][i % 4])))
const beam = new THREE.Mesh(new THREE.ConeGeometry(26, 120, 14, 1, true).rotateX(Math.PI / 2).translate(0, 0, -60), new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying float d;void main(){d=-position.z/120.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float k;varying float d;${NOISE}\nvoid main(){if(bayer(gl_FragCoord.xy)>.13*k*(1.-d))discard;gl_FragColor=vec4(hex(0xfff3c0),1.);}` })); beam.visible = false; beam.frustumCulled = false; beam.renderOrder = 1
scene.add(skin, bell, beam)
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), wrap = (v, c) => ((v - c) % (BOX * 2) + BOX * 3) % (BOX * 2) - BOX + c
export function drawKnack(f, t, shown) {
  const c = camera.position, on = !!f.spec.swim && shown && sunk(), top = MOON + seaTop(); far.dive.value = +on; skin.visible = bell.visible = on
  if (on) {
    planet.deep = Math.min(1, (top - c.y) / 200); skin.position.set(c.x, top, c.z); skin.material.uniforms.t.value = t % 3600; skin.material.uniforms.eye.value.copy(c)
    jelly.forEach((j, i) => { const beat = Math.sin(t * 1.6 + j.a), y = wrap(j.y + t * 1.5, c.y); P.set(wrap(j.x + Math.sin(t * .2 + j.a) * 9, c.x), y, wrap(j.z, c.z)); const k = y > top - 3 || P.distanceTo(c) < 9 ? .001 : j.s; bell.setMatrixAt(i, M.compose(P, Q, S.set(k * (1 + beat * .16), k * (1.1 - beat * .2), k * (1 + beat * .16)))) }); bell.instanceMatrix.needsUpdate = true
  } else planet.deep = 0
  const lit = !!f.spec.swim && shown && !f.landed && (on || world.card?.hollow && f.pos.y < MOON - 400 && aloft(f.pos.y)); beam.visible = lit; far.beam.value.set(0, 0, 0, +lit); if (!lit) return
  beam.material.uniforms.k.value = 1; beam.position.set(0, 0, -6.2).applyQuaternion(f.q).add(f.pos); beam.quaternion.copy(f.q); P.set(0, 0, -1).applyQuaternion(f.q); far.beam.value.set(P.x, P.y, P.z, 1); far.beamAt.value.copy(beam.position).sub(c)
}
