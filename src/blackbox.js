// Black box: the last 30 seconds of a flight are always kept as numbers, 15 times a second, and flown again in the real world with a camera that goes anywhere.
// A recording holds everything it needs, the damage in the towns included, so it can be put in the album and watched another day.
import { Vector3, Quaternion, MathUtils } from 'three'
import { camera, clock, skyTime } from './render.js'
import { surface, journal, replayEdit, packWorld, swapWorld, updateWorld, turnSeason } from './world.js'
import { season } from './season.js'
import { life } from './life.js'
import { craft, TINT } from './foes.js'
import { wing } from './wing.js'
import { jetModel, paint, TIPS } from './jet.js'
import { tankModel, TANKS } from './armor.js'
import { JETS, burn } from './flight.js'
import { chopperModel } from './chopper.js'
import { pilotModel, down, parachute } from './eject.js'
import { mend, wreckage, clearPieces } from './wear.js'
import { flying, hooks, bang, showShot, showWear, dust, puff, trail, ghostFall, stepFx, clearAir, holdFire, wearing, player, loaded, sel, AMMO } from './fx.js'
import * as sfx from './audio.js'

const KEEP = 30, EVERY = 4, N = 32, M = 9, NEAR = 2700, { clamp, lerp } = MathUtils
export const tape = { on: false, playing: false, u: 0, from: 0, to: 0, yaw: 0, pitch: 0, dist: 60 }

