import * as THREE from 'three'
import { scene, NOISE, SKY, SUN, skyUniform, flare, clock } from './render.js'
import { season } from './season.js'
import { missileMesh, TIPS } from './jet.js'
import { vapour, HIGH } from './flight.js'
import { aloft, bomb } from './lunar.js'
import { offHull } from './tank.js'
import { surface, ground, solid as hard, blockAt, BH, treeAt, killBlock, fellTree, blast, detail, SHOCK } from './world.js'
import { topple, stepRubble, clearRubble } from './rubble.js'
import { fling, stepFling } from './fling.js'
import { wear, stepWear } from './wear.js'
import { FALL, COUNT, GAP } from './bombs.js'
import { life, lifeAt, carNear, strikeLife } from './life.js'
import { guns } from './flak.js'
import { punchHole, sky } from './clouds.js'
import { under } from './wash.js'
import * as sfx from './audio.js'
import { ROSTER } from './roster.js'
import { rumble } from './gamepad.js'
import { absorb, stepShield, freshShield, shield } from './shield.js'

const R = (a = 1) => (Math.random() - .5) * 2 * a
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color()
const Z = new THREE.Vector3(0, 0, 1), UPWARD = new THREE.Vector3(0, 1, 0)

// Fixed-size voxel pool; the oldest voxel is reused when it is full.
const upload = (n, ...list) => { for (const a of list) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); a.needsUpdate = n > 0 } } // send only the part in use to the graphics chip
class Pool {
  i = 0
  constructor(n, mat) {
    if (mat) {
      this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, n)
      this.mesh.setColorAt(0, c.set(0)); this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; scene.add(this.mesh)
    }
    this.v = Array.from({ length: n }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), a: new THREE.Vector3(), c: new THREE.Color(), life: 0 }))
  }
  add(x, y, z, vx, vy, vz, o) { // o: size, end, life, color, g, drag, delay, spin, trail
    const e = this.v[this.i = (this.i + 1) % this.v.length]
    e.p.set(x, y, z); e.v.set(vx, vy, vz); e.a.set(R(), R(), R()).normalize(); e.c.set(o.color ?? 0xffffff)
    e.life = e.max = o.life; e.size = o.size; e.end = o.end ?? 0; e.g = o.g ?? 0; e.drag = o.drag ?? 0; e.delay = o.delay ?? 0; e.spin = o.spin ?? 2; e.trail = o.trail; e.rest = false; e.fire = o.fire; e.late = o.late; e.long = o.long; e.ring = o.ring; e.ang = R(3)
  }
  step(dt, cam) {
    let n = 0
    for (const e of this.v) {
      if (e.life <= 0) continue
      if (e.delay > 0) e.delay -= dt
      else {
        e.life -= dt; if (e.life <= 0) continue
        if (!e.rest) {
        e.v.y -= e.g * dt * (e.p.y > HIGH ? 1 / 6 : 1); e.v.multiplyScalar(1 - e.drag * dt); e.p.addScaledVector(e.v, dt); e.ang += e.spin * dt
        if (e.g) {
          const roof = e.ring && blockAt(e.p.x, e.p.y, e.p.z), y = roof ? roof.b.y + Math.ceil((e.p.y - roof.b.y) / BH) * BH : surface(e.p.x, e.p.z, e.p.y)
          if (e.p.y < y) {
            if (y <= 0) { e.life = 0; continue } // gone under
            if (e.ring && e.v.y < -9) sfx.tink(e.p)
            e.p.y = y; e.v.y *= -.38; e.v.x *= .62; e.v.z *= .62; e.spin *= .5; e.trail = false
            if (e.v.lengthSq() < 6) { e.rest = true; e.p.y = y + e.size * .2 }
          }
        }
        if (e.trail && Math.random() < (e.trail === true ? .3 : .5)) smoke(e.p.x, e.p.y, e.p.z, 2.6, 1.1, e.trail === true ? 0x5a5070 : e.trail, 2) // trail: true, or its colour
        }
      }
      const t = 1 - e.life / e.max, k = e.end ? e.size + (e.end - e.size) * Math.sqrt(t) : e.size
      if ((e.fire || e.late) && e.delay > 0) continue
      if (e.p.distanceToSquared(cam) < (k * 1.3 + 8) ** 2) continue // never let one particle fill the lens
      this.write(n++, e, t, k)
    }
    this.flush(n)
  }
  write(n, e, t, k) {
    const z = k * Math.min(1, (1 - t) * 3.5)
    if (e.long) { const l = e.v.length(); q.setFromUnitVectors(Z, v.copy(e.v).divideScalar(l || 1)); s.set(z, z, z + l * e.long) } else { q.setFromAxisAngle(e.a, e.ang); s.set(z, z, z) }
    m.compose(e.p, q, s).toArray(this.mesh.instanceMatrix.array, n * 16)
    e.c.toArray(this.mesh.instanceColor.array, n * 3)
    if (e.ring && !e.rest && Math.sin(e.ang * 2) > .8) for (let i = 0; i < 3; i++) this.mesh.instanceColor.array[n * 3 + i] = 2.2 * clock.dim // brass catches the sun as it turns over
  }
  flush(n) { this.mesh.count = n; upload(n, this.mesh.instanceMatrix, this.mesh.instanceColor) }
}
// Smoke and fire are flat discs facing the camera: hard colour bands, ordered dithering, no blending.
export class Puffs extends Pool {
  constructor(n, haze = 500, lost = 2750) { // haze, lost: where it starts to fade into the sky, and where it is gone
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2)); g.instanceCount = 0
    super(n, null, g)
    for (const [k, w] of [['iPos', 4], ['iInfo', 3], ['iCol', 3]]) { g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * w), w)); this[k] = g.attributes[k] }
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { sky: skyUniform, reach: { value: new THREE.Vector2(haze, lost) } },
      vertexShader: `attribute vec4 iPos;attribute vec3 iInfo,iCol;varying vec2 p;varying vec3 vI,vC,vP,vS;
      void main(){p=position.xy;vI=iInfo;vC=iCol;vP=iPos.xyz-cameraPosition;vS=mat3(viewMatrix)*vec3(${SUN.toArray().map(x => x.toFixed(3))});
      vec4 m=viewMatrix*vec4(iPos.xyz,1.);m.xy+=p*iPos.w;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec2 p;varying vec3 vI,vC,vP,vS;uniform vec2 reach;${NOISE}${SKY}
      void main(){
        float t=vI.x,seed=vI.y,a=atan(p.y,p.x),b=bayer(gl_FragCoord.xy);
        float r=length(p)*(1.+(sin(a*5.+seed)+sin(a*8.-seed*2.)*.6)*(vI.z>.5?.025:.06))*1.08;
        if(r>1.)discard;
        vec3 c;
        if(vI.z>.5){ // fireball: ember core, crimson, plum, then it breaks up into dither
          float s=1.-t;
          c=r<.14*s||t<.07?hex(0xffe9a0):r<.52*s?hex(0xe0603c):r<.82*s+.1?hex(0x713649):hex(0x3f3958);
          if(b>(1.-t)*2.2-smoothstep(.75,1.,r)*.5)discard;
        }else{
          float l=dot(vec3(p,sqrt(max(0.,1.-r*r))),vS)*.5+.5+(b-.5)*.3;
          c=vC*(l>.62?vec3(1.):l>.38?vec3(.72,.62,.74):vec3(.42,.36,.52))*sky[12].y;
          if(b>(1.-t)*1.7-smoothstep(.7,1.,r)*.35)discard;
        }
        float d=length(vP);gl_FragColor=vec4(bank(mix(c,skyCol(vP/d),smoothstep(reach.x,reach.y,d)),vP/d,d),1.);
      }`,
    }))
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 2; scene.add(this.mesh)
  }
  write(n, e, t, z) { this.iPos.setXYZW(n, e.p.x, e.p.y, e.p.z, z); this.iInfo.setXYZ(n, t, e.ang * 9, e.fire ? 1 : 0); this.iCol.setXYZ(n, e.c.r, e.c.g, e.c.b) }
  flush(n) { this.mesh.geometry.instanceCount = n; upload(n, this.iPos, this.iInfo, this.iCol) }
}
export const chunksPool = new Pool(1500, new THREE.MeshLambertMaterial())
const glow = new Pool(300, new THREE.MeshBasicMaterial()), puffs = new Puffs(3000), tower = new Puffs(110) // tower: the mega bomb's cloud, kept apart so that the smoke of falling buildings doesn't use it up
chunksPool.mesh.castShadow = true

