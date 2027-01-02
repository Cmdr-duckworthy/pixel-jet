// The helicopter's winch, and the calls that need it: people on the roof of a burning tower, on the houses of a flooded town, or in the sea next to a sinking boat.
// The hook swings on its cable. Whoever it comes close to walks over and holds on, is pulled up, and the hook goes down again for the next. Landing next to them works as well.
// The jobs have the shape quests.js wants, see missions.js. main.js calls stepWinch() once per step.
import * as THREE from 'three'
import { scene } from './render.js'
import { Build } from './jet.js'
import { box, many, put, paint } from './life.js'
import { SIZE, BH, chunks, edits, blockAt, surface, ground } from './world.js'
import { hamlet } from './roads.js'
import { height, strip, deck } from './height.js'
import { puff, fire, buzz, hooks } from './fx.js'
import * as sfx from './audio.js'

const V = (x, y, z) => new THREE.Vector3(x, y, z), R = n => (Math.random() - .5) * n, flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), LONG = 45
// The highest thing to stand on where someone's feet are: a roof, the ground or the sea
export function topOf(x, z, foot) {
  const y = surface(x, z, foot + 2)
  for (let d = -.5; d < 3; d += .5) { const h = blockAt(x, foot - d, z); if (h) return Math.max(y, h.b.y + (Math.floor((foot - d - h.b.y) / BH) + 1) * BH) }
  return y
}
const below = (x, z, y) => { const low = surface(x, z, y); for (let h = y - 3; h > low && h > y - LONG; h -= 4) if (blockAt(x, h, z)) return topOf(x, z, h); return low } // the winch lets out no more than it needs

export const crew = () => who
export const winch = { on: false, len: 0, hook: V(), load: null } // load: who is holding on
export function toggleWinch(f) { winch.on = !winch.on; sfx.clunk(); buzz(20); if (winch.on && winch.len < 1) { from(f, winch.hook); was.copy(winch.hook) } }
const was = V(), top = V(), step = V(), UP = V(0, 1, 0), lines = new Map()
const from = (f, out) => out.set(1.05, .6, -.8).applyQuaternion(f.q).add(f.pos)
function line(k) {
  let l = lines.get(k); if (l) return l
  const rope = box(new Build(), 0, -1, 0, .16, 1, .16, 0x303048).mesh(paint), hook = new Build(); box(hook, 0, 0, 0, .9, .5, .9, 0xe8803c); box(hook, 0, -1.1, 0, .25, 1.1, .25, 0x303048); box(hook, .3, -1.3, 0, .8, .25, .25, 0x303048)
  l = { rope, hook: hook.mesh(paint) }; for (const o of [l.rope, l.hook]) { o.visible = false; o.frustumCulled = false; scene.add(o) } lines.set(k, l); return l
}
function show(k, a, b, on) { const l = line(k); l.rope.visible = l.hook.visible = on; if (!on) return; l.rope.position.copy(a); l.rope.quaternion.setFromUnitVectors(UP, step.subVectors(a, b).normalize()); l.rope.scale.y = a.distanceTo(b); l.hook.position.copy(b) }
export function stepWinch(dt, t, f, alive, friends) {
  const w = winch, own = f.spec.heli && alive; if (!own) { w.on = false; w.len = 0; w.load = null }
  const goal = w.on && !f.landed ? Math.min(LONG, Math.max(4, f.pos.y - below(f.pos.x, f.pos.z, f.pos.y) - 1)) : 0, reel = w.len; w.len += Math.max(-24 * dt, Math.min(30 * dt, goal - w.len)); if (own) f.right = w.len / LONG
  if (reel !== w.len && Math.floor(reel / 5) !== Math.floor(w.len / 5)) sfx.notch()
  if (w.len > 0) { // a weight on a string: keeps going where it was going, but never further than the cable
    from(f, top); step.subVectors(w.hook, was).multiplyScalar(1 - 1.8 * dt); was.copy(w.hook); w.hook.add(step); w.hook.y -= 32 * dt * dt
    step.subVectors(w.hook, top); const l = step.length(); if (l > w.len) w.hook.copy(top).addScaledVector(step, w.len / l)
    const y = topOf(w.hook.x, w.hook.z, w.hook.y) + (w.load ? 3.2 : 1.2); if (w.hook.y < y) { w.hook.y = was.y = y; was.lerp(w.hook, .2) } // drags along the ground
  }
  show('me', top, w.hook, w.len > .5)
  for (const o of friends) { const on = !!o.spec?.heli && !o.down && o.right > .01; if (on || lines.has(o)) { if (on) { from(o, top); step.copy(top).addScaledVector(o.vel, -.12); step.y -= o.right * LONG; o.hook = (o.hook ?? V()).copy(step) } show(o, top, o.hook, on) } }
  for (const o of lines.keys()) if (o !== 'me' && !friends.includes(o)) { show(o, top, top, false); lines.delete(o) }
}

