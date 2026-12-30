// Meteor showers on the far worlds. Big stones come in low with a burning trail, straight, so the trail shows where one will land. Shot, a big one breaks into small ones
import * as THREE from 'three'
import { scene } from './render.js'
import { MOON, aloft, lunar, under } from './lunar.js'
import { world } from './worlds.js'
import { stuff } from './planet.js'
import { foes, hurt, explode, bang, puff, spark, say, jolt } from './fx.js'
import { tempo } from './tempo.js'
import * as sfx from './audio.js'

const MOST = 24, R = n => (Math.random() - .5) * n, V = () => new THREE.Vector3()
const pile = Array.from({ length: MOST }, () => ({ p: V(), v: V(), hp: 0, full: 1, size: 1, foe: true, name: 'METEOR', side: 1, z: 1, ground: false, big: 0, a: 0, on: false, o: { quaternion: new THREE.Quaternion() } }))
const shape = new THREE.IcosahedronGeometry(1, 0); { const n = shape.attributes.position.count; shape.setAttribute('color', new THREE.Float32BufferAttribute(Array.from({ length: n }, (_, i) => [[.35, .16, .1], [.62, .27, .12], [.2, .1, .1]][Math.floor(i / 3) % 3]).flat(), 3)) }
const mesh = new THREE.InstancedMesh(shape, stuff, MOST); mesh.frustumCulled = false; mesh.visible = false; scene.add(mesh)
export const meteors = { high: false, pile, wait: 90, left: 0, n: 0 } // wait: seconds until the next shower. left: how long this one goes on. high: convoy.js throws its own, all the way down
const drop = m => { m.on = false; const i = foes.indexOf(m); if (i >= 0) foes.splice(i, 1) }
export const clearMeteors = () => { pile.forEach(drop); meteors.wait = 60 + Math.random() * 90; meteors.left = 0; mesh.visible = false }
export function throwOne(p, v, big) { const m = pile.find(m => !m.on); if (!m) return; m.p.copy(p); m.v.copy(v); Object.assign(m, { on: true, big, size: big ? 1.6 : 1, hp: big ? 24 : 6, full: big ? 24 : 6, a: Math.random() * 6 }); foes.push(m); return m }
const at = V(), to = V()
export function shower(f) { // one more, somewhere ahead of the plane
  const a = Math.random() * 6.3, d = 90 + Math.random() * 420, t = 6.5; to.set(f.pos.x + f.vel.x * t + Math.sin(a) * d, 0, f.pos.z + f.vel.z * t + Math.cos(a) * d); to.y = MOON + lunar(to.x, to.z)
  const b = a + R(1.6); at.set(to.x + Math.sin(b) * 900, to.y + 1000, to.z + Math.cos(b) * 900); return throwOne(at, at.clone().sub(to).multiplyScalar(-1 / t), 1)
}
export function stepMeteors(dt, f, alive) {
  const here = world.i && !world.card.gas && !under(f.pos.y) && aloft(f.pos.y) && (meteors.high || f.pos.y - MOON < 4000); if (!here) { if (mesh.visible || meteors.left) clearMeteors(); return }
  if (meteors.left > 0) { if ((meteors.left -= dt) <= 0) meteors.wait = 100 + Math.random() * 140; else if ((meteors.n -= dt) <= 0) { meteors.n = .9 + Math.random() * 1.4; shower(f) } }
  else if (alive && !f.landed && !meteors.high && tempo.free && (meteors.wait -= dt) <= 0) { meteors.left = 24; meteors.n = 0; say('METEORS'); sfx.beep(330, .4, .08) }
  for (const m of pile) {
    if (!m.on) continue; m.p.addScaledVector(m.v, dt); m.a += dt * 2; const r = m.big ? 7 : 3
    if (Math.random() < (m.big ? .9 : .5)) puff(m.p.x + R(r), m.p.y + R(r), m.p.z + R(r), m.big ? 7 : 3.4, m.big ? 2.4 : 1.2, Math.random() < .5 ? 0xe8b050 : 0xd9542f)
    if (Math.random() < .6) spark(m.p.x, m.p.y, m.p.z, R(20) - m.v.x * .1, R(20), R(20) - m.v.z * .1, { size: .8, life: .7, g: 5 })
    if (m.hp <= 0) { const p = m.p.clone(), v = m.v.clone(), { big } = m; drop(m); bang(p, big ? 14 : 6, false); if (big) for (let i = 0; i < 3; i++) throwOne(p, v.clone().add(at.set(R(90), 10 + Math.random() * 40, R(90))), 0); continue }
    if (alive && !f.landed && m.p.distanceTo(f.pos) < r + 5) { drop(m); bang(m.p.clone(), 12, false); hurt(m.big ? 45 : 18, f, m.p); jolt(1); continue }
    if (meteors.high && m.p.distanceTo(f.pos) > 3500) { drop(m); continue }
    if (m.p.y < MOON + lunar(m.p.x, m.p.z) + r * .4) { drop(m); if (alive && !f.landed && m.p.distanceTo(f.pos) < r * 4) hurt(m.big ? 25 : 10, f, m.p); explode(m.p.clone().setY(MOON + lunar(m.p.x, m.p.z)), m.big ? 26 : 10, true, true) }
  }
}
const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), X = new THREE.Vector3(.6, .7, .4).normalize(), S = V()
export function drawMeteors() { let n = 0; for (const m of pile) if (m.on) mesh.setMatrixAt(n++, M.compose(m.p, Q.setFromAxisAngle(X, m.a), S.setScalar(m.big ? 7 : 3))); mesh.count = n; mesh.visible = n > 0; if (n) mesh.instanceMatrix.needsUpdate = true }