const smoke = (x, y, z, size, life, color, vy = 5) => detail.saver && Math.random() < .4 || puffs.add(x, y, z, R(3), vy + R(2), R(3), { size: size * .35, end: size, life, color, drag: .6, spin: 0 })
export const puff = smoke
export const fire = (x, y, z, spread, size, life, delay = 0) => puffs.add(x, y, z, R(spread), Math.abs(R(spread)), R(spread), { size: size * .5, end: size, life, fire: true, drag: 2.5, delay, spin: 0 })
export const litter = (x, y, z, v, bin) => bin ? chunksPool.add(x, y, z, v.x, v.y, v.z, { size: 1.5, life: 4, color: 0x4f7a5e, g: 34, spin: 8, ring: true }) : puffs.add(x, y, z, v.x, v.y, v.z, { size: .35, end: .35, life: 2.4, color: Math.random() < .5 ? 0xf4f1e4 : 0xdcc98a, g: 5, drag: .9, spin: 9 }) // what a street has lying about
export const spray = (...a) => puffs.add(...a), spraying = () => puffs.mesh.geometry.instanceCount
export const spark = (...a) => glow.add(...a)
const streak = (x, y, z, spread, up = 1) => glow.add(x, y, z, R(spread), Math.random() * spread * up, R(spread), { size: .45 + Math.random() * .4, long: .035, life: .5 + Math.random() * .8, color: Math.random() < .4 ? 0xfffdf5 : 0xffe9a0, g: 60 })
export const scraps = (p, vel) => { for (let i = 0; i < few(7); i++) chunksPool.add(p.x, p.y, p.z, vel.x * .7 + R(22), vel.y * .7 + R(16), vel.z * .7 + R(22), { size: .6 + Math.random() * 1.1, life: 5, color: i % 2 ? 0x8a8794 : 0x4a4252, g: 34, spin: 9, trail: i < 2 }) } // panels off a plane
// The light an explosion throws on everything round it. One that goes off beside another only feeds it, so a stick of bombs is one glow and not a flicker
const heart = { p: new THREE.Vector3(), w: 0 } // the same light inside the clouds
export function light(p, r) {
  if (detail.saver || r < 8) return
  const R = Math.min(900, r * (detail.calm ? 4 : 5.6 + clock.dark * 4.4)); let i = flare[3] > 0 && Math.hypot(flare[0] - p.x, flare[1] - p.y, flare[2] - p.z) < R ? 0 : flare[7] > 0 && Math.hypot(flare[4] - p.x, flare[5] - p.y, flare[6] - p.z) < R ? 4 : flare[3] <= flare[7] ? 0 : 4
  if (flare[i + 3] < R) flare.set([p.x, p.y + r * .35, p.z, R], i)
  if (p.y > 250 && p.y < 1500 && detail.level < 3) { heart.p.copy(p); heart.w = Math.min(1.2, r / 40) * (detail.calm ? .4 : 1) }
}
function stepLight(dt) {
  muzzle.k = Math.max(0, muzzle.k - dt * 14); muzzle.reach *= Math.exp(-dt * 4.5)
  for (const i of [3, 7]) if ((flare[i] *= Math.exp(-dt * 4.5)) < 14) flare[i] = 0
  if ((heart.w *= Math.exp(-dt * 5)) > .06 && heart.w > sky.flash.w) sky.flash.set(...heart.p, heart.w)
}
export const held = { t: 0, gap: 0 }, hold = t => { if (held.gap > 0 || detail.calm) return; held.t = t; held.gap = .8 } // the picture stands still for a moment, see loop() in main.js
export const trail = (p, burning) => { smoke(p.x, p.y, p.z, 7, 2.2, 0x5a5070, 4); if (burning && Math.random() < .5) fire(p.x, p.y, p.z, 3, 4.5, .5) }
const ember = (x, y, z, spread) => glow.add(x, y, z, R(spread), Math.abs(R(spread)) + 5, R(spread), { size: .7 + Math.random() * 1.3, life: .8 + Math.random() * 1.4, color: Math.random() < .5 ? 0xf08a50 : 0xe08a35, g: 22 })
function crumble(x, y, z, color) {
  sfx.rubble(v.set(x, y, z))
  for (let i = 0; i < 2; i++) smoke(x + R(9), y + 2 + R(2), z + R(9), 9, 2.6 + Math.random(), 0xd8c4bc, 5)
}
// A building was hit. What the blast reached is thrown out as lumps, what stood on it topples in one piece.
const tone = new THREE.Color(), lump = (x, y, z, vx, vy, vz, color, size) => chunksPool.add(x, y, z, vx, vy, vz, { size, life: 9 + Math.random() * 5, color: tone.set(color).multiplyScalar(.6 + Math.random() * .3), g: 40, spin: R(4) })
const land = (p, color, speed) => { // a falling block breaks up; the faster it came down the further the pieces go
  const k = Math.min(1.4, .4 + speed / 60); crumble(p.x, Math.max(surface(p.x, p.z, p.y), p.y - 5), p.z, color); jolt(.5 * k / (1 + p.distanceTo(ear) / 160))
  for (let i = 0; i < few(4); i++) lump(p.x + R(5), p.y, p.z + R(5), R(20 * k), 5 + Math.random() * 14 * k, R(20 * k), color, i ? 2 + Math.random() * 2.5 : 5.5)
}
const fell = (d, own, gen) => {
  if (own && mine) { hooks.score?.('BLOCKS', d.hit.length + d.fall.length, d.fall[0] ?? d.hit[0]); hooks.feat('block', d.hit.length + d.fall.length); if (!gen) hooks.crime?.(d.hit.length + d.fall.length, d.fall[0] ?? d.hit[0]) }
  d.hit.forEach((h, i) => {
    if (d.from) v.subVectors(h, d.from).normalize(); else v.set(R(.5), .1, R(.5))
    for (let k = 0; k < (d.hit.length > 12 ? 1 : 3); k++) lump(h.x + R(5), h.y + R(4), h.z + R(5), v.x * 34 + R(12), v.y * 22 + 12 + R(10), v.z * 34 + R(12), d.b.tone, k ? 1.8 + Math.random() * 2.4 : 5)
    if (i % 2) smoke(h.x, h.y, h.z, 9, 2.4, 0xb8a8b4, 1)
  })
  if (!d.fall.length) return
  if (d.fall.length > 14 && d.fall.length + d.hit.length > 50) hooks.tower?.((d.b.x + d.b.x1) / 2, (d.b.z + d.b.z1) / 2, d.fall.length + d.hit.length)
  sfx.rubble(v.copy(d.fall[0])); for (let i = 0; i < 5; i++) smoke(d.fall[0].x + R(16), d.y + R(4), d.fall[0].z + R(16), 10, 2.4, 0xd8c4bc, 2)
  let left = own && gen < 3 ? 8 : 0 // knocks holes in the neighbours, which may bring them down too. Only on the game that fired; it tells the others
  topple(d, (p, color, speed) => { if (own) crush(p); land(p, color, speed) }, (p, h) => { if (left > 0) { left--; breakBlock(h, false, d => fell(d, true, gen + 1)) } return true })
}
const crush = p => { for (const e of foes) if (!e.friend && e.p.distanceToSquared(p) < 150) { mark(e, p); blame('RUBBLE', () => wreck(e, 50)) } }
const vastFall = d => { hooks.feat('block', d.hit.length + d.fall.length); fell(d, false, 0) } // scored once for the whole city, in explode()
export const onFall = d => fell(d, true, 0), ghostFall = d => fell(d, false, 0)

