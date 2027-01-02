// Free flight by yourself: now and then the ground shakes under a town, a stone falls on it out of the sky, or the sea comes in. The stone can be shot to pieces on its way.
// Afterwards somebody rings: the helicopter lifts people out, everything else brings them what they need. main.js calls stepDisaster() once per step.
import * as THREE from 'three'
import { scene } from './render.js'
import { SIZE, BH, BW, chunks, edits, ground, surface, killBlock, fellTree } from './world.js'
import { hamlet } from './roads.js'
import { height } from './height.js'
import { HIGH } from './flight.js'
import { paint } from './life.js'
import { foes, ghostFall, explode, bang, hurt, puff, fire, spark, say, jolt, buzz } from './fx.js'
import { quest, offer, nameOf, route } from './quests.js'
import { ruins } from './winch.js'
import { tempo } from './tempo.js'
import * as sfx from './audio.js'

const { sin, cos, max, min, hypot, random, floor, PI } = Math, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = n => (random() - .5) * 2 * n, flat = (a, b) => hypot(a.x - b.x, a.z - b.z), a = V()
// kind: 'quake', 'stone' or 'wave', at: the town, t: how long it has been going on, fell: how many houses it took. call: seconds until somebody rings. wait: until the next one
export const disaster = { kind: '', at: null, t: 0, fell: 0, call: 0, wait: 260 + random() * 240 }
const D = disaster, QUAKE = 13, FAST = 62, WIDE = 520, TALL = 34

function towns(p, sea) { // with houses left, near enough to be seen. sea: with a shore close by, and which way it is
  const cx = floor(p.x / SIZE), cz = floor(p.z / SIZE), out = []
  for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) {
    const h = hamlet(cx + i, cz + j); if (!h || h.houses.length < 5 || edits.get(h.k)?.blocks.size || !chunks.has(h.k)) continue
    const t = { ...h, x: h.x + 45, z: h.z + 45, name: nameOf(h.x, h.z) }, d = flat(t, p); if (d < 350 || d > 2300) continue
    if (sea) { let best = 1e9; for (let n = 0; n < 16; n++) { const s = sin(n / 8 * PI), c = cos(n / 8 * PI); for (let r = 150; r < min(best, 700); r += 50) if (height(t.x + s * r, t.z + c * r) < -3 && height(t.x + s * (r + 350), t.z + c * (r + 350)) < -4) { best = r; t.dx = -s; t.dz = -c } } if (best > 699 || height(t.x, t.z) > 24) continue }
    out.push(t)
  }
  return out[floor(random() * out.length)]
}
const houses = r => { const l = []; for (const c of chunks.values()) for (const b of c.buildings) if (b.alive && flat(b, D.at) < r) l.push([c, b]); return l }
const down = (c, b, from, all) => { D.fell += b.ny === 1; killBlock(all || b.ny === 1 ? { c, b, n: 0 } : { c, b, n: Array.from({ length: b.nx * b.nz }, (_, i) => i).filter(i => random() < .6 && !c.edit?.blocks.has(b.base + i)) }, ghostFall, all, from) }

export function strike(f, kind = ['quake', 'stone', 'wave'][floor(random() * 3)]) {
  const at = towns(f.pos, kind === 'wave') ?? (kind === 'wave' ? towns(f.pos) : null); if (!at) return false; if (kind === 'wave' && at.dx === undefined) kind = random() < .5 ? 'quake' : 'stone'
  clearDisaster(); Object.assign(D, { kind, at, t: 0, fell: 0, most: 0 }); sfx.alarm()
  if (kind === 'quake') say(`EARTHQUAKE AT ${at.name}`)
  else if (kind === 'stone') { const s = random() * 6.3; stone.p.set(at.x + sin(s) * 3400, 3300, at.z + cos(s) * 3400); stone.v.set(at.x, ground(at.x, at.z), at.z).sub(stone.p).multiplyScalar(1 / 17); stone.hp = stone.full; foes.push(stone); rock.visible = true; say(`METEOR OVER ${at.name}`) }
  else { D.s = -1500; say(`TSUNAMI AT ${at.name}`) }
  return true
}
export function clearDisaster() { D.kind = ''; D.call = 0; sea.visible = rock.visible = false; const i = foes.indexOf(stone); if (i >= 0) foes.splice(i, 1) }

let next = 0
function quake(dt, f) {
  const { at } = D, k = min(1, D.t / 2) * min(1, (QUAKE - D.t) / 3), d = flat(f.pos, at), low = max(0, 1 - (f.pos.y - surface(f.pos.x, f.pos.z, f.pos.y)) / 500)
  if ((next -= dt) > 0) return; next = .22; const near = max(0, 1 - d / 2200); if (near) jolt(k * near * (.12 + .5 * low)); if (floor(D.t / .22) % 5 === 0) { sfx.quake(a.set(at.x, 0, at.z), .7 * k + .2); if (near * low > .3) buzz(60, k) }
  const l = houses(520), [c, b] = l[floor(random() * l.length)] ?? []; for (let i = 0; i < 4; i++) { const x = at.x + R(420), z = at.z + R(420); puff(x, ground(x, z) + 2, z, 9, 3, 0xc4aa80, 7) }
  D.most = max(D.most, l.length); if (b && l.length > D.most * .4 && random() < .45 * k) down(c, b, { x: b.x + R(60), y: b.y, z: b.z + R(60) })
  if (c?.trees.length && random() < .6) fellTree({ c, i: floor(random() * c.trees.length) }, R(1), R(1))
  if (D.t > QUAKE) over()
}

