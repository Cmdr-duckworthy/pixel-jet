// Three armoured warships on slow loops far off the coast, each between two escorts half its size. Hit one of them and all three ships of that group fight back for a while. Like everything in life.js their place depends only on the time, and explosions already reach everyone, so a room sees the same damage.
// Each hull is five sections: a wrecked one is left as a burning stump, and with three gone the ship breaks in two there and goes down. Their guns are worked by flak.js
import * as THREE from 'three'
import { scene } from './render.js'
import { Build } from './jet.js'
import { hash, clamp } from './height.js'
import { life, box, many, paint } from './life.js'
import { fire, puff } from './fx.js'

const TAU = Math.PI * 2, INK = 0x303048, GREY = 0x9a97ae, SIDE = 0x6f6b84, DARK = 0x5b5872, WOOD = 0xb8a184
const LOOPS = [[2100, -4400, 300, 500, .1], [4350, -2200, 400, 700, .55], [4500, 1000, 300, 500, .8]], BACK = 240, SINK = 30, HARD = 150, LOST = 3
const CUT = [-122, -66, -24, 20, 64, 118], HULL = [[[-122, .6, 16, 2], [-104, 6, 15, -2], [-84, 11, 13.6, -4], [-66, 14, 13, -5]], [[-66, 14, 13, -5], [-24, 16, 12, -5]], [[-24, 16, 12, -5], [20, 16, 12, -5]], [[20, 16, 12, -5], [64, 15, 12, -5]], [[64, 15, 12, -5], [104, 11, 12, -4], [118, 7, 12, 0]]]
const GROUPS = LOOPS.length, WITH = [[-150, 60], [150, 60]], SMALL = .55, MAD = 60 // where the escorts sail next to the big one, how large they are, and how long a group stays angry
// What stands on the deck, for flying into and for hitting: [section, from, to, half width, height]
const DECKS = [[0, -122, -66, 11, 14], [1, -66, -24, 15, 13], [1, -42, -24, 7, 26], [2, -24, 20, 16, 13], [2, -22, -2, 7, 50], [2, 3, 15, 4.5, 38], [3, 20, 64, 15.5, 13], [3, 22, 42, 6.5, 30], [4, 64, 118, 12, 13]]
const whole = CUT.slice(0, 5).map((_, i) => { const b = new Build().loft(HULL[i], GREY, SIDE); for (let k = 1; k < HULL[i].length; k++) { const [z, w, t] = HULL[i][k - 1], [y, v, u] = HULL[i][k]; b.poly([[-w * .45, t + .15, z], [w * .45, t + .15, z], [v * .45, u + .15, y], [-v * .45, u + .15, y]], WOOD) } return b })
const tier = (i, x, y, z, w, h, l, glass) => { box(whole[i], x, y, z, w, h, l, GREY, 0x85829a); if (glass) box(whole[i], x, y + h - 3, z, w + .6, 1.6, l + .6, INK) }
box(whole[0], 0, 13, -82, 11, 2.4, 11, DARK); box(whole[0], 0, 14.5, -106, 3, 1.6, 4, INK)
box(whole[1], 0, 12, -52, 12, 8, 12, GREY, DARK); tier(1, 0, 12, -33, 14, 9, 17); tier(1, 0, 21, -32, 11, 6, 12, true)
tier(2, 0, 12, 0, 20, 7, 38); tier(2, 0, 19, -12, 14, 12, 19, true); tier(2, 0, 31, -12, 10, 9, 14, true); tier(2, 0, 40, -11, 7, 7, 9, true); box(whole[2], 0, 47, -11, 13, 2, 2.4, DARK); box(whole[2], 0, 49, -11, 1, 11, 1, INK); box(whole[2], 0, 55, -11, 8, .8, .8, INK)
whole[2].slab([[-4.5, 4], [4.5, 4], [4.5, 15], [-4.5, 15]], 28, 18, INK, INK).slab([[-4.7, 3.8], [4.7, 3.8], [4.7, 15.2], [-4.7, 15.2]], 32, 3, 0xd9482f, 0xd9482f)
tier(3, 0, 12, 34, 16, 7, 28); tier(3, 0, 19, 32, 11, 9, 14, true); box(whole[3], 0, 28, 32, 1, 16, 1, INK); box(whole[3], 0, 38, 32, 9, .8, .8, INK)
box(whole[4], 0, 12, 82, 11, 2.4, 11, DARK)
const foam = new Build() // white water at the bow and behind
for (const s of [-1, 1]) {
  foam.poly([[s, .7, -126], [s * 14, .7, -76], [s * 19, .7, -72], [s * 4, .7, -128]], 0xf3f8f8).poly([[s * 2, .7, 119], [s * 9, .7, 114], [s * 24, .7, 220]], 0xcfe0e4)
  for (const z of [-14, 8]) box(whole[2], s * 13, 12, z, 4, 3, 4, DARK); for (const z of [30, 48]) box(whole[3], s * 11.5, 12.6, z, 3, 2.6, 9, 0xf4f1e4)
}
const ruin = HULL.map((h, i) => { // burnt out down to a few feet above the water, with plates and girders sticking up
  const b = new Build().loft(h.map(([z, w, t, u], k) => [z, w * .97, 3.5 + hash(i, k, 97) * 3, u]), INK, 0x4a4252), R = k => hash(i, k, 98)
  for (let k = 0; k < 11; k++) { const z = CUT[i] + 5 + R(k) * (CUT[i + 1] - CUT[i] - 10), x = (R(k + 20) - .5) * 18, y = 9 + R(k + 40) * 11, l = (R(k + 60) - .5) * 13; b.poly([[x - 3, 2, z], [x + 3, 2, z + l], [x + 2 + l * .4, y, z + l], [x - 2, y * .7, z - 1]], k % 3 ? 0x4a4252 : DARK) }
  return b
})
const parts = [...whole, ...ruin].map(b => many(b, GROUPS * 3)); for (const o of parts) o.receiveShadow = true
parts.push(many(foam, GROUPS * 3))