export function shards(b, vel) { // glass out of every side of a building
  const w = b.x1 - b.x, l = b.z1 - b.z, h = b.ny * 12
  for (let i = 0; i < few(Math.min(26, 6 + b.ny * 3)); i++) {
    const side = Math.random() < .5, s = Math.random() < .5 ? 0 : 1, x = side ? b.x + s * w : b.x + Math.random() * w, z = side ? b.z + Math.random() * l : b.z + s * l
    glow.add(x, b.y + 2 + Math.random() * h, z, vel.x * .08 + (side ? (s - .5) * 34 : R(9)), 4 + R(9), vel.z * .08 + (side ? R(9) : (s - .5) * 34), { size: .5 + Math.random() * .9, life: 1.1 + Math.random() * 1.2, color: i % 3 ? 0xcbd5db : 0xfffdf5, g: 34, spin: 9 })
  }
}
export const stir = (p, dir, r, k) => { for (const e of puffs.v) if (e.life > 0 && e.p.distanceToSquared(p) < r * r) { w.subVectors(e.p, p).cross(dir).multiplyScalar(-k); e.v.addScaledVector(w, .12).addScaledVector(dir, k * 1.4); e.v.clampLength(0, 70) } } // smoke something fast has just come through: it is dragged along and turns round behind
const few = n => Math.ceil(n * (1 - detail.level * .2)) // less of everything on a slow device
export const glare = { k: 0 } // how white the screen is from the flash of the Tsar Bomba
const VAST = 600 // a blast bigger than this is the Tsar Bomba's, see tsar.js
export const embers = [] // burning ground left by explosions
export let shake = 0
export const jolt = n => { shake = Math.max(shake, n) }
export const guest = { p: null, hit: 0 } // a visitor's ship, which is nobody's enemy: it only wants to know that it was shot at
export const foes = [] // live enemies: { p, v, hp }
export const mates = [] // the player's wingmen (wing.js): { p, hp }
export const share = { to: null }, tell = (...e) => share.to?.(e) // in an online room, what this player destroys is passed on
const wall = new THREE.Vector3(), solid = (x, y, z) => hard(x, y, z) || y > HIGH && !!hooks.home?.(wall.set(x, y, z)) // houses on other worlds too
export function heap(l) { // what is seen of houses coming down, each [x, y, z, half its width, height]
  l.slice(0, 14).forEach(([x, y, z, w, h], j) => {
    for (let i = 0; i < few(7 + h / 8); i++) chunksPool.add(x + R(w), y + Math.random() * h, z + R(w), R(16), 4 + Math.random() * 16, R(16), { size: 1.4 + Math.random() * 3, life: 5, color: [0xb36852, 0xe3cdbb, 0x55505e, 0x906752][i % 4], g: 34 })
    for (let i = 0; i < few(5 + h / 10); i++) smoke(x + R(w * 1.4), y + 3 + Math.random() * h * .8, z + R(w * 1.4), 4 + Math.random() * 5, 2 + Math.random() * 3, [0xcfada1, 0x8b8396, 0x6f6488][i % 3], 7)
    if (j < 5) fire(x + R(w * .5), y + 3, z + R(w * .5), w * .4, w * .8, 1 + Math.random(), j * .08)
  })
}
export const hooks = { home: null, raze: () => {}, chip: null, score: null, fallen: null, feat: () => {}, crime: null, last: null, orbit: null } // endless mode listens in: score(what, how much, where) and fallen(enemy). crime(how bad, where): heat.js
let cause = 'CHAIN', mine = true // which weapon is doing the damage, and whether it is the player's
const blame = (what, f) => { cause = what; f(); cause = 'CHAIN' }
export const wreck = (o, n, light) => { if (o.hp > 0) o.by = cause; o.hp = o.boss || o.ace ? o.hp - (light ? 12 : n * .25) : o.net ? Math.min(o.hp, 1000 - n / 4) : light ? o.hp - 16 : 0 } // n: hull another player loses. Computer ones go down, but a heavy tank takes two homing missiles
export const LOW = 50 // hull level that puts the airstrip marker up
export const player = { hp: 100, flash: 0, tough: 1, side: 1, z: 1 }
// Which side of a jet or tank was hit, and how far along, so the damage shows there
const spot = new THREE.Vector3(), turn = new THREE.Quaternion()
const mark = (o, p, at = o.p, q = o.o?.quaternion ?? o.f.q) => { spot.subVectors(p, at).applyQuaternion(turn.copy(q).invert()); o.side = spot.x < 0 ? -1 : 1; o.z = Math.max(-3, Math.min(3.5, spot.z)) }
export const showWear = (model, o, hull, vel) => wear(model, hull, o.side ?? 1, o.z ?? 1.5, vel, smoke, fire)
export const news = { text: '', t: 0 }
export const say = text => { news.text = text; news.t = 2 }
const ear = new THREE.Vector3()
export function hurt(n, f, from) { if (player.hp <= 0) return; n *= player.tough * (player.guard ?? 1); const had = shield.left, n2 = absorb(n, f, from); if (n2 < n && !shield.left && had) say('SHIELD DOWN'); if (!n2) { jolt(.25); rumble(60, .5); return } if (f) { mark(player, from, f.pos, f.q); hooks.harm?.(n2, f, from) } { const was = player.hp; player.hp -= n2; if (was >= LOW && player.hp < LOW && player.hp > 0) say(f?.spec.ship ? 'HULL LOW - DOCK FOR REPAIRS' : 'HULL LOW - LAND FOR REPAIRS') } player.flash = 1; jolt(.5); rumble(140, 1); sfx.struck() }
export function repair(dt) { if (player.hp >= 100) return; player.hp = Math.min(100, player.hp + 20 * dt); say(player.hp < 100 ? 'REPAIRING HULL' : 'HULL REPAIRED'); if (player.hp >= 100) sfx.clunk() }
export function dust(f, look = {}) { // thrown up behind the tracks
  if (f.spec.ship) return
  for (const s of [-1, 1]) if (Math.random() < f.speed / 90) { v.set(s * f.spec.wide, .4, f.spec.len * Math.sign(f.v)).applyQuaternion(f.q).add(f.pos); smoke(v.x, v.y, v.z, 2.4, .55 + f.speed / 90, look.c && look.name !== 'Vapour' ? look.c[Math.floor(Math.random() * look.c.length)] : 0xd8c0a0, 1.5) }
}
function burst(d, wet) { // a car, a wagon or a piece of a ship goes up in flames, or down in the water
  if (wet) { for (let i = 0; i < 5; i++) smoke(d.x + R(3), 2, d.z + R(3), 6, 1.4, 0xf3f8f8, 9); return }
  sfx.boom(d, d.r); for (let i = 0; i < few(4); i++) fire(d.x + R(d.r * .3), d.y + R(2), d.z + R(d.r * .3), d.r * .5, d.r * (.4 + Math.random() * .4), 1 + Math.random(), i * .08)
  for (let i = 0; i < few(d.r / 3); i++) { ember(d.x, d.y, d.z, d.r * 1.6); chunksPool.add(d.x, d.y + 1, d.z, R(d.r), 10 + Math.random() * d.r, R(d.r), { size: .8 + Math.random() * d.r * .1, life: 6, color: i % 2 ? 0x3a3042 : 0x8a8794, g: 36, trail: i === 0 }) }
  smoke(d.x, d.y + 3, d.z, d.r * .6, 4, 0x5a5070, 9)
}
export function explode(p, r, damage = true, byFoe = false) { // byFoe 'net': another player's game already told everyone
  mine = !byFoe; const up = p.y > HIGH; if (up && damage && aloft(p.y) && p.y - surface(p.x, p.z, p.y) < r * .5) bomb(p.x, p.z, r * .62); if (damage && !up) blast(p, r, byFoe === 'net' ? ghostFall : r > VAST ? vastFall : onFall); mine = true
  if (up) { hooks.raze(p, r * .7); if (!byFoe) hooks.orbit?.(p, r) }
  if (byFoe !== 'net') tell('x', p.x, p.y, p.z, r, +damage)
  if (!byFoe) for (const e of foes) if (!e.ship && gap(p, e) * (e.size ?? 1) < r * .75) { if (e.hp > 0) mark(e, p); wreck(e, r * 1.3) }
  for (const g of guns) if (!g.off && g.p.distanceTo(p) < r * (g.ship ? .4 : .75) && !life.dead.has(g.k)) { if (g.ship && !byFoe && g.hp > 0) g.by = cause; g.hp = 0; if (byFoe === 'net' || g.ship && !g.out) life.dead.set(g.k, life.t + g.back) }
  if (r > VAST && !byFoe && !up) { hooks.score?.('BLOCKS', 800, p); hooks.crime?.(999, p) }
  let seen = 0; for (const d of strikeLife(p, r)) { // cars, trains and ships caught in it
    if (!byFoe && r <= VAST) { hooks.score?.('TRAFFIC', d.points ?? (d.r > 9 ? 200 : 100), d); if (!d.foe) hooks.crime?.(d.r > 9 ? 20 : 6, d); if (d.first) hooks.feat(d.first); if (d.text) say(d.text) }
    if (r > VAST && ++seen > 16) continue // nobody can tell a hundred cars apart in there
    if (d.fuel) hooks.fuel?.(d); else if (!damage || !d.body || !fling(d, p, r, burst)) burst(d)
  }
  if (!up) { life.alarm(p, r); life.rescue.call(p, r) }
  if (!byFoe && r >= 50 && p.distanceTo(ear) < 900) hold(.06)
  if (r > VAST) hooks.front(p, r); bang(p, r, damage); hooks.boom?.(p, r, damage)
}
export function bang(p, r, damage) { // only what it looks and sounds like
  const vast = r > VAST; shove(p, r); if (!vast) { sfx.boom(p, r); punchHole(p, r) }
  const y = surface(p.x, p.z, p.y), wet = ground(p.x, p.z) < 0 && (vast || p.y < 8); if (vast) return hooks.nuke(p, r, y, wet)
  light(p, r); for (let i = 0; i < few(r / 3); i++) streak(p.x, p.y + 2, p.z, r * 2.2, .9)
  if (wet) { // most of it goes into a column of water, which comes down again and leaves foam
    for (let i = 0; i < few(46); i++) { const k = Math.random(); puffs.add(p.x + R(r * .1), 1, p.z + R(r * .1), R(r * .12 + (1 - k) * r * .3), r * (.6 + k * 2.1), R(r * .12 + (1 - k) * r * .3), { size: r * .05, end: r * (.1 + Math.random() * .09), life: 2.2 + k * 1.6, color: i % 3 ? 0xf9f4f3 : 0xa1c0c6, g: r * .85, drag: .1, spin: 0 }) }
    for (let i = 0; i < few(34); i++) { const a = Math.random() * 6.28, w = r * (.3 + Math.random() * .5); puffs.add(p.x + Math.cos(a) * w, .6, p.z + Math.sin(a) * w, Math.cos(a) * r * .1, 0, Math.sin(a) * r * .1, { size: r * .03, end: r * .07, life: 5 + Math.random() * 3, color: 0xf3f8f8, drag: .3, delay: .3, late: true, spin: 0 }) }
  }
  for (let i = 0; i < few(wet ? 2 : 10); i++) fire(p.x + R(r * .6), p.y + r * .1 + Math.random() * r * .5, p.z + R(r * .6), r * .4, r * (.32 + Math.random() * .48), .9 + Math.random() * 1.1, i * .04)
  if (!wet) for (let i = 0; i < 4; i++) fire(p.x + R(r * .2), p.y + r * (.5 + i * .22), p.z + R(r * .2), r * .15, r * (.36 - i * .04), 1.1 + Math.random() * .5, .22 + i * .11) // a second ball rolls up out of the first
  for (let i = 0; i < few(40); i++) ember(p.x + R(r * .2), p.y + 4, p.z + R(r * .2), r * 1.4)
  if (damage) for (let i = 0; i < few(r / 13); i++) { const a = Math.random() * 6.28; chunksPool.add(p.x, p.y + 4, p.z, Math.cos(a) * r * (.5 + Math.random() * .6), r * (.7 + Math.random() * .7), Math.sin(a) * r * (.5 + Math.random() * .6), { size: 2 + Math.random() * 2, life: 9, color: 0x3a3042, g: 38, trail: true }) } // burning pieces, each with its own trail
  for (let i = 0; i < few(28); i++) smoke(p.x + R(r * .42), p.y + 6 + Math.random() * r * .8, p.z + R(r * .42), r * (.12 + Math.random() * .2), 3 + Math.random() * 4, wet ? 0xf3f0f6 : [0x5a5070, 0x6f6488, 0x8b8396][i % 3], 10)
  for (let i = 0; i < 30; i++) { const a = i / 30 * 6.28; puffs.add(p.x, y + 2, p.z, Math.cos(a) * r * 3.2, 3, Math.sin(a) * r * 3.2, { size: r * .04, end: r * .13, life: 1.6, color: wet ? 0xf3f8f8 : 0xcfada1, drag: 2.2, spin: 0 }) } // dust driven out along the ground
  for (let i = 0; i < few(24); i++) chunksPool.add(p.x, p.y + 2, p.z, R(r), r * (.5 + Math.random()), R(r), { size: 1 + Math.random() * 2.4, life: 7, color: wet ? 0x97b6c2 : i % 2 ? 0x6f4c38 : 0x4a3230, g: 38 })
  if (!wet) { embers.push({ p: p.clone().setY(aloft(p.y) ? y : ground(p.x, p.z)), t: 16, big: r >= 60 && embers.filter(e => e.big).length < 3 ? r / 60 : 0 }); const e = embers.at(-1); if (e.big) e.t = 45; if (embers.length > 8) embers.shift() }
  if (r > 200) cloud(p, y, r, wet)
  const far = p.distanceTo(ear); jolt(1.6 / (1 + far / (r > 200 ? 1500 : 300))); if (far < r * 5) sfx.deafen(1.15 - far / (r * 5)) // close enough to lose your hearing for a moment
}
function cloud(p, y, r, wet) { // the biggest bomb: a fireball that climbs, then the cloud it drags up behind it
  const tones = wet ? [0xf3f0f6, 0xdbd2d0, 0xb8a8b4] : [0x8b8396, 0x6f6488, 0xb8a8b4]
  tower.add(p.x, y + r * .25, p.z, 0, 0, 0, { size: r * .9, end: r * 1.15, life: .5, fire: true, spin: 0 }) // the first instant, brighter than all the rest
  for (let i = 0; i < few(18); i++) { const a = i * 2.4, w = r * .3 * Math.random(); tower.add(p.x + Math.cos(a) * w, y + r * (.15 + Math.random() * .5), p.z + Math.sin(a) * w, 0, r * .12, 0, { size: r * .18, end: r * (.3 + Math.random() * .22), life: 2 + Math.random() * 2.2, fire: true, delay: Math.random() * .7, spin: 0 }) }
  const put = (a, w, h, out, up, size, life, delay, i) => tower.add(p.x + Math.cos(a) * w, y + h, p.z + Math.sin(a) * w, Math.cos(a) * out, up, Math.sin(a) * out, { size: size * .45, end: size, life, color: tones[i % 3], drag: .25, delay, late: true, spin: 0 })
  for (let i = 0; i < few(34); i++) put(i * 2.4, r * .1 * Math.random(), r * (.05 + i / few(34) * .95), r * .01, r * .05, r * (.13 + Math.random() * .07), 11 + Math.random() * 4, .5 + i * .03, i) // the stem
  for (let i = 0; i < few(44); i++) put(i * 2.4, r * .3 * Math.sqrt(Math.random()), r * (.75 + Math.random() * .4), r * .1, r * .075, r * (.22 + Math.random() * .14), 12 + Math.random() * 5, .8 + Math.random() * 1.2, i) // the cap
}
// Shockwave: a thin shell that races out, throwing loose rubble with it
const shells = Array.from({ length: 6 }, () => {
  const o = new THREE.Mesh(new THREE.SphereGeometry(1, 20, 12), new THREE.ShaderMaterial({ side: THREE.DoubleSide, depthWrite: false, uniforms: { t: { value: 1 } },
    vertexShader: 'varying float e;void main(){vec4 m=modelViewMatrix*vec4(position,1.);e=1.-abs(dot(normalize(normalMatrix*normal),normalize(m.xyz)));gl_Position=projectionMatrix*m;}',
    fragmentShader: `uniform float t;varying float e;${NOISE}\nvoid main(){if(bayer(gl_FragCoord.xy)>pow(e,3.)*(1.-t)*1.1)discard;gl_FragColor=vec4(hex(0xfffdf5),1.);}` }))
  o.visible = false; o.renderOrder = 2; scene.add(o); return { o, r: 1 }
})
let wave = 0
function shove(p, r) {
  const e = shells[wave = (wave + 1) % shells.length]; e.o.position.copy(p); e.o.material.uniforms.t.value = 0; e.r = r * 2.1; e.d = r > VAST ? e.r / SHOCK : r * 2.1 > 400 ? 1.6 : .5; e.o.visible = true
  for (const k of chunksPool.v) if (k.life > 0 && !k.delay) { v.subVectors(k.p, p); const d = v.length(); if (d < r * 2 && d > .1) { const f = (1 - d / r / 2) * r * 1.2 / d; k.v.x += v.x * f; k.v.z += v.z * f; k.v.y += Math.abs(v.y * f) * .4 + f * d * .35; k.v.clampLength(0, 75); k.rest = false; k.spin = R(5) } }
}
function stepWaves(dt) { for (const e of shells) if (e.o.visible) { const u = e.o.material.uniforms.t; u.value += dt / e.d; e.o.scale.setScalar(Math.max(.1, e.r * (e.d > 2 ? u.value : 1 - (1 - u.value) ** 2))); if (u.value >= 1) e.o.visible = false } }

