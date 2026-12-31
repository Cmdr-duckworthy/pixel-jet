// What the space plane fires that nothing else does: a beam that cuts through whatever it touches, and big bombs let go from space.
// fx.js asks for them through its hooks, main.js calls stepArms() once per step
import * as THREE from 'three'
import { scene, camera, NOISE, skyTime } from './render.js'
import { HIGH } from './flight.js'
import { aloft } from './lunar.js'
import { ground, surface, blockAt } from './world.js'
import { carNear, lifeAt } from './life.js'
import { hooks, foes, wreck, breakBlock, explode, spark, puff, jolt, buzz, say } from './fx.js'
import * as sfx from './audio.js'

const REACH = 1500, AWAY = new THREE.Vector3(0, 0, -1), dir = new THREE.Vector3(), p = new THREE.Vector3(), v = new THREE.Vector3()
let glow = 0
const beams = [], falls = [] // falls: bombs on their way down from space
const tube = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true).rotateX(Math.PI / 2).translate(0, 0, -.5)
const make = () => { const o = new THREE.Mesh(tube, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: skyTime, k: { value: 0 } },
  vertexShader: 'varying vec3 n,e;varying float z;void main(){z=position.z;vec4 m=modelViewMatrix*vec4(position,1.);n=normalMatrix*normal;e=-m.xyz;gl_Position=projectionMatrix*m;}',
  fragmentShader: `uniform float k;varying vec3 n,e;varying float z;${NOISE}\nvoid main(){float f=abs(dot(normalize(n),normalize(e)));if(bayer(gl_FragCoord.xy)>k*(.35+f))discard;gl_FragColor=vec4(f>.62?hex(0xfffdf5):f>.3?hex(0xcbe8ff):hex(0x4f8cff),1.);}` })); o.frustumCulled = false; o.visible = false; o.renderOrder = 2; scene.add(o); return o }
