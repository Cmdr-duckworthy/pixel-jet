// The spacewalk: out of the hatch in a suit on a line, catch the loose cable at the top of the moon's railgun and plug it in. Slow and floaty, and nothing can go wrong:
// the line stops you drifting off and H reels you in. main.js calls stepWalk() instead of flying while walk.on, and showWalk() places the camera
import * as THREE from 'three'
import { scene, camera } from './render.js'
import { Build } from './jet.js'
import { box, paint } from './life.js'
import { suit } from './raise.js'
import { MOON } from './lunar.js'
import { rail, railLong } from './moonbase.js'
import { say, buzz, puff } from './fx.js'
import * as sfx from './audio.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z), { clamp } = THREE.MathUtils, TOP = rail(railLong, V()).setY(rail(railLong, V()).y + MOON), LINE = 78, GRAB = 6
const HATCH = V(-1.9, .6, -1.2), SOCKET = V(14, 7, 12).add(TOP), ROOT = V(13, -7, 24).add(TOP), PARK = V(66, 6, 6).add(TOP)
// step: 0 on the way to the cable, 1 pulling it to the socket, 2 plugged in. goal: where to go now
export const walk = { on: false, step: 0, t: 0, p: V(), v: V(), yaw: 0, pitch: 0, goal: V(), reel: false, last: 0 }
const me = suit.mesh(paint), end = V(), d = V(), a = V(), c = V(), Y = V(0, 1, 0), hatch = V(); me.visible = false; scene.add(me)
const plug = new Build(); box(plug, 0, -.9, 0, 1.1, 1.8, 1.1, 0xd9542f, 0x8f3322); box(plug, 0, -1.5, 0, .7, .7, .7, 0xffe9a0); const tip = plug.mesh(paint)
const post = new Build(); box(post, 0, -7, 0, 1.6, 9, 1.6, 0xc9ccd6); box(post, 0, 0, 0, 4, 4, 4, 0xf3f1ee, 0xc9ccd6); box(post, 2, 1, 0, .6, 2.2, 2.2, 0xffe9a0, 0xe8b050); const outlet = post.mesh(paint); outlet.position.copy(SOCKET)
const rope = (n, col, w) => { const m = new THREE.InstancedMesh(new THREE.BoxGeometry(w, 1, w), new THREE.MeshBasicMaterial({ color: col, fog: false }), n); m.frustumCulled = false; scene.add(m); return m }
const line = rope(14, 0xe8b050, .22), cable = rope(12, 0xff6a4a, .6), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), S = V(), was = V()
const all = [me, tip, outlet, line, cable]; for (const o of all) { o.visible = false; if (!o.parent) scene.add(o) }
function hang(m, from, to, slack, now) { // a line that has slack to lose: it bends and drifts
  was.copy(from); for (let i = 1; i <= m.count; i++) { const k = i / m.count, w = Math.sin(k * Math.PI) * slack; c.lerpVectors(from, to, k); c.y -= w * .5 * (1 + .3 * Math.sin(now * .9)); c.x += Math.sin(k * 6.28 + now * .7) * w * .22; S.subVectors(c, was); const l = S.length(); Q.setFromUnitVectors(Y, S.normalize()); M.compose(was.lerp(c, .5), Q, S.set(1, l * 1.05, 1)); m.setMatrixAt(i - 1, M); was.copy(c) } m.instanceMatrix.needsUpdate = true
}
export function startWalk(f) { // the plane waits beside the last coil with its hatch towards it
  f.reset(PARK, 0); f.landed = false; f.vel.set(0, 0, 0); f.speed = 0; f.throttle = 0; f.space = true
  hatch.copy(HATCH).applyQuaternion(f.q).add(f.pos); walk.p.copy(hatch).x -= 13; walk.v.set(-5, .5, 0); Object.assign(walk, { on: true, step: 0, t: 0, yaw: Math.PI / 2, pitch: 0, reel: false, last: 0 })
  for (const o of all) o.visible = true; sfx.clunk(); sfx.whoosh(); say('OUT YOU GO')
}
export function stopWalk() { walk.on = false; for (const o of all) o.visible = false }
export const reel = () => { walk.reel = true; sfx.ratchet(); buzz(20) }
// x, y: where the stick points, y up. push: 1 for more gas, -1 to stop. Answers true once the cable is in
export function stepWalk(dt, { x, y, push }) {
  const w = walk; w.t += dt
  if (w.reel) { d.subVectors(hatch, w.p); const l = d.length(); w.p.addScaledVector(d, Math.min(1, dt * 24 / l)); w.v.set(0, 0, 0); if (l < 13) { w.reel = false; w.yaw = Math.PI / 2; w.pitch = 0; w.v.set(-3, 0, 0) } }
  else {
    w.yaw -= clamp(x, -1, 1) * 1.15 * dt; w.pitch = clamp(w.pitch + clamp(y, -1, 1) * .95 * dt, -1.2, 1.2)
    d.set(-Math.sin(w.yaw) * Math.cos(w.pitch), Math.sin(w.pitch), -Math.cos(w.yaw) * Math.cos(w.pitch)); const go = push < 0 ? 0 : push > 0 ? 13 : 7
    a.copy(d).multiplyScalar(go).sub(w.v); w.v.addScaledVector(a, 1 - Math.exp(-1.1 * dt)); const l = w.p.distanceTo(w.goal); if (l < 17 && w.step < 2) w.v.addScaledVector(a.subVectors(w.goal, w.p).divideScalar(Math.max(l, 1)), 9 * dt) // the last bit it helps along, nobody should have to be exact with gloves on
    w.p.addScaledVector(w.v, dt); if ((x || y || push > 0) && w.t > w.last) { w.last = w.t + .16; a.copy(d).multiplyScalar(-1.6).add(w.p); puff(a.x, a.y, a.z, .7, .3, 0xf3f1ee, 0) }
    const edge = TOP.x + 11.5; if (w.p.x < edge) { w.p.x = edge; w.v.x = Math.max(0, w.v.x) } // the coil is solid, and so is the ramp
    a.subVectors(w.p, hatch); const far = a.length(); if (far > LINE) { w.p.copy(hatch).addScaledVector(a.divideScalar(far), LINE); const out = w.v.dot(a); if (out > 0) { w.v.addScaledVector(a, -1.3 * out); if (out > 2) { sfx.clunk(); buzz(20) } } }
  }
  if (w.step === 0) { end.set(26 + Math.sin(w.t * .5) * 2.5, 15 + Math.sin(w.t * .8) * 1.6, -4 + Math.cos(w.t * .43) * 2.5).add(TOP); if (w.p.distanceTo(end) < GRAB) { w.step = 1; sfx.ratchet(); sfx.clunk(); buzz(40); say('GOT IT. NOW THE SOCKET') } }
  else if (w.step === 1) { a.set(-Math.sin(w.yaw) * 1.8, -.2, -Math.cos(w.yaw) * 1.8).add(w.p); end.lerp(a, 1 - Math.exp(-12 * dt)); if (w.p.distanceTo(SOCKET) < GRAB) { w.step = 2; w.t = 0; end.copy(SOCKET).x += 2.6; sfx.clunk(); sfx.ignite(); buzz(80, 1); say('POWER ON') } }
  w.goal.copy(w.step ? SOCKET : end); return w.step === 2 && w.t > 1.4
}
export function showWalk(orbit, now) {
  const w = walk, yaw = w.yaw - orbit.x, pitch = clamp(w.pitch * .7 - .16 - orbit.y, -1.3, 1.3), far = (camera.aspect < 1 ? 15 : 11.5) + (orbit.zoom || 0) * 3; me.position.copy(w.p); me.rotation.set(w.pitch * .6 - .12, w.yaw, Math.sin(now * .6) * .07, 'YXZ'); tip.position.copy(end); tip.rotation.set(.3, w.yaw, Math.sin(now * .9) * .3)
  hang(line, hatch, a.set(Math.sin(w.yaw) * .9, .1, Math.cos(w.yaw) * .9).add(w.p), Math.max(0, LINE - hatch.distanceTo(w.p)) * .2, now); hang(cable, ROOT, end, w.step === 2 ? 3 : 6, now + 2)
  camera.clearViewOffset(); camera.position.set(Math.sin(yaw) * Math.cos(pitch), -Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch)).multiplyScalar(far).add(w.p); camera.position.y += 1.6; camera.up.copy(Y); camera.lookAt(a.copy(w.p).setY(w.p.y + 1.4)); camera.fov = 60; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
}