// Guns
const SHOTS = 96, SPEED = 950
const tracers = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .5, 13), new THREE.MeshBasicMaterial({ fog: false }), SHOTS)
tracers.setColorAt(0, c.set(0))
tracers.frustumCulled = false; scene.add(tracers)
const shots = Array.from({ length: SHOTS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 }))
// A gun that has been fired for long glows, smokes and ticks while it cools
export const gun = { hot: 0 }
const irons = [-1, 1].map(() => { const o = new THREE.Mesh(new THREE.BoxGeometry(.24, .24, 1.7), new THREE.MeshBasicMaterial()); o.visible = false; scene.add(o); return o }), COLD_IRON = new THREE.Color(0x2b1a22), RED_IRON = new THREE.Color(0xe0401c), WHITE_IRON = new THREE.Color(0xffc070); let tickAt = 0
function stepIron(dt, g, on, alive) {
  const { spec } = g; gun.hot = alive ? Math.max(0, Math.min(1, gun.hot + (on ? dt / 2.8 : -dt / 5))) : 0; const h = gun.hot, show = h > .25 && !spec.foot && !spec.orbit && !spec.ship && alive
  irons.forEach((o, i) => { if (!(o.visible = show && (!spec.gatling || !i))) return
    o.position.set(spec.gatling ? 0 : (i ? 1 : -1) * (spec.nose ? .13 : .9), spec.gatling ? -.36 : .1, spec.gatling ? -7.4 : -5.2).applyQuaternion(g.q).add(g.pos); o.quaternion.copy(g.q); o.scale.setScalar(spec.gatling ? 1.6 : 1); o.material.color.lerpColors(h < .6 ? COLD_IRON : RED_IRON, h < .6 ? RED_IRON : WHITE_IRON, h < .6 ? (h - .25) / .35 : (h - .6) / .4)
    if (!detail.saver && Math.random() < h * (on ? .12 : .3)) smoke(o.position.x, o.position.y, o.position.z, .9, .45, 0xdbd2d0, 3) })
  if (show && !on && (tickAt -= dt) <= 0) { tickAt = .1 + (1 - h) * .5; sfx.cooling() }
}
const flash = new THREE.Mesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false })); scene.add(flash)
let next = 0, side = 1, heat = 0
const missed = (e, d) => { // a missile that only just misses goes for the nearest of its own side instead. In a room every game settles its own hits, so not there
  if (d < (e.near ?? 1e9)) { e.near = d; return false } if (e.near > 60 || d < e.near + 14 || share.to) return false
  const o = foes.filter(o => !o.friend && o.hp > 0).sort((a, b) => a.p.distanceToSquared(e.o.position) - b.p.distanceToSquared(e.o.position))[0]; e.near = d; if (!o) return false
  Object.assign(e, { lock: o, foe: false, ghost: false, bite: false, A: ARMS[0], r: 30, top: 640, life: 8, age: 1, near: undefined }); e.o.material = TIPS[0]; sfx.whoosh(); sfx.graze(e.o.position, 2); return true
}
export const muzzle = { k: 0, reach: 0 } // the flash of this player's guns. k: how bright the cockpit is lit by it, 0 to 1
function shoot(f) {
  const e = shots[next = (next + 1) % SHOTS]; side = -side; e.foe = e.ghost = false
  const { power = 1, gatling, nose } = f.spec; e.power = power; e.big = gatling
  e.plasma = !!f.spec.orbit
  if (e.plasma) sfx.plasma(); else if (gatling) { sfx.brrt(); jolt(.13); if (next % 4 === 0) rumble(150, .7) } else { sfx.gun(); jolt(.09) }
  e.p.set(gatling ? 0 : f.spec.ship ? side * 7 : side * (nose ? .13 : .9), gatling ? -.36 : f.spec.ship ? -12 : .1, gatling ? -9 : -5).applyQuaternion(f.q).add(f.pos)
  e.v.set(R(.004), R(.004) + (f.spec.ship ? .02 : 0), -1).applyQuaternion(f.q).multiplyScalar(SPEED).add(f.vel); e.life = 1.7
  if (!e.plasma && !detail.saver && (!gatling || next % 2)) { v.set(side * 11 + R(4), -7 + R(3), 12 + R(6)).applyQuaternion(f.q).add(f.vel); chunksPool.add(e.p.x, e.p.y - .4, e.p.z, v.x, v.y, v.z, { size: gatling ? .62 : .42, life: 3.6, color: 0xe0a838, g: 34, drag: .5, spin: 11, ring: true }) } // spent shells
  if (!detail.saver && !detail.calm && flare[7] <= Math.max(45, muzzle.reach + .1)) flare.set([e.p.x, e.p.y, e.p.z, muzzle.reach = (18 + Math.random() * 10)], 4); muzzle.k = detail.calm ? 0 : clock.dark * (.6 + Math.random() * .4) // by night shine.js throws it on the ground as well
  if (gatling && next % 2) smoke(e.p.x, e.p.y, e.p.z, 1.6, .5, 0xdbd2d0, 1)
}
const gunWay = new THREE.Vector3(), gunRel = new THREE.Vector3(), gunNose = new THREE.Vector3()
// Which gunWay to point the nose so the guns hit the enemy plane nearest to it, allowing for both speeds. Nothing if none is in reach
export function lead(f) {
  let found = null, near = .45
  gunNose.set(0, 0, -1).applyQuaternion(f.q)
  for (const e of foes) {
    if (e.friend || e.wing || e.ground || e.hp <= 0) continue
    gunRel.subVectors(e.p, f.mount.pos); const off = gunRel.angleTo(gunNose); if (off >= near) continue
    gunWay.subVectors(e.v, f.vel); const a = gunWay.lengthSq() - SPEED * SPEED, b = 2 * gunRel.dot(gunWay), c = gunRel.lengthSq()
    if (a >= 0) continue
    const t = 2 * c / (-b + Math.sqrt(b * b - 4 * a * c)); if (t > 1.1) continue // about a kilometre
    near = off; found = gunRel.addScaledVector(gunWay, t).normalize().clone()
  }
  return found
}
export function foeShoot(o, ghost = false) { // ghost 'ai': a copy of an enemy's round, which can only hurt this player
  if (!ghost) tell('g', ...o.p, ...o.d)
  const e = shots[next = (next + 1) % SHOTS]; e.foe = true; e.ghost = ghost; e.big = false; e.life = 1.6; sfx.foeGun(o.p)
  e.p.copy(o.p).addScaledVector(o.d, 7); e.v.copy(o.d).add(v.set(R(.016), R(.016), R(.016))).multiplyScalar(620); if (o.base) e.v.add(o.base) // out in space it keeps the speed of the plane it came from
}
export function showShot(m, vel, own = false, big = false) { // another player's round: only for show, their own game decides what it hits
  const e = shots[next = (next + 1) % SHOTS]; e.foe = !own; e.plasma = false; e.ghost = true; e.big = big; e.life = 1.7; big ? sfx.brrt(m.pos) : sfx.foeGun(m.pos)
  e.p.set(0, big ? -.36 : 0, -7).applyQuaternion(m.q).add(m.pos); e.v.set(0, 0, -SPEED).applyQuaternion(m.q).add(vel)
}
export function crewShoot(from, dir, vel, show, power = 1) { // a gunner's round: hurts enemies and nothing else, so nobody is blamed for stray ones. show: not even that
  const e = shots[next = (next + 1) % SHOTS]; e.foe = e.plasma = false; e.ghost = show || 'crew'; e.power = power; e.big = false; e.life = 1.1; sfx.foeGun(from)
  e.p.copy(from).addScaledVector(dir, 2); e.v.copy(dir).multiplyScalar(SPEED).add(vel)
}
const gap = (p, o) => o.f?.spec?.ship ? offHull(p, o.f) : p.distanceTo(o.p) / (o.size ?? 1) // to an enemy: another player's ship is hit anywhere along its hull
const winged = (p, n) => { for (const o of foes) if (!o.friend && gap(p, o) < 9.5) { hitOn = +!!(o.ground || o.boss); mark(o, p); if (o.hp > 0) o.by = 'GUNS'; o.hp -= n; sfx.impact(p); for (let i = 0; i < 4; i++) streak(p.x, p.y, p.z, 60); return true } }
const off = (p, f) => f.off ? f.off(p) + 5 : p.distanceTo(f.pos) // from this player: a ship is hit anywhere along its hull
const struck = (p, f, alive) => { if (!alive || off(p, f) >= 9) return false; hurt(9, f, p); ember(p.x, p.y, p.z, 14); return true }
let hitOn = 0 // what the last round hit: 1 armour, 2 water. Some glance off that and whirl away, harmless
function glance(e) {
  if (!hitOn || e.ghost || detail.saver || Math.random() > (hitOn === 2 ? .3 : .4)) return false
  const wet = hitOn === 2, l = e.v.length() * (.3 + Math.random() * .25); e.p.addScaledVector(e.v, -.006); if (wet) e.p.y = Math.max(e.p.y, 1)
  v.copy(e.v).normalize(); if (!wet) v.multiplyScalar(-.3); v.x += R(.7); v.z += R(.7); v.y = Math.abs(v.y) * .6 + .15 + Math.random() * .6; e.v.copy(v.normalize()).multiplyScalar(l)
  e.ghost = 'spent'; e.spin = R(9); e.life = .8 + Math.random() * .9; sfx.ricochet(e.p); return true
}
function hitShot(p, foe, f, alive, n) { // n: how many ordinary rounds it counts for
  hitOn = 0
  if (foe) {
    if (struck(p, f, alive)) return true
    const o = mates.find(o => p.distanceToSquared(o.p) < 81); if (o) { mark(o, p); o.hp -= 9; for (let i = 0; i < 3; i++) ember(p.x, p.y, p.z, 14); return true }
  } else if (winged(p, n)) return true; else if (guest.p && p.distanceTo(guest.p) < 17) { guest.hit++; return true }
  let h = blockAt(p.x, p.y, p.z)
  if (h) {
    sfx.impact(p)
    // Three rounds chip one block off. One of the A-10's takes it out with the ones above and below
    const e = h.b, k = h.n; e.hits ??= {}; e.hits[k] = (e.hits[k] || 0) + (foe ? 1 : n)
    if (e.hits[k] >= 3) { mine = !foe; breakBlock(h); if (!foe && n > 3) for (const y of [BH, -BH]) { const next = blockAt(p.x, p.y + y, p.z); if (next) breakBlock(next) } mine = true }
    for (let i = 0; i < 4; i++) chunksPool.add(p.x, p.y, p.z, R(14), R(10) + 6, R(14), { size: .9 + Math.random() * 1.4, life: 2.2, color: h.b.tone, g: 34 })
    smoke(p.x, p.y, p.z, 3.4, .9, 0xdbd2d0, 1); if (Math.random() < .5) for (let i = 0; i < 3; i++) glow.add(p.x, p.y, p.z, R(22), R(10) + 3, R(22), { size: .3 + Math.random() * .5, life: .9, color: i ? 0xcbd5db : 0xfffdf5, g: 34, spin: 9 }) // concrete dust and window glass
    ember(p.x, p.y, p.z, 14); return true
  }
  if (hooks.home?.(p)) { sfx.impact(p); for (let i = 0; i < 4; i++) chunksPool.add(p.x, p.y, p.z, R(14), R(10) + 6, R(14), { size: .9 + Math.random() * 1.4, life: 2.2, color: 0xcf8f78, g: 34 }); ember(p.x, p.y, p.z, 14); if (hooks.chip(p, foe ? 1 : n)) hooks.raze(p, 1); return true }
  if (h = lifeAt(p.x, p.y, p.z)) { hitOn = +!!(h.chip || h.kind === 'warship' || h.kind === 'ship' || h.kind === 'train'); sfx.impact(p); for (let i = 0; i < 3; i++) streak(p.x, p.y, p.z, 70); if (!foe && h.kind === 'warship') life.fleet.wake(h.on); const car = !foe && h.kind === 'road' && carNear(p, 6); if (car) explode(v.set(car.x, car.y + 1, car.z).clone(), 9, false); if ((h.kind === 'train' && !h.safe || h.frail || h.chip?.(foe ? 0 : n)) && !foe) explode(p.clone(), 14, false); return true }
  if (h = treeAt(p.x, p.y, p.z)) { felled(h, p, v.set(R(), 0, R())); return true }
  const y = surface(p.x, p.z, p.y)
  if (p.y < y) {
    if (y <= 0) hitOn = 2; const wet = y <= 0, up = aloft(y), soil = !wet && !up && under({ pos: p }), car = !foe && carNear(p, 6); sfx.impact(p); if (car) explode(v.set(car.x, car.y + 1, car.z).clone(), 9, false)
    for (let i = 0; i < 3; i++) chunksPool.add(p.x, y, p.z, R(5), 12 + Math.random() * 10, R(5), { size: .8 + Math.random(), life: 1.1, color: wet ? 0xdfeceb : up ? 0x8b8396 : soil.d, g: 30 })
    smoke(p.x, y + 1, p.z, 4.5, .8, wet ? 0xdfeceb : up ? 0xc5cad6 : soil.c); return true
  }
}
export const breakBlock = (h, all = false, fall = onFall) => { tell('b', h.c.cx, h.c.cz, h.b.base + h.n, +all); killBlock(h, fall, all) }
export function felled(h, p, dir) {
  tell('t', h.c.cx, h.c.cz, h.i, Math.atan2(-dir.z, -dir.x)); fellTree(h, dir.x, dir.z); sfx.snap(p)
  for (let i = 0; i < 5; i++) chunksPool.add(h.t.x, h.t.y + 8, h.t.z, R(9), 6 + R(6), R(9), { size: 1 + Math.random(), life: 1.8, color: season.now === 2 ? i % 2 ? 0xcc5a2c : 0xc99232 : season.bits[i % 4], g: 26 })
}

