// Power lines along the highways. Fly through one, or blow a mast up, and it whips about and sparks while the town it fed goes dark. Later the lights come back, a street at a time.
import * as THREE from 'three'
import { scene } from './render.js'
import { detail, outage } from './world.js'
import { height, cityDist, cityAt, CITIES, baseDist } from './height.js'
import { railNear } from './rail.js'
import { life, many, put, gone, box } from './life.js'
import { Build } from './jet.js'
import { hooks, spark, jolt, buzz } from './fx.js'
import * as sfx from './audio.js'

const EVERY = 14, SIDE = 48, TALL = 27, ARMS = [[-3.6, 23], [3.6, 23], [0, 26.4]], MOST = 160, SEEN = 1500, FIXED = 75, OUT = 30, BACK = 22
const mast = new Build(); for (const s of [-1, 1]) box(mast, s * .9, 12, 0, .5, 24, .5, 0x5a5470); for (const y of [6, 12, 18]) box(mast, 0, y, 0, 2.3, .4, .4, 0x6f6488); box(mast, 0, 23.4, 0, 9, .5, .6, 0x5a5470); box(mast, 0, 25, 0, .5, 3.4, .5, 0x5a5470)
const masts = many(mast, MOST), lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x2b2438 })), CUTS = 6, loose = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0x2b2438 })), JOINTS = 9
lines.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(MOST * 3 * 6 * 6), 3)); loose.geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(CUTS * 2 * JOINTS * 6), 3)); for (const o of [lines, loose]) { o.frustumCulled = o.visible = false; scene.add(o) }
export const wires = { spans: [], cuts: [], get dark() { return outage.value.z } }
const p = new THREE.Vector3(), q = new THREE.Vector3(), v = new THREE.Vector3(), rows = new Map()
let tick = 0, was = '', town = null, dark = 0
function row(l) { // the masts along one road, worked out once
  if (rows.has(l.k)) return rows.get(l.k)
  const P = l.path, out = [], s = l.a.cx + l.b.cz & 1 ? 1 : -1; let last = null
  for (let i = 8; i < P.n - 8; i += EVERY) { const x = P.x[i] - P.dz[i] * SIDE * s, z = P.z[i] + P.dx[i] * SIDE * s, y = height(x, z)
    if (P.kind[i] === 2 || y < 2 || y > 330 || cityDist(x, z) < 760 || baseDist(x, z) < 420 || (railNear(x, z)?.d ?? 99) < 34) { last = null; continue }
    const m = { k: `w${l.k}:${i}`, x, y, z, a: Math.atan2(P.dx[i], -P.dz[i]), l }; if (last) out.push({ k: m.k, a: last, b: m }); last = m }
  rows.set(l.k, out); return out
}
const end = (m, n, o) => { const c = Math.cos(m.a), s = Math.sin(m.a), [x, y] = ARMS[n]; return o.set(m.x + x * c, m.y + y, m.z + x * s) } // where wire n hangs on a mast
const sag = (a, b, u, o) => { o.lerpVectors(a, b, u); o.y -= 4 * u * (1 - u) * 5.5; return o }
function build(eye) { // which of them are near enough, and still whole
  const S = wires.spans = []; for (const r of life.roads.shown.values()) if (!r.l.pier && r.d < SEEN + 200) for (const s of row(r.l)) if (S.length < MOST && Math.hypot(s.b.x - eye.x, s.b.z - eye.z) < SEEN) S.push(s)
  const key = S.map(s => s.k + +gone(s.k) + +gone('m' + s.a.k) + +gone('m' + s.b.k)).join(); if (key === was) return; was = key
  let n = 0; const seen = new Set(), at = lines.geometry.attributes.position; let c = 0
  for (const s of S) { for (const m of [s.a, s.b]) if (!seen.has(m) && n < MOST) { seen.add(m); if (!gone('m' + m.k)) put(masts, n++, m.x, m.y, m.z, m.a) }
    if (gone(s.k) || gone('m' + s.a.k) || gone('m' + s.b.k)) continue
    for (let w = 0; w < 3; w++) { const a = end(s.a, w, new THREE.Vector3()), b = end(s.b, w, new THREE.Vector3()); for (let i = 0; i < 6; i++) for (const u of [i / 6, (i + 1) / 6]) { sag(a, b, u, v); at.setXYZ(c++, v.x, v.y, v.z) } } }
  masts.count = n; masts.visible = n > 0; masts.instanceMatrix.needsUpdate = true; lines.geometry.setDrawRange(0, c); lines.visible = c > 0; at.needsUpdate = true
}
const FEEDS = 2600
function cut(s, u, vel) {
  if (gone(s.k)) return; life.dead.set(s.k, life.t + FIXED); was = ''
  const a = end(s.a, 2, new THREE.Vector3()), b = end(s.b, 2, new THREE.Vector3()), at = sag(a, b, u, new THREE.Vector3())
  wires.cuts.push({ t: 0, vel: vel?.clone().multiplyScalar(.4) ?? new THREE.Vector3(), at, ends: [[a, at.clone()], [b, at.clone()]].map(([o, tip]) => ({ o, long: o.distanceTo(tip), pts: Array.from({ length: JOINTS + 1 }, (_, i) => { const w = new THREE.Vector3().lerpVectors(o, tip, i / JOINTS); return { p: w, q: w.clone() } }) })) }); if (wires.cuts.length > CUTS) wires.cuts.shift()
  sfx.snap(); for (let i = 0; i < 26; i++) shower(at)
  const near = [...CITIES, s.a.l.a, s.a.l.b].sort((m, n) => Math.hypot(m.x - at.x, m.z - at.z) - Math.hypot(n.x - at.x, n.z - at.z))[0]; if (Math.hypot(near.x - at.x, near.z - at.z) > FEEDS) return
  const big = CITIES.includes(near) || near.city; const c = big ? cityAt(near.x, near.z) : near; town = { x: c.x, z: c.z, r: big ? 1000 : 300 }; dark = OUT + BACK + 1.2
}
const shower = p => spark(p.x, p.y, p.z, (Math.random() - .5) * 34, Math.random() * 22, (Math.random() - .5) * 34, { size: .55, life: .4 + Math.random() * .6, color: Math.random() < .5 ? 0xcff2ff : 0xffe9a0, g: 34, drag: .5 })
const boom = hooks.boom; hooks.boom = (at, r, damage) => { boom?.(at, r, damage); if (r >= 10) for (const s of wires.spans) for (const [m, u] of [[s.a, .1], [s.b, .9]]) if (Math.hypot(m.x - at.x, m.z - at.z) < r * .6 && Math.abs(at.y - m.y - 12) < r * .6 + 12) { if (!gone('m' + m.k) && damage) life.dead.set('m' + m.k, life.t + FIXED); cut(s, u) } }
const joint = (e, dt, vel) => { // a rope of a few points: each keeps going the way it went, and the pieces between keep their length
  const g = 30 * dt * dt, n = e.pts.length, l = e.long / (n - 1)
  for (let i = 1; i < n; i++) { const { p, q } = e.pts[i]; v.subVectors(p, q).multiplyScalar(.992); q.copy(p); p.add(v); p.y -= g }
  for (let r = 0; r < 4; r++) { e.pts[0].p.copy(e.o); for (let i = 1; i < n; i++) { const a = e.pts[i - 1].p, b = e.pts[i].p; v.subVectors(b, a); const d = v.length() || 1, k = (d - l) / d; if (i > 1) { a.addScaledVector(v, k * .5); b.addScaledVector(v, -k * .5) } else b.addScaledVector(v, -k) } }
  for (let i = 1; i < n; i++) { const { p } = e.pts[i], y = height(p.x, p.z) + .3; if (p.y < y) p.y = y }
}
export function stepWires(dt, f, on) {
  if (tick++ % 20 === 0) build(f.pos)
  if (on && f.pos.y < 480) for (const s of wires.spans) { // three wires, as good as one curtain a few metres high
    if (Math.abs(s.a.x - f.pos.x) > 260 || Math.abs(s.a.z - f.pos.z) > 260) continue
    const dx = s.b.x - s.a.x, dz = s.b.z - s.a.z, n2 = dx * dx + dz * dz, X = f.pos.x - s.a.x, Z = f.pos.z - s.a.z, u = (X * dx + Z * dz) / n2; if (u < 0 || u > 1) continue
    const off = Math.abs(X * dz - Z * dx) / Math.sqrt(n2); if (off > 4 + f.speed * dt) continue
    const top = s.a.y + (s.b.y - s.a.y) * u - 4 * u * (1 - u) * 5.5; if (f.pos.y > top + 21 && f.pos.y < top + 28.5 && !gone(s.k)) { cut(s, u, f.vel); jolt(.35); buzz(40, .7) }
  }
  for (const s of wires.spans) for (const m of [s.a]) if (Math.abs(m.x - f.pos.x) < 500 && Math.abs(m.z - f.pos.z) < 500 && !gone('m' + m.k)) life.things.push({ k: 'm' + m.k, kind: 'mast', x: m.x, y: m.y, z: m.z, w: 1.6, h: TALL, boom: 12, back: FIXED, frail: false, wire: s })
  // Loose ends
  const at = loose.geometry.attributes.position; let c = 0
  for (let i = wires.cuts.length; i--;) { const o = wires.cuts[i]; if ((o.t += dt) > 14) { wires.cuts.splice(i, 1); continue }
    for (const e of o.ends) { if (o.t <= dt * 1.5) for (const [i, j] of e.pts.entries()) j.q.addScaledVector(o.vel, -dt * i / JOINTS); joint(e, Math.min(dt, 1 / 60)); const tip = e.pts.at(-1).p; if (o.t < 9 && Math.random() < (detail.saver ? .08 : .4) * Math.max(0, Math.sin(o.t * 5 + e.long))) shower(tip)
      for (let i = 1; i < e.pts.length; i++) for (const j of [i - 1, i]) { const p = e.pts[j].p; at.setXYZ(c++, p.x, p.y, p.z) } } }
  if (loose.visible = c > 0) { loose.geometry.setDrawRange(0, c); at.needsUpdate = true }
  if (dark > 0) { dark -= dt; const gone = OUT + BACK + 1.2 - dark; outage.value.set(town.x, town.z, Math.max(0, Math.min(1, gone / 1.2, dark / BACK)), town.r); if (dark <= 0) outage.value.z = 0 }
}
