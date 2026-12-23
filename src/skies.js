// Others in the air: hot air balloons by day, small propeller planes, and now and then an airliner far above, drawing its trail. All of them follow the time alone.
import * as THREE from 'three'
import { scene, clock, NOISE, SKY, skyUniform } from './render.js'
import { Build } from './jet.js'
import { box, many, gone } from './life.js'
import { height, hash, ss } from './height.js'

const TAU = Math.PI * 2, M = new THREE.Matrix4(), T = new THREE.Matrix4(), col = new THREE.Color(), CREAM = 0xf3e4cf
const memo = f => { const m = new Map(); return (a, b) => { const k = a + ',' + b; if (!m.has(k)) { if (m.size > 200) m.clear(); m.set(k, f(a, b)) } return m.get(k) } }

const BALLOONS = 14, CELL = 2300, bag = new Build() // the basket hangs at the origin
{ const N = 10, prof = [[.9, 5], [4.5, 9], [8.2, 15], [9.4, 20.5], [8, 26], [4.4, 29.6], [.2, 30.8]], q = (i, [r, y]) => [Math.cos(i / N * TAU) * r, y, Math.sin(i / N * TAU) * r]
  for (let i = 0; i < N; i++) for (let k = 0; k < prof.length - 1; k++) bag.poly([q(i, prof[k]), q(i + 1, prof[k]), q(i + 1, prof[k + 1]), q(i, prof[k + 1])], i % 2 ? 0xffffff : k % 3 === 2 ? 0x8b8396 : 0xc5cad6)
  box(bag, 0, 0, 0, 2.6, 2, 2.6, 0xb98f63, 0x906752); for (const x of [-1, 1]) for (const z of [-1, 1]) box(bag, x, 2, z, .18, 3.6, .18, 0x5b393f) }
const balloons = many(bag, BALLOONS), DYE = [0xf08a50, 0xffe9a0, 0x7cc7c4, 0xe0603c, 0xf9f4f3, 0xb295a7], group = memo((a, b) => {
  if (hash(a, b, 150) > .5) return []
  return Array.from({ length: 2 + hash(a, b, 151) * 3 | 0 }, (_, i) => { const x = (a + .2 + hash(a, b, 152 + i) * .6) * CELL, z = (b + .2 + hash(b, a, 152 + i) * .6) * CELL; let g = 0; for (let k = 0; k < 8; k++) g = Math.max(g, height(x + Math.cos(k) * 130, z + Math.sin(k) * 130)); return { k: `b${a},${b},${i}`, x, z, g, y: g + 70 + hash(a + i, b, 158) * 110, id: hash(a, b + i, 159) } }).filter(o => o.g < 260)
})
balloons.setColorAt(0, col.set(0))
// Propeller planes on a wide circle, high enough for the hills under it
const PLANES = 9, WIDE = 2900, prop = new Build().loft([[-4.6, .7, .7, -.6], [-1.5, 1, 1.1, -.9], [1.5, .8, 1, -.7], [6, .2, .5, 0]], 0xffffff, 0xdbd2d0); box(prop, 0, 1, -.6, 1.3, .9, 2, 0x303048); box(prop, 0, 2, -.6, 14, .3, 2.4, 0xffffff); for (const s of [-1, 1]) { box(prop, s * 5.8, 1.98, -.6, 1.6, .4, 2.5, 0xd9482f); box(prop, s * 3, .3, -.4, .2, 1.8, .2, 0x303048); box(prop, s * 1.1, -1.6, -1.2, .4, 1.2, 1.2, 0x303048) } box(prop, 0, .3, 5.4, 5, .25, 1.5, 0xffffff); prop.poly([[0, .4, 4.4], [0, 2.8, 5.8], [0, 2.8, 6.8], [0, .3, 6.6]], 0xd9482f)
const planes = many(prop, PLANES), spin = many(box(box(new Build(), 0, -2, 0, .35, 4, .15, 0x303048), 0, -.3, 0, .7, .7, .5, 0xd9482f), PLANES); planes.setColorAt(0, col.set(0)); spin.castShadow = false
const circle = memo((a, b) => { if (hash(a, b, 160) > .62) return null; const x = (a + .3 + hash(a, b, 161) * .4) * WIDE, z = (b + .3 + hash(a, b, 162) * .4) * WIDE, r = 420 + hash(a, b, 163) * 330; let g = 0; for (let i = 0; i < 24; i++) g = Math.max(g, height(x + Math.sin(i / 24 * TAU) * r, z - Math.cos(i / 24 * TAU) * r)); return g > 330 ? null : { k: `p${a},${b}`, x, z, r, y: g + 85 + hash(a, b, 164) * 70, id: hash(a, b, 165), n: 100 + Math.floor(hash(a, b, 165) * 1e6), p: new THREE.Vector3(), low: 0, way: hash(a, b, 166) < .5 ? -1 : 1 } })