// Missiles
// Up to four racks of six, the last ones special to the vehicle. Swapping turns a sprung reel and takes a moment, and nothing fires until it clunks home.
// tip: colour, icon: picture on the reel, help: how far off the nose (radians) a shot may be and still bend towards an enemy, hit: hull a direct hit takes
const ARMS = [
  { name: 'HOMING', r: 54, tip: 0, icon: 0, hit: 40, light: true },
  { name: 'STRIKE', r: 76, tip: 1, icon: 1, hit: 85, help: .09 },
  { name: 'SWARM', r: 30, tip: 2, icon: 2, hit: 30, help: .13, swarm: true },
  { name: 'CARPET', r: 46, tip: 3, icon: 3, bombs: true, cool: 1.2 },
  { name: 'GUIDED', r: 48, tip: 0, icon: 0, hit: 40, light: true },
  { name: 'SHELL', r: 54, tip: 1, icon: 4, hit: 60, help: .045, shell: 620 },
  { name: 'MORTAR', r: 88, tip: 3, icon: 5, hit: 95, help: .06, shell: 1, lob: true, cool: 2.2 }, // over the rooftops and down on top
  { name: 'RAIL', r: 15, tip: 2, icon: 6, hit: 70, help: .03, shell: 2400, rail: true, cool: 1.3 }, // straight through walls and armour
  { name: 'SALVO', r: 30, tip: 0, icon: 7, hit: 40, light: true, salvo: 4, cool: 1.5 }, // one each for up to four enemies ahead
  { name: 'ROCKET', r: 22, tip: 1, icon: 8, hit: 24, rockets: 12, cool: 1.2 },
  { name: 'SPRAY', r: 0, tip: 3, icon: 9, spray: 110, cool: 2.3 }, // does no harm at all
  { name: 'SALVO', r: 44, tip: 3, icon: 5, hit: 60, shell: 1, lob: true, cool: 5, each: 3, wide: 62 }, // every barrel that bears, over a wide area
  { name: 'TANKS', r: 0, tip: 3, icon: 10, cargo: 'tank', cool: 3 }, // out of the back of the C-130, see cargo.js
  { name: 'CRATES', r: 0, tip: 0, icon: 11, cargo: 'crate', cool: 1.2 },
  { name: 'DIVERS', r: 0, tip: 1, icon: 12, cargo: 'diver', cool: 2.5 },
  { name: 'HOMING', r: 34, tip: 4, icon: 13, hit: 45, light: true, salvo: 4, dart: true, cool: 1 }, // the space plane's: quicker and turning far harder than any missile
  { name: 'BEAM', r: 0, tip: 4, icon: 14, hit: 4, beam: 1.6, cool: 2.4 }, // see spacearms.js
  { name: 'MEGA', r: 300, tip: 1, icon: 15, hit: 200, bombs: true, count: 1, fat: 5, cool: 3, reload: 10 },
  { name: 'WATER', r: 0, tip: 2, icon: 16, water: true, cool: .6, reload: Infinity }, // the CL-415's tanks: only skimming water fills them, see missions.js
  { name: 'HYDRA', r: 36, tip: 4, icon: 17, hit: 60, light: true, salvo: 12, ripple: .04, fan: 75, dart: true, cone: 2.4, far: 2600, cool: 1.1 }, // the Peregrine's: locks on to all but what is right behind, twelve at once, a dozen enemies, opening like a flower
  { name: 'LANCE', r: 26, tip: 1, icon: 18, hit: 90, beam: .16, lance: 5, cool: .9 }, // five shots, each at another enemy near the nose, through whatever is in the way. See spacearms.js
  { name: 'VOID', r: 130, tip: 2, icon: 19, hit: 200, hole: 2.4, cool: 4, reload: 7 }, // pulls everything in, then lets go
  // The Shrike's, all of them silly on purpose
  { name: 'SWEEP', r: 60, tip: 4, icon: 17, hit: 250, light: true, salvo: 30, ripple: .025, fan: 75, dart: true, cone: 3.2, far: 6000, cool: .6, reload: 2 }, // thirty at once, whichever way they are
  { name: 'NEEDLES', r: 50, tip: 1, icon: 18, hit: 400, beam: .16, lance: 14, wide: 1.2, cool: .5, reload: 2 },
  { name: 'NOVA', r: 420, tip: 2, icon: 19, hit: 2000, hole: 1.6, pull: 1500, cool: 1.5, reload: 3 },
  { name: 'TSAR', r: 1100, tip: 1, icon: 20, bombs: true, count: 1, chute: true, one: true, cool: 3, reload: 45 }, // the Tu-95V's, one at a time, see tsar.js
  { name: 'DRILL', r: 0, tip: 1, icon: 21, hit: 20, beam: .7, bore: 34, cool: 1, reload: 3 }, // a tunnel through whatever is ahead, see drill.js
  // Far too much for a car, see wild
  { name: 'FLOCK', r: 44, tip: 0, icon: 17, hit: 130, light: true, salvo: 16, ripple: .035, fan: 75, dart: true, cone: 2.6, far: 3000, cool: .8, reload: 1.5 },
  { name: 'STORM', r: 38, tip: 1, icon: 8, hit: 80, rockets: 36, cool: 1, reload: 1.5 },
  { name: 'POTHOLE', r: 210, tip: 2, icon: 19, hit: 600, hole: 1.6, pull: 700, cool: 2, reload: 3 },
  { name: 'VOLLEY', r: 32, tip: 0, icon: 7, hit: 44, light: true, salvo: 5, cool: 1.4 }, // the Halcyon's: a touch more than the F-22's SALVO
].map((a, id) => ({ ...a, id }))
const LOADS = [[0, 1, 3, 26], [0, 1, 2], [4, 5, 6], [4, 5, 7], [0, 1, 8], [0, 1, 9], [0], [0, 9, 10], [0, 9, 3], [0, 3], [0, 1, 3], [4, 5, 11], [0, 9], [12, 13, 14], [15, 16, 17, 26], [0], [0, 9], [18], [0], [0], [15, 16], [0], [19, 20, 21, 26], [0, 9], [0, 8], [0, 8], [0, 9, 3], [0, 9], [0, 9, 3], [0, 9], [0, 9], [0, 9, 8], [15, 16], [15, 17, 16], [22, 23, 24, 26], [0, 25], ...ROSTER.map(p => p.arms), [0]].map(l => l.map(i => ARMS[i])) // Su-27, Gripen, heavy, light, F-22, F-35B, SR-72, Ag Cat, P-51D, B-25, A-10, battleship, Jayhawk, C-130, Starling, rocket, Beaver
export let AMMO = LOADS[0]
// The Xtreme is found with most of its gear dead, and its quest (xtreme.js) wins it back. won(): how many parts so far. fight: against a boss, with the parts that were there the first time, at
export const kit = { won: () => 0, fight: false, at: 0, near: null }
const BEST = [[27, { salvo: 20 }], [28, { rockets: 48 }], [29, { hit: 800 }]].map(([i, more]) => ({ ...ARMS[i], ...more })), level = () => kit.fight ? kit.at : kit.won()
// 1: the big gun and two steps of overdrive. 2: FLOCK and a third. 3: STORM and a fourth. 4: POTHOLE, and it flies in space. 5: jumps to other stars, and the blue shield. 6: the other shield, a fifth step, and more of everything
export const gear = f => { const n = level(); return Object.assign(f.spec, { won: n, power: n > 5 ? 5 : n ? 4 : 1.25, gatling: n > 0, over: [0, 2, 3, 4, 4, 4, 5][n], orbit: n > 3, warp: n > 4 && 'time', guard: n > 5 ? 4000 : n > 4 ? 200 : 0 }) }
const strange = () => { const n = level(); return n > 5 ? BEST : [ARMS[n > 1 ? 27 : 30], ARMS[n > 2 ? 28 : 0], ARMS[n > 3 ? 29 : 1]] }
export const wild = (f, first) => { armFor(0, f); AMMO = strange(); const { power, gatling } = gear({ spec: {} }); Object.assign(f.spec, { power, gatling, found: true }); rearm(f); say(first ? 'DELOREAN XTREME UNLOCKED' : 'FAR TOO MANY WEAPONS'); hooks.feat?.('xtreme', 1, true); sfx.fanfare(); jolt(.6); buzz(80) } // until the next ride, see odd.js
export function armFor(i, f) { if (f.spec.car && !f.spec.wild) Object.assign(f.spec, { power: 1.25, gatling: false, found: false }); AMMO = LOADS[i]; if (f.spec.wild) { gear(f); AMMO = strange() } sel = AMMO[1]?.shell ? 1 : 0; loaded = racks[sel]; swapping = 0; reel.pos = reel.to = sel; reel.v = 0 } // tanks start on the shell
const racks = [0, 1, 2, 3].map(() => Array(6).fill(true)), reloads = [0, 0, 0, 0], SWAP = .42
export let sel = 0, loaded = racks[0], swapping = 0
export const reel = { pos: 0, v: 0, to: 0 }
export function swapAmmo(dir) {
  if (AMMO.length < 2) return sfx.dry()
  sel = (sel + dir + AMMO.length) % AMMO.length; loaded = racks[sel]; reel.to += dir; reel.v += dir * 9; swapping = SWAP; sfx.ratchet(); jolt(.12); buzz(12)
}
export const swapTo = i => { const L = AMMO.length, d = (i - sel + L + (L >> 1)) % L - (L >> 1); if (i !== sel && AMMO[i]) swapAmmo(d || 1) }
export const buzz = (p, s = .35) => { rumble((p[0] ?? p) * 4, Math.min(1, s * (detail.calm ? 1 : 1.15))); try { navigator.vibrate?.(p) } catch {} } // Android only; iPhones ignore it
function stepReel(dt) {
  for (let i = 0; i < 2; i++) { reel.v += ((reel.to - reel.pos) * 420 - reel.v * 21) * dt / 2; reel.pos += reel.v * dt / 2 }
  if (swapping > 0 && (swapping -= dt) <= 0) { swapping = 0; sfx.clunk(); jolt(.22); buzz(28) }
  racks.forEach((k, i) => { if (!k.includes(false)) reloads[i] = 0; else if ((reloads[i] += dt) >= (AMMO[i]?.reload ?? 4)) { reloads[i] = 0; AMMO[i]?.one ? k.fill(true) : k[k.lastIndexOf(false)] = true; if (i === sel) sfx.reloaded() } })
}
export const topUp = () => { const k = AMMO[sel].water && racks[sel], i = k ? k.indexOf(false) : -1; if (i >= 0) k[i] = true; return i } // one more tank full. Which one, or -1
export const flying = Array.from({ length: 80 }, () => { const o = missileMesh(); o.scale.setScalar(1.5); o.visible = false; o.renderOrder = 2; scene.add(o); return { o, v: new THREE.Vector3(), to: new THREE.Vector3(), life: 0 } })
let cool = 0
// Mild aim assist: the enemy nearest the nose, if it is only a little off, and where to meet it. Homing needs none.
const meet = new THREE.Vector3(), nose = new THREE.Vector3()
const ahead = (e, from, speed, out) => out.copy(e.p).addScaledVector(e.v, e.p.distanceTo(from) / speed)
function assist(from, dir, A, speed) {
  let best = null, least = A.help
  for (const e of foes) if (!e.friend && e.p.distanceTo(from) < 1500) {
    const a = Math.min(ahead(e, from, speed, meet).sub(from).angleTo(dir), meet.subVectors(e.p, from).angleTo(dir)) // sight on it, or on where it is heading
    if (a < least) { least = a; best = e }
  }
  return best
}
const flight = (A, d) => A.lob ? d / (1.4 + d / 330) : A.shell ?? 470 // average speed over the ground
const onto = (f, aim, A) => A.help ? assist(f.pos, nose.set(0, 0, -1).applyQuaternion(f.q), A, flight(A, aim.distanceTo(f.pos))) : null
export const helped = (f, aim) => !swapping && !!onto(f, aim, AMMO[sel]) // the sight lights up
const DROP = 22
function shell(from, q, spec, to, speed, r, foe, ghost = false, A = {}) { // lobbed so that it lands where the sight points
  const e = flying.find(e => e.life <= 0); if (!e) return
  const p = e.o.position.set(0, 0, -spec.gun).applyQuaternion(q).add(from), t = A.lob ? 1.4 + p.distanceTo(to) / 330 : p.distanceTo(to) / speed, g = A.lob ? 60 : A.rail ? 0 : DROP
  e.v.subVectors(to, p).normalize().multiplyScalar(p.distanceTo(to) / t); e.v.y += g * t / 2
  Object.assign(e, { life: Math.max(A.rail ? 1 : 4, t + 2), age: 0, shell: true, foe, ghost, r, lock: null, g, A, cut: 0, last: null }); e.o.material = TIPS[A.tip ?? 1]; e.o.scale.setScalar(A.lob ? 1.7 : .9); e.o.visible = true
  for (let i = 0; i < 4; i++) smoke(p.x, p.y, p.z, 7, .7, 0xf3e4cf, 1)
  fire(p.x, p.y, p.z, 3, 3.2, .16)
}
export function foeShell(e, to, ghost = false) { if (!ghost) tell('c', e.slot, ...to); sfx.cannon(e.p); shell(e.t.mount.pos, e.t.mount.q, e.t.spec, to, 430, 20, true, ghost) }
function pick(f, A) { // the enemies a salvo goes for, nearest the nose first
  nose.set(0, 0, -1).applyQuaternion(f.q); const off = e => meet.subVectors(e.p, f.pos).angleTo(nose)
  return foes.filter(e => !e.friend && e.p.distanceTo(f.pos) < (A.far ?? 1600) && off(e) < (A.cone ?? .7)).sort((a, b) => off(a) - off(b)).slice(0, A.salvo)
}
export const salvoTargets = f => AMMO[sel].salvo && !swapping && loaded.includes(true) ? pick(f, AMMO[sel]) : [] // the HUD marks these
export function fireMissile(f, aim, lock) {
  const i = loaded.indexOf(true), A = AMMO[sel]
  if (cool > 0) return false
  if (i < 0 || swapping) { sfx.dry(); return false }
  if (A.water) { const n = loaded.filter(Boolean).length; loaded.fill(false); cool = A.cool; hooks.pour(f, .3 + n * .25, false); return true } // all of it at once
  if (A.cargo) { if (f.landed) { sfx.dry(); return false } loaded[i] = false; cool = A.cool; hooks.drop(f, A, false); return true }
  if (A.shell) {
    loaded[i] = false; cool = A.cool ?? f.spec.cool; sfx.cannon(); jolt(.7 * f.spec.blast); buzz(30, 1)
    const e = onto(f, aim, A), to = e ? ahead(e, f.pos, flight(A, e.p.distanceTo(f.pos)), meet) : aim
    const from = f.muzzles?.() ?? [f.pos], far = A.wide ?? (from.length > 1 ? 7 : 0) // a ship fires every turret that bears. shortcut: friends in a room see one shell, and all the explosions
    for (const g of from) for (let n = A.each ?? 1; n--;) shell(g, f.q, f.spec, far ? w.set(R(far), R(far * .1), R(far)).add(to) : to, A.shell, A.lob ? A.r : A.r * f.spec.blast, false, false, A)
    return true
  }
  if (A.hole) { if (f.landed) { sfx.dry(); return false } loaded[i] = false; cool = A.cool; hooks.hole(f, A, aim, false); return true }
  if (A.beam) { if (f.landed) { sfx.dry(); return false } loaded[i] = false; cool = A.cool; hooks.beam(f, A, false); return true }
  if (A.chute) { if (f.landed || f.pos.y > HIGH) { sfx.dry(); return false } loaded.fill(false); cool = A.cool; hooks.tsar(f, A, false); return true }
  if (A.fat && f.pos.y > HIGH && !aloft(f.pos.y)) { loaded[i] = false; cool = A.cool; sfx.clunk(); jolt(.4); hooks.orbital(f, A); return true }
  if (A.bombs || A.rockets || A.spray) { loaded[i] = false; cool = A.cool; stick(f, A, false); return true }
  if (A.salvo) {
    const T = pick(f, A); loaded[i] = false; cool = A.cool; sfx.launch(); jolt(.5); buzz(30, 1)
    const locks = Array.from({ length: A.salvo }, (_, n) => T[n % T.length] ?? null); locks.forEach((l, n) => A.ripple && n ? ripple.push({ t: n * A.ripple, f, rail: f.rails[(i + n) % 6], A, aim: aim.clone(), l, a: n / A.salvo * 6.283 }) : launch(f, f.rails[(i + n) % 6], A, aim, l, false)); return locks
  }
  loaded[i] = false; sfx.launch(); jolt(.35); buzz(18, .8); launch(f, f.rails[i], A, aim, lock, false)
  return true
}
const NOSE = new THREE.Vector3(0, -.5, 0)
export function foeMissile(from, dir, lock) { // an enemy's homing missile. lock: 'me' or another player. Each game decides for itself if its own player is hit
  const e = flying.find(e => e.life <= 0); if (!e) return
  e.o.position.copy(from).addScaledVector(dir, 8); e.o.quaternion.setFromUnitVectors(Z, v.copy(dir).negate()); e.o.material = TIPS[1]; e.o.scale.setScalar(1.7); e.v.copy(dir).multiplyScalar(170); e.to.copy(from)
  Object.assign(e, { life: 9, age: 0, shell: false, foe: true, ghost: true, bite: true, near: undefined, fooled: false, A: ARMS[0], soft: null, lock, r: 0, spin: 0 }); e.o.visible = true
  sfx.cannon(from); for (let i = 0; i < 5; i++) smoke(from.x, from.y, from.z, 8, 1, 0xf3e4cf, 1)
}
// Chaff from a jet, a smoke screen from a tank. For a moment every missile homing on that vehicle goes for the cloud instead
export function flakShell(from, to, t, big = 1) { // a tracer on its way up, or with no start the burst itself
  if (from) { v.subVectors(to, from).divideScalar(t); glow.add(from.x, from.y, from.z, v.x, v.y, v.z, { size: 1.5 * big, life: t, color: 0xff6040, spin: 0 }); return smoke(from.x, from.y + 2, from.z, 3 * big ** 2, .5 * big, 0xf3e4cf, 2) }
  sfx.flak(to); fire(to.x, to.y, to.z, 3, 6 * big ** 2, .22 * big); for (let i = 0; i < few(5); i++) smoke(to.x + R(4 * big ** 2), to.y + R(4 * big), to.z + R(4 * big ** 2), (7 + Math.random() * 5) * big, 2.2 + Math.random(), 0x3a3042, 0)
}
const RELOAD = 6, clouds = []
export const chaff = { t: 0, get ready() { return 1 - Math.max(0, chaff.t) / RELOAD } }
export function fireChaff(f) {
  if (chaff.t > 0) { sfx.dry(); return false }
  chaff.t = RELOAD; buzz(35, .8); jolt(.15); tell('s'); decoy(f, 'me'); return true
}
export function decoy(f, owner) { // owner: 'me' or another player
  sfx.pops(f.pos); const p = f.pos.clone(); if (!f.tank) p.addScaledVector(f.vel, -.12)
  clouds.push({ lit: !f.tank, p: f.tank ? p.clone().add(v.set(70 * (Math.random() < .5 ? -1 : 1), 14, R(60))) : p, owner, t: 1.6 }) // smoke hides the tank, so the missile flies wide of it
  if (f.tank) for (let i = 0; i < 34; i++) { const a = i / 34 * 6.28, r = 5 + Math.random() * 12; puffs.add(p.x + Math.cos(a) * r * .4, p.y + 2 + Math.random() * 3, p.z + Math.sin(a) * r * .4, Math.cos(a) * r, 2 + Math.random() * 4, Math.sin(a) * r, { size: 3, end: 7 + Math.random() * 4, life: 3 + Math.random() * 2, color: i % 3 ? 0xdbd2d0 : 0xb9b0c4, drag: 1.4, spin: 0 }) }
  else { // burning flares, thrown out to both sides so that they and their smoke hang there as two wings
    const n = detail.saver ? 6 : 16, near = 10
    for (const s of [-1, 1]) for (let i = 0; i < n; i++) {
      const low = i >= near, u = low ? (i - near + .6) / (n - near) : (i + .4) / Math.min(n, near), at = u * .16 + low * .05; w.set(s * (low ? 6 + 44 * u : 9 + 66 * u), low ? 2 - 20 * u : 36 * Math.sin(.35 + u * 2.3), 0).applyQuaternion(f.q) // a long upper row and a shorter one under it
      glow.add(p.x + f.vel.x * at, p.y + f.vel.y * at, p.z + f.vel.z * at, f.vel.x * 1.02 + w.x, f.vel.y + w.y, f.vel.z * 1.02 + w.z, { size: 1.35, life: 2.2 + u * .6, color: i % 3 ? 0xfffdf5 : 0xffe9a0, g: 13, drag: .36, delay: at, late: true, trail: 0xf3f0f6 })
    }
    for (let i = 0; i < 12; i++) glow.add(p.x, p.y, p.z, f.vel.x * .6 + R(30), f.vel.y * .6 + R(24), f.vel.z * .6 + R(30), { size: .6, life: 1 + Math.random(), color: 0xffe9a0, g: 12, drag: 1.3 })
  }
}
function lured(e, p) { // true once a cloud has taken this missile
  const c = clouds.find(c => c.owner === e.lock && p.distanceTo(c.p) < 800); if (!c) return
  if (c.owner === 'me' && !news.text.startsWith('MISSILE FOOLED')) { say('MISSILE FOOLED'); sfx.fooled(); buzz(20); hooks.score?.('FOOLED') }
  e.to.copy(c.p); e.lock = e.soft = null; e.fooled = true; e.r = Math.min(e.r, 16)
}
export function ghostFire(f, id, aim, lock) { // another player's missile or shell: flies the same way but only for show. lock: 'me' or a player
  const A = ARMS[id]; if (!A || (A.shell && !f.spec.gun)) return
  if (A.water) return hooks.pour(f.live, 1.5, true)
  if (A.cargo) return hooks.drop(f.live, A, true)
  if (A.chute) return hooks.tsar(f.live, A, true)
  if (A.hole) return hooks.hole(f.live, A, aim, true)
  if (A.beam) return hooks.beam(f.live, A, true)
  if (A.shell) { sfx.cannon(f.pos); shell(f.pos, f.q, f.spec, aim, A.shell, 0, true, true, A) } else if (A.bombs || A.rockets || A.spray) stick(f.live, A, true); else { sfx.launch(); launch(f, NOSE, A, aim, lock, true) }
}
// A stick of bombs leaves one by one along the way the jet is flying
const sticks = [], ripple = [] // ripple: the rest of a salvo, one after another
export const misting = f => sticks.some(s => s.A.spray && !s.ghost && s.left && s.f === f)
const stick = (f, A, ghost) => { sticks.push({ f, A, ghost, left: A.spray ?? A.rockets ?? A.count ?? COUNT, t: 0 }); if (A.spray && !ghost) sfx.whoosh(); A.rockets && !ghost ? sfx.launch() : sfx.clunk() }
function stepSticks(dt, alive) {
  for (let i = ripple.length; i--;) { const r = ripple[i]; if (!alive || r.f.landed) ripple.splice(i, 1); else if ((r.t -= dt) <= 0) { ripple.splice(i, 1); launch(r.f, r.rail, r.A, r.aim, r.l, false, r.a); sfx.launch() } }
  for (let i = sticks.length; i--;) {
    const s = sticks[i]; if (!s.ghost && !alive) s.left = 0
    for (s.t += dt; s.left && s.t > 0; s.t -= s.A.spray ? .02 : s.A.rockets ? .07 : GAP) {
      if (s.A.spray) { s.left--; v.set(R(4), -1.2, .5).applyQuaternion(s.f.q).add(s.f.pos); puffs.add(v.x, v.y, v.z, s.f.vel.x * .25 + R(3), -5 + R(2), s.f.vel.z * .25 + R(3), { size: .7, end: 5, life: 2.6, color: s.left % 3 ? 0xf4f1e4 : 0xc8e0a8, g: 5, drag: 1.2, spin: 0 }); continue }
      const e = flying.find(e => e.life <= 0); if (!e) break
      s.left--; e.o.position.set(s.A.fat ? 0 : s.left % 2 ? 2 : -2, -2, 0).applyQuaternion(s.f.q).add(s.f.pos); e.v.copy(s.f.vel); if (s.A.rockets) e.v.add(v.set(R(9), 6 + R(7), -430).applyQuaternion(s.f.q)); e.o.material = TIPS[s.A.tip]; e.o.scale.setScalar(s.A.fat ?? (s.A.rockets ? .9 : 1.6)); e.o.visible = true
      Object.assign(e, { life: s.A.fat ? 30 : 9, age: 0, shell: true, foe: false, ghost: s.ghost, r: s.A.r, lock: null, g: s.A.rockets ? 6 : FALL, A: s.A, cut: 0 }); if (!s.ghost) sfx.ratchet()
    }
    if (!s.left) sticks.splice(i, 1)
  }
}
function launch(f, rail, A, aim, lock, ghost, turn = 0) {
  const swarm = A.swarm, soft = ghost ? null : onto(f, aim, A)
  for (let n = swarm ? 6 : 1; n--;) {
    const e = flying.find(e => e.life <= 0); if (!e) break
    e.o.position.copy(rail).applyQuaternion(f.q).add(f.pos); e.o.quaternion.copy(f.q); e.o.material = TIPS[A.tip]; e.o.scale.setScalar(swarm ? .8 : 1.5)
    e.v.set(swarm ? R(30) : A.fan ? Math.sin(turn) * A.fan : 0, A.fan ? Math.cos(turn) * A.fan : f.spec.gun ? 10 : -14 + (swarm ? R(26) : 0), f.spec.gun ? -90 : -25).applyQuaternion(f.q).add(f.vel); e.to.copy(aim)
    if (swarm || A.salvo) e.to.add(v.set(R(38), R(10), R(38)))
    Object.assign(e, { life: 9, age: 0, shell: false, foe: false, ghost, top: Math.max(A.dart ? 760 : 520, f.vel.length() + (A.dart ? 260 : 120)), bite: false, fooled: false, A, soft, lock: A.light ? lock : null, r: A.r, spin: R(3) }); e.o.visible = true
  }
}
function pierce(e, p, foe) { // the rail shot leaves a hole in up to eight blocks and does not stop for armour
  if (foe && foe !== e.last) { e.last = foe; mark(foe, p); wreck(foe, e.A.hit); explode(p.clone(), 18, false, true); if (++e.cut > 8) return foe }
  const h = e.ghost ? null : blockAt(p.x, p.y, p.z)
  if (h) { breakBlock(h); sfx.impact(p); if (++e.cut > 8) return h }
  if (!e.ghost && hooks.home?.(p)) { hooks.raze(p, 1); sfx.impact(p); if (++e.cut > 8) return { ground: true } }
  if (lifeAt(p.x, p.y, p.z)) { if (!e.ghost) explode(p.clone(), 50, false); return { ground: true } }
  return p.y < surface(p.x, p.z, p.y) ? { ground: true } : null
}
export const missileCount = () => loaded.filter(Boolean).length
export const refill = () => { loaded.fill(true); cool = Math.min(cool, .15) }
export function rearm(f) { racks.forEach(k => k.fill(true)); player.hp = 100; player.flash = chaff.t = 0; clouds.length = 0; freshShield(f) }

