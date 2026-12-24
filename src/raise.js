// The scenes in which a new part of a station is put together, up there in the real world. rocket.js starts one when the booster is home, steps it and lets it place the camera.
// The moon base goes up the same way, load by load, and the player's own plane waits while it does.
// Nothing is decided here: what is built is written down before a scene starts, so leaving early ends in the same place as watching
import * as THREE from 'three'
import { camera } from './render.js'
import { Build, shipMesh } from './jet.js'
import { box, paint } from './life.js'
import { station, model as halo, assemble, piece, PARTS, light, hull, block, beam, place as halfway, WHITE, PALE, GREY, BLACK, GLASS } from './station.js'
import { shape, slot, make } from './orbiters.js'
import * as luna from './moonbase.js'
import { MOON } from './lunar.js'
import { glow } from './railgun.js'
import { ship as vessel, section, BERTH, SHIP_AT, place as town, low, show as liner, dressShip, out as people } from './colony.js'
import { puff, jolt } from './fx.js'
import * as sfx from './audio.js'

const { smoothstep, clamp } = THREE.MathUtils, SPIN = .03, still = matchMedia('(prefers-reduced-motion: reduce)')
const LONG = [22, 24, 26, 26, 28, 32, 20, 27, 27, 25, 34, 24, 15, 30, 27] // seconds: the small station, the five parts of Halo, the six loads for the moon and its railgun coming on, the colony ship put together and the colony ship landing
export const raise = { n: 0, t: 0, get long() { return LONG[raise.n - 1] } } // n: 0 for nothing, 1 for the small station, 2 to 6 for Halo, 7 to 12 for the moon, 13 for the lights, 14 and 15 for the colony ship
export const DROP = [-62, 0, 450] // where a load comes down, from the middle of the base
let parts = [], root = null, locks = [], lit = [], done = 0, base = null
const at = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0)
const out = (u, a = 0, b = 1) => { const k = clamp((u - a) / (b - a), 0, 1); return 1 - (1 - k) ** 3 } // quick at first, then slowly home

