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
  const no = s => { if (!ghost && !A.quiet) say(s) }; if (aloft(f.pos.y)) return no('IT ONLY WORKS ON EARTH')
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
const holds = (t, q) => { p.set(...t.a); const s = max(0, min(t.len, p.subVectors(q, p).dot(w.set(...t.d)))); return p.addScaledVector(w, -s).length() < t.r }
const fill = o => { o.removeFromParent(); o.geometry.dispose() }
dugUp(() => { walls.forEach(fill); walls.length = digs.length = 0 }) // a new world
