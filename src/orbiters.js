// The stations the rocket has put up: each delivery is a small one of its own, on its own way round above the home region. Like Halo, where they are depends on the time alone.
// main.js calls stepOrbiters() once per step after stepStation(), and drawOrbiters() once per picture
import * as THREE from 'three'
import { scene, camera, clock } from './render.js'
import { HIGH } from './flight.js'
import { aloft } from './lunar.js'
import { Build } from './jet.js'
import { station, block, beam, ring, hull, light, WHITE, PALE, GREY, BLACK, COAL, GLASS, WARM, COLD } from './station.js'

export const MOST = 12 // shortcut: the thirteenth takes the place of the first, raise it if anyone delivers that many
const { smoothstep, clamp } = THREE.MathUtils, FAR = 2400
const v = new THREE.Vector3(), at = new THREE.Vector3(), from = new THREE.Vector3()

// Four shapes. Each notes boxes for what is solid: [x0, x1, y0, y1, z0, z1]
const ACCENTS = [BLACK, 0xd9772f, 0x4d7792]
export function kit(b, lit, boxes, accent, mine = () => true) { // yard.js builds with these too
  const drum = (axis, x, y, z, long, r, col = WHITE) => { if (!mine()) return // a module lying along x, y or z, dark at both ends, with lit windows
    const P = (i, l, k = 1) => { const p = Math.sin(i * Math.PI / 6) * r * k, q = Math.cos(i * Math.PI / 6) * r * k; return axis === 'z' ? [x + p, y + q, z + l] : axis === 'x' ? [x + l, y + q, z + p] : [x + p, y + l, z + q] }
    const L = long / 2; for (let i = 0; i < 12; i++) { b.poly([P(i, -L), P(i + 1, -L), P(i + 1, L), P(i, L)], col); for (const s of [-1, 1]) { b.poly([P(i, s * L), P(i + 1, s * L), P(i + 1, s * (L + 4), .7), P(i, s * (L + 4), .7)], accent); b.poly([P(i, s * (L + 4), .7), P(i + 1, s * (L + 4), .7), P(i, s * (L + 4), 0)], COAL) } }
    for (let l = -L + 6; l < L - 5; l += 11) for (const i of [2.7, 8.7]) b.poly([P(i, l, 1.03), P(i + .7, l, 1.03), P(i + .7, l + 5, 1.03), P(i, l + 5, 1.03)], GLASS), lit.poly([P(i + .1, l + .8, 1.05), P(i + .6, l + .8, 1.05), P(i + .6, l + 4.2, 1.05), P(i + .1, l + 4.2, 1.05)], (l + i) % 3 > 1 ? COLD : WARM)
    const h = [r, r, r]; h['xyz'.indexOf(axis)] = L + 4; boxes.push([x - h[0], x + h[0], y - h[1], y + h[1], z - h[2], z + h[2]])
  }
  const wing = (x0, x1, y, z, w) => { if (!mine()) return // solar panels
    const [l, r] = x0 < x1 ? [x0, x1] : [x1, x0]; block(b, l, r, y - .6, y + .6, z - w, z + w, PALE); boxes.push([l, r, y - 2, y + 2, z - w, z + w])
    for (let x = l + 1.5; x < r - 8; x += 11) for (const e of [-1, 1]) block(b, x, x + 9.5, y - 1, y + 1, z + e * w / 2 - w * .44, z + e * w / 2 + w * .44, (x | 0) % 3 ? 0x24305a : 0x34507a)
  }
  return { drum, wing }
}
export function shape(kind, accent, pick = () => true) { // pick: only some of its pieces, by number
  let nth = 0; const mine = () => pick(nth++)
  const b = new Build(), lit = new Build(), boxes = [], { drum, wing } = kit(b, lit, boxes, accent, mine)
  if (kind === 0) { // modules in a row under a long truss
    for (const [z, l, r] of [[-62, 40, 11], [-12, 46, 14], [40, 44, 11]]) drum('z', 0, 0, z, l, r); drum('x', 28, 0, -12, 24, 9, PALE); drum('x', -28, 0, -12, 24, 9, PALE)
    if (mine()) { beam(b, [-128, 24, 0], [128, 24, 0], 3.4, GREY); boxes.push([-128, 128, 20, 28, -4, 4]) } if (mine()) beam(b, [0, 24, 0], [0, 10, 0], 3, COAL)
    for (const s of [-1, 1]) for (const x of [62, 100]) for (const e of [-1, 1]) wing(s * x - 13, s * x + 13, 24, e * 46, 38)
  } else if (kind === 1) { // a wheel
    ring(b, lit, 104, 24, 30, 16, i => i % 4 === 1); drum('z', 0, 0, 0, 74, 17); for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + .39; beam(b, [Math.sin(a) * 15, Math.cos(a) * 15, 0], [Math.sin(a) * 93, Math.cos(a) * 93, 0], 3.6, i % 2 ? accent : PALE) }
    for (const s of [-1, 1]) wing(s * 18, s * 74, 0, 56, 13)
  } else if (kind === 2) { // modules on every side of a hub
    drum('y', 0, 0, 0, 30, 18, PALE); for (const s of [-1, 1]) { drum('x', s * 46, 0, 0, 44, 12); drum('z', 0, 0, s * 46, 44, 12); wing(s * 76, s * 132, 0, 0, 20); drum('y', 0, s * 36, 0, 26, 9) }
    beam(b, [0, 52, 0], [0, 78, 0], 1.2, GREY); block(lit, -1.4, 1.4, 78, 81, -1.4, 1.4, 0xff6a4a)
  } else { // a tower with panels fanned out round its foot
    for (const [y, l, r] of [[-54, 30, 17], [-8, 48, 12], [48, 50, 15]]) drum('y', 0, y, 0, l, r); drum('x', 0, 20, 0, 58, 8, PALE)
    for (const s of [-1, 1]) { wing(s * 18, s * 92, -54, 0, 15); beam(b, [0, -54, s * 14], [0, -54, s * 90], 2, GREY); block(b, -15, 15, -54.7, -53.3, s * 56 - 34, s * 56 + 34, 0x34507a); boxes.push([-15, 15, -57, -51, s * 56 - 34, s * 56 + 34]) }
  }
  return { b, lit, boxes }
}

