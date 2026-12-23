import * as THREE from 'three'
import { scene } from './render.js'
import { surface } from './world.js'
// Damage you can see on a jet or tank: soot, smoke and fire where it was hit, a wingtip gone, and the pieces when it blows up.
const p = new THREE.Vector3(), q = new THREE.Quaternion(), away = new THREE.Vector3(), R = a => (Math.random() - .5) * 2 * a
const flung = []
export const clearPieces = () => { while (flung.length) drop(flung.pop()) }
export function fling(o, vel, up = 16, own = false) { // o: something in the scene; a copy of it flies off. own: it is already a loose piece
  o.updateWorldMatrix(true, false); const c = own ? o : o.clone(); if (!own) o.matrixWorld.decompose(c.position, c.quaternion, c.scale)
  c.visible = true; c.renderOrder = 2; scene.add(c); flung.push({ o: c, own, v: new THREE.Vector3(R(12), up + R(5), R(12)).addScaledVector(vel, .75), axis: new THREE.Vector3(R(1), R(1), R(1)).normalize(), w: 3 + R(2), t: 0 })
  if (flung.length > 12) drop(flung.shift())
}
const drop = e => { e.o.removeFromParent(); if (e.own) e.o.geometry.dispose() }
export function stepWear(dt, smoke, fire) {
  for (let i = flung.length; i--;) {
    const e = flung[i], o = e.o; e.t += dt; if (e.t > 11) { drop(e); flung.splice(i, 1); continue }
    e.v.y -= 34 * dt; o.position.addScaledVector(e.v, dt); if (e.w > .05) o.quaternion.premultiply(q.setFromAxisAngle(e.axis, e.w * dt))
    const y = surface(o.position.x, o.position.z) + .7
    if (o.position.y < y) { o.position.y = y; e.v.y = Math.abs(e.v.y) > 5 ? -e.v.y * .32 : 0; e.v.x *= .6; e.v.z *= .6; e.w *= .5; if (y < .8) e.t = 11 } // it sinks in the sea
    if (e.t < 7 && Math.random() < .4) smoke(o.position.x, o.position.y + 1, o.position.z, 3, 1.3, 0x5a5070); if (e.t < 4 && Math.random() < .25) fire(o.position.x, o.position.y + .5, o.position.z, 1.5, 2, .4)
  }
}
const metal = o => o.children.filter(c => c.isMesh && !c.isInstancedMesh && c.geometry.attributes.color && !c.userData.gear && !c.userData.arm)
function cut(from, to, dx, side, at, keepOuter) { // squash every triangle beyond the break down to it, or everything short of it
  const a = from.array, b = to.array
  for (let i = 0; i < a.length; i += 9) {
    const gone = [0, 3, 6].map(k => ((a[i + k] + dx) * side > at) !== keepOuter), all = gone.every(Boolean)
    for (let k = 0; k < 9; k += 3) { const g = gone[k / 3]; b[i + k] = g ? side * (at + (all ? 0 : Math.sin(a[i + k + 2] * 9) * .25)) - dx : a[i + k]; b[i + k + 1] = all ? 0 : a[i + k + 1]; b[i + k + 2] = all ? 1.5 : a[i + k + 2] }
  }
  to.needsUpdate = true
}
export function tear(model, side, at, vel) { // a wing breaks off at `at` units from the middle
  if (model.torn && model.torn <= at) return; model.torn = at; model.o.updateWorldMatrix(true, false)
  for (const [i, c] of metal(model.o).entries()) {
    const g = c.geometry; g.userData.whole ??= g.attributes.position.clone()
    if (!i) { const piece = g.clone(); cut(g.userData.whole, piece.attributes.position, c.position.x, side, at, true); piece.translate(-side * (at + 1), 0, -1.5); const o = new THREE.Mesh(piece, model.material); o.position.set(side * (at + 1), 0, 1.5).applyMatrix4(model.o.matrixWorld); o.quaternion.copy(model.o.quaternion); fling(o, vel, 4, true) }
    cut(g.userData.whole, g.attributes.position, c.position.x, side, at, false)
  }
  for (const c of model.o.children) if (c.userData.arm) c.scale.setScalar(c.position.x * side > at - .3 ? 0 : 1)
}
export function mend(model) {
  if (model.base) model.material.color.copy(model.base)
  if (model.turret) model.turret.visible = true
  if (!model.torn) return; model.torn = 0
  for (const c of metal(model.o)) if (c.geometry.userData.whole) { c.geometry.attributes.position.copy(c.geometry.userData.whole); c.geometry.attributes.position.needsUpdate = true }
  for (const c of model.o.children) if (c.userData.arm) c.scale.setScalar(1)
}
// hull 0 to 1, side -1 left or 1 right, z: how far along it was hit
export function wear(model, hull, side, z, vel, smoke, fire) {
  if (hull > .97) { if (model.torn || model.sooty) { mend(model); model.sooty = false } return }
  model.base ??= model.material.color.clone(); model.sooty = true; model.material.color.copy(model.base).multiplyScalar(.5 + .5 * hull)
  if (!model.turret && hull < .5) tear(model, side, 3.5, vel)
  if (hull > .75) return
  const big = model.big ?? 1; p.set(side * (model.turret ? 1.6 : 2), model.turret ? 2.2 : 0, z).multiplyScalar(big).applyMatrix4(model.o.matrixWorld)
  if (Math.random() < .9 - hull) smoke(p.x, p.y, p.z, (2 + (1 - hull) * 3) * Math.sqrt(big), (.8 + (1 - hull)) * Math.sqrt(big), hull < .4 ? 0x4a4258 : 0x8b8396)
  if (hull < .35 && Math.random() < .5) fire(p.x, p.y, p.z, 1.2, 1.7 * Math.sqrt(big), .3)
}
export function wreckage(model, vel) { // blown apart
  if (model.turret) { fling(model.turret, vel, 34); return }
  tear(model, 1, 1.4, vel); mend(model); tear(model, -1, 1.4, vel); mend(model)
}