// Recording. cast: everyone who has been in it, how to build and paint them. One row of N numbers for each of them in every frame, and M for each missile
let frames = [], booms = [], deaths = [], cast = [], tick = 0
const known = new Map(), row = [], air = []
export function clearTape() { frames = []; booms = []; deaths = []; cast = []; known.clear(); journal.length = 0 }
const boomed = hooks.boom; hooks.boom = (p, r, damage) => { boomed?.(p, r, damage); booms.push({ u: skyTime.value, p: p.clone(), r, damage }) }
{ const set = life.dead.set; life.dead.set = function (k, until) { if (!tape.on) deaths.push({ u: skyTime.value, k, until }); return set.call(this, k, until) } }
function who(id, make, coat, plain) { const k = `${id}|${make}|${coat?.name}|${plain}`; let i = known.get(k); if (i === undefined) { known.set(k, i = cast.length); cast.push({ make, coat: coat && { name: coat.name, c: coat.c, kind: coat.kind }, plain, own: id === 'me' || id === 'pilot' }) } return i }
const NONE = { pitch: 0, roll: 0, yaw: 0 }
// state: 1 flying or driving, 2 on its way down, 3 a pilot under a parachute
const put = (i, state, o, v, m, firing, hull, side, g = NONE, input = NONE, rack = 0, tip = 0) => row.push(i, state, ...o.position, ...o.quaternion, v.x, v.y, v.z, ...m, +firing, hull, side, burn(g) ?? .6, g.gear ?? 0, g.barrel > 0 ? g.barrelDir : input.roll, input.pitch, input.yaw, g.left ?? 0, g.right ?? 0, g.wings ?? g.fan ?? 0, g.g ?? 1, g.aoa ?? 0, rack, tip, o.scale.x)
export function recordTape(now, f, ride, model, coat, input, alive, firing, friends) {
  if (tick++ % EVERY) return
  row.length = air.length = 0
  if (alive || down.jet) put(who('me', [f.tank ? 'tank' : 'jet', f.tank ? ride - 2 : ride, 'mine'], coat, 0xffffff), down.jet ? 2 : 1, model.o, down.jet && down.out !== null ? { x: 0, y: -40, z: 0 } : f.vel, f.mount.q, alive && firing, player.hp / 100, player.side, f, input, loaded.reduce((n, on, i) => n + (on && 1 << i), 0), AMMO[sel].tip ?? 0)
  if (down.on && down.out !== null) put(who('pilot', ['pilot', 0]), 3, parachute(), f.vel, f.q, false, 1, 1)
  for (const e of craft()) put(who(e.slot, e.make, e.coat, e.ground ? TINT[1] : TINT[0]), e.hp > 0 ? 1 : 2, e.o, e.v, e.ground ? e.t.mount.q : e.o.quaternion, e.burst > 0, Math.max(0, e.hp / e.full), e.side ?? 1, e.t?.left !== undefined ? e.t : { throttle: .6 })
  for (const m of wing.men) if (m.state) put(who('w' + m.i, m.make, m.coat, 0xffffff), m.state === 'down' ? 2 : 1, m.o, m.v, m.q, m.burst > 0, Math.max(0, m.hp / 120), m.side, m)
  for (const g of friends) { const p = g.owner; if (g.down === 3) { if (p.pilot) put(who('p' + p.id, ['pilot', 0]), 3, p.pilot.o, p.v, g.q, false, 1, 1) } else if (p.make) put(who('f' + p.id, p.make, p.coat, p.plain), g.down ? 2 : 1, p.rides[p.ride].o, p.v, g.mount.q, p.firing, p.hull, p.side, g, p.input) }
  flying.forEach((e, i) => { if (e.o.visible) air.push(i * 10 + Math.max(0, TIPS.indexOf(e.o.material)), ...e.o.position, ...e.o.quaternion, e.o.scale.x) })
  frames.push({ u: skyTime.value, now, t: clock.t, at: f.pos.toArray(), row: Float32Array.from(row), air: Float32Array.from(air) })
  const old = skyTime.value - KEEP; let n = 0; while (frames[n].u < old) n++; if (n) frames.splice(0, n)
  for (const list of [booms, deaths, journal]) { n = 0; while (n < list.length && list[n].u < old) n++; if (n) list.splice(0, n) }
}
export function snapshot(name) { // all of it as plain data, or null when there is hardly anything
  if (frames.length < 30) return null
  const path = frames.filter((_, i) => i % 15 === 0).map(k => k.at), near = (x, z) => path.some(p => Math.hypot(p[0] - x, p[2] - z) < NEAR), u = frames[0].u, plain = v => v && { x: v.x, y: v.y, z: v.z }, world = packWorld(near), here = new Set(world.map(w => w[0]))
  return { name, when: Date.now(), frames: frames.slice(), cast: cast.slice(), trail: { name: wearing.trail.name, c: wearing.trail.c, fire: wearing.trail.fire }, season: season.now, world,
    booms: booms.map(b => ({ ...b, p: plain(b.p) })), dead: [...life.dead].filter(([k]) => !deaths.some(d => d.k === k)), deaths: deaths.slice(), edits: journal.filter(e => e.u > u && here.has(e.c)).map(e => ({ ...e, sway: plain(e.sway), from: plain(e.from) })) }
}

// Saved flights: too big for the small store the other settings live in
const LIMIT = 12
const store = (mode, act) => new Promise((done, fail) => {
  const r = indexedDB.open('pixel-jet', 1); r.onupgradeneeded = () => r.result.createObjectStore('flights', { keyPath: 'id', autoIncrement: true }); r.onerror = () => fail(r.error)
  r.onsuccess = () => { const db = r.result, t = db.transaction('flights', mode), q = act(t.objectStore('flights')); t.oncomplete = () => { db.close(); done(q.result) }; t.onerror = t.onabort = () => { db.close(); fail(t.error) } }
})
export const flights = () => store('readonly', s => s.getAll()), dropFlight = id => store('readwrite', s => s.delete(id))
export async function saveFlight(rec) { // returns what to tell the player
  try { if (await store('readonly', s => s.count()) >= LIMIT) return `The album holds ${LIMIT} flights. Delete one first.`; rec.id = await store('readwrite', s => s.add(rec)); return 'Saved in the album' } catch { return 'This browser would not keep it' }
}