// The stone: black crust with fire in the cracks, and it is heard before it lands
const stone = { p: V(), v: V(), hp: 0, full: 90, size: 2.6, foe: true, boss: true, name: 'METEOR', side: 1, z: 1, ground: false, o: { quaternion: new THREE.Quaternion() } }
const rock = (() => { const g = new THREE.IcosahedronGeometry(17, 1), p = g.attributes.position, c = []; for (let i = 0; i < p.count; i++) { const n = 1 + .22 * sin(p.getX(i) * .9 + p.getY(i) * .5) * cos(p.getZ(i) * .7); p.setXYZ(i, p.getX(i) * n, p.getY(i) * n, p.getZ(i) * n); c.push(...[[.12, .08, .1], [.2, .12, .13], [.95, .42, .12]][floor(i / 3) % 7 ? floor(i / 3) % 2 : 2]) } g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); const o = new THREE.Mesh(g, paint); o.visible = false; scene.add(o); return o })()
function fallen(dt, f, alive) {
  const s = stone; s.p.addScaledVector(s.v, dt); rock.position.copy(s.p); rock.rotation.x += dt; rock.rotation.y += dt * .7; const y = ground(s.p.x, s.p.z)
  for (let i = 0; i < 2; i++) fire(s.p.x + R(9) - s.v.x * dt * i, s.p.y + R(9), s.p.z + R(9) - s.v.z * dt * i, 17, 26, .9); puff(s.p.x - s.v.x * .06, s.p.y - s.v.y * .06, s.p.z - s.v.z * .06, 17, 9, 0x5a5070, 4); spark(s.p.x, s.p.y, s.p.z, R(60) - s.v.x * .2, R(60), R(60) - s.v.z * .2, { size: 2, life: 1.2, color: 0xf0a050, g: 9 })
  if (floor(D.t * 2) !== floor((D.t - dt) * 2)) sfx.quake(s.p, .8)
  const i = foes.indexOf(s), gone = () => { if (i >= 0) foes.splice(foes.indexOf(s), 1); rock.visible = false }
  if (s.hp <= 0) { gone(); bang(s.p.clone(), 90, false); for (let n = 0; n < 5; n++) bits.push({ p: s.p.clone(), v: s.v.clone().multiplyScalar(.5).add(a.set(R(110), 20 + random() * 60, R(110))) }); say('YOU BROKE IT'); sfx.fanfare(); D.saved = true; return finish() }
  if (alive && !f.landed && s.p.distanceTo(f.pos) < 24) hurt(90, f, s.p)
  if (s.p.y < y + 8) { gone(); const was = houses(420).length; explode(s.p.clone().setY(y), 118, true, true); for (let n = 0; n < 6; n++) bits.push({ p: s.p.clone().setY(y + 20), v: V(R(70), 60 + random() * 40, R(70)) }); jolt(max(.2, 1.6 - flat(f.pos, s.p) / 1500)); sfx.thunder(s.p); D.fell = was - houses(420).length; over() }
}
let bits = [] // what flies off it: each starts a fire of its own
function scraps(dt) { for (const b of bits) { b.v.y -= 38 * dt; b.p.addScaledVector(b.v, dt); fire(b.p.x, b.p.y, b.p.z, 3, 7, .8); if (b.p.y < surface(b.p.x, b.p.z, b.p.y)) { b.out = true; explode(b.p.clone(), 12, true, true) } } bits = bits.filter(b => !b.out) }