// Guns: [section, x, y, z, faces, main battery]. They cannot turn far enough to fire through their own tower
const GUNS = [[0, 0, 15.4, -82, 0, 1], [1, 0, 20, -52, 0, 1], [4, 0, 14.4, 82, Math.PI, 1], [2, -13, 15, 8, -Math.PI / 2, 0], [2, 13, 15, 8, Math.PI / 2, 0]]
const bigTop = new Build().loft([[-9, 6, 5, 0], [-3, 7.5, 6, 0], [8, 7, 6, 0]], GREY, DARK), bigGun = new Build(), smallTop = new Build().loft([[-2.4, 2, 3, 0], [2.4, 2.4, 3, 0]], GREY, DARK), smallGun = new Build()
for (const x of [-3.6, 0, 3.6]) bigGun.loft([[-21, .75, .7, -.7], [2, 1, .9, -.9]], 0x8a8794, INK, x)
for (const x of [-.8, .8]) smallGun.loft([[-9, .35, .35, -.35], [1, .45, .45, -.45]], INK, INK, x)
const tops = [bigTop, smallTop].map(b => b.mesh().geometry), guns3 = [bigGun, smallGun].map(b => b.mesh().geometry), mat = paint
export const KIT = { whole, foam, bigTop, bigGun, smallTop, smallGun, GUNS } // battleship.js builds the player's from the same parts
const still = new THREE.Vector3(), turn = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
function mount(ship, i) { // the big turrets of an escort shoot like the small ones
  const [sec, x, y, z, faces, big] = GUNS[i], main = big && !ship.with, o = new THREE.Group(), top = new THREE.Mesh(tops[big ? 0 : 1], mat), gun = new THREE.Mesh(guns3[big ? 0 : 1], mat); o.scale.setScalar(ship.size)
  gun.position.set(0, big ? 3 : 2, big ? -7 : -1); top.castShadow = gun.castShadow = true; top.add(gun); o.add(top); scene.add(o)
  return { k: `w${ship.i}g${i}`, ship, sec, x, y, z, faces, main, o, top, gun, yaw: faces, up: 0, p: new THREE.Vector3(), v: still, hp: 0, foe: true, ground: true, small: !main, side: 1, cool: 2 + i, left: 0, out: false, back: 600, range: main ? 1300 : 800, blind: big ? 2.3 : 1.9 }
}
// with: where an escort sails, seen from the first ship of its group. lead: that ship. mad: until when the group fights back, kept by the lead
export const fleet = Array.from({ length: GROUPS * 3 }, (_, i) => ({ i, k: 'w' + i, lead: i % GROUPS, with: i < GROUPS ? null : WITH[(i / GROUPS | 0) - 1], size: i < GROUPS ? 1 : SMALL, mad: 0, x: 0, z: 0, a: 0, on: false, dmg: [0, 0, 0, 0, 0], cut: 2, down: -1 }))
export const turrets = fleet.flatMap(s => (s.guns = GUNS.flatMap((g, i) => s.with && (!g[5] || i === 1) ? [] : mount(s, i))))
export const angry = s => s.wild ?? fleet[s.lead].mad > life.t // wild: one of the giants
const wake = s => { fleet[s.lead].mad = life.t + MAD }
export const bearing = (g, look) => { const a = wrap(Math.atan2(look.x, -look.z) - g.ship.a); return Math.abs(wrap(a - g.faces)) > g.blind ? null : a } // null: its own ship is in the way
export function aim(g, look, k) { const a = look && bearing(g, look); g.yaw += wrap((a ?? g.faces) - g.yaw) * k; g.up += ((a === null || !look ? 0 : clamp(Math.asin(g.flip ? -look.y : look.y), g.low ?? 0, 1.3)) - g.up) * k; g.top.rotation.y = g.flip ? g.yaw : -g.yaw; g.gun.rotation.x = g.up }

