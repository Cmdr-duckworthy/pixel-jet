import * as THREE from 'three'
import { scene, NOISE, SKY, SUN, skyUniform } from './render.js'
import { missileMesh, TIPS } from './jet.js'
import { surface, ground, solid, blockAt, treeAt, killBlock, fellTree, blast } from './world.js'
import { FALL, COUNT, GAP } from './bombs.js'
import * as sfx from './audio.js'
import { rumble } from './gamepad.js'

const R = (a = 1) => (Math.random() - .5) * 2 * a
const m = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), w = new THREE.Vector3(), s = new THREE.Vector3(), c = new THREE.Color()
const Z = new THREE.Vector3(0, 0, 1)

// Fixed-size voxel pool; the oldest voxel is reused when it is full.
class Pool {
  i = 0
  constructor(n, mat) {
    if (mat) {
      this.mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), mat, n)
      this.mesh.setColorAt(0, c.set(0)); this.mesh.frustumCulled = false; scene.add(this.mesh)
    }
    this.v = Array.from({ length: n }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), a: new THREE.Vector3(), c: new THREE.Color(), life: 0 }))
  }
  add(x, y, z, vx, vy, vz, o) { // o: size, end, life, color, g, drag, delay, spin, burst
    const e = this.v[this.i = (this.i + 1) % this.v.length]
    e.p.set(x, y, z); e.v.set(vx, vy, vz); e.a.set(R(), R(), R()).normalize(); e.c.set(o.color ?? 0xffffff)
    e.life = e.max = o.life; e.size = o.size; e.end = o.end ?? 0; e.g = o.g ?? 0; e.drag = o.drag ?? 0; e.delay = o.delay ?? 0; e.spin = o.spin ?? 2; e.burst = o.burst; e.fire = o.fire; e.ang = R(3)
  }
  step(dt, cam) {
    let n = 0
    for (const e of this.v) {
      if (e.life <= 0) continue
      if (e.delay > 0) e.delay -= dt
      else {
        e.life -= dt; if (e.life <= 0) continue
        e.v.y -= e.g * dt; e.v.multiplyScalar(1 - e.drag * dt); e.p.addScaledVector(e.v, dt); e.ang += e.spin * dt
        if (e.g) {
          const y = surface(e.p.x, e.p.z)
          if (e.p.y < y) {
            if (e.burst) { e.burst = false; crumble(e.p.x, y, e.p.z, e.c); e.life = Math.min(e.life, 1.6); e.max = e.life; e.size *= .45 }
            e.p.y = y; e.v.y *= -.3; e.v.x *= .5; e.v.z *= .5; e.spin *= .4
          }
        }
      }
      const t = 1 - e.life / e.max, k = e.end ? e.size + (e.end - e.size) * Math.sqrt(t) : e.size
      if (e.fire && e.delay > 0) continue
      if (e.p.distanceToSquared(cam) < (k * 1.3 + 8) ** 2) continue // never let one particle fill the lens
      this.write(n++, e, t, k)
    }
    this.flush(n)
  }
  write(n, e, t, k) {
    const z = k * Math.min(1, (1 - t) * 3.5)
    m.compose(e.p, q.setFromAxisAngle(e.a, e.ang), s.set(z, z, z)).toArray(this.mesh.instanceMatrix.array, n * 16)
    e.c.toArray(this.mesh.instanceColor.array, n * 3)
  }
  flush(n) { this.mesh.count = n; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor.needsUpdate = true }
}
// Smoke and fire are flat discs facing the camera: hard colour bands, ordered dithering, no blending.
class Puffs extends Pool {
  constructor(n) {
    const g = new THREE.InstancedBufferGeometry().copy(new THREE.PlaneGeometry(2, 2)); g.instanceCount = 0
    super(n, null, g)
    for (const [k, w] of [['iPos', 4], ['iInfo', 3], ['iCol', 3]]) { g.setAttribute(k, new THREE.InstancedBufferAttribute(new Float32Array(n * w), w)); this[k] = g.attributes[k] }
    this.mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
      uniforms: { sky: skyUniform },
      vertexShader: `attribute vec4 iPos;attribute vec3 iInfo,iCol;varying vec2 p;varying vec3 vI,vC,vP,vS;
      void main(){p=position.xy;vI=iInfo;vC=iCol;vP=iPos.xyz-cameraPosition;vS=mat3(viewMatrix)*vec3(${SUN.toArray().map(x => x.toFixed(3))});
      vec4 m=viewMatrix*vec4(iPos.xyz,1.);m.xy+=p*iPos.w;gl_Position=projectionMatrix*m;}`,
      fragmentShader: `varying vec2 p;varying vec3 vI,vC,vP,vS;${NOISE}${SKY}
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
        float d=length(vP);gl_FragColor=vec4(mix(c,skyCol(vP/d),smoothstep(500.,2750.,d)),1.);
      }`,
    }))
    this.mesh.frustumCulled = false; scene.add(this.mesh)
  }
  write(n, e, t, z) { this.iPos.setXYZW(n, e.p.x, e.p.y, e.p.z, z); this.iInfo.setXYZ(n, t, e.ang * 9, e.fire ? 1 : 0); this.iCol.setXYZ(n, e.c.r, e.c.g, e.c.b) }
  flush(n) { this.mesh.geometry.instanceCount = n; this.iPos.needsUpdate = this.iInfo.needsUpdate = this.iCol.needsUpdate = true }
}
export const chunksPool = new Pool(1500, new THREE.MeshLambertMaterial())
const glow = new Pool(300, new THREE.MeshBasicMaterial()), puffs = new Puffs(1800)
chunksPool.mesh.castShadow = true