// People. state: 'wait', 'hook' on their way up, 'in' the cabin, 'out' and walking away
const body = new Build(); for (const s of [-1, 1]) { box(body, s * .27, 0, 0, .44, 1.1, .5, 0x4a4a68); box(body, s * .72, 1.7, 0, .3, 1.25, .35, 0xe8803c) } // arms up
box(body, 0, 1.1, 0, 1.15, 1.1, .7, 0xe8803c); box(body, 0, 2.25, 0, .7, .7, .7, 0xf3e4cf)
const crowd = many(body, 6), site = V(), mark = V(); crowd.visible = false; crowd.count = 0
let who = [], kind = '', wait = 0, tick = 0, water = null, boat = null, tower = null, told = false
const need = () => who.filter(p => p.state !== 'out').length, aboard = () => who.filter(p => p.state === 'in').length
const board = p => { p.state = 'in'; sfx.clunk(); buzz(20) }
const people = list => { who = list.map(p => ({ p: p.clone(), at: p, state: 'wait', gone: 0, id: Math.random() * 9 })); wait = 0; told = false }
const danger = f => flat(f.pos, site) < (kind === 'flood' || kind === 'ruins' ? 230 : 160) // too close to set anyone down

function run(dt, t, f, on, alive) {
  tick++; const w = winch, near = flat(f.pos, site) < 900; let say = '', lost = false, n = 0
  if (on && !alive) for (const p of who) if (p.state === 'hook' || p.state === 'in') { p.state = 'wait'; p.p.copy(p.at); say = "WE JUMPED! WE'RE ALRIGHT, WE'RE BACK WHERE WE STARTED" }
  for (const p of who) {
    if (p.state === 'wait') {
      if (near && kind !== 'overboard' && chunks.has(Math.floor(p.p.x / SIZE) + ',' + Math.floor(p.p.z / SIZE))) { // a roof that has not been loaded yet is not gone
        if (!p.set) { p.set = true; const low = surface(p.p.x, p.p.z, 0) + 5; for (const d of [0, 3, 6]) { const y = topOf(p.p.x, p.p.z, p.p.y - d); if (y > low) { p.p.y = y; break } } } // a house on a slope sits lower than its middle does
        const y = topOf(p.p.x, p.p.z, p.p.y); if (y < p.p.y - 4) lost = true; else p.p.y = p.at.y = y }
      if (kind === 'overboard') p.p.y = -1.7 + Math.sin(t * 1.6 + p.id) * .4
      const hook = w.len > 2 && !w.load && flat(w.hook, p.p) < 15 && Math.abs(w.hook.y - 2 - p.p.y) < 8 && w.hook, ride = f.landed && flat(f.pos, p.p) < 30 && Math.abs(f.pos.y - p.p.y) < 7 && f.pos, to = on && alive && (hook || ride)
      if (to) { // over to it, on foot or swimming, but not over the edge
        const d = flat(to, p.p); p.a = Math.atan2(to.x - p.p.x, p.p.z - to.z)
        if (d < (hook ? 2 : 3)) { if (hook) { p.state = 'hook'; w.load = p; w.on = false; sfx.ratchet(); buzz(30) } else board(p) }
        else { const k = Math.min(1, (kind === 'overboard' ? 6 : 9) * dt / d), x = p.p.x + (to.x - p.p.x) * k, z = p.p.z + (to.z - p.p.z) * k; if (kind === 'overboard' || Math.abs(topOf(x, z, p.p.y) - p.p.y) < 1) { p.p.x = x; p.p.z = z } }
      }
    } else if (p.state === 'hook') { p.p.copy(w.hook); p.p.y -= 3; if (w.len < 2) { board(p); w.load = null; w.on = who.some(p => p.state === 'wait') } } // and down again for the next
    else if (p.state === 'out') { p.gone += dt; p.p.x += Math.sin(p.a) * 7 * dt; p.p.z -= Math.cos(p.a) * 7 * dt; p.p.y = topOf(p.p.x, p.p.z, p.p.y) }
    if (p.state !== 'in' && p.gone < 5 && n < 6) put(crowd, n++, p.p.x, p.p.y, p.p.z, (p.a ?? 0) + (p.state === 'wait' ? Math.sin(t * 3 + p.id) * .5 : 0), 1, p.state === 'hook' ? 0 : Math.sin(t * 7 + p.id) * .12)
  }
  crowd.count = n; crowd.visible = n > 0; crowd.instanceMatrix.needsUpdate = true
  if (lost) return { lost: kind === 'flood' || kind === 'ruins' ? 'THE HOUSE CAME DOWN. THEY WERE STILL ON IT' : "THE ROOF'S GONE. THEY COULDN'T GET OFF" }
  if (on && f.landed && alive && aboard() && !danger(f) && (wait -= dt) <= 0) { const p = who.find(p => p.state === 'in'); wait = .6; p.state = 'out'; p.a = (f.heading ?? 0) + Math.PI / 2 + R(1); p.p.copy(f.pos); p.p.x += Math.sin(p.a) * 3; p.p.z -= Math.cos(p.a) * 3; p.p.y -= f.spec.stand; sfx.combo(4 - aboard(), 1); hooks.score?.('DIVE', 800, { name: 'RESCUED' }) }
  if (on && !need() && who[0].gone > .8) return { won: { tower: 'OH, FRESH AIR. THANK YOU. THANK YOU', flood: "I'VE NEVER BEEN SO HAPPY TO SEE DRY GROUND. THANK YOU", overboard: "I'M NEVER GETTING ON A BOAT AGAIN. NEVER", ruins: "WE'RE ALL HERE. WE'RE ALL OKAY. THANK YOU" }[kind] }
  const full = aboard() && !who.some(p => p.state === 'wait' || p.state === 'hook'); if (full) { const s = strip(f.pos.x, f.pos.z); mark.set(s.x, height(s.x, s.z) + 30, s.z); if (!told) { told = true; say = "THAT'S EVERYONE! PUT US DOWN ANYWHERE SAFE" } } else if (!on || !told) mark.copy(site)
  return { count: need(), say, tag: full ? 'AIRSTRIP' : '' }
}
const stop = () => { crowd.visible = false; who = []; winch.load = null; winch.on = false; if (water) water.visible = false; if (boat) boat.visible = false; return [] }
const some = () => 3 + Math.floor(Math.random() * 3)