// The ship that brought it, with a nose that opens, four people in suits and the sparks where something locks
const ship = shipMesh(), doors = [-1, 1].map(s => { const b = new Build(); for (let i = 0; i < 6; i++) { const P = (a, r, z) => [s * Math.sin(a) * r, Math.cos(a) * r, z], [p, q] = [i, i + 1].map(k => k * Math.PI / 6); b.poly([P(p, 2.7, 0), P(q, 2.7, 0), P(q, 2.5, -8), P(p, 2.5, -8)], WHITE); b.poly([P(p, 2.5, -8), P(q, 2.5, -8), P(q, .2, -15)], i % 2 ? PALE : WHITE) } const m = b.mesh(hull); m.position.z = -8; ship.add(m); return m })
export const suit = new Build(); box(suit, 0, 0, 0, 1.3, 1.7, .8, 0xf3f1ee, 0xc9ccd6); box(suit, 0, .2, .7, 1.1, 1.3, .6, 0xc9ccd6, 0x8f95ab); box(suit, 0, 1.75, 0, 1.05, 1, 1, 0xf3f1ee); box(suit, 0, 1.95, -.5, .8, .6, .1, 0xe8b050); for (const s of [-1, 1]) { box(suit, s * .9, .5, -.4, .42, .42, 1.5, 0xf3f1ee); box(suit, s * .36, -1.4, 0, .5, 1.5, .6, 0xf3f1ee, 0x8f95ab) } box(suit, 0, .9, -.45, .9, .25, .1, 0xd9542f)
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
  // The moon. The lander comes down by itself and folds its legs out on the way
  gs => { const [body, ...legs] = gs; legs.forEach((g, i) => { const [s, k] = [i < 2 ? 1 : -1, i % 2 ? -1 : 1]; body.add(g); g.position.set(s * 6, 0, k * 6); go(g, 3 + i * .25, 5 + i * .25, u => { const a = 1.9 * (1 - out(u)); g.rotation.set(-k * a, 0, s * a) }, V(-330 + s * 6, 60, 260 + k * 6)) }); go(body, 0, 10, u => { body.position.y = 12 + 330 * (1 - u) ** 2 }, V(-330, 1, 260)) },
  gs => { // rovers first, then the homes fill with air
    gs.slice(0, 4).forEach((g, i) => { const k = i >> 1, a = 4 + k * 1.4; if (i % 2) return go(g, a + 3, a + 7, u => { g.visible = u > 0; g.scale.z = Math.max(.01, u); }, V(...DROP)); go(g, a, a + 7, u => { const e = smoothstep(u, 0, 1); g.visible = u > 0; g.position.set(THREE.MathUtils.lerp(DROP[0], g.home.x, smoothstep(u, 0, .7)), 0, THREE.MathUtils.lerp(DROP[2], g.home.z, e)); g.rotation.y = Math.sin(e * Math.PI) * (g.home.x < -100 ? .9 : .1) }, g.home) })
    gs.slice(4, 8).forEach((g, i) => go(g, 11.4 + i * 2, 15 + i * 2, u => { g.visible = u > 0; const k = out(u), w = Math.sin(u * 14) * (1 - u) * .06; g.scale.set(.3 + .7 * k + w, Math.max(.02, k - w), .3 + .7 * k + w) }, V(g.home.x, 6, g.home.z))); gs.slice(8).forEach((g, i) => go(g, 19.4 + i * .8, 21 + i * .8, u => { g.visible = u > 0; g.scale.setScalar(Math.max(.02, out(u))) }, g.home))
  },
  gs => { // diggers cut the footings while the strip rolls out
    gs.slice(0, 4).forEach((g, i) => go(g, 8 + i * 2.4, 11 + i * 2.4, u => { g.visible = u > 0; g.scale.z = Math.max(.01, smoothstep(u, 0, 1)) }, V(0, 1, 350 - i * 350))); for (const [g, a] of [[gs[4], 17.4], [gs[5], 20.4]]) go(g, a, a + 3, u => { g.visible = u > 0; g.scale.y = Math.max(.01, out(u)) }, V(g.home.x, 30, g.home.z))
    for (let i = 0; i < 3; i++) { const g = digger(); parts.gs.push(g); const z0 = 520 - i * 330; go(g, 2.5 + i * .4, 25, u => { const s = u * 22; g.position.set(112, Math.abs(Math.sin(s * 5)) * .25, z0 - u * 300); g.rotation.y = 0; g.arm.rotation.x = .25 + Math.sin(s * 2.2 + i) * .45; g.cut.scale.z = Math.max(.01, u * 300) }, V(112, 4, z0 - 300)) }
  },
  gs => { const n = gs.length - 2; gs.slice(0, n).forEach((g, i) => go(g, 3 + i * 1.9, 5.6 + i * 1.9, u => { g.visible = u > 0; const k = 1 - out(u); g.position.set(112 + 160 * k, g.home.y + 130 * k, g.home.z); g.rotation.z = -.5 * k }, V(112, g.home.y, g.home.z - 100))); gs.slice(n).forEach((g, i) => go(g, 1.4 + i * 1.4, 4 + i * 1.4, u => { g.scale.y = Math.max(.01, out(u)) }, g.home)) },
  gs => { // a crane that walks up the ramp and stands the coils on it one by one
    const c = crane(), each = 27 / gs.length; parts.gs.push(c); go(c, 0, 30, u => { const i = clamp((u * 30 - 2) / each, 0, gs.length - 1), a = gs[Math.floor(i)].home, b = gs[Math.min(gs.length - 1, Math.ceil(i))].home, y = THREE.MathUtils.lerp(a.y, b.y, i % 1) + 62; c.position.set(166, 0, THREE.MathUtils.lerp(a.z, b.z, i % 1)); c.mast.scale.y = y; c.jib.position.y = y; const load = parts.gs[Math.floor(i)]; c.rope.position.set(-54, 0, 0); c.rope.scale.y = Math.max(1, y - load.position.y - 8) }, V(166, 1, -876))
    gs.forEach((g, i) => go(g, 1.4 + i * each, 2.2 + i * each, u => { g.visible = u > 0; const k = 1 - smoothstep(u, 0, 1); g.position.y = g.home.y + 46 * k; g.rotation.y = k * 1.2 }, g.home))
  },
  gs => { // panels fold open, the dish looks up, and cables run out to the rails
    const g8 = gs[8]
    gs.slice(0, 8).forEach((g, i) => go(g, 1.6 + i * .7, 4.4 + i * .7, u => { g.scale.x = Math.max(.03, out(u)); g.rotation.y = (1 - out(u)) * .8 }, g.home)); go(gs[8], 7.4, 11, u => { g8.scale.setScalar(Math.max(.02, out(u))); g8.rotation.y = (1 - out(u)) * 2.6 }, V(-230, 60, -300));
    WIRES.forEach(([x0, z0, x1, z1], i) => { const g = wire(x0, z0, x1, z1); parts.gs.push(g); go(g, 10.4 + i * 2, 12.6 + i * 2, u => { g.visible = u > 0; g.scale.z = Math.max(.001, u) }, V(x1, 2, z1)) })
  },
  () => { const g = new THREE.Group(), b = new Build(); block(b, -3, 3, 1, 6, -4, 4, 0xd9a441, 0xe8b050); block(b, -3.2, 3.2, 3, 4, -4.2, 4.2, BLACK); g.add(b.mesh(hull)); base.add(g); parts.gs = [g]; const p = V(0, 0, 0); go(g, 8.6, 11.2, u => { const s = u ** 2.2 * 5200, k = Math.min(s, luna.railLong); luna.rail(k, p); g.position.copy(p); if (s > k) g.position.add(V(0, Math.sin(.85), -Math.cos(.85)).multiplyScalar(s - k)); g.rotation.x = Math.max(0, k - 760) / 900; g.visible = u < 1 }, V(112, 700, -900)) },
  () => { // the colony ship: from the middle outwards, every piece from another side, and the lights come on home by home
    parts.gs = [3, 2, 4, 1, 5, 0, 6, 7].map((k, i) => { const g = section(k), s = i % 2 ? 1 : -1; g.home = V(0, 0, 0); root.add(g); if (g.lit) { g.lit.visible = false; lit.push(g.lit) } go(g, 2 + i * 2.7, 5.4 + i * 2.7, k > 6 ? u => { g.visible = u > 0; const e = Math.max(.01, out(u)); g.scale.y = e; g.position.y = -20 * (1 - e) } : hang(g, V(s * 420, i % 3 * 160 - 120, (k - 3) * 90), s * .8), V(0, 24, [-180, -146, -88, -30, 25, 90, 158, 0][k])); return g })
  },
  () => { parts.gs = [] }, // it lands by itself, see show()
]
const WIRES = [[-400, 130, -340, -190], [-340, -190, -110, -230], [-110, -230, 60, -420], [60, -420, 104, -860]]
const wire = (x0, z0, x1, z1) => { const g = new THREE.Group(), b = new Build(); block(b, -1, 1, 0, 1.4, 0, 1, 0xd9542f, 0xe8803c); g.add(b.mesh(hull)); const l = Math.hypot(x1 - x0, z1 - z0); g.children[0].scale.z = l; g.position.set(x0, .3, z0); g.rotation.y = Math.atan2(x1 - x0, z1 - z0); base.add(g); return g }
const digger = () => { const g = new THREE.Group(), b = new Build(), a = new Build(), c = new Build(); block(b, -7, 7, 3, 7, -9, 10, 0xe8b050, 0xf0c860); block(b, -6, 1, 7, 14, -5, 5, WHITE); block(b, -5.4, .4, 9, 13, -5.4, -5, GLASS); block(b, 2, 6, 7, 10, 0, 9, BLACK); for (const s of [-1, 1]) block(b, s * 6, s * 9, 0, 5, -11, 11, BLACK); beam(a, [0, 0, 0], [0, 9, -13], 1.6, 0xe8b050); beam(a, [0, 9, -13], [0, -6, -21], 1.4, 0xe8b050); block(a, -4, 4, -9, -4, -24, -18, GREY, BLACK); block(c, -6, 6, .1, .5, 0, 1, 0x39395a); g.add(b.mesh(hull)); g.arm = a.mesh(hull); g.arm.position.set(3, 7, -7); g.cut = c.mesh(hull); g.cut.position.z = 8; g.add(g.arm, g.cut); base.add(g); return g }
const crane = () => { const g = new THREE.Group(), part = (draw, y = 0) => { const b = new Build(); draw(b); const m = b.mesh(hull); m.position.y = y; g.add(m); return m }; part(b => { block(b, -13, 13, 2, 9, -13, 13, 0xe8b050, 0xf0c860); for (const s of [-1, 1]) block(b, s * 10, s * 16, 0, 6, -16, 16, BLACK) }); g.mast = part(b => { for (const x of [-3, 3]) for (const z of [-3, 3]) block(b, x - .7, x + .7, 0, 1, z - .7, z + .7, 0xe8b050) }); g.jib = part(b => { block(b, -62, 26, -3, 1, -2.4, 2.4, 0xe8b050, 0xf0c860); block(b, 14, 26, -9, -3, -5, 5, BLACK); block(b, -5, 5, 0, 9, -5, 5, WHITE) }); g.rope = part(b => block(b, -.5, .5, -1, 0, -.5, .5, BLACK)); g.jib.add(g.rope); base.add(g); return g }
// A box on four little rockets: how every load but the first comes down
const pod = new Build(); { block(pod, -7, 7, 3, 13, -9, 9, 0xd9a441, 0xe8b050); for (const x of [-4, 4]) block(pod, x - .8, x + .8, 2.9, 13.1, -9.2, 9.2, BLACK); for (const s of [-1, 1]) for (const k of [-1, 1]) { beam(pod, [s * 7, 5, k * 8], [s * 10, 0, k * 11], .7, GREY); block(pod, s * 7, s * 9.4, 5, 9, k * 7 - 1.4, k * 7 + 1.4, WHITE) } }
export const podMesh = () => pod.mesh(hull)
const box_ = podMesh(), jets = new THREE.Mesh(new THREE.ConeGeometry(2.2, 14, 8).rotateX(Math.PI), new THREE.MeshBasicMaterial({ color: 0xbfeaff, fog: false })); jets.position.y = -6
// Where to look from: [until when, yaw, pitch, how far, turning by how much a second, what at]. Yaw 0 is from behind, like coming in to land
const VIEWS = [
  [[8, -.7, .25, 330, .03, [0, 0, 30]], [16, .5, .5, 250, .05, [0, 20, 0]], [99, -.4, .2, 380, .04, [0, 10, 0]]],
  [[9, -.9, .3, 720, .03, [0, -30, -200]], [15, 1.3, .1, 190, .04, [0, -30, 60]], [99, .7, .3, 1250, .03, [0, -30, 0]]],
  [[7.4, -.8, .3, 1050, .03, [0, 100, 0]], [18.2, .8, .42, 1250, .025, [0, 20, 0]], [21.5, .9, .25, 260, .03, [50, 10, -150]], [99, -.25, .3, 1300, .03, [0, 0, 0]]],
  [[7, .5, .3, 900, .03, [0, -10, 200]], [14, .35, .55, 560, .03, [160, -20, 400]], [99, -.5, .5, 1350, .03, [0, 0, 0]]],
  [[8, -.5, .2, 1150, .03, [0, 0, 100]], [14.5, .4, .12, 1000, .02, [0, 0, 0]], [17.5, .5, -.1, 330, .03, [170, 170, 0]], [99, -.35, .25, 1250, .03, [0, 0, 0]]],
  [[8, .35, .15, 900, .03, [0, 0, 0]], [15, -.45, .1, 1700, .02, [0, 0, 0]], [18.5, -.5, .05, 380, .03, [-330, 240, 0]], [25, .3, .2, 1750, .03, [0, 0, 0]], [99, .06, .12, 1550, .02, [0, 0, 0]]],
  [[10.4, .7, .12, 190, .03, [-330, 40, 260]], [99, 1.9, .2, 95, .05, [-330, 16, 260]]],
  [[4, .5, .2, 170, .03, [-62, 10, 450]], [11.2, 1.1, .22, 330, .03, [-130, 0, 280]], [19, .55, .3, 420, .03, [-190, 10, 30]], [99, 1.2, .35, 480, .03, [-190, 10, 30]]],
  [[8, 1, .16, 190, .04, [112, 0, 440]], [17.4, .6, .42, 1150, .03, [0, 0, 0]], [99, 1.7, .22, 560, .03, [-100, 0, 100]]],
  [[9, .9, .3, 620, .03, [112, 0, 300]], [99, 1.15, .12, 1150, .03, [112, 100, -350]]],
  [[9, .8, .2, 210, .03, [112, 20, 420]], [21, 1.1, .16, 760, .03, [112, 30, -150]], [99, 1.7, .1, 620, .04, [112, 190, -760]]],
  [[8, -.7, .35, 420, .03, [-440, 0, 20]], [12, -.5, .1, 300, .03, [-230, 40, -300]], [99, .5, .3, 900, .02, [-60, 60, -500]]],
  [[8.4, .5, .3, 620, .03, [112, 60, -60]], [99, .5, .08, 760, .01, [112, 260, -700]]],
  [[9, .9, .25, 520, .04, [0, 0, -40]], [18, 2.2, .15, 480, .04, [0, 0, 20]], [99, .8, .2, 640, .04, [0, 0, 0]]],
  [[10.5, .9, .06, 520, .02, [0, 120, 0]], [16, 1.25, .1, 330, .03, [20, 40, 60]], [99, 1.35, .16, 190, .03, [70, 14, 135]]],
]
const CREW = [[14, 24, 20], [0, -10, 130], [20, 12, 6], [220, -10, 440], [175, 178, 26], [-300, 300, 54], [-300, 0, 285], [-90, 0, 470], [128, 0, 380], [140, 0, 300], [150, 0, 420], [-330, 0, 60], [150, 0, 480], [40, 30, 0], [0, 0, 0]] // where the people are busy

