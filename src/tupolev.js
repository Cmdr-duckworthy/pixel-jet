// Tu-95V, after a three-view drawing of the Tu-95 and photos of the one that carried the Tsar Bomba: painted white against the flash, the bay doors taken off, and the bomb hanging half out of its belly.
// Four engines with two propellers each, turning opposite ways. One unit is 2.4 m, the same as for the C-130
import { Build, pivot, propeller } from './jet.js'
import { Object3D } from 'three'

const LIT = 0xf7f5f0, MID = 0xd3d7e0, LOW = 0xe4e7ee, LINE = 0x8f95ab, DARK = 0x303048, HOLE = 0x1d1a2c, RED = 0xd9482f, GLASS = 0x4d7792
export const BEAR = [[LIT, MID, LOW], [RED]]
export const bombMesh = mat => { // 8 m long, 2.1 m across: a blunt nose, a long parallel body, and four fins on a cone
  const b = new Build().loft([[-1.72, .1, .1, -.1], [-1.58, .28, .28, -.28], [-1.3, .4, .4, -.4], [-.9, .45, .45, -.45], [.55, .45, .45, -.45], [1.2, .3, .3, -.3], [1.72, .2, .2, -.2]], 0xb9c0c9, 0x7f8794).loft([[-.94, .47, .47, -.47], [-.84, .47, .47, -.47]], DARK).loft([[.4, .47, .47, -.47], [.5, .47, .47, -.47]], DARK).loft([[1.68, .22, .22, -.22], [1.76, .22, .22, -.22]], RED)
  for (const map of [v => v, ([x, y, z]) => [y, x, z]]) for (const s of [-1, 1]) b.slab([[s * .2, .75], [s * .62, 1.2], [s * .62, 1.7], [s * .2, 1.7]], 0, .06, 0x8a93a1, 0x596173, map)
  return b.mesh(mat)
}
const star = (b, map, r) => { const at = i => { const a = i * Math.PI / 5, l = i % 2 ? r * .39 : r; return map([Math.sin(a) * l, -Math.cos(a) * l]) }; for (let i = 0; i < 10; i++) b.tri(map([0, 0]), at(i), at(i + 1), RED) }
export function tupolev(mat) {
  const surf = [], flip = (o, s) => o.map(([x, z]) => [x * s, z]), rise = ([x, y, z]) => [x, y + .3 - Math.abs(x) * .02, z], fin = ([a, y, z]) => [y, a, z], body = new Build()
    .loft([[-9.85, .22, .16, -.3], [-9.6, .4, .34, -.46], [-9.05, .53, .5, -.56]], GLASS, 0x34507a).loft([[-9.62, .41, .35, -.47], [-9.52, .43, .37, -.49]], LIT).loft([[-9.1, .54, .51, -.57], [-8.4, .6, .6, -.61], [-3, .62, .62, -.62], [2.6, .62, .62, -.62], [5.4, .53, .6, -.44], [7.6, .4, .56, -.18], [9, .3, .5, -.02]], LIT, LOW)
    .loft([[-8.75, .3, .6, .4], [-8.45, .4, .84, .5], [-7.9, .42, .88, .5], [-7.3, .3, .68, .5]], LIT).loft([[-8.72, .34, .72, .56], [-8.5, .42, .8, .58], [-7.95, .44, .8, .6]], GLASS, 0x34507a) // the flight deck
    .loft([[8.95, .28, .48, -.02], [9.5, .26, .42, .04], [9.8, .15, .34, .1]], GLASS, 0x34507a).loft([[9.7, .05, .3, .2], [10.35, .04, .28, .22]], DARK) // the gunner in the tail
    .slab([[-.36, -2.5], [.36, -2.5], [.36, 1.6], [-.36, 1.6]], -.61, .05, HOLE) // the bay, with no doors
    .slab([[.55, 3.1], [1.05, 6], [3.25, 8.2], [3.25, 9.45], [.5, 8.35]], 0, .2, LIT, MID, fin).slab([[2.85, 7.8], [3.29, 8.2], [3.29, 9.47], [2.85, 9.3]], 0, .24, RED, RED, fin)
  for (const x of [-.13, .13]) star(body, ([a, z]) => [x, 1.95 - z, 7.9 + a], .42)
  surf.push({ m: pivot(new Build().slab([[.7, 8.45], [3.15, 9.43], [3.1, 9.95], [.75, 9.2]], 0, .14, MID, MID, fin).mesh(mat), 0, 0, 8.6), yaw: .4 })
  for (const s of [-1, 1]) {
    const lead = flip([[.5, -5.2], [2.76, -3.75], [10.3, 1.7]], s)
    body.slab(flip([[.5, -5.2], [2.76, -3.75], [2.76, .1], [.5, -.75]], s), 0, .34, LIT, LOW, rise).slab(flip([[2.76, -3.75], [10.3, 1.7], [10.45, 2.1], [10.45, 3.2], [10.2, 3.35], [2.76, .1]], s), 0, .22, LIT, LOW, rise).edge(lead, .28, .01, .25, 0xfffdf5, MID, rise)
    for (const x of [3.9, 7.3]) body.slab(flip([[x - .04, x * .72 - 5.6], [x + .04, x * .72 - 5.6], [x + .04, x * .43 - 1.3], [x - .04, x * .43 - 1.3]], s), .2, .22, LINE, LINE, rise) // wing fences
    for (const y of [.13, -.13]) star(body, ([a, z]) => rise([s * 8.7 + a, y, 1.6 + z]), .52)
    body.slab(flip([[.2, 6.95], [3.15, 9.35], [3.25, 9.7], [3.2, 10.4], [.2, 8.75]], s), .5, .16, LIT, LOW)
    for (const [x, z, back] of [[2.76, -5.35, 1.7], [5.44, -3.65, -.4]]) {
      const y = .12, l = back - z
      body.loft([[z, .27, y + .27, y - .3], [z + .5, .37, y + .35, y - .46], [z + l * .5, .36, y + .34, y - .44], [z + l * .8, .26, y + .24, y - .34], [back, .05, y + .02, y - .1]], LIT, MID, s * x).loft([[z + .02, .29, y + .29, y - .32], [z + .14, .32, y + .31, y - .36]], LINE, LINE, s * x).loft([[z - .03, .2, y - .18, y - .36], [z + .12, .22, y - .18, y - .4]], HOLE, HOLE, s * x)
        .slab([[s * x - .4, z + 1.7], [s * x - .34, z + 1.7], [s * x - .34, z + 2.2], [s * x - .4, z + 2.2]], y, .2, DARK).slab([[s * x + .4, z + 1.7], [s * x + .34, z + 1.7], [s * x + .34, z + 2.2], [s * x + .4, z + 2.2]], y, .2, DARK) // exhausts
    }
    surf.push({ m: pivot(new Build().slab(flip([[6.4, 1.7], [10.15, 3.35], [10.1, 3.7], [6.35, 2.2]], s), 0, .14, MID, LOW, rise).mesh(mat), 0, .13, 2.2), roll: s * .4 })
    surf.push({ m: pivot(new Build().slab(flip([[.35, 8.85], [3.1, 10.35], [3.05, 10.75], [.4, 9.35]], s), .5, .11, MID, LOW).mesh(mat), 0, .5, 9.2), pitch: -.35 })
  }
  const bomb = bombMesh(mat); bomb.position.set(0, -.74, -.5); surf.push({ m: bomb, move: f => { bomb.visible = !f.bare } })
  const prop = [[-5.44, -3.65], [-2.76, -5.35], [2.76, -5.35], [5.44, -3.65]].flatMap(([x, z]) => [0, 1].map(n => { const p = propeller(mat, z - .22 - n * .42, 1.18, 4, .12, LINE); p.m.position.x = x; p.way = n ? -1 : 1; return p }))
  return { body, surf, pylons: Array.from({ length: 6 }, () => new Object3D()), flames: [], prop }
}
