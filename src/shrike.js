// Shrike, after two pictures Mitch sent: a long grey nose with a probe, two seats under dark frames, two humps down the back between the engines, squared wings with black tips, and fins that lean out
import { Build, pivot } from './jet.js'
import { arms } from './trio.js'

const LIT = 0xc3c9cd, MID = 0x949ca5, LOW = 0x5c6470, EDGE = 0x23242e, LINE = 0x757e8a, NAVY = 0x222c52, GOLD = 0xe8b050, METAL = 0x80695a, BURNT = 0x4e4038, HOLE = 0x15141c, TEAL = 0x3f9a9c, RED = 0xd9482f
export const SHRIKE = [[LIT, MID, 0xe2e6e8], [NAVY]]
const NOZZLES = [[-1.72, .02, 5.7, 1], [1.72, .02, 5.7, 1], [-.62, .82, 4.5, .74], [.62, .82, 4.5, .74]]
export function shrike(mat) {
  const surf = [], flip = (o, s) => o.map(([x, z]) => [x * s, z]), body = new Build()
    .loft([[-10.2, .03, -.1, -.16], [-8.9, .07, -.05, -.2]], EDGE).loft([[-8.95, .1, -.02, -.24], [-8, .36, .2, -.42], [-6.6, .6, .44, -.58], [-4.6, .8, .58, -.68], [-2.2, .98, .62, -.72], [.5, 1.1, .6, -.72], [4.4, 1, .42, -.5]], LIT, LOW).loft([[-8.97, .12, 0, -.26], [-8.5, .24, .1, -.35]], METAL, BURNT)
    // The canopy: one long dark frame, and two panes that stand out of it
    .loft([[-6.9, .12, .52, .3], [-6.1, .42, .94, .4], [-5.2, .52, 1.2, .5], [-3.6, .54, 1.3, .55], [-2.4, .4, 1.14, .55], [-1.4, .2, .82, .5]], EDGE).loft([[-6.5, .3, .84, .52], [-5.9, .46, 1.05, .52], [-5.2, .54, 1.25, .62]], TEAL, 0x1c3a48).loft([[-4.55, .55, 1.31, .68], [-3.4, .56, 1.35, .7]], TEAL, 0x1c3a48)
    .slab([[-.5, -1.8], [.5, -1.8], [.75, 1.4], [.55, 3.4], [-.55, 3.4], [-.75, 1.4]], -.74, .34, 0xd0762f, 0x9a5228) // the orange under it
  for (const s of [-1, 1]) {
    const fin = side => ([a, y, z]) => [s * (1.95 + a * .5) + y + s * side, .3 + a * .87, z], star = (x, z, y) => body.slab([[-.3, -.2], [.3, -.2], [.3, .2], [-.3, .2]].map(([a, b]) => [s * x + a, z + b]), y, .05, RED).slab([[-.4, -.07], [.4, -.07], [.4, .07], [-.4, .07]].map(([a, b]) => [s * x + a, z + b]), y + .02, .05, GOLD)
    // Intake, and the long shoulder behind it
    body.loft([[-3.5, .62, .5, -.62, .5], [-2.4, .74, .62, -.68], [.4, .84, .6, -.66], [3, .82, .56, -.52], [4.2, .66, .5, -.44]], LIT, LOW, s * 1.62).loft([[-3.56, .56, .42, -.54, .5], [-3.4, .56, .42, -.54, .5]], HOLE, HOLE, s * 1.62).loft([[-3.6, .28, .06, -.32, .3], [-3.5, .28, .06, -.32, .3]], TEAL, TEAL, s * 1.62)
      .slab(flip([[1, -2.6], [2.24, -2.6], [2.24, -2.4], [1, -2.4]], s), .6, .08, LINE).slab(flip([[1.1, .9], [2.3, .9], [2.3, 1.02], [1.1, 1.02]], s), .58, .07, LINE).slab(flip([[1.5, -1.9], [1.95, -1.9], [1.95, -.7], [1.5, -.7]], s), .62, .06, MID)
      // The hump, with an engine of its own
      .loft([[-1.9, .12, .7, .5], [-1.2, .4, 1.1, .5], [.4, .5, 1.34, .5], [2.4, .5, 1.32, .5], [3.6, .42, 1.18, .46]], LIT, MID, s * .62).loft([[-1.94, .14, .74, .5], [-1.6, .3, .94, .5]], HOLE, HOLE, s * .62).loft([[-.4, .47, 1.29, .5], [-.24, .48, 1.32, .5]], LINE, LINE, s * .62).loft([[1.5, .52, 1.37, .5], [1.68, .52, 1.37, .5]], EDGE, EDGE, s * .62)
      // The wing: squared off, black at the tip, a big dark grille behind
      .slab(flip([[2.2, -1.5], [2.7, -.9], [5.5, 2], [5.5, 4.1], [2.2, 3.7]], s), .02, .24, LIT, LOW).edge(flip([[2.2, -1.54], [2.7, -.94], [5.5, 1.96]], s), .2, .02, .28, 0xe2e6e8, MID).slab(flip([[5.2, 1.66], [5.75, 2.3], [5.75, 4.4], [5.2, 4.2]], s), .02, .32, EDGE)
      .slab(flip([[3.1, 1.5], [4.95, 2.3], [4.95, 3.7], [3.1, 3.4]], s), .13, .06, EDGE)
    for (let i = 0; i < 4; i++) body.slab(flip([[3.22, 1.72 + i * .42], [4.84, 2.36 + i * .34], [4.84, 2.56 + i * .34], [3.22, 1.96 + i * .42]], s), .15, .06, LINE)
    star(2.9, .35, .15)
    // Canards behind the intakes, a little raised
    surf.push({ m: pivot(new Build().slab(flip([[2.1, -3], [3.9, -1.6], [3.95, -1], [2.1, -1.5]], s), 0, .13, LIT, MID, ([x, y, z]) => [x, y + .42 + (Math.abs(x) - 2.1) * .28, z]).slab(flip([[3.6, -1.86], [3.98, -1.58], [4, -.95], [3.62, -1.04]], s), 0, .17, EDGE, EDGE, ([x, y, z]) => [x, y + .42 + (Math.abs(x) - 2.1) * .28, z]).mesh(mat), 0, .42, -2.2), pitch: .4 })
    // Fins: grey outside, dark blue with gold inside
    body.slab([[0, 2.2], [2.9, 4.6], [2.9, 5.7], [.4, 5.4], [0, 4.9]], 0, .15, LIT, LIT, fin(.05)).slab([[.15, 2.45], [2.92, 4.7], [2.92, 5.72], [.5, 5.42], [.15, 4.9]], 0, .12, NAVY, NAVY, fin(-.06)).slab([[1.5, 3.72], [1.72, 3.9], [1.72, 5.5], [1.5, 5.48]], 0, .15, GOLD, GOLD, fin(-.08)).slab([[2.1, 4.3], [2.24, 4.4], [2.24, 5.6], [2.1, 5.58]], 0, .15, GOLD, GOLD, fin(-.08)).slab([[2.7, 4.4], [3, 4.64], [3, 5.8], [2.7, 5.74]], 0, .3, EDGE, EDGE, fin(0))
    for (const x of [3, 3.7, 4.4]) body.slab(flip([[x - .06, .9], [x + .06, .9], [x + .06, 2.8], [x - .06, 2.8]], s), -.22, .3, LOW)
    surf.push({ m: pivot(new Build().slab(flip([[2.3, 3.72], [5.1, 4.06], [5.1, 4.6], [2.3, 4.5]], s), .02, .15, MID, LOW).mesh(mat), 0, .02, 3.9), pitch: -.35, roll: s * .45 })
  }
  const jets = new Build(); for (const [x, y, z, k] of NOZZLES) for (const [z0, r0, z1, r1, c] of [[-1.7, .66, -1.1, .72, LINE], [-1.1, .72, -.5, .74, METAL], [-.5, .76, -.38, .76, EDGE], [-.38, .72, .3, .56, BURNT], [.28, .48, -.5, .3, HOLE]]) for (let i = 0; i < 10; i++) { const P = (i, r, d) => [x + Math.sin(i * Math.PI / 5) * r * k, y + Math.cos(i * Math.PI / 5) * r * k, z + d * k]; jets.poly([P(i, r0, z0), P(i + 1, r0, z0), P(i + 1, r1, z1), P(i, r1, z1)], i % 2 && c === METAL ? BURNT : c) }
  surf.push({ m: pivot(jets.mesh(mat), 0, .3, 4), tilt: true })
  return { body, surf, pylons: arms([[3, -.55, 1.5], [3.7, -.55, 1.9], [4.4, -.55, 2.3]], .8), flames: NOZZLES.map(([x, y, z, k]) => [x, z - .2, k, 1, 1, y]), swing: 4 }
}
