// What a Stray is made of, all of it out of one number: see strays.js
import { Build, pivot } from './jet.js'
import { arms } from './trio.js'
import { JETS } from './flight.js'
import { hash } from './height.js'

const SKINS = [[0xd9c7a0, 0xa88f6a, 0x5f5346, 0xb8452e], [0x7fa6a0, 0x54807c, 0x2f4a50, 0xf0b850], [0xb9a4cc, 0x86709f, 0x4a3d62, 0xf0d8a0], [0xc9ced6, 0x8f97a6, 0x4d5468, 0x3f7a98], [0x8a9a5a, 0x66743f, 0x3c4632, 0xe8dcc0], [0xd98a5a, 0xa8603c, 0x54342e, 0x4fa0a0], [0x4a5270, 0x353b56, 0x20243a, 0xe07850], [0xe6d8d0, 0xb7a29c, 0x6c5a60, 0x7a3f6a]]
// Everything about one of them. wing: straight, swept, delta, swept forwards or two pairs. fin: one, two, a V or none. n: engines
export function plan(id) {
  const r = n => hash(id, n, 951), pick = (n, k) => Math.floor(r(n) * k), big = r(1), wing = pick(2, 5), fin = pick(3, 4), n = 1 + pick(4, 3), span = 4.2 + r(5) * 2.2, long = 5 + r(6) * 2.2, wide = .75 + big * .7, tall = .7 + r(7) * .5, dip = (r(8) - .4) * .35
  return { id, wing, fin, n, span, long, wide, tall, dip, skin: SKINS[pick(9, SKINS.length)], canard: wing < 4 && r(10) < .4, spec: {
    stand: 1.7, thrust: 1.8 + r(11) * 1.5, roll: 1.9 - big * .9 - (span - 4.2) * .15, pitch: .85 + r(12) * .6, slick: .1 + r(13) * .15, hyper: Math.round(420 + r(14) * 520), nimble: +(1.35 - big * .55).toFixed(2), cruise: 260, orbit: true, drift: r(15) < .5, vector: r(16) < .35 ? 1 : 0, tip: [span, dip * span, wing === 3 ? -1.4 : 2] } }
}
let now = plan(0)
export const turn = id => { now = plan(id); Object.assign(JETS[33], now.spec); return now }
export function strayShape(mat) {
  const { wing, fin, n, span, long: L, wide: w, tall: h, dip, skin: [LIT, MID, LOW, SPOT], canard } = now, surf = [], LINE = 0x242133, lean = ([x, y, z]) => [x, y + Math.abs(x) * dip, z]
  const body = new Build().loft([[-L, .12, .1, -.12], [-L * .72, w * .55, h * .6, -.45], [-L * .25, w, h, -.7], [L * .35, w * 1.05, h * .95, -.7], [L * .8, w * .8, h * .6, -.5]], LIT, LOW).loft([[-L * .3, w + .03, h * .3, -.1], [L * .3, w * 1.08, h * .3, -.1]], SPOT)
    .loft([[-L * .68, .2, h * .62, .3], [-L * .52, .5, h * .75 + .55, .4], [-L * .3, .52, h + .5, .5], [-L * .1, .2, h, .6]], 0x5fa8b4, 0x34507a)
  for (const s of [-1, 1]) {
    const m = o => o.map(([x, z]) => [x * s, z]), a = w * .8, set = [[[a, -1.2], [span, -.5], [span, .9], [a, 1.6]], [[a, -2], [span, 1.6], [span, 2.8], [a, 1.8]], [[a, -2.8], [span, 2.4], [span, 3.2], [a, 3.2]], [[a, .2], [span, -2.2], [span, -1], [a, 2.8]], [[a, .8], [span, 1.6], [span, 2.8], [a, 2.6]]][wing], [[, z0], [, z1], [, z2]] = set
    body.slab(m(set), 0, .22, LIT, LOW, lean).slab(m([[span - .7, z1 + (z0 - z1) * .12], [span + .02, z1 - .03], [span + .02, z2 + .02], [span - .7, z2]]), 0, .27, SPOT, SPOT, lean)
    if (wing === 4) body.slab(m([[a * .8, -L * .55], [span * .8, -L * .5], [span * .8, -L * .5 + .9], [a * .8, -L * .55 + 1.3]]), .15, .18, LIT, LOW, lean)
    if (canard) surf.push({ m: pivot(new Build().slab(m([[a * .8, -L * .5], [2.3, -L * .4], [2.3, -L * .4 + .5], [a * .8, -L * .5 + .9]]), .15, .14, MID, LOW).mesh(mat), 0, .15, -L * .45), pitch: .35 })
    surf.push({ m: pivot(new Build().slab(m([[a + .3, set[3][1] - .1], [span * .8, z2 - .15], [span * .8, z2 + .4], [a + .3, set[3][1] + .6]]), 0, .12, MID, LOW, lean).mesh(mat), 0, 0, (set[3][1] + z2) / 2), pitch: -.3, roll: s * .4 })
    if (fin && fin < 3) { const x = s * w * .75, X = x + s * (fin === 2 ? 1.6 : .15), z = L * .45; body.poly([[x, h * .5, z], [X, h + 2, z + 1.5], [X, h + 2, z + 2.3], [x, h * .5, L * .82]], s > 0 ? LIT : MID).poly([[x + s * .16, h * .4, z], [X, h + 1.98, z + 1.5], [X, h + 1.98, z + 2.3], [x + s * .16, h * .4, L * .82]], MID) }
  }
  if (!fin) body.poly([[.1, h * .7, L * .3], [.05, h + 2.4, L * .7], [.05, h + 2.4, L * .92], [.1, h * .4, L * .8]], LIT).poly([[-.1, h * .7, L * .3], [-.05, h + 2.4, L * .7], [-.05, h + 2.4, L * .92], [-.1, h * .4, L * .8]], MID).poly([[.1, h * .7, L * .3], [.05, h + 2.4, L * .7], [-.05, h + 2.4, L * .7], [-.1, h * .7, L * .3]], SPOT)
  const out = n < 2 ? [0] : n < 3 ? [-w * .55, w * .55] : [-w - .7, 0, w + .7]; for (const x of out) body.loft([[L * (n > 2 && x ? .1 : .6), .42, .4, -.42], [L * .86, .5, .46, -.5], [L * .92, .4, .36, -.4]], MID, LINE, x)
  return { body, surf, pylons: arms([[w + .7, -.5, .4], [w + 1.4, -.5 + dip, .8], [w + 2.1, -.5 + dip * 2, 1.2]], .55), flames: out.map(x => [x, L * .92, n > 1 ? .7 : 1, 1, 1, -.03]), low: -.03 }
}
export const strayTones = () => [now.skin.slice(0, 3), [now.skin[3]]], strayGear = () => [[0, -now.long * .55, .3, .22, 0, .16], [Math.min(1.5, now.wide + .3), 1.2, .42, .3]]