const smoke = (x, y, z, size, life, color, vy = 5) => puffs.add(x, y, z, R(3), vy + R(2), R(3), { size: size * .35, end: size, life, color, drag: .6, spin: 0 })
const fire = (x, y, z, spread, size, life, delay = 0) => puffs.add(x, y, z, R(spread), Math.abs(R(spread)), R(spread), { size: size * .5, end: size, life, fire: true, drag: 2.5, delay, spin: 0 })
export const trail = (p, burning) => { smoke(p.x, p.y, p.z, 7, 2.2, 0x5a5070, 4); if (burning && Math.random() < .5) fire(p.x, p.y, p.z, 3, 4.5, .5) }
const ember = (x, y, z, spread) => glow.add(x, y, z, R(spread), Math.abs(R(spread)) + 5, R(spread), { size: .7 + Math.random() * 1.3, life: .8 + Math.random() * 1.4, color: Math.random() < .5 ? 0xf08a50 : 0xe08a35, g: 22 })
function crumble(x, y, z, color) {
  sfx.rubble(v.set(x, y, z))
  for (let i = 0; i < 2; i++) smoke(x + R(9), y + 2 + R(2), z + R(9), 7, 2.4 + Math.random(), 0xd8c4bc, 4)
  for (let i = 0; i < 2; i++) chunksPool.add(x, y + 2, z, R(16), 10 + R(8), R(16), { size: 1.5 + Math.random() * 2, life: 3.5, color, g: 32 })
}
export const onFall = (x, y, z, color, delay) => {
  chunksPool.add(x, y, z, R(5), R(2), R(5), { size: 9, life: 7, color: c.set(color).multiplyScalar(.75), g: 42, delay, spin: R(1.4), burst: true })
  if (Math.random() < .5) smoke(x + R(5), y, z + R(5), 7, 2.2, 0xb8a8b4, 1)
}

