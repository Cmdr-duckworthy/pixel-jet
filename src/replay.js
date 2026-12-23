// Kill cam: during an endless run the last few seconds are always kept as positions, not pictures, so the best kill can be flown again in the real world with its own camera.
import { Vector3, Quaternion, MathUtils } from 'three'
import { camera, W, H } from './render.js'
import { solid, surface, updateWorld } from './world.js'
import { blowUp } from './foes.js'
import { mend } from './wear.js'
import { hudParts, px } from './hud.js'
import { shout, money } from './rushhud.js'
import { flying, hooks, bang, showShot, trail, puff, stepFx } from './fx.js'

const N = 10, KEEP = 4.6, BEFORE = 2.5, AFTER = 1.15
export const replay = { on: false, best: null, u: 0 }
let frames = [], booms = [], clock = 0, half = false, saved = null, over = null, gun = 0, cam = null, last = null
export function clearReplay() { stopReplay(true); frames = []; booms = []; clock = 0; replay.best = null }
const heard = hooks.boom // blackbox.js listens too
hooks.boom = (p, r, damage) => { heard?.(p, r, damage); if (!replay.on && booms.push({ t: clock, p: p.clone(), r, damage }) > 40) booms.shift() }

// parts: every object to keep, a vehicle's turret and gun as their own. live: the enemies still flying
export function record(dt, f, firing, parts, live) {
  clock += dt; if (half = !half) return
  const list = parts.filter(o => o.visible), pose = new Float32Array((list.length) * N)
  list.forEach((o, i) => { o.position.toArray(pose, i * N); o.quaternion.toArray(pose, i * N + 3); o.scale.toArray(pose, i * N + 7) })
  frames.push({ t: clock, list, pose, live: new Set(live), p: f.pos.clone(), v: f.vel.clone(), q: f.mount.q.clone(), at: f.mount.pos.clone(), firing, big: f.spec.gatling, tips: flying.filter(m => m.o.visible).map(m => m.o.material) })
  while (frames[0].t < clock - KEEP) frames.shift()
  const b = replay.best; if (b && !b.frames && clock > b.t + AFTER) cut(b)
}
export function mark(b) { if (!replay.best || b.sum > replay.best.sum) replay.best = { ...b, t: clock } } // b: { sum, head, e, p }
const cut = b => { b.frames = frames.filter(k => k.t > b.t - BEFORE); b.booms = booms.filter(k => k.t > b.t - BEFORE && k.t < clock) }

export function startReplay(model, done) { // false: there is nothing to show
  const b = replay.best; if (!b) return false
  if (!b.frames) cut(b); if (b.frames.length < 12) return false
  const all = new Set(b.frames.flatMap(k => k.list)); for (const m of flying) { m.life = 0; m.o.visible = false }
  saved = [...all].map(o => [o, o.position.clone(), o.quaternion.clone(), o.scale.clone()]); over = done; cam = last = null; gun = 0
  Object.assign(replay, { on: true, u: b.frames[0].t, i: 0, boom: 0, age: 0, blown: false, all }); mend(model); if (b.e.jet ?? b.e.m) mend(b.e.jet ?? b.e.m)
  updateWorld(b.p, 0, 999); return true
}
export function stopReplay(quiet) {
  if (!replay.on) return; replay.on = false
  for (const [o, p, q, s] of saved) { o.position.copy(p); o.quaternion.copy(q); o.scale.copy(s) } for (const o of replay.all) o.visible = o.parent?.type !== 'Scene' // turrets stay on their tanks
  const f = over; over = null; if (!quiet) f?.()
}
export const skipReplay = () => { if (replay.age > .8) stopReplay() } // whoever was still firing when it ended does not skip it by accident

