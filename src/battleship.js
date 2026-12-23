// The battleship the player can sail: the hull and guns of the computer's warships (fleet.js) at three quarters of the size.
import * as THREE from 'three'
import { scene } from './render.js'
import { Build, makeMat, primed } from './jet.js'
import { KIT } from './fleet.js'

const K = .75, MAIN = KIT.GUNS.filter(g => g[5]), SIDE = KIT.GUNS.filter(g => !g[5]), wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
export const SHIP = { ship: true, size: 3.5, max: 46, accel: 5, turn: .3, slew: .8, len: 90, wide: 12, high: 36, gun: 18, cool: 2.4, blast: 1.05, power: 2, eye: 16, turrets: MAIN.map(([, , y, z, faces]) => [(y + 3) * K, z * K, faces, 2.3]) }
const put = (b, k, x = 0, y = 0, z = 0) => { for (let i = 0; i < k.p.length; i += 3) b.p.push(k.p[i] + x, k.p[i + 1] + y, k.p[i + 2] + z); b.c.push(...k.c); return b }
export function shipModel(m = makeMat(0xffffff)) {
  const o = new THREE.Group(), s = new THREE.Group(), hull = new Build(), foam = KIT.foam.mesh(m); for (const b of KIT.whole) put(hull, b); s.scale.setScalar(K); s.add(hull.mesh(m), foam); o.add(s)
  const guns = [...MAIN, ...SIDE].map(([, x, y, z, faces, main]) => {
    const top = new THREE.Group(), gun = new THREE.Group(), barrel = (main ? KIT.bigGun : KIT.smallGun).mesh(m); gun.position.set(0, main ? 3 : 2, main ? -7 : -1); gun.add(barrel); top.add((main ? KIT.bigTop : KIT.smallTop).mesh(m), gun)
    top.position.set(x, y, z); top.rotation.y = -faces; s.add(top); return { top, gun, barrel, faces, blind: main ? 2.3 : 1.9, main, yaw: faces, up: 0 }
  })
  o.visible = false; o.renderOrder = 2; scene.add(o); let recoil = 0; const v = new THREE.Vector3(), q = new THREE.Quaternion()
  function pose(f) {
    o.position.copy(f.pos); o.quaternion.copy(f.q); v.set(0, 0, -1).applyQuaternion(f.mount.q).applyQuaternion(q.copy(f.q).invert()); recoil *= .93
    const yaw = Math.atan2(v.x, -v.z), up = Math.asin(THREE.MathUtils.clamp(v.y, -1, 1))
    for (const g of guns) { // one that would have to fire through its own tower turns back and waits
      const on = Math.abs(wrap(yaw - g.faces)) < g.blind; g.yaw += THREE.MathUtils.clamp(wrap(wrap((on ? yaw : g.faces) - g.faces) - wrap(g.yaw - g.faces)), -.05, .05); g.up += ((on ? Math.max(up, -.04) : 0) - g.up) * .1
      g.top.rotation.y = -g.yaw; g.gun.rotation.x = g.up; if (g.main) g.barrel.position.z = on ? recoil : 0
    }
    const way = Math.min(1, (f.speed ?? 0) / SHIP.max); foam.visible = way > .06; foam.scale.set(.5 + way * .5, 1, 1)
  }
  return primed({ o, turret: guns[0].top, pose, park() {}, stand: 0, big: 7, fire: () => { recoil = 6 }, material: m }, [0x9a97ae, 0x6f6b84, 0x85829a], [0xd9482f])
}