// The wave: a wall of water that stands on the ground it runs over, and gets smaller the higher that is
const ACROSS = 44, LINE = [[-190, 0, 0], [-110, .35, 0], [-48, .8, 1], [-12, 1, 3], [4, .93, 3], [12, .55, 2], [22, .12, 1], [30, 0, 2]], DYE = [[.16, .36, .46], [.2, .46, .54], [.31, .6, .65], [.93, .96, .95]], ROW = LINE.length
const sea = (() => {
  const g = new THREE.BufferGeometry(), n = (ACROSS + 1) * ROW, c = [], idx = []; for (let i = 0; i <= ACROSS; i++) for (const [, , k] of LINE) c.push(...DYE[k].map(v => v * (i % 2 ? 1 : .95)))
  for (let i = 0; i < ACROSS; i++) for (let k = 0; k < ROW - 1; k++) { const p = i * ROW + k; idx.push(p, p + 1, p + ROW, p + 1, p + ROW + 1, p + ROW) }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3).fill(0).map((_, i) => i % 3 === 1 ? 1 : 0), 3)); g.setIndex(idx)
  const o = new THREE.Mesh(g, paint.clone()); o.material.side = THREE.DoubleSide; o.frustumCulled = false; o.visible = false; scene.add(o); return o
})()
const crest = s => TALL * min(1, (s + 1500) / 500) * (s > 60 ? max(0, 1 - (s - 60) / 330) : 1) // how high the water stands, s along its way: 0 is the middle of town
function wave(dt, f, alive) {
  const { at } = D, was = D.s; D.s += FAST * dt; const { s } = D, top = crest(s), P = sea.geometry.attributes.position, sx = -at.dz, sz = at.dx; sea.visible = true; let roar = 0
  for (let i = 0; i <= ACROSS; i++) {
    const u = (i / ACROSS - .5) * 2, bow = -90 * u * u, edge = min(1, (1 - Math.abs(u)) * 4), x0 = at.x + sx * u * WIDE + at.dx * (s + bow), z0 = at.z + sz * u * WIDE + at.dz * (s + bow), wob = 1 + .06 * sin(i * 1.7 + D.t * 3), low = max(0, height(x0, z0)), h = max(0, top * edge * wob - low * .75)
    LINE.forEach(([d, k], n) => { const x = x0 + at.dx * d, z = z0 + at.dz * d; P.setXYZ(i * ROW + n, x, (h ? max(0, height(x, z)) : -3) + h * k + (h ? .5 : 0), z) }); roar += h
    if (h > 4 && random() < .25) puff(x0 + at.dx * 8 + R(10), low + h, z0 + at.dz * 8 + R(10), 6, 2, 0xf3f8f8, 9)
    if (alive && !f.landed && h > 3 && hypot(f.pos.x - x0, f.pos.z - z0) < 22 && f.pos.y < low + h) { hurt(60 * dt, f, a.set(x0, low, z0)); f.vel.y += 40 * dt; jolt(.3) }
  }
  P.needsUpdate = true; if (floor(D.t * 1.2) !== floor((D.t - dt) * 1.2) && roar) sfx.quake(a.set(at.x + at.dx * s, 10, at.z + at.dz * s), min(1, roar / 900)); if (roar && flat(f.pos, at) < 1500) jolt(.05)
  const along = o => (o.x - at.x) * at.dx + (o.z - at.z) * at.dz, aside = o => Math.abs((o.x - at.x) * sx + (o.z - at.z) * sz)
  for (const c of chunks.values()) if (hypot((c.cx + .5) * SIZE - at.x - at.dx * s, (c.cz + .5) * SIZE - at.z - at.dz * s) < WIDE + SIZE) {
    for (const b of c.buildings) { if (!b.alive) continue; const l = along(b); if (l > was + 6 && l <= s + 6 && aside(b) < WIDE * .9 && top - max(0, b.y) * .75 > 9) { down(c, b, { x: b.x - at.dx * 40, y: b.y, z: b.z - at.dz * 40 }, b.ny === 1); for (let n = 0; n < 5; n++) puff(b.x + 7 + R(8), b.y + BH, b.z + 7 + R(8), 7, 2, 0xf3f8f8, 14) } }
    c.trees.forEach((t, i) => { const l = along(t); if (l > was + 6 && l <= s + 6 && aside(t) < WIDE * .9 && top - max(0, t.y) * .75 > 5) fellTree({ c, i }, at.dx, at.dz) })
  }
  if (s > 390) { sea.visible = false; over() }
}
function over() { D.call = 7; D.over = D.kind; finish() }
function finish() { D.kind = ''; D.wait = 480 + random() * 420 }

export function stepDisaster(dt, f, alive, on) { // on: they are by themselves in free flight and nothing else is going on
  if (bits.length) scraps(dt)
  if (D.kind) { if (!on && f.pos.y > HIGH) return clearDisaster(); D.t += dt; if (D.kind === 'quake') quake(dt, f); else if (D.kind === 'stone') fallen(dt, f, alive); else wave(dt, f, alive); return }
  if (D.call > 0 && on && !quest.stage && (D.call -= dt) <= 0) { // somebody rings
    const { at } = D; D.call = 0; if (D.fell < 2 || flat(f.pos, at) > 4500) return
    if (f.spec.heli) { ruins.place = { ...at, wet: D.over === 'wave' }; offer(f, 'ruins') } else if (!f.tank) { const from = route(at, random(), random())?.town; if (from) offer(f, 'parcel', { town: from, to: at, call: `${at.name}'S BEEN FLATTENED. THEY NEED TENTS. HOOK THE BALLOON AND DROP IT OVER THERE, WOULD YOU?` }) }
    return
  }
  if (on && alive && tempo.free && !quest.stage && f.pos.y < 2500 && (D.wait -= dt) <= 0 && !strike(f)) D.wait = 30
}