// Where each one goes: which way round, how far out, how high and how long a lap takes. None comes within 6,000 units of Halo's height
const all = Array.from({ length: MOST }, (_, i) => ({ i, R: 15000 + i * 4300 % 31000, lap: (520 + i * 97 % 420) * (i % 3 === 1 ? -1 : 1), y: 111000 + (i % 2 ? -1 : 1) * (6500 + i * 1900), start: i * 2.4, p: new THREE.Vector3(), d: new THREE.Vector3(), a: 0, t: null, o: null }))
const glint = new THREE.OctahedronGeometry(1), glow = new THREE.MeshBasicMaterial({ color: 0xcbe8ff, fog: false })
for (const s of all) { s.star = new THREE.Mesh(glint, glow); s.star.visible = false; scene.add(s.star) }
export const orbiters = { shown: 0, all, get up() { return all.slice(0, Math.min(MOST, orbiters.shown)) } }
export const slot = n => all[(n - 1) % MOST] // of the n-th delivery
export function make(s) { // only once somebody is close enough to see it
  if (s.o) return s.o
  const { b, lit, boxes } = shape(s.i % 4, ACCENTS[(s.i / 4 | 0) % 3]), l = lit.mesh(light); l.castShadow = false
  s.boxes = boxes; s.wheel = s.i % 4 === 1; s.o = new THREE.Group(); s.body = new THREE.Group(); s.body.add(b.mesh(hull), l); s.o.add(s.body); s.o.visible = false; scene.add(s.o); return s.o
}
export function stepOrbiters() {
  for (const s of all) {
    const k = station.t / s.lap * Math.PI * 2 + s.start; at.set(Math.sin(k) * s.R, s.y, -1500 - Math.cos(k) * s.R); s.d.subVectors(at, s.p); if (s.d.lengthSq() > 1e4) s.d.set(0, 0, 0); s.p.copy(at); s.a = k + Math.sign(s.lap) * Math.PI / 2
  }
}
// Whoever is close is carried along, or it would shoot past. Called instead of Halo's own carry(), which gives way to it
export function carryAll(f, halo) {
  let best = null, k = 0
  for (const s of orbiters.up) { const n = 1 - smoothstep(f.pos.distanceTo(s.p), 1200, 5000); if (n > k) { k = n; best = s } }
  if (!best) return halo(f)
  from.copy(f.pos); halo(f); f.pos.lerp(from, k).addScaledVector(best.d, k); f.drift = 0
}
export const placeAt = (s, x, y, z) => new THREE.Vector3(s.p.x + x * Math.cos(s.a) - z * Math.sin(s.a), s.p.y + y, s.p.z + x * Math.sin(s.a) + z * Math.cos(s.a))
// Did anything on the way between two places run into one? The first is where it was before the step, so the station's own way is taken off
export function struck(a, b) {
  for (const s of orbiters.up) {
    if (b.distanceToSquared(s.p) > 9e6) continue
    make(s); const n = Math.min(80, Math.ceil(a.distanceTo(b) / 5)) || 1, sin = Math.sin(s.a), cos = Math.cos(s.a)
    for (let i = 1; i <= n; i++) {
      v.copy(s.d).multiplyScalar(1 - i / n).add(at.lerpVectors(a, b, i / n)).sub(s.p); const x = v.x * cos + v.z * sin, z = v.z * cos - v.x * sin, y = v.y
      if (s.boxes.some(([x0, x1, y0, y1, z0, z1]) => x > x0 && x < x1 && y > y0 && y < y1 && z > z0 && z < z1) || s.wheel && Math.abs(z) < 16 && Math.abs(Math.hypot(x, y) - 104) < 13) return true
    }
  }
  return false
}
export function hideOrbiters() { for (const s of all) { s.star.visible = false; if (s.o) s.o.visible = false } }
export function drawOrbiters(extra) { // drawn closer and smaller when far off, like Halo. extra: the one that is just arriving
  hideOrbiters(); if (aloft(camera.position.y)) return
  const dark = camera.position.y > HIGH || clock.dark > .3 && clock.storm < .5
  for (const s of new Set(extra ? [...orbiters.up, extra] : orbiters.up)) {
    const d = v.subVectors(s.p, camera.position).length(), k = Math.min(1, FAR / d)
    if (d < 20000) { const o = make(s); o.visible = true; o.position.copy(camera.position).addScaledVector(v, k); o.scale.setScalar(k); o.rotation.y = -s.a }
    if (d > 6000 && dark) { s.star.visible = true; s.star.position.copy(camera.position).addScaledVector(v, 2900 / d); s.star.scale.setScalar(clamp(15 * 9000 / d, 4, 9)) }
  }
}