export const rooftop = {
  limit: 300, call: "THE STAIRS ARE ON FIRE, WE'RE STUCK ON THE ROOF! CAN YOU SEND A HELICOPTER?", late: 'THE FIRE BRIGADE GOT US DOWN. IT WAS REALLY CLOSE',
  find(f) {
    const list = []; for (const c of chunks.values()) for (const b of c.buildings) if (b.ny > 3 && b.alive === b.nx * b.nz * b.ny && b.nx * b.nz > 1) { const d = flat(f.pos, b); if (d > 250 && d < 1900) list.push(b) }
    if (!list.length) return
    const b = tower = list[Math.floor(Math.random() * list.length)], y = b.y + b.ny * BH; kind = 'tower'; site.set((b.x + b.x1) / 2, y, (b.z + b.z1) / 2)
    people(Array.from({ length: some() }, () => V(site.x + R(b.x1 - b.x - 6), y, site.z + R(b.z1 - b.z - 6)))); mark.copy(site); return { name: 'ROOFTOP', p: mark }
  },
  step(dt, t, f, on, left, alive) {
    if (tick % 5 === 0 && flat(f.pos, site) < 2200) { // flames from the windows below, all round
      const b = tower, s = Math.random() < .5, x = s ? b.x + Math.random() * (b.x1 - b.x) : Math.random() < .5 ? b.x - 1 : b.x1 + 1, z = s ? Math.random() < .5 ? b.z - 1 : b.z1 + 1 : b.z + Math.random() * (b.z1 - b.z), y = site.y - BH * (1 + Math.floor(Math.random() * 3)) + 4
      fire(x, y, z, 4, 13, .8); if (tick % 15 === 0) puff(x, y + 8, z, 8, 6, tick % 2 ? 0x5a5070 : 0x3a3042, 15)
    }
    return run(dt, t, f, on, alive)
  }, stop,
}
// The water follows the land, deep in the middle of town and nothing at the edge
function pool() {
  water ??= (() => { const rings = new THREE.RingGeometry(0, 1, 40, 12); rings.rotateX(-Math.PI / 2); rings.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(rings.attributes.position.count * 3), 3)); const o = new THREE.Mesh(rings, paint); o.frustumCulled = false; scene.add(o); return o })()
  const p = water.geometry.attributes.position, c = water.geometry.attributes.color, a = new THREE.Color(0x4f8088), b = new THREE.Color(0x6d9a98)
  water.level = Math.max(...who.map(p => p.at.y)) - 5.5
  for (let i = 0; i < p.count; i++) { const k = Math.floor(i / 41) / 12, r = k * 210, s = i % 41 / 40 * Math.PI * 2, x = Math.cos(s) * r, z = Math.sin(s) * r, y = ground(site.x + x, site.z + z), m = i % 3 ? a : b; p.setXYZ(i, x, Math.min(water.level, y + 7 * Math.min(1, (1 - k) * 3) - .6), z); c.setXYZ(i, m.r, m.g, m.b) }
  p.needsUpdate = c.needsUpdate = true; water.geometry.computeVertexNormals(); water.position.set(site.x, 0, site.z); water.visible = true
}
export const flood = {
  limit: 300, call: "THE RIVER'S COME RIGHT UP! WE'RE ALL ON THE ROOFS, PLEASE HURRY!", late: 'A BOAT GOT TO US FIRST. THANKS FOR COMING OUT THOUGH',
  find(f) {
    const cx = Math.floor(f.pos.x / SIZE), cz = Math.floor(f.pos.z / SIZE), list = []
    for (let i = -5; i <= 5; i++) for (let j = -5; j <= 5; j++) { const h = hamlet(cx + i, cz + j); if (!h || h.houses.length < 5 || edits.get(h.k)?.blocks.size) continue; const d = flat(f.pos, h), y = h.houses.map(b => height(b.x + 7, b.z + 7)); if (d > 500 && d < 2400 && Math.min(...y) > 7 && Math.max(...y) - Math.min(...y) < 9) list.push(h) }
    if (!list.length) return
    const h = list[Math.floor(Math.random() * list.length)]; kind = 'flood'; site.set(h.x + 45, height(h.x + 45, h.z + 45) + 14, h.z + 45)
    people([...h.houses].sort(() => Math.random() - .5).slice(0, some()).map(b => V(b.x + 7 + R(6), height(b.x + 7, b.z + 7) + 12, b.z + 7 + R(6)))); if (water) water.visible = false; mark.copy(site); return { name: 'FLOOD', p: mark }
  },
  step(dt, t, f, on, left, alive) { const r = run(dt, t, f, on, alive); if (!water?.visible && flat(f.pos, site) < 850) pool(); return r }, stop,
}
// After a disaster, see disaster.js: on whatever roofs are left, or between the rubble. place: the town, wet: the sea is still in it
export const ruins = {
  limit: 420, place: null, call: "THERE'S BEEN AN EARTHQUAKE, EVERYTHING'S COME DOWN. SOME OF US ARE STILL STUCK IN HERE", late: 'WE GOT OURSELVES OUT IN THE END. IT TOOK ALL DAY',
  find() {
    const h = ruins.place; if (!h) return; kind = 'ruins'; site.set(h.x, height(h.x, h.z) + 14, h.z)
    people([...h.houses].sort(() => Math.random() - .5).slice(0, some()).map(b => { const x = b.x + 7 + R(4), z = b.z + 7 + R(4); return V(x, topOf(x, z, height(x, z) + 14), z) })); if (water) water.visible = false; mark.copy(site); return { name: h.name, p: mark }
  },
  step(dt, t, f, on, left, alive) {
    const r = run(dt, t, f, on, alive), { wet, x, z } = ruins.place, near = flat(f.pos, site) < 1500; if (wet && !water?.visible && near) pool()
    if (near && tick % 8 === 0) for (const p of who) if (p.state === 'wait' && tick / 8 % who.length === who.indexOf(p)) puff(p.p.x + 2, p.p.y + 3, p.p.z, 4, 4, 0xe8803c, 20) // orange smoke
    if (near && tick % 40 === 0) { const X = x + R(150), Z = z + R(150); puff(X, ground(X, Z) + 4, Z, 9, 7, 0x4a4252, 12) }
    return r
  }, stop,
}
export const overboard = {
  limit: 300, call: "WE'VE HIT A ROCK AND WE'RE SINKING! SEND SOMEONE, PLEASE!", late: "A FISHERMAN'S PICKED US UP. WE'RE FREEZING BUT WE'RE OKAY",
  find(f) {
    for (let i = 0; i < 60; i++) {
      const a = Math.random() * 6.3, d = 600 + Math.random() * 1500, x = f.pos.x + Math.sin(a) * d, z = f.pos.z - Math.cos(a) * d
      if (![[0, 0], [90, 0], [-90, 0], [0, 90], [0, -90]].every(([p, q]) => height(x + p, z + q) < -6 && !deck(x + p, z + q))) continue
      kind = 'overboard'; site.set(x, 12, z); people(Array.from({ length: some() }, (_, i) => V(x + Math.cos(i * 1.7) * (14 + Math.random() * 14), -1.7, z + Math.sin(i * 1.7) * (14 + Math.random() * 14)))); mark.copy(site); return { name: 'SHIPWRECK', p: mark }
    }
  },
  step(dt, t, f, on, left, alive) {
    boat ??= (() => { const b = new Build().loft([[-11, .3, 2.2, 1], [-7, 2.6, 2, -1.6], [5, 3, 1.8, -1.8], [9, 2.6, 2, -1.2]], 0xb98f63, 0xd9482f); box(b, 0, 1.8, 2, 3.6, 3.4, 5, 0xf4f1e4); box(b, 0, 3.2, -.6, 3.2, 1.2, .3, 0x303048); box(b, 0, 1.8, -4, .3, 7, .3, 0x5a3f38); const o = b.mesh(paint); scene.add(o); return o })()
    boat.visible = true; boat.position.set(site.x, -1 + Math.sin(t) * .3, site.z); boat.rotation.set(-.55, 1, .3 + Math.sin(t * .8) * .05)
    if (tick % 9 === 0 && flat(f.pos, site) < 2000) puff(site.x, 6, site.z, 7, 6, 0x4a4252, 18)
    return run(dt, t, f, on, alive)
  }, stop,
}