const embers = [] // burning ground left by explosions
export let shake = 0
export const jolt = n => { shake = Math.max(shake, n) }
export const foes = [] // live enemies: { p, v, hp }
export const share = { to: null }, tell = (...e) => share.to?.(e) // in an online room, what this player destroys is passed on
const wreck = (o, n, light) => { o.hp = o.net ? Math.min(o.hp, 1000 - n / 4) : light ? o.hp - 16 : 0 } // n: hull another player loses. Computer ones go down, but a heavy tank takes two homing missiles
export const LOW = 50 // hull level that puts the airstrip marker up
export const player = { hp: 100, flash: 0, tough: 1 }
export const news = { text: '', t: 0 }
export const say = text => { news.text = text; news.t = 2 }
const ear = new THREE.Vector3()
export function hurt(n) { if (player.hp <= 0) return; { const was = player.hp; player.hp -= n * player.tough; if (was >= LOW && player.hp < LOW && player.hp > 0) say('HULL LOW - LAND AT THE AIRSTRIP') } player.flash = 1; jolt(.5); rumble(140, 1); sfx.struck() }
export function repair(dt) { if (player.hp >= 100) return; player.hp = Math.min(100, player.hp + 20 * dt); say(player.hp < 100 ? 'REPAIRING HULL' : 'HULL REPAIRED'); if (player.hp >= 100) sfx.clunk() }
export function dust(f) { // thrown up behind the tracks
  for (const s of [-1, 1]) if (Math.random() < f.speed / 90) { v.set(s * f.spec.wide, .4, f.spec.len * Math.sign(f.v)).applyQuaternion(f.q).add(f.pos); smoke(v.x, v.y, v.z, 2.4, .55 + f.speed / 90, 0xd8c0a0, 1.5) }
}
export function explode(p, r, damage = true, byFoe = false) { // byFoe 'net': another player's game already told everyone
  if (damage) blast(p, r, onFall)
  if (byFoe !== 'net') tell('x', p.x, p.y, p.z, r, +damage)
  if (!byFoe) for (const e of foes) if (e.p.distanceTo(p) < r * .75) wreck(e, r * 1.3)
  sfx.boom(p, r)
  const y = surface(p.x, p.z), wet = ground(p.x, p.z) < 0 && p.y < 8
  for (let i = 0; i < 9; i++) fire(p.x + R(r * .4), p.y + r * .1 + Math.random() * r * .35, p.z + R(r * .4), r * .35, r * (.22 + Math.random() * .34), .9 + Math.random() * .9, i * .045)
  for (let i = 0; i < 40; i++) ember(p.x + R(r * .2), p.y + 4, p.z + R(r * .2), r * 1.2)
  for (let i = 0; i < 26; i++) smoke(p.x + R(r * .42), p.y + 6 + Math.random() * r * .6, p.z + R(r * .42), r * (.1 + Math.random() * .16), 2.5 + Math.random() * 3, wet ? 0xf3f0f6 : [0x5a5070, 0x6f6488, 0x8b8396][i % 3], 10)
  for (let i = 0; i < 30; i++) { const a = i / 30 * 6.28; puffs.add(p.x, y + 2, p.z, Math.cos(a) * r * 1.5, 3, Math.sin(a) * r * 1.5, { size: r * .03, end: r * .1, life: 1.5, color: wet ? 0xf3f8f8 : 0xcfada1, drag: 2.2, spin: 0 }) }
  for (let i = 0; i < 24; i++) chunksPool.add(p.x, p.y + 2, p.z, R(r), r * (.5 + Math.random()), R(r), { size: 1 + Math.random() * 2.4, life: 4, color: wet ? 0x97b6c2 : i % 2 ? 0x6f4c38 : 0x4a3230, g: 38 })
  if (!wet) { embers.push({ p: p.clone().setY(ground(p.x, p.z)), t: 16 }); if (embers.length > 8) embers.shift() }
  jolt(1.3 / (1 + p.distanceTo(ear) / 260))
}

