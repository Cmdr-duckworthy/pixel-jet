// The scenes in which a new part of a station is put together, up there in the real world. rocket.js starts one when the booster is home, steps it and lets it place the camera.
// Nothing is decided here: what is built is written down before a scene starts, so leaving early ends in the same place as watching
import * as THREE from 'three'
import { camera } from './render.js'
import { Build, shipMesh } from './jet.js'
import { box, paint } from './life.js'
import { station, model as halo, assemble, piece, PARTS, light, hull, WHITE, PALE, GLASS } from './station.js'
import { shape, slot, make } from './orbiters.js'
import * as sfx from './audio.js'

const { smoothstep, clamp } = THREE.MathUtils, SPIN = .03, still = matchMedia('(prefers-reduced-motion: reduce)')
const LONG = [22, 24, 26, 26, 28, 32] // seconds: the small station, then the five parts of Halo
export const raise = { n: 0, t: 0, get long() { return LONG[raise.n - 1] } } // n: 0 for nothing, 1 for the small station, 2 to 6 for Halo
let parts = [], root = null, locks = [], lit = [], done = 0, base = null
const at = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)
const out = (u, a = 0, b = 1) => { const k = clamp((u - a) / (b - a), 0, 1); return 1 - (1 - k) ** 3 } // quick at first, then slowly home