// Playing
let rec = null, back = null, actors = [], at = 0, done = 0, boom = 0
const spare = new Map(), A = new Vector3(), B = new Vector3(), v = new Vector3(), q = new Quaternion(), eye = new Vector3(), low = new Vector3(), was = { p: '', drawn: 0 }
tape.eye = eye
function actor({ make, coat, plain, own }) { // models are kept for the next time
  const k = make.join(), m = spare.get(k)?.pop() ?? { k, model: make[0] === 'pilot' ? pilotModel() : make[0] === 'bird' ? chopperModel() : make[0] === 'tank' ? tankModel(make[1]) : jetModel(make[1], !make[2]) }
  if (coat && make[0] !== 'bird') paint(m.model, coat, plain)
  const jet = make[0] === 'jet', spec = jet ? JETS[make[1]] : make[0] === 'tank' ? TANKS[make[1]] : {}
  return Object.assign(m, { own, kind: make[0], heat: 0, shown: false, f: { pos: new Vector3(), q: new Quaternion(), vel: new Vector3(), mount: { pos: new Vector3(), q: new Quaternion() }, spec, tank: make[0] === 'tank', barrel: 0, cut: 0, slew: 0 }, input: { pitch: 0, roll: 0, yaw: 0 }, wear: {}, rack: [] })
}
const N4 = (r, i, o) => o.set(r[i], r[i + 1], r[i + 2], r[i + 3]), N3 = (r, i, o) => o.set(r[i], r[i + 1], r[i + 2])
const rowOf = (k, who) => { for (let i = 0; i < k.row.length; i += N) if (k.row[i] === who) return i; return -1 }

// hidden: everything of the real game that must not be in the picture. living: moves the rest of the world to a time (main.js). over: called at the end
export function openTape(recording, hidden, living, over) {
  rec = recording; const held = holdFire(), seen = hidden.filter(o => o.visible), world = swapWorld(rec.world), dead = [...life.dead], time = skyTime.value, day = clock.t, year = season.now
  for (const o of seen) o.visible = false
  actors = rec.cast.map(actor); done = rec.edits.length; turnSeason(2 + rec.season); wearing.trail = rec.trail
  Object.assign(tape, { on: true, playing: true, from: rec.frames[0].u, to: rec.frames.at(-1).u, living, pitch: -.28, dist: 60 }); const r = rec.frames[0].row; q.set(0, 0, 0, 1); if (r.length) N4(r, 5, q); v.set(0, 0, -1).applyQuaternion(q); tape.yaw = Math.atan2(-v.x, -v.z)
  back = () => {
    world(); clearPieces(); held(); for (const o of seen) o.visible = true
    for (const a of actors) { a.model.o.visible = false; if (!spare.has(a.k)) spare.set(a.k, []); spare.get(a.k).push(a) } actors = []
    life.dead.clear(); for (const [k, t] of dead) life.dead.set(k, t); skyTime.value = time; clock.t = day; turnSeason(2 + year); over()
  }
  eye.fromArray(rec.frames[0].at); updateWorld(eye, 0, 999); seekTape(tape.from); document.body.classList.add('tape'); bar()
}
export function closeTape() { if (!tape.on) return; const f = back; back = null; f(); tape.on = false; rec = null; document.body.classList.remove('tape') }