// Guns
const SHOTS = 96, SPEED = 950
const tracers = new THREE.InstancedMesh(new THREE.BoxGeometry(.5, .5, 13), new THREE.MeshBasicMaterial({ fog: false }), SHOTS)
tracers.setColorAt(0, c.set(0))
tracers.frustumCulled = false; scene.add(tracers)
const shots = Array.from({ length: SHOTS }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), life: 0 }))
const flash = new THREE.Mesh(new THREE.OctahedronGeometry(1), new THREE.MeshBasicMaterial({ color: 0xfff3b0, fog: false })); scene.add(flash)
let next = 0, side = 1, heat = 0
function shoot(f) {
  const e = shots[next = (next + 1) % SHOTS]; side = -side; e.foe = e.ghost = false
  sfx.gun()
  e.p.set(side * .9, .1, -5).applyQuaternion(f.q).add(f.pos)
  e.v.set(R(.004), R(.004), -1).applyQuaternion(f.q).multiplyScalar(SPEED).add(f.vel); e.life = 1.7
}
export function foeShoot(o, ghost = false) { // ghost 'ai': a copy of an enemy's round, which can only hurt this player
  if (!ghost) tell('g', ...o.p, ...o.d)
  const e = shots[next = (next + 1) % SHOTS]; e.foe = true; e.ghost = ghost; e.life = 1.6; sfx.foeGun(o.p)
  e.p.copy(o.p).addScaledVector(o.d, 7); e.v.copy(o.d).add(v.set(R(.016), R(.016), R(.016))).multiplyScalar(620)
}
export function ghostShot(m, vel) { // another player's round: only for show, their own game decides what it hits
  const e = shots[next = (next + 1) % SHOTS]; e.foe = e.ghost = true; e.life = 1.7; sfx.foeGun(m.pos)
  e.p.set(0, 0, -7).applyQuaternion(m.q).add(m.pos); e.v.set(0, 0, -SPEED).applyQuaternion(m.q).add(vel)
}
const struck = (p, f, alive) => { if (!alive || p.distanceToSquared(f.pos) >= 81) return false; hurt(9); ember(p.x, p.y, p.z, 14); return true }
function hitShot(p, foe, f, alive) {
  if (foe) {
    if (struck(p, f, alive)) return true
  } else for (const o of foes) if (!o.friend && p.distanceToSquared(o.p) < 90) { o.hp--; sfx.impact(p); for (let i = 0; i < 4; i++) ember(p.x, p.y, p.z, 16); return true }
  let h = blockAt(p.x, p.y, p.z)
  if (h) {
    sfx.impact(p)
    // Two or three rounds chip one block off
    const e = h.b, k = h.n; e.hits ??= {}; e.hits[k] = (e.hits[k] || 0) + 1
    if (e.hits[k] >= 3) breakBlock(h)
    for (let i = 0; i < 4; i++) chunksPool.add(p.x, p.y, p.z, R(14), R(10) + 6, R(14), { size: .9 + Math.random() * 1.4, life: 2.2, color: h.b.tone, g: 34 })
    ember(p.x, p.y, p.z, 14); return true
  }
  if (h = treeAt(p.x, p.y, p.z)) { felled(h, p, v.set(R(), 0, R())); return true }
  const y = surface(p.x, p.z)
  if (p.y < y) {
    const wet = y <= 0; sfx.impact(p)
    for (let i = 0; i < 3; i++) chunksPool.add(p.x, y, p.z, R(5), 12 + Math.random() * 10, R(5), { size: .8 + Math.random(), life: 1.1, color: wet ? 0xdfeceb : 0xb09468, g: 30 })
    smoke(p.x, y + 1, p.z, 4.5, .8, wet ? 0xdfeceb : 0xc4aa80); return true
  }
}
export const breakBlock = (h, all = false, fall = onFall) => { tell('b', h.c.cx, h.c.cz, h.b.base + h.n, +all); killBlock(h, fall, all) }
export function felled(h, p, dir) {
  tell('t', h.c.cx, h.c.cz, h.i, Math.atan2(-dir.z, -dir.x)); fellTree(h, dir.x, dir.z); sfx.snap(p)
  for (let i = 0; i < 5; i++) chunksPool.add(h.t.x, h.t.y + 8, h.t.z, R(9), 6 + R(6), R(9), { size: 1 + Math.random(), life: 1.8, color: i % 2 ? 0xcc5a2c : 0xc99232, g: 26 })
}

