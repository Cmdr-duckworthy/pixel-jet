// The drill laser: bores a straight tunnel through the ground ahead, wide enough to fly in. A shot from inside one carries on from there, so they can bend and branch.
// digs is in racemap.js, where bored() tells everyone who asks what is hollow. world.js leaves the ground out in front of a mouth, and this builds the walls.
import * as THREE from 'three'
import { scene } from './render.js'
import { Build } from './jet.js'
import { digs, bored } from './racemap.js'
import { ground, dig, dugUp, hollow, hot } from './world.js'
import { aloft } from './lunar.js'
import { hooks, explode, spark, puff, say, jolt, buzz } from './fx.js'
import * as sfx from './audio.js'

const FAR = 700, LONG = 1500, N = 14, STEP = 6, { cos, sin, min, max, ceil, floor, PI } = Math, p = new THREE.Vector3(), d = new THREE.Vector3(), u = new THREE.Vector3(), w = new THREE.Vector3()
const rock = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide }), walls = [] // walls: one for each of digs
rock.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('void main() {', 'varying vec3 vD;void main() { vD=position;'); s.fragmentShader = hollow(s, s.fragmentShader).replace('void main() {', 'varying vec3 vD;void main() { if(hollow(vD))discard;') }
const under = q => q.y < ground(q.x, q.z)
hooks.bore = (f, A, ghost) => {
  const no = s => { if (!ghost) say(s) }; if (aloft(f.pos.y)) return no('IT ONLY WORKS ON EARTH')
  d.set(0, 0, -1).applyQuaternion(f.q); const r = A.bore, at = s => p.copy(f.pos).addScaledVector(d, s), inside = bored(f.pos.x, f.pos.y, f.pos.z) !== undefined; let a = 0
  if (!inside) { while (a < FAR && !under(at(a))) a += STEP; if (a >= FAR) return } // nothing there to dig into
  while (inside && a < LONG && bored(...at(a)) !== undefined) a += STEP // on to where this one ends
  if (inside && !under(at(a))) return // it is open at the other end already
  let b = a, open = false; for (; b - a < LONG; b += STEP) { at(b); if (p.y < r + 8 || hot(p.x, p.z)) break; if (b > a && !under(p)) { open = true; break } } // never down to the sea, nor into the volcano
  if (b - a < r * 2) return no(hot(p.x, p.z) ? 'TOO HOT TO DIG' : 'NO ROOM FOR A TUNNEL HERE')
  const mouths = [!inside && at(a).clone(), open && at(b).clone()]; if (!ghost) for (const m of mouths) if (m) explode(m, r * 1.1) // takes what stands there with it
  // Out into the open as far as any of its rim is still under ground, and a little into the one it starts from
  u.set(-d.z, 0, d.x); if (u.lengthSq() < .01) u.set(1, 0, 0); u.normalize(); w.crossVectors(u, d); const rim = (i, s, k = r) => { const e = i / N * PI * 2; return at(s).addScaledVector(u, cos(e) * k).addScaledVector(w, sin(e) * k) }, some = s => { for (let i = 0; i < N; i++) if (under(rim(i, s))) return true }
  const a0 = a, b0 = b; if (inside) a -= r; else while (a > a0 - r * 5 && some(a)) a -= STEP; if (open) while (b < b0 + r * 5 && some(b)) b += STEP
  const D = { a: at(a).toArray(), b: at(b).toArray(), d: d.toArray(), len: b - a, r, ends: +inside + (open ? 0 : 2) }; if (digs.length > 15) { const i = max(0, digs.findIndex(t => !holds(t, f.pos))); digs.splice(i, 1); fill(walls.splice(i, 1)[0]) } // the oldest falls in
  digs.push(D)
  // Each strip of wall begins and ends where its own line goes under ground
  const B = new Build(), from = [], to = []; for (let i = 0; i <= N; i++) { let s = a, e = b; if (!inside) while (s < b && !under(rim(i, s))) s += STEP / 2; if (open) while (e > s && !under(rim(i, e))) e -= STEP / 2; from[i] = s; to[i] = max(s, e) }
  const K = ceil((b - a) / 22), q = (i, k, r) => { const n = min(N, floor(i)), m = min(N, n + 1), h = i - n, s = from[n] + (from[m] - from[n]) * h, e = to[n] + (to[m] - to[n]) * h; return rim(i, s + (e - s) * k / K, r).toArray() }, tint = (i, k) => k < 1 && !inside || k > K - 2 && open ? 0x8b7f8c : [0x443e58, 0x4d4259, 0x55485c][(i * i * 3 + k * k * 7 + i * k) % 3]
  for (let k = 0; k < K; k++) for (let i = 0; i < N; i++) { B.poly([q(i, k), q(i + 1, k), q(i + 1, k + 1), q(i, k + 1)], tint(i, k)); if ((i * 5 + k * 3) % 13 === 0) { const s = (i + k) % 2 ? .75 : -.75, e = i + .5; B.poly([q(e - s * .5, k, r * .955), q(e - s * .5 + .14, k, r * .955), q(e + s * .5 + .14, k + .9, r * .955), q(e + s * .5, k + .9, r * .955)], 0xe08a45) } } // here and there a crack still glows
  for (const [s, way] of [inside && [a, -1], !open && [b, 1]].filter(Boolean)) for (let k = 0; k < 3; k++) { const c = (i, k) => rim(i, s + way * r * sin(k * PI / 6), r * cos(k * PI / 6)).toArray(); for (let i = 0; i < N; i++) B.poly([c(i, k), c(i + 1, k), c(i + 1, k + 1), c(i, k + 1)], k ? 0xd9733c : 0x6a4048) }
  const o = B.mesh(rock); o.frustumCulled = true; scene.add(o); walls.push(o); dig()
  for (const m of mouths) if (m) for (let i = 0; i < 24; i++) { const e = i / 24 * PI * 2; spark(m.x, m.y, m.z, cos(e) * 60, 20 + sin(e) * 50, sin(e * 3) * 60, { size: 1.6, life: .9, color: i % 2 ? 0xffb04a : 0xffe9a0, g: 40 }); if (i % 3 === 0) puff(m.x + cos(e) * r, m.y + sin(e) * r * .6, m.z + sin(e) * r, 12, 2.2, 0x6a5a6a, 14) }
  if (!ghost) { jolt(.8); buzz(120, 1) } sfx.boom(at(a0).clone(), r)
}
// The finished shield shoving the ground out of its way (see plough in main.js): the hollow is only ever where the car is and has been, and grows with it
const R = 18, NOSE = 9, earth = [0x6f4c38, 0x5c3f33, 0x7d5940, 0x4a3230]
let cur // the stretch being pushed open now
const strew = (at, i) => earth[(at * 7 + i * 13) % 4 | 0]
function packed(D) { // its walls: rough earth, only where there is ground to have pushed into
  const B = new Build(), a = new THREE.Vector3(...D.a), axis = new THREE.Vector3(...D.d), side = new THREE.Vector3(-axis.z, 0, axis.x); if (side.lengthSq() < .01) side.set(1, 0, 0); side.normalize(); const up = new THREE.Vector3().crossVectors(side, axis)
  const K = max(1, ceil(D.len / 6)), pt = (i, s, k) => { const e = i / N * PI * 2, j = k * (.96 + .12 * Math.abs(sin((i % N) * 12.9 + s * .37))); return w.copy(a).addScaledVector(axis, s).addScaledVector(side, cos(e) * j).addScaledVector(up, sin(e) * j).toArray() }
  const face = (q, c) => { if (q.some(v => under(p.set(...v)))) B.poly(q, c) }
  for (let k = 0; k < K; k++) { const s = D.len * k / K, t = D.len * (k + 1) / K; for (let i = 0; i < N; i++) face([pt(i, s, R), pt(i + 1, s, R), pt(i + 1, t, R), pt(i, t, R)], strew(k, i)) }
  for (const [s, way] of [[0, -1], [D.len, 1]]) for (let k = 0; k < 3; k++) { const c = (i, k) => pt(i, s + way * R * sin(k * PI / 6), R * cos(k * PI / 6)); for (let i = 0; i < N; i++) face([c(i, k), c(i + 1, k), c(i + 1, k + 1), c(i, k + 1)], strew(k + 2, i)) } // heaped up in front
  const o = B.mesh(rock); o.frustumCulled = true; scene.add(o); return o
}
// way: which way it is going, a unit vector. True while there is ground to push
export function shove(pos, way, step) {
  u.set(-way.z, 0, way.x).normalize(); w.crossVectors(u, way); const nose = d.copy(pos).addScaledVector(way, NOSE + step * 2)
  let into = under(nose); for (let i = 0; i < 8 && !into; i++) into = under(p.copy(nose).addScaledVector(u, cos(i * PI / 4) * R).addScaledVector(w, sin(i * PI / 4) * R))
  if (!into) return false
  let s = 0, on = digs.includes(cur) && way.dot(w.set(...cur.d)) > .99
  if (on) { p.copy(pos).sub(u.set(...cur.a)); s = p.dot(w); on = s >= 0 && s < 220 && p.addScaledVector(w, -s).length() < R * .4 }
  if (on && s + NOSE + step * 2 <= cur.len) return true
  if (on) { cur.len = s + NOSE + step * 2 + 6; cur.b = w.set(...cur.a).addScaledVector(u.set(...cur.d), cur.len).toArray() } else {
    const a = p.copy(pos).addScaledVector(way, -R).toArray(), len = R + NOSE + step * 2 + 6
    if (digs.length > 15) { digs.splice(0, 1); fill(walls.splice(0, 1)[0]) } // the ground closes up far behind
    digs.push(cur = { a, b: p.addScaledVector(way, len).toArray(), d: way.toArray(), len, r: R, ends: 3 }); walls.push(null)
  }
  const i = digs.indexOf(cur); if (walls[i]) fill(walls[i]); walls[i] = packed(cur); dig()
  return true
}
const holds = (t, q) => { p.set(...t.a); const s = max(0, min(t.len, p.subVectors(q, p).dot(w.set(...t.d)))); return p.addScaledVector(w, -s).length() < t.r }
const fill = o => { o.removeFromParent(); o.geometry.dispose() }
dugUp(() => { walls.forEach(fill); walls.length = digs.length = 0 }) // a new world