// The airliner: one to every stretch of a lane, so there is something up there about a third of the time
const LANE = 5800, APART = 20000, HIGH = 1350, V = 130, TRAIL = 2400
const big = new Build().loft([[-34, .4, 1, -1], [-29, 3, 2.6, -2.6], [18, 3.2, 3, -2.8], [34, .6, 2.6, .8]], 0xf9f4f3, 0xc5cad6).slab([[2.6, -10], [31, 8], [31, 12], [2.6, 5]], -1.2, .8, 0xe6e9f2, 0x8a8fa8).slab([[-2.6, -10], [-31, 8], [-31, 12], [-2.6, 5]], -1.2, .8, 0xe6e9f2, 0x8a8fa8).slab([[.6, 25], [11, 32], [11, 35], [.6, 32]], 1.6, .5, 0xe6e9f2, 0x8a8fa8).slab([[-.6, 25], [-11, 32], [-11, 35], [-.6, 32]], 1.6, .5, 0xe6e9f2, 0x8a8fa8).poly([[0, 2, 22], [0, 13, 32], [0, 13, 36], [0, 2, 33]], 0x4d7792); for (const s of [-1, 1]) big.loft([[-6, 1.6, 1.4, -1.8], [1, 1.2, 1, -1.4]], 0xdbd2d0, 0x8a8fa8, s * 11)
const liner = big.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, flatShading: true, fog: false, emissive: 0x34344a })); liner.visible = false; scene.add(liner)
const strip = new THREE.PlaneGeometry(1, TRAIL, 1, 1).rotateX(-Math.PI / 2).translate(0, 0, TRAIL / 2), trail = new THREE.InstancedMesh(strip, new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, uniforms: { sky: skyUniform },
  vertexShader: `varying vec2 q;varying float d;void main(){q=vec2(position.x*2.,position.z/${TRAIL}.);vec3 p=position;p.x=p.x*(5.+q.y*24.)+(instanceMatrix[3].x>0.?1.:-1.)*11.;p.z+=8.;vec4 m=modelViewMatrix*vec4(p,1.);d=length(m.xyz);gl_Position=projectionMatrix*m;}`,
  fragmentShader: `varying vec2 q;varying float d;${NOISE}${SKY}\nvoid main(){if(bayer(gl_FragCoord.xy)>(1.-q.y)*(1.-q.x*q.x*.7)*(1.-smoothstep(2600.,3700.,d)))discard;gl_FragColor=vec4(mix(pow(sky[7],vec3(2.2)),vec3(1.),.6*sky[12].y),1.);}` }), 2)
trail.setMatrixAt(0, M.makeTranslation(1, 0, 0)); trail.setMatrixAt(1, M.makeTranslation(-1, 0, 0)); trail.frustumCulled = false; trail.renderOrder = 1; liner.add(trail)
export const skies = { flying: [], balloons, planes, liner, group, circle, HIGH }

let was = 0
// flying: the propeller planes, for storm.js to strike. Without power the propeller stops and the plane sinks, then climbs back to its circle
export function stepSkies(t, p, things) {
  const ease = 1 - Math.exp(-Math.max(0, Math.min(.1, t - was)) * .9); was = t; skies.flying.length = 0
  let n = 0; const up = 1 - ss(.45, .65, clock.dark) * 1, calm = 1 - ss(.3, .6, clock.storm) // down before dark and before a storm
  if (up * calm > .02) for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const o of group(Math.floor(p.x / CELL) + i, Math.floor(p.z / CELL) + j)) {
    if (n >= BALLOONS || gone(o.k)) continue
    const a = t * .012 + o.id * TAU, x = o.x + Math.cos(a) * 110, z = o.z + Math.sin(a) * 110, y = o.g + (o.y - o.g) * up * calm + Math.sin(t * .2 + o.id * 9) * 5, s = Math.min(1, up * calm * 3); if (Math.hypot(x - p.x, z - p.z) > 2600) continue
    M.makeRotationY(o.id * 9 + t * .03).scale(col2.set(s, s, s)).setPosition(x, y, z); balloons.setMatrixAt(n, M); balloons.setColorAt(n++, col.set(DYE[o.id * 60 % DYE.length | 0])); things.push({ k: o.k, kind: 'balloon', x, y, z, w: 7.5, h: 30, back: 120, boom: 9, frail: true })
  }
  let m = 0
  for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) {
    const o = circle(Math.floor(p.x / WIDE) + i, Math.floor(p.z / WIDE) + j); if (!o || gone(o.k)) continue
    const out = o.cut > 0; o.low += ((out ? 26 : 0) - o.low) * ease
    const a = t * 46 / o.r * o.way + o.id * TAU, x = o.x + Math.sin(a) * o.r, z = o.z - Math.cos(a) * o.r, y = o.y + Math.sin(t * .3 + o.id * 20) * 6 - o.low, h = a + o.way * Math.PI / 2; if (Math.hypot(x - p.x, z - p.z) > 2600) continue
    M.makeRotationY(-h).multiply(T.makeRotationZ(-o.way * .22)); if (out) M.multiply(T.makeRotationX(-.13)); M.setPosition(x, y, z); planes.setMatrixAt(m, M); planes.setColorAt(m, col.set([0xf0b850, 0xf9f4f3, 0x7cc7c4, 0xf08a50][o.id * 40 % 4 | 0]))
    spin.setMatrixAt(m++, M.multiply(T.makeRotationZ(out ? .5 : t * 41 % TAU).setPosition(0, 0, -4.8))); skies.flying.push({ k: o.n, p: o.p.set(x, y, z), o }); things.push({ k: o.k, kind: 'plane', x, y: y - 2, z, w: 5, h: 5, back: 100, boom: 14, frail: true })
  }
  for (const [o, k] of [[balloons, n], [planes, m], [spin, m]]) { o.count = k; o.visible = k > 0; o.instanceMatrix.needsUpdate = k > 0; if (o.instanceColor) o.instanceColor.needsUpdate = k > 0 }
  const l = Math.round(p.z / LANE), way = l % 2 ? -1 : 1, s = t * V * way + hash(l, 3, 167) * APART, x = s + Math.round((p.x - s) / APART) * APART, k = 'a' + l
  liner.visible = Math.hypot(x - p.x, l * LANE - p.z) < 3600 && !gone(k)
  if (liner.visible) { liner.position.set(x, HIGH, l * LANE); liner.rotation.y = -way * Math.PI / 2; things.push({ k, kind: 'airliner', x, y: HIGH - 4, z: l * LANE, w: 20, h: 14, back: 150, boom: 34, frail: false }) }
}
const col2 = new THREE.Vector3()