// Vortices: camera-facing ribbons in pairs, 2 s of history off the wingtips and a short thin pair off the nose
const tint = new Map(), tints = look => { if (!tint.has(look)) tint.set(look, look.c.map(h => new THREE.Color(h))); return tint.get(look) }
const pair = (LEN = 120, at = [4.8, 0, 2.7], wide = 1) => [-1, 1].map(side => {
  const g = new THREE.BufferGeometry(), idx = []
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LEN * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(LEN * 8).fill(1), 4))
  for (let i = 0; i < LEN - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  g.setIndex(idx)
  const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, blending: THREE.CustomBlending, blendSrcAlpha: THREE.ZeroFactor, blendDstAlpha: THREE.OneFactor })); o.frustumCulled = o.visible = false; scene.add(o)
  return { at: new THREE.Vector3(side * at[0], at[1], at[2]), wide, o, pts: Array.from({ length: LEN }, () => ({ p: new THREE.Vector3(), a: 0, n: 0 })) }
})
const ribbons = pair(), tip = pair(28, [.26, .05, -6.4], .45); let laid = 0
const VAPOUR = { name: 'Vapour', c: [0xffffff] }
export const wearing = { trail: VAPOUR }
export function stepTrail(o, look, f, on, cam = ear) { // a friend's: only made once they wear one
  if (look.name === 'Vapour' && !o.ribbons) return
  stepRibbons(f, on && look.name !== 'Vapour', cam, o.ribbons ??= pair(), look)
}
export function dropTrail(o) { for (const r of o.ribbons ?? []) { r.o.removeFromParent(); r.o.geometry.dispose(); r.o.material.dispose() } o.ribbons = null }
function stepRibbons(f, alive, cam, ribbons, look, pull = alive && !f.landed && f.pos.y < 4e4 ? THREE.MathUtils.clamp(Math.max((Math.abs(f.g) - 1.7) / 3.5, (f.aoa - .09) / .14), 0, 1) : 0) {
  const plain = look.name === 'Vapour', { high } = look, cols = tints(look), swept = f.spec?.sweep, end = ribbons === tip ? f.snout : !high && (swept ? f.spec.tip.map((n, i) => n + (swept[i] - n) * (f.wings ?? 0)) : f.spec?.tip), still = high && look.wait; laid++ // swinging wings take their tips with them
  if (end) ribbons.forEach((r, i) => r.at.set(i ? end[0] : -end[0], end[1], end[2]))
  for (const r of ribbons) {
    const LEN = r.pts.length, head = still ? r.pts[0] : r.pts.pop(); if (!still) r.pts.unshift(head)
    head.p.copy(r.at).applyQuaternion(f.q).add(f.pos); head.a = pull; head.n = Math.floor(laid / 3)
    if (!(r.o.visible = r.pts.some(p => p.a > 0))) continue
    const pa = r.o.geometry.attributes.position, ca = r.o.geometry.attributes.color
    for (let i = 0; i < LEN; i++) {
      const e = r.pts[i], n = r.pts[Math.min(i + 1, LEN - 1)], b = r.pts[Math.max(i - 1, 0)], t = i / LEN
      v.subVectors(b.p, n.p); w.subVectors(cam, e.p); v.cross(w)
      const l = v.length(); v.multiplyScalar(l > 1e-4 ? (high ? .5 + t * 2.6 : plain ? .13 + t * .3 : .26 + t * .5) * r.wide / l : 0)
      pa.setXYZ(i * 2, e.p.x + v.x, e.p.y + v.y, e.p.z + v.z); pa.setXYZ(i * 2 + 1, e.p.x - v.x, e.p.y - v.y, e.p.z - v.z)
      const a = e.a * (1 - t) ** 1.2 * .85 * (high ? Math.min(1, i / 2) : 1); const k = cols[look.fire ? Math.min(cols.length - 1, i >> 2) : e.n % cols.length]
      ca.setXYZW(i * 2, k.r, k.g, k.b, a); ca.setXYZW(i * 2 + 1, k.r, k.g, k.b, a)
    }
    pa.needsUpdate = ca.needsUpdate = true
  }
}
// High up, where it is cold, every engine leaves a long white line that takes a while to fade. A new point every seventh step is enough for something so long, and in between the newest one follows the jet
const COLD = 950, white = new THREE.Color(), LINE = { name: 'High', high: true, c: [0xffffff] }, lines = Array.from({ length: 4 }, () => ({ of: null, r: null, n: 0, last: new THREE.Vector3() }))
export const highAir = (p, v) => p.y > COLD && p.y < HIGH && v.lengthSq() > 8100
function stepHigh(me, cam) {
  const up = [...(me && highAir(me.pos, me.vel) ? [me] : []), ...(detail.saver ? [] : foes.filter(e => !e.ground && e.hp > 0 && e.o && highAir(e.p, e.v)))].slice(0, lines.length)
  for (const l of lines) if (l.of && !up.includes(l.of) && !l.r[0].pts.some(p => p.a > 0)) l.of = null
  for (const o of up) if (!lines.some(l => l.of === o)) { const l = lines.find(l => !l.of); if (l) { l.of = o; l.r ??= pair(100, [1.2, 0, 7]); l.last.copy(o.pos ?? o.p) } }
  tints(LINE)[0].copy(white.setScalar(.35 + .65 * clock.dim))
  lines.forEach((l, i) => {
    if (!l.of) return; LINE.wait = (l.n = (l.n + 1) % 7) !== 0
    const p = l.of.pos ?? l.of.p; if (l.last.distanceTo(p) > 60 + (l.of.vel ?? l.of.v).length() * .3) for (const r of l.r) for (const e of r.pts) e.a = 0; l.last.copy(p)
    stepRibbons({ pos: p, q: l.of.q ?? l.of.o.quaternion }, true, cam, l.r, LINE, up.includes(l.of) ? .9 : 0)
  })
}
export const highLines = () => lines.filter(l => l.of).length
export function clearRibbons() { for (const l of lines) for (const r of l.r ?? []) for (const p of r.pts) p.a = 0; for (const r of [...ribbons, ...tip]) for (const p of r.pts) p.a = 0 }