export function seekTape(u) {
  tape.u = clamp(u, tape.from, tape.to); clearAir(); clearPieces()
  while (done && rec.edits[done - 1].u > tape.u) replayEdit(rec.edits[--done], false)
  while (done < rec.edits.length && rec.edits[done].u <= tape.u) replayEdit(rec.edits[done++], true)
  boom = rec.booms.findIndex(b => b.u > tape.u); if (boom < 0) boom = rec.booms.length
  life.dead.clear(); for (const [k, t] of rec.dead) life.dead.set(k, t); for (const d of rec.deaths) if (d.u <= tape.u) life.dead.set(d.k, d.until)
  for (const a of actors) { mend(a.model); a.shown = false; a.heat = 0 }
  at = 0; stage(0); bar()
}
// Puts everyone where they were at tape.u. dt: how far that is from the last time, 0 after a jump
function stage(dt) {
  const F = rec.frames; while (at < F.length - 2 && F[at + 1].u <= tape.u) at++
  const k = F[at], n = F[at + 1], gap = n.u - k.u, w = clamp((tape.u - k.u) / gap, 0, 1); skyTime.value = tape.u - dt; let focus = false
  const now = lerp(k.now, n.now, w); clock.t = lerp(k.t, n.t < k.t ? k.t : n.t, w)
  for (const [i, a] of actors.entries()) {
    const j = rowOf(k, i), m = a.model; if (j < 0) { if (a.shown && a.state === 2 && dt && a.kind !== 'pilot') wreckage(m, a.f.vel); m.o.visible = a.shown = false; continue }
    const r = k.row, z = rowOf(n, i), s = n.row, g = a.f; a.state = r[j + 1]; N3(r, j + 2, A); N3(r, j + 9, g.vel); N4(r, j + 5, g.q); N4(r, j + 12, g.mount.q); g.pos.copy(A)
    if (z >= 0 && N3(s, z + 2, B).distanceTo(A) < 30 + g.vel.length() * gap * 3) { // a smooth curve through both places with the speeds it had there
      const w2 = w * w, w3 = w2 * w, h = 3 * w2 - 2 * w3; g.pos.multiplyScalar(1 - h).addScaledVector(B, h).addScaledVector(g.vel, (w3 - 2 * w2 + w) * gap).addScaledVector(N3(s, z + 9, v), (w3 - w2) * gap)
      g.vel.lerp(v, w); g.q.slerp(N4(s, z + 5, q), w); g.mount.q.slerp(N4(s, z + 12, q), w)
    }
    const old = z < 0 ? j : z, to = z < 0 ? r : s; g.speed = g.v = g.vel.length(); g.throttle = lerp(r[j + 19], to[old + 19], w); g.gear = lerp(r[j + 20], to[old + 20], w); a.input.roll = r[j + 21]; a.input.pitch = r[j + 22]; a.input.yaw = r[j + 23]; g.left = lerp(r[j + 24], to[old + 24], w); g.right = lerp(r[j + 25], to[old + 25], w)
    g.fan = r[j + 26]; g.g = r[j + 27]; g.aoa = r[j + 28]; a.wear.side = r[j + 18]; for (let b = 0; b < 6; b++) a.rack[b] = !!(r[j + 29] >> b & 1)
    if (g.tank) g.mount.pos.set(0, g.spec.high, 0).applyQuaternion(g.q).add(g.pos); else g.mount.pos.copy(g.pos)
    const life = r[j + 17]; m.o.visible = a.shown = true
    if (a.kind === 'pilot') { m.pose(A.copy(g.pos).setY(g.pos.y - 2.4), g.vel, tape.u, dt || 1); if (a.own) { eye.copy(g.pos); focus = true } continue }
    if (m.pose) m.pose(g, a.input, a.rack, tape.u, r[j + 30] % 10, 0); else { m.o.position.copy(g.pos); m.o.quaternion.copy(g.q); m.spin(tape.u * 23) }
    m.o.scale.setScalar(r[j + 31]); if (a.own) { tape.f = g; if (!focus) { eye.copy(g.pos); focus = true } }
    if (!dt) continue
    if (a.kind !== 'bird') showWear(m, a.wear, life, g.vel); if (a.state === 2) trail(g.pos, true); if (g.tank && g.speed > 2) dust(g, rec.trail)
    if (r[j + 16]) for (a.heat += dt; a.heat > 0; a.heat -= g.tank ? .075 : a.own ? g.spec.gatling ? 1 / 30 : .05 : .1) showShot(g.mount, g.vel, a.own, g.spec.gatling); else a.heat = 0
  }
  if (!focus) eye.fromArray(k.at)
  for (const e of flying) e.o.visible = false // only borrowed: holdFire keeps the real ones
  for (let i = 0; i < k.air.length; i += M) {
    const slot = k.air[i], e = flying[slot / 10 | 0]; let j = -1; for (let x = 0; x < n.air.length; x += M) if (n.air[x] === slot) j = x
    A.copy(e.o.position); e.o.visible = true; e.o.material = TIPS[slot % 10]; N3(k.air, i + 1, e.o.position); N4(k.air, i + 4, e.o.quaternion); e.o.scale.setScalar(k.air[i + 8]); if (j >= 0 && N3(n.air, j + 1, B).distanceTo(e.o.position) < 90) e.o.position.lerp(B, w)
    if (dt) for (const s of A.distanceTo(e.o.position) < 25 ? [0, .5] : [0]) { B.copy(e.o.position).lerp(A, s); puff(B.x, B.y, B.z, 2.2, 1.5, 0xfffaf5, 0) }
  }
  tape.living(now, dt, eye, tape.f ?? actors[0].f)
}
export function stepTape(dt) {
  if (!tape.playing) return updateWorld(eye, 0)
  const to = tape.u + dt; if (to >= tape.to) { tape.playing = false; return bar() }
  tape.u = to; stage(dt)
  for (; done < rec.edits.length && rec.edits[done].u <= to; done++) replayEdit(rec.edits[done], true, ghostFall)
  for (; boom < rec.booms.length && rec.booms[boom].u <= to; boom++) { const b = rec.booms[boom]; bang(v.copy(b.p).clone(), b.r, b.damage) }
  for (const d of rec.deaths) if (d.u <= to && d.u > to - dt) life.dead.set(d.k, d.until)
  const f = tape.f ?? actors[0].f; stepFx(dt, f, actors.some(a => a.own && a.shown && a.kind === 'jet' && a.state === 1), false, camera.position); sfx.update(f, camera, true, false, clock.storm); if ((tick++ & 7) === 0) bar()
}
export const turnTape = (dx, dy) => { tape.yaw -= dx * .006; tape.pitch = clamp(tape.pitch - dy * .005, -1.5, .6) }, zoomTape = n => { tape.dist = clamp(tape.dist * (1 + n * .9), 12, 700) }
export function placeTape() { // round whoever was flown, never under the ground
  v.set(0, 0, tape.dist).applyEuler(camera.rotation.set(tape.pitch, tape.yaw, 0, 'YXZ')); camera.position.copy(eye).add(v); low.copy(camera.position); camera.position.y = Math.max(low.y, surface(low.x, low.z, low.y) + 2)
  camera.up.set(0, 1, 0); camera.lookAt(eye); camera.clearViewOffset(); camera.fov = innerWidth < innerHeight ? 70 : 50; camera.updateProjectionMatrix(); camera.updateMatrixWorld()
}
// A picture is only drawn when there is something new in it
export function stale(ms) { const p = [tape.yaw, tape.pitch, tape.dist, tape.u].join(); if (!tape.playing && p === was.p && ms - was.drawn < 250) return false; was.p = p; was.drawn = ms; return true }

const $ = id => document.getElementById(id), slider = $('x-time')
export function bar() { slider.value = (tape.u - tape.from) / (tape.to - tape.from) * 1000; const s = Math.max(0, tape.u - tape.from); slider.ariaValueText = `${s.toFixed(0)} seconds`; const text = tape.playing ? 'Pause' : 'Play'; if ($('x-play').textContent !== text) $('x-play').textContent = text }
export function playTape() { if (!tape.playing && tape.u > tape.to - .1) seekTape(tape.from); tape.playing = !tape.playing; if (!tape.playing) sfx.pause(); else sfx.resume(); bar() }
slider.oninput = () => { tape.playing = false; seekTape(tape.from + slider.value / 1000 * (tape.to - tape.from)) }
$('x-play').onclick = playTape
