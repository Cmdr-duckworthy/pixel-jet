// What stands on a far world besides stones: the light the player leaves there, and a few things somebody else left. Those are never marked and nobody mentions them.
// Come down beside one and a piece of it comes along; back at Harrow Field it goes on the shelf in the hangar
import * as THREE from 'three'
import { scene, camera } from './render.js'
import { Build } from './jet.js'
import { box } from './life.js'
import { MOON, aloft, lunar, under } from './lunar.js'
import { world, WORLDS, site } from './worlds.js'
import { planet, stuff, forget } from './planet.js'
import { known, learn } from './scan.js'
import { career, write } from './career.js'
import { gun } from './railgun.js'
import { say, buzz } from './fx.js'
import * as sfx from './audio.js'

const lit = new THREE.MeshBasicMaterial({ color: 0xffd070, fog: false }), ghost = new THREE.MeshBasicMaterial({ color: 0xffd070, fog: false, transparent: true, opacity: .16, depthWrite: false, side: THREE.DoubleSide, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })
const group = (b, lamp, y) => { const g = new THREE.Group(), m = b.mesh(stuff); m.castShadow = true; g.add(m); if (lamp) { const l = new THREE.Mesh(new THREE.OctahedronGeometry(lamp), lit); l.position.y = y; g.add(l); g.lamp = l } g.visible = false; scene.add(g); return g }
const legs = (b, h, c, d) => { for (let i = 0; i < 3; i++) { const a = i * 2.094, x = Math.sin(a), z = Math.cos(a); b.poly([[x * h * .5, 0, z * h * .5], [x * h * .5 + z * .5, 0, z * h * .5 - x * .5], [z * .25, h * .55, -x * .25], [0, h * .55, 0]], c) } box(b, 0, h * .3, 0, .6, h * .7, .6, c, d); box(b, 0, h * .42, 0, 1.6, 1.4, 1.6, 0xd9542f, 0xb23a32); return b }
const light = group(legs(new Build(), 9, 0xf3e4cf, 0xcdb79c), 2, 10.6), beam = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 700, 6, 1, true).translate(0, 360, 0), ghost); light.add(beam)
const MODELS = {
  wreck: () => { const b = new Build(), W = [0x6f7f86, 0x55646c, 0x8d9aa0]; b.poly([[-9, -.5, -5], [-2, 7, -4], [1, 6, 3], [-7, -.5, 4]], W[0]).poly([[-2, 7, -4], [2, 6.4, -4.4], [4, 5.4, 2], [1, 6, 3]], W[2]).poly([[4, -1, 9], [6, 3, 6], [13, 1, 10], [11, -1, 14]], W[1]).poly([[-14, 0, 10], [-11, 1.4, 8], [-10, .4, 13]], W[0]); for (let i = 0; i < 4; i++) box(b, -6 + i * 2.4, -.5, 12 + i * i * .8, 1.2, .8 + i % 2, 1.4, W[i % 3], 0x3a3553); box(b, -3, 2.8, -4.2, 2.6, .8, .3, 0xd9542f); return group(b) },
  lamp: () => { const b = legs(new Build(), 7, 0x55646c, 0x3a3553); box(b, 1.4, .2, 0, 2.4, 1.6, 2, 0x8d9aa0, 0x55646c); const g = group(b, .9, 8.2); g.rotation.z = .3; return g },
  stone: () => { const b = new Build(); for (let i = 0; i < 7; i++) { const a = i * .9, h = i ? 2 + i % 3 * 1.3 : 9; box(b, i ? Math.sin(a) * 8 : 0, -.5, i ? Math.cos(a) * 8 : 0, i ? 1.4 : 2.4, h, i ? 1.4 : 1.6, 0x2b2748, 0x1b1830) } return group(b, .8, 10.4) },
}
const made = {}, spots = [] // spots: where this world's are: { id, kind, name, x, z }
export const finds = { spots, carry: null, lost: () => { finds.carry = null } } // carry: what is on board
const HERE = 16000, all = WORLDS.flatMap(c => (c?.finds ?? []).map(([kind, name], i) => ({ id: `${c.id}-${kind}`, kind, name, w: c.id, i })))
export const findOf = id => all.find(a => a.id === id)
let was = 0, hum = 0
export function settleIn() { // whenever another world comes, or the light has been moved: nothing grows where these stand
  was = world.i; spots.length = 0; planet.clear.length = 0; for (const g of Object.values(made)) g.visible = false; light.visible = false; if (!was) return
  for (const a of all) if (a.w === was) { const [x, z] = site(40 + a.i, world.card, HERE); spots.push({ ...a, x, z }); planet.clear.push([x, z, 90]) }
  const b = known().beacon; planet.clear.push(b ? [...b, 260] : [...site(0), 260]); forget()
}
export const canPlant = f => !!world.i && !!f.landed && f.speed < 4 && !gun.on && (!world.card.hollow || under(f.pos.y)) && (!known().beacon || Math.hypot(known().beacon[0] - f.pos.x, known().beacon[1] - f.pos.z) > 600)
export function plant(f) { // beside the plane, not under it
  let x = Math.round(f.pos.x + Math.cos(f.heading) * 26), z = Math.round(f.pos.z + Math.sin(f.heading) * 26); if (world.card.gas) { x = 70; z = Math.max(-600, Math.min(600, z)) } // on the edge of the platform, clear of the strip
  known().beacon = [x, z]; learn(); settleIn(); say('LIGHT LEFT ON'); sfx.clunk(); sfx.fanfare(); buzz(60, 1)
}
export function stepFinds(dt, f, alive, home) {
  if (was !== world.i) settleIn()
  if (!alive) { finds.carry = null; return }
  if (finds.carry && home && !world.i) { if (career.on && !career.data.finds.includes(finds.carry)) { career.data.finds.push(finds.carry); write(); say('ONE FOR THE SHELF'); sfx.fanfare() } finds.carry = null }
  if (!world.i || !aloft(f.pos.y)) return
  for (const s of spots) {
    if (career.on && career.data.finds.includes(s.id) || finds.carry === s.id) continue; const d = Math.hypot(s.x - f.pos.x, s.z - f.pos.z)
    if (s.kind === 'stone' && d < 3000 && (hum -= dt) <= 0) { hum = .25 + d / 1500; sfx.beep(180 + 240 * (1 - d / 3000), .5, .03) } // the nearer, the quicker
    if (d < 90 && f.landed && f.speed < 4 && !finds.carry) { finds.carry = s.id; say(s.name.toUpperCase()); sfx.ratchet(); buzz(50) }
  }
}
export function drawFinds(t) {
  const c = camera.position, near = world.i && aloft(c.y) && c.y - MOON < 2900, b = near && known().beacon; light.visible = !!b
  if (b) { light.position.set(b[0], MOON + lunar(...b) - .3, b[1]); light.lamp.visible = t % 1.6 < .5; ghost.opacity = t % 1.6 < .5 ? .3 : .12; const d = Math.hypot(b[0] - c.x, b[1] - c.z); beam.scale.set(.5 + d / 500, 1, .5 + d / 500) }
  for (const s of spots) { const g = made[s.kind] ??= MODELS[s.kind](), taken = career.on && career.data.finds.includes(s.id) || finds.carry === s.id; g.visible = near && Math.hypot(s.x - c.x, s.z - c.z) < 2800; if (!g.visible) continue; g.position.set(s.x, MOON + lunar(s.x, s.z) - .3, s.z); if (g.lamp) g.lamp.visible = !taken && t % 3.1 < .25 }
}
export const hideFinds = () => { light.visible = false; for (const g of Object.values(made)) g.visible = false }
// What the shelf shows, 16 by 16, one letter a pixel's colour
export const PICTURES = {
  wreck: ['................', '.......aaa......', '......abbba.....', '.....abbbba.....', '....abbbbba.....', '...abbrrbba.....', '...abbrrbba.....', '..abbbbbbba.....', '..abbbbbbbba....', '.abbbbbbbbba....', '.abbbcbbcbba....', 'abbbbbbbbbbba...', 'accbbbbccbbba...', '.accc.accbbcca..', '..a....a.cccaa..', '................'],
  lamp: ['................', '......yyy.......', '.....yywyy......', '.....ywwwy......', '.....yywyy......', '......yyy.......', '......aaa.......', '.......c........', '.......c........', '.......c........', '......acc.......', '.....a.c.c......', '....a..c..c.....', '...a...c...c....', '..aa..aaa..cc...', '................'],
  stone: ['................', '.....nnnn.......', '....nvvvvn......', '....nvvvmn......', '...nvvtvmn......', '...nvvtvmn......', '...nvtttmn......', '...nvvtvmmn.....', '..nvvvtvvmn.....', '..nvvtttvmn.....', '..nvvvtvvmn.....', '..nvvvvvvmmn....', '..nvvvvvvvmn....', '..nnvvvvvmmn....', '...nnnnnnnn.....', '................'],
}
const INKS = { a: '#3a3553', b: '#8d9aa0', c: '#55646c', r: '#d9542f', y: '#e8b050', w: '#fffdf5', n: '#110f1c', v: '#4c495d', m: '#2b2748', t: '#7fe8ff' }
export const picture = (g, kind) => PICTURES[kind].forEach((r, y) => [...r].forEach((c, x) => { if (INKS[c]) { g.fillStyle = INKS[c]; g.fillRect(x, y, 1, 1) } }))