export function start(n, hurt = [0, 0, 0]) {
  stop(); raise.n = n; raise.t = 0; done = 0; parts = []; lit = []
  if (n === 14) { root = new THREE.Group(); root.position.set(...BERTH); halo.add(root); base = root; liner.mode = 'off'; SCENES[13]() } else if (n > 14) { base = vessel; liner.mode = 'scene'; liner.hurt = hurt; people.t = -1; SCENES[14]() } else if (n > 6) { luna.assemble(Math.min(6, n - 7)); luna.site.busy = n > 12 ? 'power' : true; base = luna.model; const gs = n > 12 ? [] : luna.PARTS[n - 7].map(luna.piece); parts.gs = [...gs]; SCENES[n - 1](gs); if (n > 7 && n < 13) { base.add(box_); box_.add(jets) } }
  else if (n === 1) SCENES[0](); else { assemble(n - 2); halo.busy = true; base = halo; const gs = PARTS[n - 2].map(piece); root = null; SCENES[n - 1](gs); parts.gs = gs; lit = gs.filter(g => g.lit).map(g => g.lit); if (n > 4) for (const l of lit) l.visible = false }
  base.add(ship, spark, ...crew); spark.visible = true; ship.visible = n < 7 || n === 14; for (const c of crew) c.visible = n < 15
  sfx.whoosh()
}
export function stop() { // tidies up, wherever it was. rocket.js then shows the station as it really is
  if (!raise.n) return; if (raise.n > 13) { liner.mode = ''; people.t = -1 } if (root) { if (raise.n === 1) slot(1).body.visible = true; root.traverse(o => o.geometry?.dispose()); root.removeFromParent() } for (const g of parts.gs ?? []) { g.traverse(o => o.geometry?.dispose()); g.removeFromParent() }
  for (const o of [ship, spark, ...crew]) { o.visible = false; o.removeFromParent() } box_.removeFromParent(); halo.busy = luna.site.busy = false; glow.geometry.setDrawRange(0, Infinity); halo.lag = 0; raise.n = 0; root = null; parts = []; for (const b of bits) b.t = 9
}
export function step(dt) { // true when it is over
  const { n } = raise; raise.t += dt; const { t } = raise, big = n > 1
  for (const p of parts) { const u = clamp((t - p.a) / (p.b - p.a), 0, 1); p.move(u); if (u === 1 && !p.shut) { p.shut = true; lock(p.where.x, p.where.y, p.where.z, n === 14 ? 2 : n > 6 ? 1.2 : big ? 2.2 : .8); sfx.clunk(); if (p.g.lit && n > 1 && n < 7) p.g.lit.visible = true } }
  if (n === 1) { const l = lit[0].geometry, all = l.attributes.position.count; l.setDrawRange(0, Math.floor(clamp((t - 16.2) / 3.4, 0, 1) * all / 6) * 6) } // one window after the other
  if (n > 4 && n < 7) { // the rings stand still until they are closed, then pick up speed until they are where the clock says
    const a = n === 5 ? 19 : 2, b = n === 5 ? 24 : 3, left = n === 6 ? 0 : t > b ? 0 : t > a ? (b - t) ** 2 / (2 * (b - a)) : a - t + (b - a) / 2; halo.lag = -SPIN * left // shortcut: only the first ring has to start from a stop
  }
  if (n === 6 && t > 24.5) { const lamps = halo.children.find(c => c.material === light), all = lamps.geometry.attributes.position.count; lamps.geometry.setDrawRange(0, Math.floor(clamp((t - 24.8) / 4.6, 0, 1) * all / 72) * 72); if (done < 1) { done = 1; sfx.whoosh() } } // from one end of the strip to the other
  if (n === 13) { glow.geometry.setDrawRange(0, Math.floor(clamp((t - 1.2) / 6, 0, 1) * glow.geometry.attributes.position.count / 24) * 24); if (t > 1.2 && t < 7 && Math.floor(t * 5) !== Math.floor((t - dt) * 5)) sfx.beep(110 * 2 ** (t / 3), .2, .08); if (t > 8.6 && done < 1) { done = 1; sfx.cannon() } }
  if (n === 14 && t > 24.5) { const k = clamp((t - 24.5) / 3, 0, 1) * 3; [1, 0, 2].forEach((i, o) => { const g = lit[i].geometry, u = clamp(k - o, 0, 1); lit[i].visible = u > 0; g.setDrawRange(0, Math.round(u * g.attributes.position.count / 24) * 24) }) }
  if (n === 15) { // down on its own fire, a wall of dust, then the ramp and everybody at once
    const y = GROUND.p.y; if (t > 6 && t < 12.4) { jolt(.3 * smoothstep(t, 6, 11)); for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, r = 40 + (t - 6) * 26 * Math.random(); puff(GROUND.p.x + Math.sin(a) * r, y + 5, GROUND.p.z + Math.cos(a) * r * 2, 13 + (t - 6) * 2, 3, i ? 0xd18f67 : 0xb36852, 5) } }
    if (t > 11 && done < 1) { done = 1; sfx.cannon(); jolt(1) } people.t = t > 16.5 ? t - 16.5 : -1
  }
  for (const b of bits) if (b.t < 1.4) { b.t += dt; b.p.addScaledVector(b.v, dt); b.v.multiplyScalar(1 - 1.4 * dt) }
  const over = t > raise.long; if (!over && t > raise.long - 2.6 && done < 2) { done = 2; sfx.fanfare() }
  return over
}
function landing(t, now) { // what the colony ship does while it comes down
  const p = town(), k = clamp(t / 11, 0, 1), y = 900 * (1 - k) ** 2.2; GROUND.p.set(p.x + SHIP_AT.x, MOON + p.y + low(SHIP_AT.x, SHIP_AT.z), p.z + SHIP_AT.z)
  vessel.position.copy(GROUND.p).add(at.set(0, 48.6 + y, y * .4)); vessel.quaternion.setFromAxisAngle(at.set(1, 0, 0), .1 * (1 - k)); vessel.scale.setScalar(1); dressShip({ legs: smoothstep(t, 3, 5.5), ramp: smoothstep(t, 13, 16), burn: t < 11.6 ? 1 : 0, hurt: liner.hurt }, now)
}
const DOCK = { p: V(0, 0, 0), a: 0 }
const GROUND = { p: V(0, MOON, 0), a: 0 }
export function show(orbit, now) { // orbit: how far the player has turned the camera
  const { n, t } = raise; if (n === 15) landing(t, now); const big = n > 1, i = VIEWS[n - 1].findIndex(w => t < w[0]), [, yaw, pitch, far, turn, to] = VIEWS[n - 1][i], since = t - (i ? VIEWS[n - 1][i - 1][0] : 0)
  const come = 1 - out(t, 0, 2.4), leave = Math.max(0, t - (n === 1 ? 9 : 6)) ** 2 * 14, moon = n > 6 && n !== 14, size = big ? 5 : 1; ship.scale.setScalar(size)
  if (n === 1) ship.position.set(0, 0, 178 + come * 260 + leave); else ship.position.set(-150 - leave * .3, 210 + leave * .2, 420 + come * 700 + leave)
  if (moon) { const k = Math.max(0, 1 - t / 3.2), h = k * k * 260; box_.position.set(DROP[0], h, DROP[2]); jets.visible = k > .02; jets.scale.y = .8 + .3 * Math.sin(now * 50) }
  ship.visible = !moon && leave < 4000; ship.userData.flame.visible = come > .05 && t < 1.6 || leave > 0; doors.forEach((d, k) => { d.rotation.y = (k ? -1 : 1) * 1.9 * (smoothstep(t, 1.6, 3) - smoothstep(t, n === 1 ? 8 : 5.2, n === 1 ? 9 : 6)) })
  const busy = CREW[n - 1]; crew.forEach((c, k) => { c.position.set(busy[0] + Math.sin(now * .23 + k * 1.7) * 9 + (k - 1.5) * 9, busy[1] + Math.sin(now * .31 + k * 2.3) * 6, busy[2] + Math.cos(now * .19 + k) * 8); c.rotation.set(Math.sin(now * .2 + k) * .6, now * .12 * (k % 2 ? 1 : -1) + k, Math.sin(now * .17 + k * 2) * .7); c.scale.setScalar(big ? 1.5 : 1); if (moon) { const s = now * .5 + k * 1.6; c.position.set(busy[0] + Math.sin(s) * 13 + k * 5, 4.2 + Math.abs(Math.sin(now * 1.7 + k)) * 2.2, busy[2] + Math.cos(s * .8 + k) * 13); c.rotation.set(.1, Math.atan2(-Math.cos(s), Math.sin(s * .8 + k)), 0); c.visible = t > (n === 7 ? 11.5 : 3.4) } })
  bits.forEach((b, k) => { const s = b.t < 1.4 ? (1.4 - b.t) * 1.6 * (b.s ?? 1) * (Math.sin(now * 40 + k) * .3 + .7) : 0; M.makeScale(s, s, s).setPosition(b.p); spark.setMatrixAt(k, M) }); spark.instanceMatrix.needsUpdate = true
  const a = yaw + since * turn - orbit.x, b = clamp(pitch + orbit.y, -1.3, 1.3), tall = camera.aspect < 1 ? 1.45 : 1, R = far * tall * (1 - (still.matches ? 0 : since * .006)), s = moon ? GROUND : n === 14 ? DOCK : big ? station : slot(1); if (n === 14) { DOCK.p.copy(halfway(...BERTH)); DOCK.a = station.a } else if (n < 15) GROUND.p.set(0, MOON, 0)
  const place = (x, y, z, o) => o.set(s.p.x + x * Math.cos(s.a) - z * Math.sin(s.a), s.p.y + y, s.p.z + x * Math.sin(s.a) + z * Math.cos(s.a))
  camera.clearViewOffset(); place(to[0] + Math.sin(a) * Math.cos(b) * R, to[1] + Math.sin(b) * R, to[2] + Math.cos(a) * Math.cos(b) * R, camera.position); camera.up.copy(Y); camera.lookAt(place(...to, at)); camera.fov = 50; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
}