// Missiles
// Three racks of six, the last one special to the vehicle. Swapping turns a sprung reel and takes a moment, and nothing fires until it clunks home.
// tip: colour, icon: picture on the reel, help: how far off the nose (radians) a shot may be and still bend towards an enemy, hit: hull a direct hit takes
const ARMS = [
  { name: 'HOMING', r: 46, tip: 0, icon: 0, hit: 40, light: true },
  { name: 'STRIKE', r: 62, tip: 1, icon: 1, hit: 85, help: .09 },
  { name: 'SWARM', r: 24, tip: 2, icon: 2, hit: 30, help: .13, swarm: true },
  { name: 'CARPET', r: 38, tip: 3, icon: 3, bombs: true, cool: 1.2 },
  { name: 'GUIDED', r: 40, tip: 0, icon: 0, hit: 40, light: true },
  { name: 'SHELL', r: 46, tip: 1, icon: 4, hit: 60, help: .045, shell: 620 },
  { name: 'MORTAR', r: 70, tip: 3, icon: 5, hit: 95, help: .06, shell: 1, lob: true, cool: 2.2 }, // over the rooftops and down on top
  { name: 'RAIL', r: 15, tip: 2, icon: 6, hit: 70, help: .03, shell: 2400, rail: true, cool: 1.3 }, // straight through walls and armour
].map((a, id) => ({ ...a, id }))
const LOADS = [[0, 1, 3], [0, 1, 2], [4, 5, 6], [4, 5, 7]].map(l => l.map(i => ARMS[i])) // twin, delta, heavy, light
export let AMMO = LOADS[0]
export function armFor(i) { AMMO = LOADS[i]; swapTo(i > 1 ? 1 : 0); swapping = 0; reel.pos = reel.to; reel.v = 0 }
const racks = AMMO.map(() => Array(6).fill(true)), reloads = [0, 0, 0], SWAP = .42
export let sel = 0, loaded = racks[0], swapping = 0
export const reel = { pos: 0, v: 0, to: 0 }
export function swapAmmo(dir) {
  sel = (sel + dir + 3) % 3; loaded = racks[sel]; reel.to += dir; reel.v += dir * 9; swapping = SWAP; sfx.ratchet(); jolt(.12); buzz(12)
}
export const swapTo = i => { const d = (i - sel + 4) % 3 - 1; if (i !== sel) swapAmmo(d || 1) }
const buzz = (p, s = .35) => { rumble(p * 4, s); try { navigator.vibrate?.(p) } catch {} } // Android only; iPhones ignore it
function stepReel(dt) {
  for (let i = 0; i < 2; i++) { reel.v += ((reel.to - reel.pos) * 420 - reel.v * 21) * dt / 2; reel.pos += reel.v * dt / 2 }
  if (swapping > 0 && (swapping -= dt) <= 0) { swapping = 0; sfx.clunk(); jolt(.22); buzz(28) }
  racks.forEach((k, i) => { if (!k.includes(false)) reloads[i] = 0; else if ((reloads[i] += dt) >= 4) { reloads[i] = 0; k[k.lastIndexOf(false)] = true; if (i === sel) sfx.reloaded() } })
}
export const flying = Array.from({ length: 56 }, () => { const o = missileMesh(); o.scale.setScalar(1.5); o.visible = false; scene.add(o); return { o, v: new THREE.Vector3(), to: new THREE.Vector3(), life: 0 } })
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
export function fireMissile(f, aim, lock) {
  const i = loaded.indexOf(true), A = AMMO[sel]
  if (cool > 0) return false
  if (i < 0 || swapping) { sfx.dry(); return false }
  if (A.shell) {
    loaded[i] = false; cool = A.cool ?? f.spec.cool; sfx.cannon(); jolt(.7 * f.spec.blast); buzz(30, 1)
    const e = onto(f, aim, A), to = e ? ahead(e, f.pos, flight(A, e.p.distanceTo(f.pos)), meet) : aim
    shell(f.pos, f.q, f.spec, to, A.shell, A.lob ? A.r : A.r * f.spec.blast, false, false, A); return true
  }
  if (A.bombs) { loaded[i] = false; cool = A.cool; stick(f, A, false); return true }
  loaded[i] = false; sfx.launch(); jolt(.35); buzz(18, .8); launch(f, f.rails[i], A, aim, lock, false)
  return true
}
const NOSE = new THREE.Vector3(0, -.5, 0)
export function ghostFire(f, id, aim, lock) { // another player's missile or shell: flies the same way but only for show. lock: 'me' or a player
  const A = ARMS[id]; if (!A || (A.shell && !f.spec.gun)) return
  if (A.shell) { sfx.cannon(f.pos); shell(f.pos, f.q, f.spec, aim, A.shell, 0, true, true, A) } else if (A.bombs) stick(f.live, A, true); else { sfx.launch(); launch(f, NOSE, A, aim, lock, true) }
}
// A stick of bombs leaves one by one along the way the jet is flying
const sticks = []
const stick = (f, A, ghost) => { sticks.push({ f, A, ghost, left: COUNT, t: 0 }); sfx.clunk() }
function stepSticks(dt, alive) {
  for (let i = sticks.length; i--;) {
    const s = sticks[i]; if (!s.ghost && !alive) s.left = 0
    for (s.t += dt; s.left && s.t > 0; s.t -= GAP) {
      const e = flying.find(e => e.life <= 0); if (!e) break
      s.left--; e.o.position.set(s.left % 2 ? 2 : -2, -2, 0).applyQuaternion(s.f.q).add(s.f.pos); e.v.copy(s.f.vel); e.o.material = TIPS[s.A.tip]; e.o.scale.setScalar(1.6); e.o.visible = true
      Object.assign(e, { life: 9, age: 0, shell: true, foe: false, ghost: s.ghost, r: s.A.r, lock: null, g: FALL, A: s.A, cut: 0 }); if (!s.ghost) sfx.ratchet()
    }
    if (!s.left) sticks.splice(i, 1)
  }
}
function launch(f, rail, A, aim, lock, ghost) {
  const swarm = A.swarm, soft = ghost ? null : onto(f, aim, A)
  for (let n = swarm ? 6 : 1; n--;) {
    const e = flying.find(e => e.life <= 0); if (!e) break
    e.o.position.copy(rail).applyQuaternion(f.q).add(f.pos); e.o.quaternion.copy(f.q); e.o.material = TIPS[A.tip]; e.o.scale.setScalar(swarm ? .8 : 1.5)
    e.v.set(swarm ? R(30) : 0, f.spec.gun ? 10 : -14 + (swarm ? R(26) : 0), f.spec.gun ? -90 : -25).applyQuaternion(f.q).add(f.vel); e.to.copy(aim)
    if (swarm) e.to.add(v.set(R(38), R(10), R(38)))
    Object.assign(e, { life: 9, age: 0, shell: false, foe: false, ghost, A, soft, lock: A.light ? lock : null, r: A.r, spin: R(3) }); e.o.visible = true
  }
}
function pierce(e, p, foe) { // the rail shot leaves a hole in up to eight blocks and does not stop for armour
  if (foe && foe !== e.last) { e.last = foe; wreck(foe, e.A.hit); explode(p.clone(), 18, false, true); if (++e.cut > 8) return foe }
  const h = e.ghost ? null : blockAt(p.x, p.y, p.z)
  if (h) { breakBlock(h); sfx.impact(p); if (++e.cut > 8) return h }
  return p.y < surface(p.x, p.z) ? { ground: true } : null
}
export const missileCount = () => loaded.filter(Boolean).length
export function rearm() { racks.forEach(k => k.fill(true)); player.hp = 100; player.flash = 0 }