const a = new Vector3(), b = new Vector3(), qa = new Quaternion(), P = new Vector3(), V = new Vector3(), look = new Vector3(), way = new Vector3(), still = new Vector3()
export function stepReplay(dt) {
  const B = replay.best, F = B.frames, near = Math.abs(replay.u - B.t - .1) < .45, d = dt * (near ? .3 : 1); replay.u += d; replay.age += dt
  while (replay.i < F.length - 2 && F[replay.i + 1].t <= replay.u) replay.i++
  const k = F[replay.i], n = F[replay.i + 1], u = MathUtils.clamp((replay.u - k.t) / (n.t - k.t), 0, 1)
  for (const o of replay.all) o.visible = false
  k.list.forEach((o, i) => {
    const j = n.list.indexOf(o); o.visible = true; o.position.fromArray(k.pose, i * N); o.quaternion.fromArray(k.pose, i * N + 3); o.scale.fromArray(k.pose, i * N + 7)
    if (j >= 0) { b.fromArray(n.pose, j * N); if (b.distanceTo(o.position) < 60) o.position.lerp(b, u); o.quaternion.slerp(qa.fromArray(n.pose, j * N + 3), u) }
  })
  let m = 0; for (const e of flying) if (e.o.visible) { e.o.material = k.tips[m++] ?? e.o.material; puff(e.o.position.x, e.o.position.y, e.o.position.z, 2.4, 1.6, 0xfffaf5, 0) }
  P.lerpVectors(k.p, n.p, u); const e = B.e, o = e.o
  if (replay.u < B.t && k.list.includes(o)) V.copy(o.position); else if (!last) V.copy(B.p)
  if (!replay.blown && replay.u >= B.t) { replay.blown = true; if (!e.k) { e.v.copy(B.v); blowUp(e) } }
  if (replay.blown && k.list.includes(o) && !e.k) { V.copy(o.position); trail(o.position, true) }
  for (; replay.boom < B.booms.length && B.booms[replay.boom].t <= replay.u; replay.boom++) { const x = B.booms[replay.boom]; bang(x.p.clone(), x.r, x.damage) }
  if (k.firing) for (gun += d; gun > 0; gun -= k.big ? 1 / 30 : .05) showShot({ pos: a.lerpVectors(k.at, n.at, u), q: k.q }, k.v, true, k.big)
  // First over the player's shoulder with both in the picture, then cut to a spot beside the target
  if (replay.u < B.t - .8) {
    way.subVectors(P, V).setY(0).normalize(); a.copy(P).addScaledVector(way, 26).add(b.set(-way.z * 9, 7, way.x * 9)); look.copy(P).lerp(V, .4); cam = null
  } else {
    if (!cam) { way.subVectors(P, B.p).setY(0).normalize(); if (!way.lengthSq()) way.set(0, 0, 1); const s = 90 * (1 + (e.size ?? 1)) / 2; let turn = 1; do { cam = B.p.clone().add(b.set(way.x * Math.cos(turn) - way.z * Math.sin(turn), .3, way.x * Math.sin(turn) + way.z * Math.cos(turn)).multiplyScalar(s)); turn += .8 } while (turn < 6 && solid(cam.x, cam.y - 2, cam.z)); camera.position.copy(cam) }
    a.copy(cam); look.copy(V)
  }
  a.y = Math.max(a.y, surface(a.x, a.z) + 3); if (last) { camera.position.lerp(a, cam ? 1 : .2); last.lerp(look, cam ? .25 : .3) } else { camera.position.copy(a); last = look.clone() }
  camera.clearViewOffset(); camera.fov = W < H ? 58 : cam ? 36 : 44; camera.up.set(0, 1, 0); camera.lookAt(last); camera.updateProjectionMatrix(); camera.updateMatrixWorld()
  stepFx(d, { pos: P, q: k.q, vel: still, g: 1, aoa: 0, speed: 0, mount: { pos: P, q: k.q }, landed: true }, false, false, camera.position)
  if (replay.u >= F.at(-1).t) stopReplay()
}
export function drawReplay() {
  const g = hudParts.g, bar = Math.round(H * .09), B = replay.best; g.clearRect(0, 0, W, H); px(0, 0, W, bar, '#110f1c'); px(0, H - bar, W, bar, '#110f1c')
  shout('BEST KILL', W / 2, bar + 8, 2, 'gold', .5); shout(B.head, W / 2, H - bar - 34, 1, 'cream', .5); shout('+' + money(B.sum), W / 2, H - bar - 21, 2, 'fire', .5)
}
