import * as THREE from 'three'
import { scene, DEEP } from './render.js'
import { blockGeo, blockMat, blockAt, surface, detail, BW, BH } from './world.js'
// Storeys that lost their footing come down in one piece: they lean over the side that gave way (or drop straight down),
// and every block breaks up where it lands.
const MAX = 420, mesh = new THREE.InstancedMesh(blockGeo, blockMat, MAX), groups = []
mesh.setColorAt(0, new THREE.Color(0)); mesh.frustumCulled = false; mesh.count = 0; mesh.renderOrder = 2; mesh.customDepthMaterial = DEEP; scene.add(mesh)
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(BW, BH, BW), c = new THREE.Color(), low = new THREE.Vector3(0, -BH / 2, 0)
let used = 0
// d: { b, fall, sway, y } from world.js. crash(p, tone, v): a block lands. touch(p, h): it brushes past, h is what stands there
export function topple(d, crash, touch) {
  if (used + d.fall.length > MAX) { for (const k of d.fall) crash(p.copy(k), d.b.tone, 0); return }
  const { b, sway } = d, cx = (b.x + b.x1) / 2, cz = (b.z + b.z1) / 2, dir = sway ? new THREE.Vector3(sway.x, 0, sway.z).normalize() : new THREE.Vector3()
  const reach = (Math.abs(dir.x) * (b.x1 - b.x) + Math.abs(dir.z) * (b.z1 - b.z)) / 2, at = new THREE.Vector3(cx + dir.x * reach, d.y, cz + dir.z * reach)
  const top = Math.max(...d.fall.map(k => k.y)) - d.y; used += d.fall.length
  groups.push({ b, at, axis: new THREE.Vector3(dir.z, 0, -dir.x), a: 0, w: sway ? .12 : 0, v: 0, t: 0, slow: 62 / Math.max(26, top), crash, touch, blocks: d.fall.map(k => ({ o: new THREE.Vector3(k.x, k.y, k.z).sub(at), tone: k.tone ?? b.tone })) })
}
export function stepRubble(dt) {
  let n = 0
  for (let i = groups.length; i--;) {
    const g = groups[i], lean = g.axis.lengthSq() > 0; g.t += dt
    if (lean && g.a < 1.9) { g.w += (Math.sin(Math.min(g.a, 1.57)) + .16) * g.slow * dt; g.a += g.w * dt }
    if (!lean || g.a > .75) { g.v += 42 * dt; g.at.y -= g.v * dt } // the hinge gives way
    q.setFromAxisAngle(g.axis, g.a)
    for (let j = g.blocks.length; j--;) {
      const k = g.blocks[j]; p.copy(k.o).applyQuaternion(q).add(g.at)
      const h = blockAt(p.x, p.y - 4, p.z), speed = g.v + g.w * k.o.length()
      if (p.y - 5 < surface(p.x, p.z) || g.t > 9 || (h && (h.b !== g.b ? g.touch(p, h, g) : !lean || g.a > 1))) { g.crash(p, k.tone, speed); g.blocks.splice(j, 1); used--; continue }
      m.compose(p.add(low.set(0, -BH / 2, 0).applyQuaternion(q)), q, s).toArray(mesh.instanceMatrix.array, n * 16); c.set(k.tone).toArray(mesh.instanceColor.array, n++ * 3)
    }
    if (!g.blocks.length) groups.splice(i, 1)
  }
  mesh.count = n; mesh.castShadow = detail.level < 3; if (n) mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true
}
export const falling = () => used
export const clearRubble = () => { groups.length = used = 0 }