export const holes = []
const lances = [], fire = (f, A, ghost) => { let b = beams.find(b => b.t <= 0); if (!b) beams.push(b = { o: make() }); Object.assign(b, { f, A, ghost, t: A.beam, tick: 0, len: REACH, to: null, x: 0 }); return b }
hooks.beam = (f, A, ghost) => { if (A.bore) hooks.bore(f, A, ghost); if (A.lance) return lances.push({ f, A, ghost, n: A.lance, t: 0, had: new Set() }); fire(f, A, ghost); sfx.beam(ghost ? f.pos : null); if (!ghost) { buzz(120, .8); jolt(.5) } }
hooks.orbital = (f, A) => { // out of sight in a moment, down there seconds later
  say('BOMB AWAY'); falls.push({ x: f.pos.x + f.vel.x * .3, z: f.pos.z + f.vel.z * .3, t: 3 + Math.min(5, f.pos.y / 20000), A })
}
hooks.hole = (f, A, aim, ghost) => {
  let h = holes.find(h => !h.on); if (!h) holes.push(h = { o: hole(), p: new THREE.Vector3(), v: new THREE.Vector3() })
  v.set(0, 0, -1).applyQuaternion(f.q); const far = Math.max(240, Math.min(520, aim.distanceTo(f.pos) - 40)); h.p.copy(f.pos).addScaledVector(v, 10); h.v.copy(v).multiplyScalar(far).addScaledVector(f.vel, .9).divideScalar(.9)
  Object.assign(h, { on: true, t: 0, A, ghost }); sfx.whoosh(); if (!ghost) { buzz(60, 1); jolt(.6) }
}
// A dark ball with a ring of light turning round it
const disk = new THREE.PlaneGeometry(2, 2), hole = () => { const o = new THREE.Mesh(disk, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { t: skyTime, k: { value: 0 }, n: { value: 0 } }, vertexShader: 'varying vec2 a;void main(){a=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float t,k,n;varying vec2 a;${NOISE}\nvoid main(){float r=length(a),w=atan(a.y,a.x),flat_=length(vec2(a.x,a.y*3.4+a.x*.6)),s=vn(vec2(w*2.+r*9.+n*9.,r*7.+n*5.));vec3 c=hex(0x0b0a16);bool front=a.y*3.4+a.x*.6<0.;
    if(r<.3&&!(front&&flat_>.42&&flat_<.95&&s>.3)){if(r>.265)c=hex(0xcbe8ff);}else if(flat_>.36&&flat_<1.){if(bayer(gl_FragCoord.xy)>(1.1-flat_)*2.2*s+.12)discard;c=flat_<.55?hex(0xfffdf5):flat_<.74?hex(0xffc860):hex(0xe07060);}else if(r<.36)c=hex(0x4f8cff);else{if(bayer(gl_FragCoord.xy)>(.62-r)*1.5*fract(r*6.+n*3.))discard;c=hex(0x4f8cff);}gl_FragColor=vec4(c,1.);}` })); o.visible = false; o.renderOrder = 2; scene.add(o); return o }
function stepHoles(dt) {
  for (const h of holes) {
    if (!h.on) continue
    const { A } = h, was = h.t; h.t += dt; const u = h.t - .9 // on its way first, then it opens
    if (u < 0) h.p.addScaledVector(h.v, dt); if (h.p.y < surface(h.p.x, h.p.z, h.p.y) + 24) h.p.y = surface(h.p.x, h.p.z, h.p.y) + 24
    if (was < .9 && u >= 0) { sfx.beam(h.p); jolt(.5) }
    const size = u < 0 ? 6 : 78 * Math.min(1, u * 4) * (u > A.hole - .25 ? Math.max(.05, (A.hole - u) * 4) : 1); h.o.visible = true; h.o.position.copy(h.p); h.o.quaternion.copy(camera.quaternion); h.o.scale.setScalar(size); h.o.material.uniforms.n.value = h.t
    if (u < 0) { spark(h.p.x, h.p.y, h.p.z, 0, 0, 0, { size: 2.2, life: .3, color: 0x4f8cff }); continue }
    for (let i = 0; i < 2; i++) { v.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).normalize().multiplyScalar(70 + Math.random() * 60); spark(h.p.x + v.x, h.p.y + v.y, h.p.z + v.z, v.x * -2.4, v.y * -2.4, v.z * -2.4, { size: 1.1, life: .4, color: i ? 0xffc860 : 0xcbe8ff, spin: 0 }) }
    if (h.ghost) { if (u >= A.hole) { h.on = h.o.visible = false } continue }
    for (const e of foes) if (!e.friend && !e.ground && !e.net && e.hp > 0) { v.subVectors(h.p, e.p); const d = v.length(); if (d < (A.pull ?? 520) && d > 12) { v.divideScalar(d); const s = (A.pull ?? 520) / 520, k = s * (e.boss ? .3 : 1) * (1 - d / 620 / s); e.p.addScaledVector(v, Math.min(d - 10, 260 * k * dt)); e.v.addScaledVector(v, 200 * k * dt) } }
    if (u >= A.hole) { h.on = h.o.visible = false; for (const e of foes) if (!e.friend && e.hp > 0 && e.p.distanceTo(h.p) < A.r * (e.size ?? 1)) wreck(e, A.hit); explode(h.p.clone(), A.r); jolt(1); buzz(120, 1) }
  }
}
// One shot after another from either wing, each at an enemy that has not had one yet
function stepLances(dt, alive) {
  for (let i = lances.length; i--;) {
    const l = lances[i], { f, A } = l; if (!l.ghost && !alive || f.landed) { lances.splice(i, 1); continue }
    if ((l.t -= dt) > 0) continue
    l.t = .085; const b = fire(f, A, l.ghost); b.x = l.n % 2 ? 4.2 : -4.2; sfx.cannon(l.ghost ? f.pos : undefined); sfx.beep(1500 - l.n * 110, .05, .07); if (!l.ghost) { jolt(.45); buzz(20, 1) }
    dir.set(0, 0, -1).applyQuaternion(f.q); let best = null, least = 9; if (!l.ghost) for (const e of foes) if (!e.friend && e.hp > 0) { const d = v.subVectors(e.p, f.pos).length(), a = v.angleTo(dir) + (l.had.has(e) ? 1 : 0); if (d < REACH && v.angleTo(dir) < (A.wide ?? .3) && a < least) { least = a; best = e } }
    b.to = best; if (best) l.had.add(best)
    if (!--l.n) lances.splice(i, 1)
  }
}
export const watching = () => falls.length > 0 || glow > .15
export const beaming = () => beams.some(b => b.t > 0)
export const clearArms = () => { lances.length = 0; for (const h of holes) h.on = h.o.visible = false; falls.length = glow = 0; for (const b of beams) { b.t = 0; b.o.visible = false } }

function cut(b) { // once every few steps: everything along the beam, until it has gone through enough
  const { f, A } = b, own = !b.ghost; let left = 9, d = 12; b.len = REACH
  if (own) for (const e of foes) { if (e.friend || !(e.hp > 0)) continue; v.subVectors(e.p, p); const along = v.dot(dir); if (along > 0 && along < REACH && v.addScaledVector(dir, -along).length() < 9 * (e.size ?? 1) + along * .012) { wreck(e, A.hit); spark(e.p.x, e.p.y, e.p.z, 0, 0, 0, { size: 4, life: .2, color: 0xcbe8ff }) } }
  const moon = aloft(p.y); if (p.y > HIGH && !moon) return
  for (; d < REACH; d += 5) {
    v.copy(dir).multiplyScalar(d).add(p); if (v.y > 420 && !moon) continue
    const h = blockAt(v.x, v.y, v.z)
    if (h) { if (own) breakBlock(h); spark(v.x, v.y, v.z, Math.random() * 30 - 15, Math.random() * 20, Math.random() * 30 - 15, { size: 1.2, life: .5, color: 0xffe9a0, g: 30 }); if (!--left) break; continue }
    if (moon && hooks.home?.(v)) { if (own) hooks.raze(v, 6); if (!(left -= 1)) break; continue }
    if (lifeAt(v.x, v.y, v.z)) { const c = carNear(v, 7); if (own) explode(c ? new THREE.Vector3(c.x, c.y + 1, c.z) : v.clone(), c ? 9 : 16, false); left -= 3; if (left <= 0) break }
    if (v.y < surface(v.x, v.z, v.y)) { const wet = !moon && ground(v.x, v.z) < 0; for (let i = 0; i < 3; i++) { spark(v.x, v.y + 1, v.z, Math.random() * 40 - 20, 10 + Math.random() * 25, Math.random() * 40 - 20, { size: 1.1, life: .6, color: wet ? 0xcbe8ff : 0xffe9a0, g: 40 }); puff(v.x, v.y + 2, v.z, 5, 1.6, wet ? 0xf3f0f6 : 0x5a5070, 10) } break }
  }
  b.len = Math.min(REACH, d)
}
// The flash of a bomb that went off down there, as seen from up here
const flash = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 a;void main(){a=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
  fragmentShader: `uniform float k;varying vec2 a;${NOISE}\nvoid main(){float r=length(a);if(bayer(gl_FragCoord.xy)>(1.1-r)*k*1.6)discard;gl_FragColor=vec4(r<.35*k?hex(0xfffdf5):r<.7?hex(0xffe9a0):hex(0xe08a35),1.);}` }))
flash.visible = false; flash.renderOrder = 1; scene.add(flash); const seen = new THREE.Vector3()
export function stepArms(dt, alive) {
  stepLances(dt, alive); stepHoles(dt)
  for (const b of beams) {
    if (b.t <= 0) continue
    b.t -= dt; if (!b.ghost && !alive || b.f.landed) b.t = 0
    if (b.t <= 0) { b.o.visible = false; continue }
    dir.set(0, 0, -1).applyQuaternion(b.f.q); p.set(b.x, -.3, b.x ? -2 : -8).applyQuaternion(b.f.q).add(b.f.pos); if (b.to) dir.subVectors(b.to.p, p).normalize(); if ((b.tick -= dt) <= 0) { b.tick = b.A.lance ? 9 : .05; cut(b); if (b.A.lance && !b.ghost && b.len < REACH) explode(v.copy(dir).multiplyScalar(b.len).add(p).clone(), b.A.r) }
    b.o.visible = true; b.o.position.copy(p); if (b.to) b.o.quaternion.setFromUnitVectors(AWAY, dir); else b.o.quaternion.copy(b.f.q); const w = b.A.lance ? 1.1 * Math.min(1, b.t * 9) : (.55 + .2 * Math.sin(b.t * 70)) * Math.min(1, b.t * 5, (b.A.beam - b.t) * 9 + .2); b.o.scale.set(w, w, b.len); b.o.material.uniforms.k.value = 1.2
  }
  for (let i = falls.length; i--;) {
    const e = falls[i]; if ((e.t -= dt) > 0) continue; falls.splice(i, 1); seen.set(e.x, Math.max(0, ground(e.x, e.z)), e.z); glow = 1; explode(seen.clone(), e.A.r)
  }
  if (glow > 0) glow -= dt / 2.6
  flash.visible = glow > 0 && camera.position.y > HIGH; if (flash.visible) { v.subVectors(seen, camera.position); const d = v.length(); flash.position.copy(camera.position).addScaledVector(v, 2600 / d); flash.quaternion.copy(camera.quaternion); flash.scale.setScalar(Math.max(430, 900 * 2600 / d) * (1.2 - glow * .6)); flash.material.uniforms.k.value = Math.min(1, glow * 1.4) }
}
