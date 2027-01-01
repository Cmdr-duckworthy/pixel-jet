// Every landing on an airstrip leaves two black streaks where its wheels met the ground. The last forty stay, also after a reload
import * as THREE from 'three'
import { scene } from './render.js'
import { ground } from './world.js'
import { baseDist } from './height.js'
import { HIGH } from './flight.js'
import { saved, save } from './touch.js'

const KEEP = 40, TRACK = 1.5, FULL = Math.PI * 2
const o = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshLambertMaterial({ color: 0x2b2838, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4, side: THREE.DoubleSide })); o.receiveShadow = true; o.frustumCulled = false; o.visible = false; scene.add(o)
let drawn = null // the list that is on the ground now: another save has another one
function lay(list) {
  const at = []
  for (const [x, z, a, long] of list) { const sin = Math.sin(a), cos = Math.cos(a), y = ground(x, z) + .07, p = (s, n) => [x + cos * s + sin * n, y, z + sin * s - cos * n]
    for (const s of [-TRACK, TRACK]) { const q = [p(s - .1, 0), p(s + .1, 0), p(s + .34, long * .2), p(s + .26, long * .7), p(s + .05, long), p(s - .05, long), p(s - .26, long * .7), p(s - .34, long * .2)]; for (let i = 1; i < 7; i++) at.push(...q[0], ...q[i], ...q[i + 1]) } }
  o.geometry.dispose(); o.geometry = new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(at, 3)).setAttribute('normal', new THREE.Float32BufferAttribute(at.map((_, i) => +(i % 3 === 1)), 3))
}
export function streak(f) { // the wheels touch down
  if (baseDist(f.pos.x, f.pos.z)) return
  const a = (Math.atan2(f.vel.x, -f.vel.z) + FULL) % FULL; (saved.rubber ??= []).push([f.pos.x, f.pos.z, a, 7 + f.speed * .14].map(n => +n.toFixed(2))); if (saved.rubber.length > KEEP) saved.rubber.shift(); drawn = null; save()
}
export function showRubber(p) {
  const list = saved.rubber; if (!(o.visible = !!list?.length && p.y < HIGH)) return
  if (drawn !== list) { drawn = list; lay(list) }
}