// Wingtip vortices: two camera-facing ribbons, 2 s of history each
const LEN = 120
const ribbons = [-1, 1].map(side => {
  const g = new THREE.BufferGeometry(), idx = []
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(LEN * 6), 3)); g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(LEN * 8).fill(1), 4))
  for (let i = 0; i < LEN - 1; i++) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  g.setIndex(idx)
  const o = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: THREE.DoubleSide })); o.frustumCulled = false; scene.add(o)
  return { side, o, pts: Array.from({ length: LEN }, () => ({ p: new THREE.Vector3(), a: 0 })) }
})
function stepRibbons(f, alive, cam) {
  const pull = alive ? THREE.MathUtils.clamp(Math.max((Math.abs(f.g) - 1.7) / 3.5, (f.aoa - .09) / .14), 0, 1) : 0
  for (const r of ribbons) {
    const head = r.pts.pop(); r.pts.unshift(head)
    head.p.set(r.side * 4.8, 0, 2.7).applyQuaternion(f.q).add(f.pos); head.a = pull
    const pa = r.o.geometry.attributes.position, ca = r.o.geometry.attributes.color
    for (let i = 0; i < LEN; i++) {
      const e = r.pts[i], n = r.pts[Math.min(i + 1, LEN - 1)], b = r.pts[Math.max(i - 1, 0)], t = i / LEN
      v.subVectors(b.p, n.p); w.subVectors(cam, e.p); v.cross(w)
      const l = v.length(); v.multiplyScalar(l > 1e-4 ? (.13 + t * .3) / l : 0)
      pa.setXYZ(i * 2, e.p.x + v.x, e.p.y + v.y, e.p.z + v.z); pa.setXYZ(i * 2 + 1, e.p.x - v.x, e.p.y - v.y, e.p.z - v.z)
      const a = e.a * (1 - t) ** 1.2 * .85; ca.setW(i * 2, a); ca.setW(i * 2 + 1, a)
    }
    pa.needsUpdate = ca.needsUpdate = true
  }
}
export function clearRibbons() { for (const r of ribbons) for (const p of r.pts) p.a = 0 }

