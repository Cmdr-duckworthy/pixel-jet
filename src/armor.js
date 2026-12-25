import * as THREE from 'three'
import { scene } from './render.js'
import { Build, makeMat, primed } from './jet.js'
import { shipModel, SHIP } from './battleship.js'
import { footModel, FOOT } from './foot.js'
import { AFTER } from './roster.js'

// Two tanks built from the same kit: hull profile, track runs, turret, gun
const LOOK = [
  { deck: 0x9aa35c, side: 0x6f7a46, low: 0x474d34, dark: 0x2c2b3c, trim: 0xd9482f, L: 4.6, W: 2.35, tw: 1.15, wheels: 6, turret: [[-1.5, -2.5], [1.5, -2.5], [2.1, -.9], [2, 2.1], [-2, 2.1], [-2.1, -.9]], ty: 2.35, th: 1.35, barrel: 6.6, bore: .24, tz: .2 },
  { deck: 0xe3bf8c, side: 0xb98f63, low: 0x7a5c48, dark: 0x3a3248, trim: 0x4d7792, L: 3.7, W: 1.95, tw: .85, wheels: 4, turret: [[-.8, -1.7], [.8, -1.7], [1.5, -.4], [1.3, 1.5], [-1.3, 1.5], [-1.5, -.4]], ty: 2.05, th: 1.05, barrel: 5.4, bore: .15, tz: .7 },
]
const swap = ([x, y, z]) => [y, x, z] // lets slab() extrude a side profile of [height, z] across the hull
export function tankModel(kind, m = makeMat(0xffffff)) {
  if (kind === 9) return shipModel(m)
  if (kind === AFTER - 2) return footModel(m)
  const k = LOOK[kind], { L, W } = k, o = new THREE.Group(), turret = new THREE.Group(), gun = new THREE.Group()
  const hull = new Build()
    .slab([[.7, -L * .93], [1.35, -L * 1.02], [k.ty, -L * .55], [k.ty, L * .86], [1.7, L], [.7, L * .9]], 0, W * 1.7, k.deck, k.side, swap)
    .slab([[k.ty, L * .2], [k.ty + .16, L * .24], [k.ty + .16, L * .82], [k.ty, L * .84]], 0, W * 1.25, k.low, k.low, swap)
  for (const s of [-1, 1]) {
    hull.slab([[.15, -L * .7], [1.15, -L * 1.06], [1.75, -L * .95], [1.75, L * .95], [1.15, L * 1.03], [.15, L * .72]], s * W, k.tw * .8, k.dark, k.dark, swap)
      .slab([[1.72, -L], [1.95, -L * .94], [1.95, L * .96], [1.72, L]], s * W, k.tw * 1.12, k.deck, k.side, swap)
    for (let i = 0; i < k.wheels; i++) {
      const z = (i / (k.wheels - 1) - .5) * L * 1.35, r = Math.min(.66, L * .6 / k.wheels), ring = r => Array.from({ length: 8 }, (_, a) => [.72 + Math.sin(a * Math.PI / 4) * r, z + Math.cos(a * Math.PI / 4) * r])
      hull.slab(ring(r), s * (W + k.tw * .42), .12, k.low, k.side, swap).slab(ring(r * .4), s * (W + k.tw * .5), .12, k.deck, k.deck, swap)
    }
    hull.slab([[1.5, -L * .99], [1.72, -L * .96], [1.72, -L * .9], [1.5, -L * .93]], s * W * .6, .4, 0xffe9a0, 0xffe9a0, swap) // lamps
  }
  const grow = (pts, f) => pts.map(([x, z]) => [x * f, z * f])
  const T = new Build(), base = k.turret, top = grow(base, .78)
  for (let i = 0; i < base.length; i++) { const j = (i + 1) % base.length; T.poly([[base[i][0], 0, base[i][1]], [base[j][0], 0, base[j][1]], [top[j][0], k.th, top[j][1]], [top[i][0], k.th, top[i][1]]], i < 1 ? k.deck : k.side) }
  T.poly(top.map(([x, z]) => [x, k.th, z]), k.deck)
  T.slab([[-.95, .2], [-.2, .2], [-.2, 1], [-.95, 1]], k.th + .16, .32, k.side, k.low).slab([[.35, .3], [.85, .3], [.85, .8], [.35, .8]], k.th + .22, .4, k.low, k.dark)
    .slab([[-1.1, k.turret[3][1]], [1.1, k.turret[3][1]], [1.1, k.turret[3][1] + .7], [-1.1, k.turret[3][1] + .7]], k.th * .45, k.th * .6, k.low, k.dark) // bustle
    .slab([[.95, 1.2], [1.02, 1.2], [1.02, 1.27], [.95, 1.27]], k.th + 1.3, 2.4, k.dark)
    .slab([[-.5, 1.5], [.5, 1.5], [.5, 1.9], [-.5, 1.9]], k.th * .5 + .5, .1, k.trim)
  if (kind) for (const s of [-1, 1]) T.slab([[s * 1.35, -.9], [s * 1.95, -.9], [s * 1.95, .9], [s * 1.35, .9]], .75, .6, k.trim, k.low) // launcher boxes on the light tank
  const b = k.bore, zf = k.turret[0][1]
  const G = new Build().loft([[zf - .35, .5, .42, -.42], [zf + .5, .6, .5, -.45]], k.side, k.low)
    .loft([[zf - k.barrel, b, b, -b], [zf, b * 1.15, b * 1.15, -b * 1.15]], k.deck, k.side)
    .loft([[zf - k.barrel - .05, b * 1.7, b * 1.5, -b * 1.5], [zf - k.barrel + .8, b * 1.7, b * 1.5, -b * 1.5]], k.dark)
    .loft([[zf - k.barrel * .55, b * 1.5, b * 1.5, -b * 1.5], [zf - k.barrel * .4, b * 1.5, b * 1.5, -b * 1.5]], k.side, k.low)
  const barrel = G.mesh(m); gun.position.y = k.th * .48; gun.add(barrel)
  turret.position.set(0, k.ty, k.tz); turret.add(T.mesh(m), gun)
  const N = 22, lugs = new THREE.InstancedMesh(new THREE.BoxGeometry(k.tw * 1.02, .16, .34), m.clone(), N * 2) // moving track links
  lugs.material.vertexColors = false; lugs.material.color.set(0x57506a); lugs.frustumCulled = false; lugs.material.onBeforeCompile = m.onBeforeCompile
  o.add(hull.mesh(m), lugs, turret); o.visible = false; o.renderOrder = 2; scene.add(o)
  const flat = L * .78, R = .82, half = 2 * flat + Math.PI * R, d = new THREE.Object3D(), v = new THREE.Vector3(), iq = new THREE.Quaternion()
  let recoil = 0
  function pose(f) {
    o.position.copy(f.pos); o.quaternion.copy(f.q)
    v.set(0, 0, -1).applyQuaternion(f.mount.q).applyQuaternion(iq.copy(f.q).invert())
    turret.rotation.y = Math.atan2(-v.x, -v.z); gun.rotation.x = Math.asin(THREE.MathUtils.clamp(v.y, -1, 1))
    recoil *= .86; barrel.position.z = recoil
    for (const [i, s] of [-1, 1].entries()) for (let j = 0; j < N; j++) {
      let u = ((j / N * 2 * half + (i ? f.right : f.left)) % (2 * half) + 2 * half) % (2 * half); const a = u < half ? 0 : 1; u -= a * half // stadium loop, front to back underneath
      const S = a ? -1 : 1, z = u < 2 * flat ? S * (u - flat) : S * (flat + Math.sin((u - 2 * flat) / R) * R), y = u < 2 * flat ? .95 - S * R : .95 - S * Math.cos((u - 2 * flat) / R) * R
      d.position.set(s * W, y, z); d.rotation.x = u < 2 * flat ? 0 : -(u - 2 * flat) / R; d.updateMatrix(); lugs.setMatrixAt(i * N + j, d.matrix)
    }
    lugs.instanceMatrix.needsUpdate = true
  }
  return primed({ o, turret, pose, park() {}, stand: 0, fire: () => { recoil = 1.5 }, material: m }, [k.deck, k.side, k.low], [k.trim])
}
export const TANKS = [ // heavy: slow, thick, big gun. light: quick, thin, fast reload
  { max: 40, accel: 20, turn: .95, slew: 1.15, len: 4.4, wide: 2.6, high: 3.1, gun: 9, cool: 1.1, blast: 1, rams: true },
  { max: 66, accel: 36, turn: 1.5, slew: 2.1, len: 3.5, wide: 2.1, high: 2.6, gun: 7, cool: .55, blast: .72, rams: false },
]
TANKS[9] = SHIP // the battleship is ride 11, and everything that asks for a tank asks for ride - 2
TANKS[AFTER - 2] = FOOT // and somebody on foot is ride AFTER, always the last