const local = (s, x, z) => { const dx = x - s.x, dz = z - s.z, c = Math.cos(s.a), n = Math.sin(s.a); return [(dx * c + dz * n) / s.size, (dz * c - dx * n) / s.size] }
const world = (s, x, y, z, out) => { const k = s.size, c = Math.cos(s.a) * k, n = Math.sin(s.a) * k; return out.set(s.x + x * c - z * n, y * k, s.z + x * n + z * c) }
const lost = (s, i) => s.dmg[i] >= HARD * s.size
const at = new THREE.Vector3(), M = new THREE.Matrix4(), T = new THREE.Matrix4(), HIDE = new THREE.Matrix4().makeScale(0, 0, 0)
life.fleet = {
  at(x, y, z) {
    for (const s of fleet) {
      if (!s.on || Math.abs(x - s.x) > 125 || Math.abs(z - s.z) > 125) continue
      const [u, w] = local(s, x, z); for (const [i, a, b, half, h] of DECKS) if (w > a && w < b && Math.abs(u) < half && y < (lost(s, i) ? 5 : h) * s.size) return { kind: 'warship', on: s }
    }
    return null
  },
  strike(p, r, out) { // the nearest section takes the blast, its neighbours half of it if they are close
    for (const s of fleet) {
      if (!s.on || Math.hypot(p.x - s.x, p.z - s.z) > 125 + r) continue
      const [u, w] = local(s, p.x, p.z), far = s.dmg.map((_, i) => Math.min(...DECKS.filter(d => d[0] === i).map(([, a, b, half, h]) => Math.hypot(Math.max(a - w, w - b, 0), Math.max(Math.abs(u) - half, 0), Math.max(p.y / s.size - h, 0)) * s.size))), best = Math.min(...far)
      if (best > r * .5) continue; wake(s)
      const first = far.indexOf(best); let hit = false
      far.forEach((d, i) => {
        if (d > r * .35 && i !== first || lost(s, i)) return
        s.dmg[i] += i === first ? r : r / 2; if (!lost(s, i)) return
        hit = true; const mid = (CUT[i] + CUT[i + 1]) / 2; for (const n of [-12, 12]) { world(s, n * .4, 14, mid + n, at); out.push({ x: at.x, y: at.y, z: at.z, r: 30 * s.size, points: 500 }) }
      })
      const gone = s.dmg.map((_, i) => i).filter(i => lost(s, i)); if (!hit || gone.length < LOST - !!s.with) continue
      s.cut = gone.reduce((a, b) => Math.abs(b - 2) < Math.abs(a - 2) ? b : a); life.dead.set(s.k, life.t + BACK); s.on = false
      ;[-95, -45, 0, 45, 90].forEach((z, i) => { world(s, 0, 12, z, at); out.push({ x: at.x, y: at.y, z: at.z, r: 40 * s.size, points: 800 * s.size, first: i ? '' : 'ship', text: i ? '' : s.with ? 'ESCORT SUNK' : 'WARSHIP SUNK' }) })
    }
  },
  wake,
  step(t, p) {
    for (const s of fleet) {
      const [cx, cz, rx, rz, ph] = LOOPS[s.lead], a = t * 8 / Math.sqrt((rx * rx + rz * rz) / 2) + ph * TAU; let back = life.dead.get(s.k)
      if (back <= t) { life.dead.delete(s.k); back = undefined; renew(s) }
      s.down = back === undefined ? -1 : t - back + BACK; s.on = s.down < 0 && !life.dry
      if (s.on || !s.x) { s.x = cx + Math.sin(a) * rx; s.z = cz - Math.cos(a) * rz; s.a = Math.atan2(Math.cos(a) * rx, -Math.sin(a) * rz); if (s.with) { const [u, w] = s.with, c = Math.cos(s.a), n = Math.sin(s.a); s.x += u * c - w * n; s.z += u * n + w * c } } // a sinking ship stays where it broke
      s.far = Math.hypot(p.x - s.x, p.z - s.z); const d = s.down, bob = Math.sin(t * .5 + s.i * 2) * .5 - .3
      for (let i = 0; i < 5; i++) {
        const dead = lost(s, i), seen = !life.dry && s.far < 2900 && d < SINK && !(d >= 0 && i === s.cut)
        if (!seen) M.copy(HIDE); else {
          M.makeRotationY(-s.a).scale(at.setScalar(s.size)).setPosition(s.x, bob, s.z)
          if (d >= 0) { // each half hangs from its broken end, which goes under first
            const bow = i < s.cut, z = bow ? CUT[s.cut] : CUT[s.cut + 1], u = bow ? d : d * .8, tip = Math.min(1.15, (u / 17) ** 1.7 * .9)
            M.multiply(T.makeTranslation(0, -u * u * .1, z + (bow ? -u : u) * .7)).multiply(T.makeRotationX(bow ? tip : -tip)).multiply(T.makeRotationZ((bow ? .3 : -.4) * tip)).multiply(T.makeTranslation(0, 0, -z))
          }
        }
        parts[i + (dead ? 5 : 0)].setMatrixAt(s.i, M); parts[i + (dead ? 0 : 5)].setMatrixAt(s.i, HIDE)
        for (const g of s.guns) if (g.sec === i) { // the guns ride along
          g.off = dead || d >= 0; g.o.visible = seen && !dead && !life.dead.has(g.k) && (!s.with || s.far < 1500); if (seen) { T.makeTranslation(g.x, g.y, g.z).premultiply(M).decompose(g.o.position, g.o.quaternion, at); g.p.copy(g.o.position); g.p.y += g.main ? 4 : 2 } else g.p.set(s.x, 15, s.z)
        }
      }
    }
    for (const s of fleet) parts[10].setMatrixAt(s.i, s.on && s.far < 2900 ? M.makeRotationY(-s.a).scale(at.setScalar(s.size)).setPosition(s.x, 0, s.z) : HIDE)
    const near = fleet.some(s => s.far < 2900); const close = fleet.some(s => s.far < 800); parts.forEach((o, i) => { o.visible = near && (i < 5 || i > 9 || fleet.some(s => lost(s, i - 5))); o.castShadow = close; o.instanceMatrix.needsUpdate = near })
  },
  burn(dt) { // only for show
    for (const s of fleet) if (s.far < 2400 && s.down < 12) for (let i = 0; i < 5; i++) if (s.dmg[i] > HARD * s.size * .45 && (s.down < 0 || i === s.cut) && Math.random() < dt * (lost(s, i) ? 9 : 3)) {
      world(s, (Math.random() - .5) * 14, lost(s, i) ? 5 : 14, CUT[i] + Math.random() * (CUT[i + 1] - CUT[i]), at)
      puff(at.x, at.y + 4, at.z, (13 + Math.random() * 9) * s.size, 5, Math.random() < .5 ? 0x3a3042 : 0x5a5070, 15); if (lost(s, i)) fire(at.x, at.y, at.z, 4, 9 + Math.random() * 6, .8)
    }
  },
  reset() { fleet.forEach(renew) }
}
function renew(s) { s.dmg.fill(0); s.mad = 0; for (const g of s.guns) life.dead.delete(g.k) }
