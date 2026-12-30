// Draws the highways of roads.js and the cars on them. Like the rest of the traffic, where a car is depends only on the time.
import * as THREE from 'three'
import { scene, clock, NOISE } from './render.js'
import { hash, ss, clamp } from './height.js'
import { life, gone, put, box, fill, carsOf, PAINT } from './life.js'
import { Build } from './jet.js'
import { STEP, HALF, RING, GROUND, BRIDGE, TUNNEL, town, links, roadsNear, pathOf, dockOf, PORT, QUAY } from './roads.js'

const SIZE = 480, SEEN = 2850, BAY = 4, SLAB = 2.8, TAU = Math.PI * 2 // a bridge stands on a pillar every BAY points, and falls one bay at a time
const CONCRETE = 0xa89aa8, SHADE = 0x7c7690, INK = 0x303048, GRASS = 0x8f9150
// road: metres from the middle and along, for the paint. Past 50 it is a roundabout, past 90 it is not road at all
const mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })
mat.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec2 road;varying vec2 vR;varying vec3 vW;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=road;vW=position;')
  s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec2 vR;varying vec3 vW;${NOISE}`).replace('#include <color_fragment>', `#include <color_fragment>
  if(vR.x<90.){
    float dist=length(vW-cameraPosition),far=1.-smoothstep(300.,1200.,dist),w=max(.22,dist*.0007),u=abs(vR.x),dash=step(fract(vR.y/18.),.45);
    vec3 c=hex(0x4e4a66)*(1.+(hs(floor(vW.xz/2.))-.5)*.2*far),line=hex(0xf3e4cf);
    if(vR.x>50.){float r=vR.x-50.;if(abs(r-12.1)<w||(abs(r-22.3)<w||abs(r-17.)<w)&&fract(vR.y/6.)<.5)c=line;}
    else{if(u<1.)c=hex(0x7c7690);if(abs(u-9.9)<w||abs(u-5.5)<w&&dash>.5)c=line;else if(abs(u-1.3)<w*.8)c=hex(0xf0b850);
      totalEmissiveRadiance+=hex(0xe08a35)*sky[12].x*.75*exp(-length(vec2(u*.8,mod(vR.y,72.)-36.))*.085);}
    if(vR.x>50.)totalEmissiveRadiance+=hex(0xe08a35)*sky[12].x*.35;
    if(mood[1].y>0.){ // after rain, like the streets in world.js: darker, and the puddles hold the sky and the lamps
      float wet=mood[1].y,low=1.-abs(vW.y-cameraPosition.y)/dist,pool=.25+.75*smoothstep(.38,.62,vn(vW.xz/13.));c*=1.-wet*.5;
      c=mix(c,pow(mix(sky[0],sky[2],.6),vec3(2.2))*.75,wet*pool*low*low*.8);totalEmissiveRadiance*=1.+wet*(.4+low*.8);}
    diffuseColor.rgb=c;
  }`)
}

// The shape of one road. bits: pieces that can be blown away, each a run of corners. Handed out in slices, so a long road never holds up a frame
function* shape(l) {
  const p = pathOf(l), P = [], C = [], U = [], bits = [], solids = [], col = new THREE.Color()
  const face = (a, b, c, d, colour, uv) => { col.set(colour); if (uv && (b[2] - a[2]) * (c[0] - a[0]) < (b[0] - a[0]) * (c[2] - a[2])) { [b, d] = [d, b]; uv = [uv[0], uv[3], uv[2], uv[1]] } for (const i of [0, 1, 2, 0, 2, 3]) { P.push(...[a, b, c, d][i]); C.push(col.r, col.g, col.b); if (uv) U.push(...uv[i]); else U.push(99, 0) } }
  const bit = (x, y, z, bay, make) => { const s = P.length / 3; make(); bits.push({ x, y, z, bay, s, n: P.length / 3 - s }) }
  const at = (i, side, up = 0) => [p.x[i] - p.dz[i] * side, p.y[i] + up, p.z[i] + p.dx[i] * side] // side: metres to the right
  const block = (i, side, w, len, y0, y1, colour, ahead = 0) => { // a box standing along the road
    const q = (s, a, y) => [p.x[i] - p.dz[i] * (side + s * w) + p.dx[i] * (ahead + a * len), y, p.z[i] + p.dx[i] * (side + s * w) + p.dz[i] * (ahead + a * len)], r = [[-1, -1], [1, -1], [1, 1], [-1, 1]]
    r.forEach(([s, a], k) => { const [t, b] = r[(k + 1) % 4]; face(q(s, a, y0), q(t, b, y0), q(t, b, y1), q(s, a, y1), colour) }); face(...r.map(([s, a]) => q(s, a, y1)), colour)
  }
  const doors = []; for (let i = 1; i < p.n; i++) if ((p.kind[i] === TUNNEL) !== (p.kind[i - 1] === TUNNEL)) doors.push(p.kind[i] === TUNNEL ? [i - 1, 1] : [i, -1])
  const open = i => p.kind[i] !== TUNNEL || doors.some(([d]) => Math.abs(i - d) < 4)
  for (let i = 0; i < p.n - 1; i++) {
    if (i % 12 === 11) yield
    const j = i + 1; if (!open(i) || !open(j)) continue
    const over = p.kind[i] === BRIDGE || p.kind[j] === BRIDGE, bay = over ? i / BAY | 0 : -1, a = HALF * p.w[i], b = HALF * p.w[j], v = i * STEP, x = (p.x[i] + p.x[j]) / 2, y = (p.y[i] + p.y[j]) / 2, z = (p.z[i] + p.z[j]) / 2
    for (const s of [-1, 1]) bit(x - p.dz[i] * s * a / 2, y, z + p.dx[i] * s * a / 2, bay, () => {
      face(at(i, 0), at(i, s * a), at(j, s * b), at(j, 0), 0, [[0, v], [s * HALF, v], [s * HALF, v + STEP], [0, v + STEP]])
      const m = .35 * s, up = 1.1; if (i && j < p.n - 1) { face(at(i, m), at(i, m, up), at(j, m, up), at(j, m), CONCRETE); face(at(i, 0, up), at(i, m, up), at(j, m, up), at(j, 0, up), CONCRETE) }
      if (over) {
        const o = .6 * s, edge = [at(i, s * a), at(i, s * a, 1.3), at(j, s * b, 1.3), at(j, s * b)]; face(...edge, CONCRETE)
        face(edge[1], at(i, s * a + o, 1.3), at(j, s * b + o, 1.3), edge[2], CONCRETE); face(at(i, s * a + o, 1.3), at(i, s * a + o, -SLAB), at(j, s * b + o, -SLAB), at(j, s * b + o, 1.3), CONCRETE)
        face(at(i, 0, -SLAB), at(i, s * a + o, -SLAB), at(j, s * b + o, -SLAB), at(j, 0, -SLAB), SHADE)
      } else face(at(i, s * a), at(i, s * (a + 2), -2), at(j, s * (b + 2), -2), at(j, s * b), GRASS)
      if (s > 0 && i % 6 === 3 && p.kind[i] !== TUNNEL) { block(i, 0, .22, .22, p.y[i], p.y[i] + 10, INK); block(i, 0, 3.4, .22, p.y[i] + 10, p.y[i] + 10.5, INK) } // a lamp above both sides
      if (s > 0 && over && i % BAY === 0 && p.y[i] - p.g[i] > 3) { for (const k of [-1, 1]) block(i, k * a * .5, 1.5, 1.5, Math.max(p.g[i], -30) - 4, p.y[i] - SLAB - 1.6, CONCRETE); block(i, 0, a * .5 + 2.6, 1.8, p.y[i] - SLAB - 1.6, p.y[i] - SLAB, SHADE) }
    })
  }
  for (const [i, s] of [[15, -1], [p.n - 16, 1]]) if (p.n > 40 && p.kind[i] === GROUND && !(s < 0 ? l.a : l.b).city) bit(...at(i, 0), -1, () => { // a sign over the lanes that lead to the next town
    const a = HALF * p.w[i], y = p.y[i]; for (const e of [.8, a + .8]) block(i, s * e, .3, .3, y - 1, y + 9.5, SHADE); block(i, s * (a / 2 + .8), a / 2, .3, y + 9, y + 9.6, SHADE)
    for (const [e, c] of [[.27, 0x4d7792], [.75, 0x3d5443]]) { block(i, s * (a * e + .8), a * .22, .15, y + 6.4, y + 10.4, 0xf4f1e4); block(i, s * (a * e + .8), a * .22 - .35, .2, y + 6.75, y + 10.05, c); block(i, s * (a * e + .8), a * .13, .24, y + 8.6, y + 9.2, 0xf4f1e4) }
  })
  for (const [i, s] of doors) bit(...at(i, 0), -1, () => { // a tunnel mouth, dug into the slope
    const a = HALF * p.w[i], y = p.y[i], k = 30 * s; block(i, 0, a + 5, 26, y - 6, y + 14, SHADE, k + 26 * s); block(i, 0, a + 6.5, 1, y + 11, y + 15, CONCRETE, k); for (const e of [-1, 1]) block(i, e * (a + 3.5), 3, 1, y - 6, y + 11, CONCRETE, k)
    block(i, 0, a + .5, .6, y - 1, y + 9.5, 0x1d1a2c, k)
  })
  for (const t of [l.a, l.b]) if (!t.city && links(t.cx, t.cz)[0] === l) { // the first road of a town brings its roundabout
    const ring = (a, r, up) => [t.x + Math.cos(a) * r, t.y + up, t.z + Math.sin(a) * r]
    for (let k = 0; k < 24; k++) { const a = k / 24 * TAU, b = (k + 1) / 24 * TAU, m = (a + b) / 2; bit(...ring(m, 17, 0), -1, () => {
      face(ring(a, 11.5, .12), ring(a, RING, .12), ring(b, RING, .12), ring(b, 11.5, .12), 0, [[61.5, k * 4], [50 + RING, k * 4], [50 + RING, k * 4 + 4], [61.5, k * 4 + 4]])
      face(ring(a, RING, .12), ring(a, RING + 2, -2), ring(b, RING + 2, -2), ring(b, RING, .12), GRASS); face(ring(a, 11.5, 0), ring(a, 11.5, .8), ring(b, 11.5, .8), ring(b, 11.5, 0), 0xf3e4cf); face(ring(a, 0, 1.6), ring(a, 11.5, .8), ring(b, 11.5, .8), ring(b, 0, 1.6), 0x7d8a4a)
    }) }
    const q = new Build(); box(box(box(q, t.x, t.y + 1, t.z, 6, 1.6, 6, 0xdbd2d0, CONCRETE), t.x, t.y + 2.6, t.z, 3, 9, 3, 0xdbd2d0, 0xc9b8b8), t.x, t.y + 11.6, t.z, 1.6, 4, 1.6, 0xf0b850)
    bit(t.x, t.y, t.z, -1, () => { P.push(...q.p); C.push(...q.c); for (let i = 0; i < q.p.length / 3; i++) U.push(99, 0) })
  }
  if (l.pier) { // the quay: five lengths of wall with cranes and containers on them, and sheds on the shore. Sideways from the end of the road, out to sea, half sizes, from, to
    const e = p.n - 1, build = (u, v, y, list, on) => { const [x, , z] = at(e, u); bit(x + p.dx[e] * v, y, z + p.dz[e] * v, -1, () => { for (const [U, V, w, d, y0, y1, c, hard] of list) { block(e, U, w, d, y0, y1, c, V); if (hard) solids.push({ u: U, v: V, w, d, y0, y1, b: bits.length }) } }); bits.at(-1).on = on; return bits.at(-1) }
    const BOX = [0xd9482f, 0x4d7792, 0xe0a85c, 0x7d8a4a, 0xf4f1e4], R = i => hash(Math.round(l.pier.x) + i, Math.round(l.pier.z), 151)
    for (let k = -2; k <= 2; k++) {
      const u = k * 30, wall = build(u, 17, 6, [[u, 17, 15, 17, -6, QUAY, CONCRETE, 1], [u, 33.2, 15, .5, QUAY, QUAY + .4, 0xf0b850], [u - 9, 34.6, 1.4, .7, 1, 7, INK], [u + 9, 34.6, 1.4, .7, 1, 7, INK], [u, 31.4, .7, .7, QUAY, QUAY + 1.6, INK]])
      if (k % 2) { // a crane, its arm out over the ship
        const legs = []; for (const a of [-7, 7]) for (const b of [8, 29]) legs.push([u + a, b, 1, 1, QUAY, 44, 0xd9482f, 1])
        build(u, 18, 24, [...legs, [u, 8, 8, .8, 26, 28, 0xd9482f], [u, 29, 8, .8, 26, 28, 0xd9482f], [u, 18.5, 8, 12, 43, 46, 0xd9482f, 1], [u, 34, 1.4, 34, 46, 49, 0xb83a2e, 1], [u, 10, 4, 5, 46, 53, 0xf4f1e4, 1], [u + 3.6, 34, 2, 2.4, 40, 45, 0xf4f1e4], [u, 58, .25, .25, 24, 46, INK], [u, 58, 2.2, 1, 22.5, 24, 0xf0b850]], wall)
      } else for (const [j, v] of k ? [[0, 6], [1, 13], [2, 20]] : [[0, 25]]) { const high = 1 + Math.floor(R(k * 9 + j) * 3); build(u, v, QUAY + 4, Array.from({ length: k ? high : 1 }, (_, n) => [u, v, 7, 2.8, QUAY + n * 4.4, QUAY + n * 4.4 + 4.2, BOX[Math.floor(R(k * 9 + j * 3 + n + 40) * 5)], 1]), wall) }
    }
    let shore = e; while (p.kind[shore] === BRIDGE) shore--; shore -= 2
    if (shore > 9) for (const s of [-1, 1]) { const U = s * 27, y = p.y[shore], [x, , z] = at(shore, U), c = s > 0 ? 0xd9a090 : 0xf4f1e4; bit(x, y + 5, z, -1, () => { block(shore, U, 9, 16, y - 6, y + 9, c); block(shore, U, 9.8, 16.8, y + 9, y + 10.2, SHADE); block(shore, U, 3, 17, y + 10.2, y + 12, SHADE); block(shore, U - s * 9.1, .3, 5, y - 1, y + 6.5, INK) }); solids.push({ u: U, v: (shore - e) * STEP, w: 9, d: 16, y0: y - 6, y1: y + 10, b: bits.length - 1 }) }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('road', new THREE.Float32BufferAttribute(U, 2))
  yield; g.computeVertexNormals(); yield
  return { g, bits, solids, doors, lanes: loops(l) }
}

// Each lane is a loop: out, round the roundabout, back, and round the other one. Kept as one point every BEAT seconds, so a car is found from the time alone
const FUEL = 7, BEAT = .4, LANES = [{ off: 3.4, r: 15.2, v: 36, gap: 190 }, { off: 7.7, r: 19.8, v: 27, gap: 130 }]
function loops(l) {
  const p = pathOf(l)
  return LANES.map((L, k) => {
    const pts = [] // x, y, z, speed, size
    const add = (i, s) => { const e = Math.min(l.a.city ? 1e3 : i, l.b.city ? 1e3 : p.n - 1 - i) * STEP, c = Math.min(l.a.city ? i : 99, l.b.city ? p.n - 1 - i : 99) * STEP, o = s * L.off * p.w[i]; pts.push([p.x[i] - p.dz[i] * o, p.y[i], p.z[i] + p.dx[i] * o, L.v * (.42 + .58 * ss(0, 170, e)), clamp((c - 24) / 30, 0, 1)]) }
    const turn = (t, i, s) => { if (t.city) return; const q = [s, -s].map(s => [p.x[i] - p.dz[i] * s * L.off * p.w[i] - t.x, p.z[i] + p.dx[i] * s * L.off * p.w[i] - t.z]), [a, b] = q.map(([x, z]) => Math.atan2(z, x)), far = ((a - b) % TAU + TAU) % TAU, r = Math.hypot(...q[0])
      for (let n = 1; n < 24; n++) { const u = n / 24, w = r + (L.r - r) * ss(0, .1, Math.min(u, 1 - u)); pts.push([t.x + Math.cos(a - far * u) * w, t.y + .12, t.z + Math.sin(a - far * u) * w, L.v * .42, 1]) } }
    for (let i = 0; i < p.n; i++) add(i, 1); turn(l.b, p.n - 1, 1); for (let i = p.n; i--;) add(i, -1); turn(l.a, 0, -1)
    const when = [0]; let long = 0; for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length], d = Math.hypot(b[0] - a[0], b[2] - a[2]); long += d; when.push(when[i] + d * 2 / (a[3] + b[3])) }
    const T = when.at(-1), n = Math.max(2, Math.round(T / BEAT)), at = new Float32Array(n * 4)
    for (let i = 0, j = 0; i < n; i++) { const t = i * T / n; while (when[j + 1] < t) j++; const a = pts[j], b = pts[(j + 1) % pts.length], u = (t - when[j]) / (when[j + 1] - when[j] || 1); for (const [m, c] of [0, 1, 2, 4].entries()) at[i * 4 + m] = a[c] + (b[c] - a[c]) * u }
    for (let q = 0; q < 2; q++) { const o = at.slice(); for (let i = 0; i < n; i++) for (const m of [0, 2]) at[i * 4 + m] = (o[(i + n - 1) % n * 4 + m] + 2 * o[i * 4 + m] + o[(i + 1) % n * 4 + m]) / 4 } // no sharp corners into the roundabout
    const count = Math.max(1, Math.round(long / L.gap)); const shift = Array.from({ length: count }, (_, i) => (i + hash(i, k, 97) * .5) / count), fuel = k === 1 && count > 12 && hash(l.a.cx * 7 + l.b.cx, l.a.cz * 7 + l.b.cz, 98) < .4 ? Math.min(FUEL, count >> 1) : 0
    for (let i = 0; i < fuel; i++) shift[i] = shift[0] + i * 46 / long // a convoy of fuel trucks, one behind the other
    return { k, T, n, at, count, shift, fuel }
  })
}
const car = { x: 0, y: 0, z: 0, s: 0, a: 0, tip: 0 }
function carAt(o, i) {
  const u = (life.t / o.T + o.shift[i]) % 1 * o.n, a = (u | 0) % o.n * 4, b = (a + 4) % (o.n * 4), t = u - (u | 0), p = o.at, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], dz = p[b + 2] - p[a + 2]
  car.x = p[a] + dx * t; car.y = p[a + 1] + dy * t; car.z = p[a + 2] + dz * t; car.s = p[a + 3] + (p[b + 3] - p[a + 3]) * t
  const c = (b + 4) % (o.n * 4), ex = p[c] - p[b], ez = p[c + 2] - p[b + 2]; car.a = Math.atan2(dx + (ex - dx) * t, -(dz + (ez - dz) * t)); car.tip = Math.atan2(dy, Math.hypot(dx, dz) || 1); return car
}
const name = (l, o, i) => `c${l.k}:${o.k}:${i}`, isTruck = (o, i) => i < o.fuel || o.k === 1 && i % 4 === 1, tint = (o, l, i) => PAINT[(i * 7 + l.k * 3 + o.l.a.cx & 1023) % PAINT.length]

// Roads near enough to be seen
const shown = new Map(), holes = [], decks = new Map(), cell = (x, z) => Math.floor(x / 48) * 65536 + Math.floor(z / 48)
let here = null, wanted = [], making = null, slices = null // making: the road being built, slice by slice
function show(l, { g, bits, solids, doors, lanes }) {
  const o = new THREE.Mesh(g, mat), p = l.path; o.receiveShadow = true; o.castShadow = p.kind.includes(BRIDGE); o.matrixAutoUpdate = false; scene.add(o)
  const r = { l, o, bits, solids, doors, lanes, gaps: [], down: new Set(), cells: new Set() }; shown.set(l.k, r)
  for (let i = 0; i < p.n; i++) if (p.kind[i] === BRIDGE || p.kind[i + 1] === BRIDGE || p.kind[i - 1] === BRIDGE) for (const a of [-20, 20]) for (const b of [-20, 20]) { const k = cell(p.x[i] + a, p.z[i] + b); if (!decks.has(k)) decks.set(k, new Set()); decks.get(k).add(r); r.cells.add(k) }
  const join = (x, z) => { const k = cell(x, z); if (!decks.has(k)) decks.set(k, new Set()); decks.get(k).add(r); r.cells.add(k) }
  if (l.pier) for (let u = -90; u <= 90; u += 30) for (let v = -220; v <= 80; v += 30) join(l.pier.x - l.pier.dz * u + l.pier.dx * v, l.pier.z + l.pier.dx * u + l.pier.dz * v)
  for (const h of holes) wreck(r, h)
}
function hide(r) { r.o.removeFromParent(); r.o.geometry.dispose(); shown.delete(r.l.k); for (const k of r.cells) { const s = decks.get(k); s.delete(r); if (!s.size) decks.delete(k) } }
function wreck(r, h, fallen) { // h: x, y, z and size of a blast. The same blasts leave the same road, in any order
  const c = r.o.geometry.boundingSphere ?? (r.o.geometry.computeBoundingSphere(), r.o.geometry.boundingSphere); if (Math.hypot(h.x - c.center.x, h.z - c.center.z) > c.radius + h.r) return
  const a = r.o.geometry.attributes.position; let hit = false
  const clear = b => { if (b.off) return; b.off = hit = true; a.array.fill(0, b.s * 3, (b.s + b.n) * 3); for (let i = b.s * 3; i < (b.s + b.n) * 3; i += 3) { a.array[i] = b.x; a.array[i + 1] = -60; a.array[i + 2] = b.z } }
  for (const b of r.bits) if (!b.off) {
    const d = Math.hypot(b.x - h.x, b.z - h.z)
    if (b.bay < 0) { if (d < h.r * .62 + 5 && Math.abs(h.y - b.y) < h.r * .5 + 2) { clear(b); r.gaps.push([b.x, b.z, 14]) } }
    else if (!r.down.has(b.bay) && Math.hypot(d, h.y - b.y) < h.r * .7) { r.down.add(b.bay); for (const o of r.bits) if (o.bay === b.bay) { clear(o); r.gaps.push([o.x, o.z, 16]) } fallen?.push({ x: b.x, y: b.y, z: b.z, r: 18 }) }
  }
  if (hit) { for (const b of r.bits) if (b.on?.off) clear(b); a.needsUpdate = true } // what stood on a piece of quay goes with it
}
const free = (r, c) => { let s = c.s; for (const [x, z, n] of r.gaps) s = Math.min(s, clamp((Math.hypot(c.x - x, c.z - z) - n) / 25, 0, 1)); return s } // cars fade out before a gap
function under(x, z, y, f) { // the piece of bridge above or below a point: f(road, point, metres to the right, metres past the point)
  const s = decks.get(cell(x, z)); if (!s) return null
  for (const r of s) {
    const p = r.l.path; let m = 200, n = -1; for (let i = 0; i < p.n; i++) { const a = x - p.x[i], b = z - p.z[i], d = a * a + b * b; if (d < m) { m = d; n = i } }
    if (n < 0) continue
    const a = x - p.x[n], b = z - p.z[n], ahead = a * p.dx[n] + b * p.dz[n], i = clamp(ahead < 0 ? n - 1 : n, 0, p.n - 2)
    if (p.kind[i] !== BRIDGE && p.kind[i + 1] !== BRIDGE || r.down.has(i / BAY | 0)) continue
    const side = b * p.dx[n] - a * p.dz[n], v = f(p.y[n] + (p.y[i + 1] - p.y[i]) / STEP * ahead, side, p.w[n] * HALF, n, ahead, p); if (v !== null) return v
  }
  return null
}

function quay(x, y, z) { // the piece of a dock at a point
  const s = decks.get(cell(x, z)); if (s) for (const r of s) if (r.l.pier) {
    const q = r.l.pier, a = x - q.x, b = z - q.z, u = b * q.dx - a * q.dz, v = a * q.dx + b * q.dz
    for (const o of r.solids) if (Math.abs(u - o.u) < o.w && Math.abs(v - o.v) < o.d && y > o.y0 && y < o.y1 && !r.bits[o.b].off) return o
  }
  return null
}

const [cars, beams] = carsOf(500), [trucks, truckBeams] = fill(box(box(box(new Build(), 0, .9, -6.2, 2.9, 3, 2.8, 0xffffff, 0xd0d0d8), 0, .5, 0, 2.4, .9, 14, INK), 0, 1.4, 1.6, 3.1, 3.7, 11.6, 0xf4f1e4, 0xdbd2d0), box(box(new Build(), 0, 1, -7.7, 2.6, .7, .3, 0xffe9a0), 0, 1, 7.5, 2.6, .7, .3, 0xe0402c), 120)
const [tankers, tankerBeams] = fill(box(box(box(box(new Build(), 0, .9, -6.2, 2.9, 3, 2.8, 0xf4f1e4, 0xd0d0d8), 0, .5, 0, 2.4, .9, 14, INK), 0, 2.5, 1.6, 2.7, 2.7, 11.4, 0xd0d6dc, 0xaab0ba), 0, 2.5, 1.6, 2.9, 1, 11.6, 0xd9482f), box(box(new Build(), 0, 1, -7.7, 2.6, .7, .3, 0xffe9a0), 0, 1, 7.5, 2.6, .7, .3, 0xe0402c), 30)
for (const o of [cars, trucks, tankers]) { o.setColorAt(0, PAINT[0]); o.count = 0 }
let struck = null, fallen = [], caught = []
const carsIn = (p, r) => { const out = []; for (const o of shown.values()) for (const l of o.lanes) for (let i = 0; i < l.count; i++) { const c = carAt(l, i), k = name(o.l, l, i); if (Math.abs(c.x - p.x) < r && Math.hypot(c.x - p.x, c.y - p.y, c.z - p.z) < r * .8 && free(o, c) > .5 && !gone(k)) out.push({ k, fuel: i < l.fuel && { l, i }, x: c.x, y: c.y + 1, z: c.z, r: isTruck(l, i) ? 9 : 8, first: 'car', body: i < l.fuel ? tankers : isTruck(l, i) ? trucks : cars, a: c.a, tint: tint(o, l, i) }) } return out }
const SOLID = { kind: 'road' }
life.roads = {
  shown, carAt, under, free, quay,
  load(p, budget) { // one slice of a new road a frame while flying
    const cx = Math.floor(p.x / SIZE), cz = Math.floor(p.z / SIZE), k = cx + ',' + cz
    if (k !== here) { here = k; const s = new Set(); for (let i = -6; i <= 6; i++) for (let j = -6; j <= 6; j++) if (i * i + j * j < 40) for (const l of roadsNear(cx + i, cz + j)) s.add(l); wanted = [...s] }
    let n = 0; const all = [PORT]; for (const l of wanted) { all.push(l); if (budget > 1 ? dockOf(l) : l.dock) all.push(l.dock) }
    for (const l of all) if (l.path || budget > 1) {
      const q = pathOf(l), r = shown.get(l.k); if (r && l !== r.l) hide(r)
      let d = 1e9; for (let i = 0; i < q.n; i += 8) d = Math.min(d, Math.hypot(q.x[i] - p.x, q.z[i] - p.z)); if (r) r.d = d
      if (!r && d < SEEN && (!making || making === l || budget > 1) && !n) {
        if (making !== l) { making = l; slices = shape(l) }
        let s = slices.next(); while (budget > 1 && !s.done) s = slices.next()
        if (s.done) { show(l, s.value); shown.get(l.k).d = d; making = null } if (budget <= 1) n = 1
      }
    }
    if (making && !n) making = null // it went out of sight half way
    for (const r of shown.values()) if (r.d > SEEN + 300 || !all.includes(r.l)) hide(r)
  },
  at: (x, y, z) => decks.size ? quay(x, y, z) ? SOLID : under(x, z, y, (deck, side, half, i, ahead, p) => { side = Math.abs(side); return y < deck + 1 && y > deck - SLAB - .6 && side < half + .6 || y < deck && i % BAY === 0 && Math.abs(ahead) < 1.8 && Math.abs(side - half * .5) < 1.8 && p.kind[i] === BRIDGE ? SOLID : null }) : null,
  deck: (x, z, y) => under(x, z, y, (deck, side, half) => y > deck - 4 && Math.abs(side) < half ? deck : null) ?? (y > QUAY - 4 && quay(x, QUAY - .5, z) ? QUAY : null), // for tanks: the road under the tracks, if they are up there
  over: (x, z, y) => under(x, z, y, (deck, side, half) => y < deck - SLAB && Math.abs(side) < half ? deck : null), // the bridge overhead
  hit(p, r) { const h = { x: p.x, y: p.y, z: p.z, r }; holes.push(h); struck = p; fallen = []; caught = carsIn(p, r); for (const o of shown.values()) wreck(o, h, fallen) },
  near(p, r) { for (const o of shown.values()) if (o.d < 1700) for (const l of o.lanes) for (let i = 0; i < l.count; i++) { const c = carAt(l, i); if (Math.abs(c.x - p.x) < r && Math.abs(c.z - p.z) < r && Math.abs(c.y - p.y) < r + 4 && Math.hypot(c.x - p.x, c.z - p.z) < r && free(o, c) > .5 && !gone(name(o.l, l, i))) return { x: c.x, y: c.y, z: c.z } } return null },
  spend: (l, i) => { const o = [...shown.values()].find(o => o.lanes.includes(l)); if (o) life.dead.set(name(o.l, l, i), life.t + 60) },
  full: (l, i) => { const o = [...shown.values()].find(o => o.lanes.includes(l)); return !!o && i >= 0 && i < l.fuel && !gone(name(o.l, l, i)) }, // a fuel truck that has not gone up yet
  strike(p, r, out) {
    const same = struck === p; if (same) out.push(...fallen); struck = null
    for (const c of same ? caught : carsIn(p, r)) { life.dead.set(c.k, life.t + 60); out.push(c) } // looked up before the blast broke the road under them
  },
  step(t, p, level) {
    let n = 0, m = 0, q = 0; const a = cars.instanceColor.array, b = trucks.instanceColor.array
    for (const o of shown.values()) if (o.d < 1500) for (const l of o.lanes) for (let i = 0; i < l.count; i += level > 1 && i >= l.fuel ? 2 : 1) {
      const c = carAt(l, i); if (Math.abs(c.x - p.x) > 1400 || Math.abs(c.z - p.z) > 1400) continue
      const s = free(o, c); if (s <= 0 || gone(name(o.l, l, i))) continue
      if (i < l.fuel) { if (q < 30) put(tankers, q++, c.x, c.y, c.z, c.a, s, c.tip); continue }
      const truck = isTruck(l, i), k = tint(o, l, i)
      if (truck ? m < 120 : n < 500) { put(truck ? trucks : cars, truck ? m : n, c.x, c.y, c.z, c.a, s, c.tip); k.toArray(truck ? b : a, (truck ? m++ : n++) * 3) }
    }
    for (const [o, l, c] of [[cars, beams, n], [trucks, truckBeams, m], [tankers, tankerBeams, q]]) { o.count = l.count = c; o.visible = c > 0; if (!c) l.visible = false; o.castShadow = level < 1; for (const [q, k] of [[o.instanceMatrix, 16], [o.instanceColor, 3]]) { q.clearUpdateRanges(); q.addUpdateRange(0, c * k); q.needsUpdate = c > 0 } }
    for (const o of shown.values()) o.o.visible = o.d < SEEN
  },
  reset() { holes.length = 0; here = making = null; for (const r of [...shown.values()]) hide(r) },
}