// The ship that brought it, with a nose that opens, four people in suits and the sparks where something locks
const ship = shipMesh(), doors = [-1, 1].map(s => { const b = new Build(); for (let i = 0; i < 6; i++) { const P = (a, r, z) => [s * Math.sin(a) * r, Math.cos(a) * r, z], [p, q] = [i, i + 1].map(k => k * Math.PI / 6); b.poly([P(p, 2.7, 0), P(q, 2.7, 0), P(q, 2.5, -8), P(p, 2.5, -8)], WHITE); b.poly([P(p, 2.5, -8), P(q, 2.5, -8), P(q, .2, -15)], i % 2 ? PALE : WHITE) } const m = b.mesh(hull); m.position.z = -8; ship.add(m); return m })
const suit = new Build(); box(suit, 0, 0, 0, 1.3, 1.7, .8, 0xf3f1ee, 0xc9ccd6); box(suit, 0, .2, .7, 1.1, 1.3, .6, 0xc9ccd6, 0x8f95ab); box(suit, 0, 1.75, 0, 1.05, 1, 1, 0xf3f1ee); box(suit, 0, 1.95, -.5, .8, .6, .1, 0xe8b050); for (const s of [-1, 1]) { box(suit, s * .9, .5, -.4, .42, .42, 1.5, 0xf3f1ee); box(suit, s * .36, -1.4, 0, .5, 1.5, .6, 0xf3f1ee, 0x8f95ab) } box(suit, 0, .9, -.45, .9, .25, .1, 0xd9542f)
const crew = [0, 1, 2, 3].map(() => { const m = suit.mesh(paint); m.visible = false; return m })
const MANY = 70, spark = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: 0xffe9a0, fog: false }), MANY), bits = Array.from({ length: MANY }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), t: 9 })), M = new THREE.Matrix4(); spark.frustumCulled = false; spark.visible = false
let next = 0
function lock(x, y, z, size = 1) { if (still.matches) return; for (let i = 0; i < 14; i++) { const b = bits[next = (next + 1) % MANY]; b.p.set(x, y, z); b.v.set(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(90 * size); b.t = 0; b.s = size } }

// One list of moves per scene. Each piece has: g, from and to in seconds, and move(u) which puts it u of the way there. where: the spot that locks, for the sparks
const go = (g, a, b, move, where) => { parts.push({ g, a, b, move, where, shut: false }); move(0) }
const hang = (g, far, spin = 0, axis = 'y') => u => { const k = 1 - out(u); g.position.copy(g.home).addScaledVector(far, k); g.rotation[axis] = spin * k }
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const SCENES = [
  () => { // the small one: out of the nose, wings one at a time, then the windows
    const s = slot(1); make(s); base = s.o; s.body.visible = false; root = new THREE.Group(); base.add(root)
    const part = pick => { const { b, lit: l } = shape(0, 0x24262e, pick), g = new THREE.Group(); g.add(b.mesh(hull)); const m = l.mesh(light); m.castShadow = false; g.add(m); g.lit = m; root.add(g); g.home = V(0, 0, 0); return g }
    const core = part(i => i < 5), mast = part(i => i === 5 || i === 6); lit = [core.lit]; core.lit.geometry.setDrawRange(0, 0)
    go(core, 2.5, 8, u => { const k = out(u); core.position.set(0, 0, 150 * (1 - k)); core.scale.setScalar(.16 + .84 * smoothstep(u, .1, 1)); core.rotation.z = (1 - k) * .8 }, V(0, 12, 0))
    go(mast, 7.6, 9.4, u => { mast.visible = u > 0; mast.scale.set(Math.max(.01, out(u)), 1, 1) }, V(0, 24, 0))
    for (let i = 0; i < 8; i++) { const g = part(k => k === 7 + i), e = i % 2 ? 1 : -1; g.children.forEach(c => c.position.set(0, -24, 0)); g.position.y = 24; go(g, 9.6 + i * .75, 11 + i * .75, u => { g.visible = u > 0; g.rotation.x = -e * (1 - out(u)) * 1.5; g.scale.z = Math.max(.02, out(u)) }, V((i & 4 ? 1 : -1) * (i & 2 ? 100 : 62), 24, e * 8)) }
  },
  gs => gs.forEach((g, i) => go(g, 2.5 + i * 3.6, 6.8 + i * 3.6, hang(g, V(i % 2 ? 260 : -260, 90, (i - 1.5) * 60), i % 2 ? 1.3 : -1.3), V(0, -14, -260 + i * 260 + 130 * (i < 3)))),
  gs => { // folded up on top of itself, it opens out like a map
    const [a, b, c, d, t] = gs; c.position.set(0, 0, 0); c.home = V(0, 0, 0); for (const m of c.children) m.position.set(0, 0, 0); c.add(d); d.position.set(0, 0, 350)
    const down = u => { const k = 1 - out(u); return k * 420 }; let y = 420; const lift = () => { for (const [g, o] of [[a, 2], [b, 0], [c, 1]]) g.position.y = y + (g === b ? 0 : .6 * o * (g.rotation.x !== 0)) }
    go(b, 2, 7, u => { y = down(u); lift() }, V(0, -8, -170)); go(c, 7.5, 11, u => { c.rotation.x = Math.PI * (1 - smoothstep(u, 0, 1)); lift() }, V(0, 0, 0)); go(d, 11.2, 14.4, u => { d.rotation.x = -Math.PI * (1 - smoothstep(u, 0, 1)) }, V(0, 0, 350)); go(a, 14.6, 18, u => { a.rotation.x = -Math.PI * (1 - smoothstep(u, 0, 1)); lift() }, V(0, 0, -350))
    go(t, 18.4, 21, u => { t.visible = u > 0; t.position.y = t.home.y + 90 * (1 - out(u)) }, V(56, 0, -150))
  },
  gs => { gs.slice(0, 4).forEach((g, i) => go(g, 2 + i * .8, 5 + i * .8, u => g.scale.set(Math.max(.01, out(u)), 1, 1), V(g.home.x, -24, g.home.z))); gs.slice(4).forEach((g, i) => { const [e, n] = [i / 3 | 0, i % 3]; go(g, 7 + n * 4 + e * .8, 9.6 + n * 4 + e * .8, u => { g.visible = u > 0; g.rotation.y = (g.home.x > 0 ? 1 : -1) * 1.5 * (1 - out(u)); g.scale.x = Math.max(.05, out(u)) }, g.home) }) },
  gs => { go(gs[0], 2, 7.5, hang(gs[0], V(0, 0, 900), .4, 'z'), V(0, -206, 0)); gs.slice(1).forEach((g, i) => { const a = g.part.mid; go(g, 8 + i * 2.2, 12 + i * 2.2, hang(g, V(Math.sin(a) * 620, Math.cos(a) * 620, 160), .9, 'z'), V(Math.sin(a - Math.PI / 4) * 245, Math.cos(a - Math.PI / 4) * 245, 0)) }) },
  gs => { gs.slice(0, 6).forEach((g, i) => { const a = g.part.mid; go(g, 2 + i * .7, 5 + i * .7, u => { g.visible = u > 0; const k = 1 - out(u); g.position.set(Math.sin(a) * -160 * k, Math.cos(a) * -160 * k, 0) }, V(Math.sin(a) * 268, Math.cos(a) * 268, 0)) }); gs.slice(6).forEach((g, i) => { const a = g.part.mid; go(g, 8 + i * 2, 12.4 + i * 2, hang(g, V(Math.sin(a) * 900, Math.cos(a) * 900, i % 2 ? 260 : -260), i % 2 ? .7 : -.7, 'z'), V(Math.sin(a - .5) * 430, Math.cos(a - .5) * 430, 0)) }) },
]
// Where to look from: [until when, yaw, pitch, how far, turning by how much a second, what at]. Yaw 0 is from behind, like coming in to land
const VIEWS = [
  [[8, -.7, .25, 330, .03, [0, 0, 30]], [16, .5, .5, 250, .05, [0, 20, 0]], [99, -.4, .2, 380, .04, [0, 10, 0]]],
  [[9, -.9, .3, 720, .03, [0, -30, -200]], [15, 1.3, .1, 190, .04, [0, -30, 60]], [99, .7, .3, 1250, .03, [0, -30, 0]]],
  [[7.4, -.8, .3, 1050, .03, [0, 100, 0]], [18.2, .8, .42, 1250, .025, [0, 20, 0]], [21.5, .9, .25, 260, .03, [50, 10, -150]], [99, -.25, .3, 1300, .03, [0, 0, 0]]],
  [[7, .5, .3, 900, .03, [0, -10, 200]], [14, .35, .55, 560, .03, [160, -20, 400]], [99, -.5, .5, 1350, .03, [0, 0, 0]]],
  [[8, -.5, .2, 1150, .03, [0, 0, 100]], [14.5, .4, .12, 1000, .02, [0, 0, 0]], [17.5, .5, -.1, 330, .03, [170, 170, 0]], [99, -.35, .25, 1250, .03, [0, 0, 0]]],
  [[8, .35, .15, 900, .03, [0, 0, 0]], [15, -.45, .1, 1700, .02, [0, 0, 0]], [18.5, -.5, .05, 380, .03, [-330, 240, 0]], [25, .3, .2, 1750, .03, [0, 0, 0]], [99, .06, .12, 1550, .02, [0, 0, 0]]],
]
const CREW = [[14, 24, 20], [0, -10, 130], [20, 12, 6], [220, -10, 440], [175, 178, 26], [-300, 300, 54]] // where the people are busy

export function start(n) {
  stop(); raise.n = n; raise.t = 0; done = 0; parts = []; lit = []
  if (n === 1) SCENES[0](); else { assemble(n - 2); halo.busy = true; base = halo; const gs = PARTS[n - 2].map(piece); root = null; SCENES[n - 1](gs); parts.gs = gs; lit = gs.filter(g => g.lit).map(g => g.lit); if (n > 4) for (const l of lit) l.visible = false }
  base.add(ship, spark, ...crew); spark.visible = true; ship.visible = true; for (const c of crew) c.visible = true
  sfx.whoosh()
}
export function stop() { // tidies up, wherever it was. rocket.js then shows the station as it really is
  if (!raise.n) return; if (root) { slot(1).body.visible = true; root.traverse(o => o.geometry?.dispose()); root.removeFromParent() } for (const g of parts.gs ?? []) { g.traverse(o => o.geometry?.dispose()); g.removeFromParent() }
  for (const o of [ship, spark, ...crew]) { o.visible = false; o.removeFromParent() } halo.busy = false; halo.lag = 0; raise.n = 0; root = null; parts = []; for (const b of bits) b.t = 9
}
export function step(dt) { // true when it is over
  const { n } = raise; raise.t += dt; const { t } = raise, big = n > 1
  for (const p of parts) { const u = clamp((t - p.a) / (p.b - p.a), 0, 1); p.move(u); if (u === 1 && !p.shut) { p.shut = true; lock(p.where.x, p.where.y, p.where.z, big ? 2.2 : .8); sfx.clunk(); if (p.g.lit && n > 1) p.g.lit.visible = true } }
  if (n === 1) { const l = lit[0].geometry, all = l.attributes.position.count; l.setDrawRange(0, Math.floor(clamp((t - 16.2) / 3.4, 0, 1) * all / 6) * 6) } // one window after the other
  if (n > 4) { // the rings stand still until they are closed, then pick up speed until they are where the clock says
    const a = n === 5 ? 19 : 2, b = n === 5 ? 24 : 3, left = n === 6 ? 0 : t > b ? 0 : t > a ? (b - t) ** 2 / (2 * (b - a)) : a - t + (b - a) / 2; halo.lag = -SPIN * left // shortcut: only the first ring has to start from a stop
  }
  if (n === 6 && t > 24.5) { const lamps = halo.children.find(c => c.material === light), all = lamps.geometry.attributes.position.count; lamps.geometry.setDrawRange(0, Math.floor(clamp((t - 24.8) / 4.6, 0, 1) * all / 72) * 72); if (done < 1) { done = 1; sfx.whoosh() } } // from one end of the strip to the other
  for (const b of bits) if (b.t < 1.4) { b.t += dt; b.p.addScaledVector(b.v, dt); b.v.multiplyScalar(1 - 1.4 * dt) }
  const over = t > raise.long; if (!over && t > raise.long - 2.6 && done < 2) { done = 2; sfx.fanfare() }
  return over
}
export function show(orbit, now) { // orbit: how far the player has turned the camera
  const { n, t } = raise, big = n > 1, i = VIEWS[n - 1].findIndex(w => t < w[0]), [, yaw, pitch, far, turn, to] = VIEWS[n - 1][i], since = t - (i ? VIEWS[n - 1][i - 1][0] : 0)
  const come = 1 - out(t, 0, 2.4), leave = Math.max(0, t - (n === 1 ? 9 : 6)) ** 2 * 14, size = big ? 5 : 1; ship.scale.setScalar(size)
  if (n === 1) ship.position.set(0, 0, 178 + come * 260 + leave); else ship.position.set(-150 - leave * .3, 210 + leave * .2, 420 + come * 700 + leave)
  ship.visible = leave < 4000; ship.userData.flame.visible = come > .05 && t < 1.6 || leave > 0; doors.forEach((d, k) => { d.rotation.y = (k ? -1 : 1) * 1.9 * (smoothstep(t, 1.6, 3) - smoothstep(t, n === 1 ? 8 : 5.2, n === 1 ? 9 : 6)) })
  const busy = CREW[n - 1]; crew.forEach((c, k) => { c.position.set(busy[0] + Math.sin(now * .23 + k * 1.7) * 9 + (k - 1.5) * 9, busy[1] + Math.sin(now * .31 + k * 2.3) * 6, busy[2] + Math.cos(now * .19 + k) * 8); c.rotation.set(Math.sin(now * .2 + k) * .6, now * .12 * (k % 2 ? 1 : -1) + k, Math.sin(now * .17 + k * 2) * .7); c.scale.setScalar(big ? 1.5 : 1) })
  bits.forEach((b, k) => { const s = b.t < 1.4 ? (1.4 - b.t) * 1.6 * (b.s ?? 1) * (Math.sin(now * 40 + k) * .3 + .7) : 0; M.makeScale(s, s, s).setPosition(b.p); spark.setMatrixAt(k, M) }); spark.instanceMatrix.needsUpdate = true
  const a = yaw + since * turn - orbit.x, b = clamp(pitch + orbit.y, -1.3, 1.3), tall = camera.aspect < 1 ? 1.45 : 1, R = far * tall * (1 - (still.matches ? 0 : since * .006)), s = big ? station : slot(1)
  const place = (x, y, z, o) => o.set(s.p.x + x * Math.cos(s.a) - z * Math.sin(s.a), s.p.y + y, s.p.z + x * Math.sin(s.a) + z * Math.cos(s.a))
  camera.clearViewOffset(); place(to[0] + Math.sin(a) * Math.cos(b) * R, to[1] + Math.sin(b) * R, to[2] + Math.cos(a) * Math.cos(b) * R, camera.position); camera.up.copy(Y); camera.lookAt(place(...to, at)); camera.fov = 50; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
}