export function stepFx(dt, f, alive, firing, cam, gun = f.mount) {
  shake = Math.max(0, shake - dt * 1.8); ear.copy(cam); stepReel(dt); news.t -= dt
  player.flash = Math.max(0, player.flash - dt * 2.5)
  heat -= dt; cool = Math.max(0, cool - dt)
  const on = alive && firing
  if (on) while (heat <= 0) { shoot(gun); heat += f.tank ? .075 : .05 } else heat = Math.max(heat, 0)
  flash.visible = on && Math.random() < .7
  if (flash.visible) { flash.position.set(side * .9, .1, -6).applyQuaternion(gun.q).add(gun.pos); flash.quaternion.copy(gun.q); flash.scale.set(.6 + Math.random() * .5, .6 + Math.random() * .5, 1.6 + Math.random()).multiplyScalar(cam.distanceToSquared(gun.pos) < 100 ? .22 : 1) } // small from the cockpit
  let n = 0
  for (const e of shots) {
    if (e.life <= 0) continue
    e.life -= dt
    for (let i = 0; i < 3 && e.life > 0; i++) { e.p.addScaledVector(e.v, dt / 3); if (e.ghost ? (e.ghost === 'ai' && struck(e.p, f, alive)) || solid(e.p.x, e.p.y, e.p.z) : hitShot(e.p, e.foe, f, alive)) e.life = 0 }
    if (e.life > 0) tracers.setColorAt(n, c.set(e.foe ? 0xff6040 : 0xffe9a0)), tracers.setMatrixAt(n++, m.compose(e.p, q.setFromUnitVectors(Z, v.copy(e.v).normalize()), s.set(1, 1, 1)))
  }
  tracers.count = n; tracers.instanceMatrix.needsUpdate = tracers.instanceColor.needsUpdate = true

  stepSticks(dt, alive)
  for (const e of flying) {
    if (e.life <= 0) continue
    e.life -= dt; e.age += dt
    const p = e.o.position, sp = e.v.length()
    if (e.shell) {
      e.v.y -= e.g * dt; let hit = null
      for (let i = 0; i < 6 && !hit; i++) {
        p.addScaledVector(e.v, dt / 6)
        if (e.ghost === true) {} else if (e.foe) { if (alive && p.distanceTo(f.pos) < 7) hit = f } else hit = foes.find(o => !o.friend && p.distanceTo(o.p) < (o.ground ? 8 : 10))
        if (e.A.rail) { hit = pierce(e, p, hit); if (i % 2) puffs.add(p.x, p.y, p.z, R(1), R(1), R(1), { size: 1.6, end: .5, life: .5, color: 0xcbe8ff, spin: 0 }) }
        else hit ||= solid(p.x, p.y, p.z)
      }
      if (e.A.bombs) { if (Math.random() < .3) smoke(p.x, p.y, p.z, 1.2, .5, 0xf3e4cf) } else if (!e.A.rail && Math.random() < .8) smoke(p.x, p.y, p.z, e.A.lob ? 2 : .8, e.A.lob ? 1 : .5, 0xf3e4cf)
      e.o.quaternion.setFromUnitVectors(Z, v.copy(e.v).normalize().negate())
      if (hit || e.life <= 0) {
        e.life = 0; e.o.visible = false; if (e.ghost === true) continue; if (hit?.foe) wreck(hit, e.A.hit ?? 45)
        if (e.foe && alive) { const d = p.distanceTo(f.pos); if (d < 24) hurt(36 * (1 - d / 30)) }
        if (!e.ghost) explode(p.clone(), e.r, true, e.foe); else if (hit === f) explode(p.clone(), e.r, false, 'net')
      }
      continue
    }
    if (e.lock === 'me') { e.to.copy(f.pos); if (p.distanceTo(f.pos) < 16) { e.life = 0; e.o.visible = false; continue } }
    else if (e.lock) { // lead a moving target; keep the last known point once it is gone
      if (e.lock.foe && e.lock.hp <= 0) e.lock = null
      else { e.to.copy(e.lock.p).addScaledVector(e.lock.v, p.distanceTo(e.lock.p) / 520 * .9); if (e.lock.foe) { e.lock.chased = .3; if (p.distanceTo(e.lock.p) < 16) { e.life = 0; e.o.visible = false; if (e.ghost) continue; wreck(e.lock, e.A.hit, e.A.light); explode(p.clone(), 30, false, true); continue } } }
    }
    if (e.soft) { if (e.soft.hp <= 0 || ahead(e.soft, p, Math.max(200, sp), meet).sub(p).angleTo(e.v) > (e.age < .5 ? .6 : .25)) e.soft = null; else e.to.copy(meet).add(p) } // it only leans towards the target: turn hard enough and it misses
    v.subVectors(e.to, p); const dist = v.length(); v.divideScalar(dist)
    if (e.age > .22) { // drop clear of the wing, then burn towards the target
      if (e.A.swarm) v.add(w.set(Math.sin(e.age * 9 + e.spin), Math.cos(e.age * 9 + e.spin), Math.sin(e.age * 7)).multiplyScalar(Math.min(.35, dist / 900)))
      e.v.normalize().lerp(v, Math.min(1, dt * (e.lock ? 5 + e.age * 3 : e.soft ? 2.5 : 2.5 + e.age * 6))).normalize().multiplyScalar(Math.min(520, sp + 420 * dt))
      const thin = e.A.swarm ? .55 : 1, b = w.copy(e.v).normalize().multiplyScalar(-3 * thin).add(p)
      for (const k of [0, .5]) puffs.add(p.x - e.v.x * dt * k, p.y - e.v.y * dt * k, p.z - e.v.z * dt * k, R(1.2), R(1.2), R(1.2), { size: .9 * thin, end: 2.5 * thin, life: e.A.swarm ? 1.3 : 2.4, color: 0xfffaf5, spin: 0 })
      glow.add(b.x, b.y, b.z, 0, 0, 0, { size: 1.6, life: .1, color: 0xffe9a0 })
    }
    let hit = dist < sp * dt * 1.5
    if (hit) p.copy(e.to)
    if (!e.ghost && !e.lock) { const o = foes.find(o => !o.friend && p.distanceTo(o.p) < 14); if (o) { hit = true; wreck(o, e.A.hit, e.A.light) } }
    for (let i = 0; i < 3 && !hit; i++) { p.addScaledVector(e.v, dt / 3); hit = solid(p.x, p.y, p.z) }
    e.o.quaternion.setFromUnitVectors(Z, v.copy(e.v).normalize().negate())
    if (hit || e.life <= 0) { e.life = 0; e.o.visible = false; if (!e.ghost) explode(p.clone(), e.r) }
  }

  for (let i = embers.length; i--;) {
    const e = embers[i]; e.t -= dt; if (e.t <= 0) { embers.splice(i, 1); continue }
    if (Math.random() < .22) fire(e.p.x + R(12), e.p.y + 2, e.p.z + R(12), 3, 3.5, .7)
    if (Math.random() < .3) smoke(e.p.x + R(8), e.p.y + 6, e.p.z + R(8), 6, 4.5, 0x5a5070, 16)
  }
  chunksPool.step(dt, cam); glow.step(dt, cam); puffs.step(dt, cam); stepRibbons(f, alive, cam)
}
