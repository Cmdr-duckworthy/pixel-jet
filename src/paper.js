// A ship made of folded paper: six sheets on one spine, each with a second crease halfway out. Shut it is a sliver, open a star.
// The visitors come in one, see visitors.js, and the Guest is a small one to fly
import * as THREE from 'three'
import { Build } from './jet.js'

const { lerp } = THREE.MathUtils, SHUT = [1.52, 1.56, 1.48], OPEN = [.18, .95, -.75], BENT = [-.55, .5, .8], LEGS = [.5, 1.1, -.95]
export const PAPER = [0xf4f1e4, 0xd9cfe0, 0xe6dfee, 0xcfc6d8]
export const spine = () => new Build().poly([[0, .5, -13], [.6, 0, 0], [0, .7, 11], [-.6, 0, 0]], 0xf4f1e4).poly([[0, -.5, -13], [.6, 0, 0], [0, -.7, 11], [-.6, 0, 0]], 0xcfc6d8)
export function folded(o, paper, seam) { // puts the sheets on o and gives back the way to fold them: u from shut to open, down how far they stand like legs
  const sheets = []; o.add(new THREE.Mesh(new THREE.OctahedronGeometry(1).scale(.35, .9, 12.4), seam))
  for (let i = 0; i < 6; i++) {
    const s = i % 2 ? 1 : -1, k = i >> 1, a = new THREE.Group(), c = new THREE.Group(), L = [7, 6, 5][k], n = new Build(), m = new Build(), C = [[0xf4f1e4, 0xd9cfe0], [0xe6dfee, 0xf4f1e4], [0xcfc6d8, 0xe6dfee]][k]
    n.poly([[0, 0, -12 + k * 3], [s * L, 0, -3 + k * 2], [s * L, 0, 5 + k], [0, 0, 10 - k]], C[0]); m.poly([[0, 0, -3 + k * 2], [s * (6 - k), 0, 3 + k], [0, 0, 5 + k]], C[1])
    a.add(n.mesh(paper)); c.position.x = s * L; c.add(m.mesh(paper)); const e = new THREE.Mesh(new THREE.BoxGeometry(.16, .16, 8), seam); e.position.z = 1 + k * 1.5; c.add(e); a.add(c); o.add(a); sheets.push({ a, c, s, k })
  }
  return (u, down = 0) => { for (const { a, c, s, k } of sheets) { a.rotation.z = s * lerp(SHUT[k], lerp(OPEN[k], LEGS[k], down), u); c.rotation.z = s * lerp(-3, lerp(BENT[k], k === 2 ? -.5 : BENT[k], down), u) } }
}
export function guestShip(mat) { // no nose and no tail. It opens when it leaves the ground and folds up when it is back
  mat.emissive.set(0x5a546c); const o = new THREE.Group(), seam = new THREE.MeshBasicMaterial({ color: 0x9fdcff, fog: false }), COLD = new THREE.Color(0x9fdcff), WARM = new THREE.Color(0xffe2b0), fold = folded(o, mat, seam); let u = .06; o.scale.setScalar(.44); o.add(spine().mesh(mat)); fold(u)
  return { body: new Build().loft([[-1.2, .16, .16, -.16], [0, .24, .24, -.24], [1.2, .16, .16, -.16]], PAPER[0], PAPER[3]), pylons: Array.from({ length: 6 }, (_, i) => { const m = new THREE.Mesh(); m.position.set((i % 2 ? 1 : -1) * (1 + (i >> 1)), 0, -1); return m }), flames: [],
    surf: [{ m: o, move(f, t) { u += ((f.landed ? .06 : f.barrel > 0 ? .35 : 1) - u) * .05; fold(u); seam.color.copy(COLD).lerp(WARM, f.throttle).multiplyScalar(.8 + Math.sin(t * 3) * .2) } }] }
}
