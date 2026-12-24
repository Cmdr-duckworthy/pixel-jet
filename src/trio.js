// Three planes made for one world each: the Cricket for the moon, the Lantern for the sea inside the ice, the Salamander for lava. What they can do is in knacks.js
import * as THREE from 'three'
import { Build, pivot, missileMesh } from './jet.js'

export const arms = (list, k = .7) => [-1, 1].flatMap(s => list.map(([x, y, z]) => { const m = missileMesh(); m.scale.setScalar(k); m.position.set(s * x, y, z); return m }))
const up = x => ([y, a, z]) => [x + a, y, z] // a slab stood on its edge
const A = new THREE.Vector3(), B = new THREE.Vector3(), K = new THREE.Vector3(), O = new THREE.Vector3()
const bar = (mat, w, c, d) => new Build().slab([[-w, 0], [w, 0], [w * .7, 1], [-w * .7, 1]], 0, w * 2, c, d).mesh(mat)
const lay = (m, a, b) => { m.position.copy(a); m.scale.z = a.distanceTo(b); m.quaternion.setFromUnitVectors(O.set(0, 0, 1), K.copy(b).sub(a).normalize()) }

// Cricket: a cabin on four long legs. Landed the feet stay put while the body sinks between them; flying they trail behind
export function cricket(mat) {
  const LIT = 0xd8dccf, MID = 0xa3ab9a, LOW = 0x5f6a62, LINE = 0x303048, GREEN = 0x6fae4a, STEEL = 0x8a8894, surf = []
  const body = new Build()
    .loft([[-3.5, .5, .5, -.3], [-2.9, 1.2, 1.1, -.8], [-1.6, 1.7, 1.5, -1.1], [1.4, 1.75, 1.5, -1.1], [2.8, 1.2, 1.1, -.7], [3.2, .8, .7, -.4]], LIT, LOW)
    .loft([[-3.42, .62, .72, .1], [-2.95, 1.05, 1.16, .2], [-1.9, 1.3, 1.52, .5], [-1.5, 1.2, 1.54, .8]], 0x4d7792, 0x34507a).loft([[-2.42, 1.2, 1.4, .3], [-2.26, 1.26, 1.46, .3]], LINE)
    .loft([[-.4, 1.79, 1.56, -.2], [.5, 1.8, 1.56, -.2]], GREEN, GREEN).loft([[-1, .7, -1, -1.7], [1, .7, -1, -1.7]], STEEL, LINE).loft([[2.9, .7, .6, -.5], [4.2, 1, .9, -.8]], STEEL, LINE)
    .slab([[-.08, .6], [.08, .6], [.08, .8], [-.08, .8]], 2.6, 1.3, LINE).slab([[-.7, .3], [.7, .3], [.45, 1.1], [-.45, 1.1]], 2.7, .12, GREEN, LOW)
  for (const s of [-1, 1]) for (const e of [-1, 1]) {
    const thigh = bar(mat, .2, GREEN, LOW), shin = bar(mat, .14, STEEL, LINE), foot = new Build().slab([[-.6, -.45], [.6, -.45], [.75, .2], [.3, .6], [-.3, .6], [-.75, .2]], 0, .2, MID, LINE).mesh(mat), knee = new THREE.Vector3()
    surf.push({ m: new THREE.Group().add(thigh, shin, foot), move(f) {
      const down = f.landed ? 1 : f.leap ? Math.max(f.gear, f.vel.y < 0 ? .7 : .1) : f.gear, low = -3.5 + (f.crouch ?? 0) * 1.9
      A.set(s * 1.5, .2, e * 1.5); B.set(s * (2.3 + 2.2 * down), -1.3 + (low + 1.3) * down, e * (2 + 1.7 * down) + (1 - down) * 2.6)
      knee.copy(A).lerp(B, .4); knee.y = Math.max(A.y, B.y) + .9 + 1.5 * down + (f.crouch ?? 0) * .8; knee.x += s * .5; lay(thigh, A, knee); lay(shin, knee, B); foot.position.copy(B)
    } })
  }
  return { body, surf, pylons: arms([[1.2, -1.3, -.9], [1.2, -1.3, .1], [1.2, -1.3, 1.1]], .5), flames: [[0, 4.1, 1.1, 1, .8, .1]] }
}
// Lantern: a narrow body behind one big lamp, swept fins to swim with, and a tail like a fish
export function lantern(mat) {
  const LIT = 0xe8dcc0, MID = 0xb9a680, LOW = 0x3f6f78, LINE = 0x2b2438, TEAL = 0x3f9a98, BRASS = 0xd9a43c, surf = []
  const body = new Build()
    .loft([[-6.1, .62, .62, -.62], [-5.6, .86, .84, -.84], [-5.3, .84, .82, -.82]], BRASS, 0x9a6428).loft([[-5.3, .74, .72, -.72], [-3.4, 1, 1, -.9], [-.5, 1.08, 1.05, -.95], [3, .78, .72, -.6], [6.4, .34, .34, -.2]], LIT, LOW).loft([[-1.2, 1.12, .3, -.2], [2.2, .94, .24, -.16]], TEAL)
    .loft([[-4.5, .24, .86, .5], [-3.7, .56, 1.42, .6], [-2.2, .62, 1.6, .7], [-1, .3, 1.24, .8]], 0x5fa8b4, 0x34507a).loft([[-3, .62, 1.55, .7], [-2.86, .62, 1.56, .7]], LINE)
  for (const s of [-1, 1]) {
    const m = o => o.map(([x, z]) => [x * s, z]); body.slab(m([[.9, -1.2], [5.2, 2.6], [5.2, 3.7], [.9, 1.9]]), -.25, .18, LIT, LOW, ([x, y, z]) => [x, y - Math.abs(x) * .09, z]).slab(m([[.95, -1.24], [5.24, 2.56], [5.24, 2.9], [.95, -.7]]), -.24, .22, TEAL, TEAL, ([x, y, z]) => [x, y - Math.abs(x) * .09, z])
    for (const [y, k] of [[1, 1], [-1, .75]]) body.poly([[s * .2, .1 * y, 4.2], [s * .25, .1 * y, 6.4], [s * 1.6 * k, 2.5 * k * y, 7.9], [s * 1.6 * k, 2.4 * k * y, 6.9]], y > 0 ? LIT : MID).poly([[s * .16, .1 * y, 4.2], [s * 1.55 * k, 2.4 * k * y, 6.9], [s * 1.55 * k, 2.5 * k * y, 7.9], [s * .2, .1 * y, 6.4]], TEAL)
    surf.push({ m: pivot(new Build().slab(m([[1.8, 2.2], [4.9, 3.5], [4.9, 4.3], [1.8, 3.1]]), -.5, .12, MID, LOW).mesh(mat), 0, -.5, 2.6), pitch: .35, roll: s * .4 })
  }
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(.6, 10, 8), new THREE.MeshBasicMaterial({ color: 0xfff3c0, fog: false })); lamp.position.z = -6.05; lamp.userData.gear = true; surf.push({ m: lamp, move() {} })
  return { body, surf, pylons: arms([[1.7, -.75, .6], [2.5, -.82, 1.2], [3.3, -.9, 1.8]], .55), flames: [[0, 6.6, .75, 1, 1, .05]] }
}
// Salamander: thick, slow to look at, and black underneath. The plates of its belly glow with the heat it has taken in
export function salamander(mat) {
  const LIT = 0xd9733c, MID = 0xa84e2e, LOW = 0x2b2630, LINE = 0x1c1a24, SPOT = 0xf0b850, surf = []
  const body = new Build()
    .loft([[-6, .2, .2, -.3], [-5.2, .9, .8, -.8], [-3.6, 1.6, 1.3, -1.2], [-.5, 2, 1.5, -1.4], [2.8, 1.8, 1.3, -1.2], [5.2, 1.1, .8, -.7], [6, .9, .6, -.5]], LIT, LOW).loft([[-4.6, 1.42, -.5, -1.06], [-.5, 2.1, -.6, -1.55], [3.4, 1.78, -.55, -1.25]], LINE, LINE)
    .loft([[-5, .34, .86, .5], [-4.2, .72, 1.5, .7], [-3.1, .8, 1.76, .9], [-1.9, .4, 1.5, 1]], 0x4d7792, 0x34507a).loft([[-3.7, .8, 1.66, .8], [-3.55, .8, 1.7, .8]], LINE)
    .poly([[-.14, 1.1, 2], [-.14, .7, 5.6], [-.08, 4, 7], [-.08, 4, 5.6]], LIT).poly([[.14, 1.1, 2], [.08, 4, 5.6], [.08, 4, 7], [.14, .7, 5.6]], MID).poly([[.14, .7, 5.6], [.08, 4, 7], [-.08, 4, 7], [-.14, .7, 5.6]], LINE)
  for (const [x, z, r] of [[.7, -1.6, .34], [-.6, -.4, .4], [.5, 1, .3], [-.8, 1.7, .26], [0, -2.4, .22]]) body.slab(Array.from({ length: 6 }, (_, i) => [x + Math.cos(i * 1.047) * r, z + Math.sin(i * 1.047) * r]), 1.52 - Math.abs(z + .5) * .07 - Math.abs(x) * .18, .06, SPOT)
  for (const s of [-1, 1]) {
    const m = o => o.map(([x, z]) => [x * s, z]); body.slab(m([[1.6, -2.4], [5, -.2], [5, 2.6], [1.6, 3]]), -.1, .5, LIT, LOW).slab(m([[1.7, -2.5], [5.1, -.3], [5.1, .1], [1.7, -1.9]]), -.1, .56, LINE).loft([[4, .55, .45, -.65], [6.3, .5, .4, -.55]], 0x787c8a, LINE, s * 1.25)
    surf.push({ m: pivot(new Build().slab(m([[1.9, 2.7], [4.8, 2.4], [4.8, 3.7], [1.9, 4]]), -.1, .2, MID, LOW).mesh(mat), 0, -.1, 2.7), pitch: .35, roll: s * .4 })
  }
  const glow = new THREE.MeshBasicMaterial({ color: 0x3a1a18, fog: false, side: THREE.DoubleSide }), plates = new Build(); for (let i = 0; i < 5; i++) { const z = -3.6 + i * 1.5, w = [.75, 1.05, 1.2, 1.1, .85][i]; plates.slab([[-w, z], [w, z], [w * .9, z + .75], [-w * .9, z + .75]], [-1.2, -1.42, -1.56, -1.46, -1.28][i], .08, 0xffffff) }
  const under = plates.mesh(glow); under.userData.gear = true; surf.push({ m: under, move(f, t) { const k = f.burst > 0 ? 1 : f.store ?? 0; glow.color.setRGB(.16 + k * (.84 + .1 * Math.sin(t * 5)), .07 + k * k * .55, .07 + k ** 3 * .16) } })
  return { body, surf, pylons: arms([[2.7, -.65, .2], [3.5, -.65, .5], [4.3, -.65, .8]], .6), flames: [[1.25, 6.2, .8, 1, 1, -.1], [-1.25, 6.2, .8, 1, 1, -.1]] }
}