// The black box plays in the real world: whatever is in the air waits, and what the replay stirred up is gone afterwards
export function clearAir() { hooks.settle?.(); flare.fill(0); heart.w = held.t = 0; for (const p of [chunksPool, glow, puffs, tower]) for (const e of p.v) e.life = 0; for (const e of shots) e.life = 0; for (const e of shells) e.o.visible = false; embers.length = 0; clearRubble(); clearRibbons(); shake = 0 }
export function holdFire() {
  const kept = flying.filter(e => e.life > 0).map(e => [e, e.life]), left = sticks.splice(0), look = wearing.trail; for (const [e] of kept) { e.life = 0; e.o.visible = false } clearAir()
  return () => { clearAir(); wearing.trail = look; for (const [e, l] of kept) { e.life = l; e.o.visible = true } sticks.push(...left) }
}

export function stepFx(dt, f, alive, firing, cam, gun_ = f.mount) {
  stepLight(dt); held.gap -= dt; shake = Math.max(0, shake - dt * 1.8); ear.copy(cam); stepReel(dt); f.bare = AMMO.some((a, i) => a.one && !racks[i][0]); news.t -= dt
  player.flash = Math.max(0, player.flash - dt * 2.5); stepShield(dt, f)
  heat -= dt; cool = Math.max(0, cool - dt)
  const on = alive && firing
  if (on) while (heat <= 0) { shoot(gun_); heat += f.tank ? .075 : f.spec.gatling ? 1 / 30 : .05 } else heat = Math.max(heat, 0)
  flash.visible = on && Math.random() < .7
  if (flash.visible) { const big = f.spec.gatling; flash.position.set(big ? 0 : f.spec.ship ? side * 7 : side * (f.spec.nose ? .13 : .9), big ? -.36 : f.spec.ship ? -12 : .1, -6).applyQuaternion(gun_.q).add(gun_.pos); flash.quaternion.copy(gun_.q); flash.scale.set(.6 + Math.random() * .5, .6 + Math.random() * .5, 1.6 + Math.random()).multiplyScalar((cam.distanceToSquared(gun_.pos) < 100 ? .22 : 1) * (big ? 1.7 : 1)) } // small from the cockpit
  stepIron(dt, gun_, on, alive)
  let n = 0
  for (const e of shots) {
    if (e.life <= 0) continue
    e.life -= dt; if (e.ghost === 'spent') { e.v.applyAxisAngle(UPWARD, e.spin * dt); e.v.y += Math.sin(e.life * 30) * 14 }
    for (let i = 0; i < 3 && e.life > 0; i++) { e.p.addScaledVector(e.v, dt / 3); if (e.ghost ? (e.ghost === 'ai' && struck(e.p, f, alive)) || (e.ghost === 'crew' && winged(e.p, e.power)) || solid(e.p.x, e.p.y, e.p.z) : hitShot(e.p, e.foe, f, alive, e.power)) { if (glance(e)) break; e.life = 0; if (e.big) { fire(e.p.x, e.p.y + 1, e.p.z, 3, 6, .4); smoke(e.p.x, e.p.y + 2, e.p.z, 7, 1.3, 0x8b8396) } } }
    if (e.life > 0) tracers.setColorAt(n, c.set(e.plasma ? 0x7fe8ff : e.foe ? 0xff6040 : 0xffe9a0)), tracers.setMatrixAt(n++, m.compose(e.p, q.setFromUnitVectors(Z, v.copy(e.v).normalize()), e.plasma ? s.set(2.2, 2.2, .7) : e.big ? s.set(1.3, 1.3, 1.5) : s.set(1, 1, 1)))
  }
  tracers.count = n; upload(n, tracers.instanceMatrix, tracers.instanceColor)

  stepSticks(dt, alive); chaff.t -= dt; for (let i = clouds.length; i--;) { if (clouds[i].lit) light(clouds[i].p, 8 + 26 * clock.dark); if ((clouds[i].t -= dt) <= 0) clouds.splice(i, 1) }
  for (const e of flying) {
    if (e.life <= 0) continue
    e.life -= dt; e.age += dt; cause = e.foe ? 'CHAIN' : e.A.name
    const p = e.o.position, sp = e.v.length()
    if (e.shell) {
      e.v.y -= e.g * dt; let hit = null
      for (let i = 0; i < 6 && !hit; i++) {
        p.addScaledVector(e.v, dt / 6)
        if (e.ghost === true) {} else if (e.foe) { if (alive && off(p, f) < 7) hit = f } else { hit = foes.find(o => !o.friend && gap(p, o) < (o.ground ? 8 : 10)); if (!hit && guest.p && p.distanceTo(guest.p) < 16) { guest.hit++; hit = guest } }
        if (e.A.rail) { hit = pierce(e, p, hit); if (i % 2) puffs.add(p.x, p.y, p.z, R(1), R(1), R(1), { size: 1.6, end: .5, life: .5, color: 0xcbe8ff, spin: 0 }) }
        else hit ||= solid(p.x, p.y, p.z)
      }
      if (e.A.bombs) { if (Math.random() < .3) smoke(p.x, p.y, p.z, 1.2, .5, 0xf3e4cf) } else if (!e.A.rail && Math.random() < .8) smoke(p.x, p.y, p.z, e.A.lob ? 2 : .8, e.A.lob ? 1 : .5, 0xf3e4cf)
      e.o.quaternion.setFromUnitVectors(Z, v.copy(e.v).normalize().negate())
      if (hit || e.life <= 0) {
        e.life = 0; e.o.visible = false; if (e.ghost === true) continue; if (hit?.foe) mark(hit, p), wreck(hit, e.A.hit ?? 45)
        if (e.foe && alive) { const d = off(p, f); if (d < 24) hurt(36 * (1 - d / 30), f, p) }
        if (!e.ghost) explode(p.clone(), e.r, true, e.foe); else if (hit === f) explode(p.clone(), e.r, false, 'net')
      }
      continue
    }
    if (e.lock) lured(e, p)
    if (e.lock === 'me') {
      e.to.copy(f.mount.pos); if (e.bite) e.to.addScaledVector(f.vel, p.distanceTo(f.pos) / 340 * .8); if (!alive) e.lock = null
      else if (e.bite && missed(e, p.distanceTo(f.pos))) {} else if (p.distanceTo(f.pos) < 16) { e.life = 0; e.o.visible = false; if (e.bite) { if (!player.safe) hurt(34, f, p); explode(p.clone(), 16, false, 'net') } continue }
    }
    else if (e.lock) { // lead a moving target; keep the last known point once it is gone
      if (e.lock.foe && e.lock.hp <= 0) e.lock = null
      else { e.to.copy(e.lock.p).addScaledVector(e.lock.v, p.distanceTo(e.lock.p) / 520 * .9); if (e.lock.foe) { e.lock.chased = .3; if (p.distanceTo(e.lock.p) < 16) { e.life = 0; e.o.visible = false; if (e.ghost) continue; mark(e.lock, p); wreck(e.lock, e.A.hit, e.A.light); explode(p.clone(), 30, false, true); continue } } }
    }
    if (e.soft) { if (e.soft.hp <= 0 || ahead(e.soft, p, Math.max(200, sp), meet).sub(p).angleTo(e.v) > (e.age < .5 ? .6 : .25)) e.soft = null; else e.to.copy(meet).add(p) } // it only leans towards the target: turn hard enough and it misses
    v.subVectors(e.to, p); const dist = v.length(); v.divideScalar(dist)
    if (e.age > .22 && e.age - dt <= .22) { light(p, 8); for (let i = 0; i < 3; i++) { fire(p.x, p.y, p.z, 4, 3, .3); smoke(p.x + R(2), p.y + R(2), p.z + R(2), 5, 1.4, 0xf3f0f6, 0) } } // the motor lights
    if (e.age > .22) { // drop clear of the wing, then burn towards the target
      if (e.A.swarm) v.add(w.set(Math.sin(e.age * 9 + e.spin), Math.cos(e.age * 9 + e.spin), Math.sin(e.age * 7)).multiplyScalar(Math.min(.35, dist / 900)))
      e.v.normalize().lerp(v, Math.min(1, dt * (e.bite ? 2.3 : e.lock ? (5 + e.age * 3) * (e.A.dart ? 2.2 : 1) : e.soft ? 2.5 : 2.5 + e.age * 6))).normalize().multiplyScalar(Math.min(e.bite ? 330 : e.top, sp + (e.bite ? 170 : 420) * dt))
      const thin = e.A.swarm ? .55 : 1, b = w.copy(e.v).normalize().multiplyScalar(-3 * thin).add(p)
      for (const k of [0, .5]) puffs.add(p.x - e.v.x * dt * k, p.y - e.v.y * dt * k, p.z - e.v.z * dt * k, R(1.2), R(1.2), R(1.2), { size: .9 * thin, end: (e.A.dart ? .3 : 2.5) * thin, life: e.A.dart ? .9 : e.A.swarm ? 1.3 : 2.4, color: e.A.dart ? k ? 0x7fe8ff : 0xcbe8ff : 0xfffaf5, spin: 0 })
      glow.add(b.x, b.y, b.z, 0, 0, 0, { size: e.A.dart ? 2.4 : 1.6, life: .1, color: e.A.dart ? 0x7fe8ff : 0xffe9a0 })
    }
    let hit = dist < sp * dt * 1.5
    if (hit) p.copy(e.to)
    if (!e.ghost && !e.lock) { const o = foes.find(o => !o.friend && p.distanceTo(o.p) < 14); if (o) { hit = true; mark(o, p); wreck(o, e.A.hit, e.A.light) } if (guest.p && p.distanceTo(guest.p) < 26) { hit = true; guest.hit++ } }
    for (let i = 0; i < 3 && !hit; i++) { p.addScaledVector(e.v, dt / 3); hit = solid(p.x, p.y, p.z) }
    e.o.quaternion.setFromUnitVectors(Z, v.copy(e.v).normalize().negate())
    if (hit || e.life <= 0) { e.life = 0; e.o.visible = false; if (!e.ghost) explode(p.clone(), e.r); else if (e.fooled || e.bite) explode(p.clone(), 16, false, 'net') }
  }

  cause = 'CHAIN'
  for (let i = embers.length; i--;) {
    const e = embers[i]; e.t -= dt; if (e.t <= 0) { embers.splice(i, 1); continue }
    if (e.big && Math.random() < few(4) * .035) puffs.add(e.p.x + R(8), e.p.y + 10, e.p.z + R(8), 6 + R(1.5), 22 + R(4), 4 + R(1.5), { size: 7 * e.big, end: 26 * Math.min(1.6, e.big), life: 8 + Math.random() * 3, color: Math.random() < .5 ? 0x4a4258 : 0x5a5070, drag: .06, spin: 0 }) // a column the wind leans over, seen from far off
    if (!detail.saver && Math.random() < .12) glow.add(e.p.x + R(14), e.p.y + 4, e.p.z + R(14), 5 + R(6), 13 + R(5), 3 + R(6), { size: .5 + Math.random() * .5, life: 2.5 + Math.random() * 2, color: Math.random() < .5 ? 0xf08a50 : 0xffe9a0, drag: .25 }) // sparks the wind carries off
    if (Math.random() < .22) fire(e.p.x + R(12), e.p.y + 2, e.p.z + R(12), 3, 3.5, .7)
    if (Math.random() < .3) smoke(e.p.x + R(8), e.p.y + 6, e.p.z + R(8), 6, 4.5, 0x5a5070, 16)
  }
  stepRubble(dt); stepFling(dt, smoke); stepWaves(dt); stepWear(dt, smoke, fire)
  chunksPool.step(dt, cam); glow.step(dt, cam); puffs.step(dt, cam); tower.step(dt, cam); hooks.cloud?.(dt, cam); stepRibbons(f, alive && !f.tank, cam, ribbons, wearing.trail); stepRibbons(f, alive, cam, tip, VAPOUR, alive && !f.tank && cam.distanceTo(f.pos) > 5 ? vapour(f) : 0) // not from the seat, they would run through the pilot's head
  stepHigh(alive && !f.tank && !f.spec.prop && !f.spec.rocket ? f : null, cam)
}
