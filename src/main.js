import * as THREE from 'three'
import { scene, camera, render, renderer, aimSun, stats, W, H } from './render.js'
import { Flight, DT } from './flight.js'
import { jet, poseJet } from './jet.js'
import { updateWorld, surface, ground, blockAt, treeAt, solid, killBlock, chunks, edits, detail, setDetail } from './world.js'
import * as fx from './fx.js'
import * as sfx from './audio.js'
import { drawHud } from './hud.js'
import { seeker, stepFoes, stepSeeker, setWar, war, spawn } from './foes.js'
import { gp, pollGamepad } from './gamepad.js'
import { pad, opts, openMenu, steer, menu, setupTouch, drawPad } from './touch.js'

const f = new Flight(), aim = new THREE.Vector3(), START = new THREE.Vector3(1800, 190, 900)
const input = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }
const keys = new Set(), tapped = {}
const screen = document.getElementById('screen')
let ticks = 0, t = 0, dead = 0, cockpit = false, muted = false

// Input
function act(code) {
  if (code === 'KeyM') muted = sfx.toggleMute()
  if (code === 'KeyC') { cockpit = !cockpit; if (opts.action) sfx.whoosh() }
  if (code === 'KeyR') reset(START, -.3)
  if (code === 'KeyF' && !dead && fx.fireMissile(f, aim, seeker.lock === 1 ? seeker.target : null)) punch(7)
  if (code === 'KeyX') fx.swapAmmo(1)
  if (code === 'KeyZ') fx.swapAmmo(-1)
  if (code.startsWith('Digit')) fx.swapTo(code[5] - 1)
  if (code === 'KeyP') openMenu()
}
setupTouch({ act, setWar, swap: fx.swapAmmo, keys, f, startSound: sfx.start, isMuted: () => muted })
// Phones report focus unreliably inside a frame, so any tap or key wakes the game and leaving the page pauses it.
let active = document.hasFocus() && !pad.on
const sleep = () => { active = false; keys.clear(); sfx.pause() }
document.addEventListener('visibilitychange', () => { if (document.hidden) sleep() })
addEventListener('pointerdown', () => { active = true }, true)
const padButtons = { // standard layout: bottom, right, left and top buttons, then L1 and R1
  1: () => !dead && f.startBarrel(gp.x < -.05 ? -1 : 1), 2: () => act('KeyF'), 3: () => act('KeyC'),
  4: () => act('KeyZ'), 5: () => act('KeyX'), 8: () => act('KeyR'), 9: () => act('KeyP'),
}
const padHooks = { press: i => padButtons[i]?.(), wake: () => { active = true; sfx.start() }, found: fx.say }
const USED = ['Space', 'ArrowUp', 'ArrowDown', 'KeyW', 'KeyA', 'KeyS', 'KeyD', 'KeyQ', 'KeyE', 'KeyF', 'KeyC', 'KeyR', 'KeyM', 'KeyX', 'KeyZ', 'KeyP', 'Digit1', 'Digit2', 'Digit3']
addEventListener('keydown', e => {
  if (menu.open || !USED.includes(e.code) || e.ctrlKey || e.metaKey || e.altKey) return
  e.preventDefault(); if (e.repeat) return
  keys.add(e.code); active = true; sfx.start(); act(e.code)
  if (e.code === 'KeyA' || e.code === 'KeyD') {
    if (t - (tapped[e.code] ?? -9) < .28) f.startBarrel(e.code === 'KeyD' ? 1 : -1)
    tapped[e.code] = t
  }
})
addEventListener('keyup', e => keys.delete(e.code))
addEventListener('blur', () => { if (!pad.on) sleep() })
addEventListener('focus', () => { active = true; sfx.resume() })
const orbit = { x: 0, y: 0, idle: 9, drag: false, zoom: 0 }
screen.addEventListener('pointerdown', e => { window.focus(); sfx.start(); if (orbit.drag) return; screen.setPointerCapture(e.pointerId); orbit.drag = true; orbit.id = e.pointerId; orbit.px = e.clientX; orbit.py = e.clientY })
screen.addEventListener('pointermove', e => { if (e.pointerId !== orbit.id || !orbit.drag) return; if (!cockpit && touches.size < 2) { orbit.x -= (e.clientX - orbit.px) * .007; orbit.y = THREE.MathUtils.clamp(orbit.y + (e.clientY - orbit.py) * .006, -1.5, 1.1) } orbit.px = e.clientX; orbit.py = e.clientY })
for (const n of ['pointerup', 'pointercancel']) screen.addEventListener(n, e => { if (e.pointerId !== orbit.id) return; orbit.drag = false; orbit.idle = 0 })
const zoom = n => { orbit.zoom = THREE.MathUtils.clamp(orbit.zoom + n, -1, 1) }
addEventListener('wheel', e => { e.preventDefault(); zoom(THREE.MathUtils.clamp(e.deltaY / 800, -.1, .1)) }, { passive: false })
const touches = new Map() // two fingers on the picture pinch to zoom
const gap = () => { const [a, b] = [...touches.values()]; return Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY) }
screen.addEventListener('pointerdown', e => { touches.set(e.pointerId, e); if (touches.size > 1) screen.setPointerCapture(e.pointerId) })
screen.addEventListener('pointermove', e => { if (!touches.has(e.pointerId)) return; const was = touches.size === 2 && gap(); touches.set(e.pointerId, e); if (was) zoom((was - gap()) / 110) })
for (const n of ['pointerup', 'pointercancel']) screen.addEventListener(n, e => touches.delete(e.pointerId))

function reset(pos, heading) { f.reset(pos, heading); dead = 0; jet.visible = true; fx.clearRibbons(); fx.rearm(); snap = true }
function crash() {
  dead = 2.4; jet.visible = false; fx.explode(f.pos, 45)
  f.crashHeading = Math.atan2(f.vel.x, -f.vel.z); f.vel.set(0, 0, 0)
}
function respawn() {
  let top = 0 // clear the highest ground ahead
  for (let d = 0; d < 1500; d += 60) top = Math.max(top, surface(f.pos.x + Math.sin(f.crashHeading) * d, f.pos.z - Math.cos(f.crashHeading) * d))
  reset(new THREE.Vector3(f.pos.x, top + 230, f.pos.z), f.crashHeading)
}

// Camera. Distance is solved from the lens so the 10-unit jet always spans about 10% of the frame.
const JET = 10.4, SHARE = .1, ELEV = .36, TILT = .2
const rig = new THREE.Quaternion(), want = new THREE.Quaternion(), look = new THREE.Matrix4(), o = new THREE.Vector3(), fwd = new THREE.Vector3(), up = new THREE.Vector3(), off = new THREE.Vector3(), e = new THREE.Euler(0, 0, 0, 'YXZ'), q = new THREE.Quaternion()
let snap = true, fov = 55, share = SHARE, view = 0, burner = false
const spring = () => ({ x: 0, v: 0 }), pull = (s, to, k, c) => { s.v += ((to - s.x) * k - s.v * c) * DT; s.x += s.v * DT }
const lean = spring(), swing = spring(), dip = spring(), kick = spring()
const punch = n => { if (opts.action) kick.v += n * 14 }
const seat = new THREE.Vector3(), seatQ = new THREE.Quaternion()
function moveCamera() {
  const { clamp, smoothstep } = THREE.MathUtils, act = opts.action ? 1 : 0
  // Action moves: swoop under and around a barrel roll, lean into hard turns, surge with the afterburner
  const u = f.barrel > 0 ? Math.sin(Math.PI * (1 - f.barrel / 1.1)) * f.barrelDir * act : 0
  pull(swing, -u * .75, 60, 12); pull(dip, -Math.abs(u) * .42, 60, 12); pull(kick, Math.abs(u) * 14, 90, 14)
  pull(lean, u * .55 + act * clamp(Math.sin(f.bank) * Math.max(0, Math.abs(f.g) - 1.5) * .07, -.4, .4), 45, 11)
  if (f.throttle > .75 !== burner) { burner = !burner; if (burner) { punch(6); if (act) fx.jolt(.4) } }
  if (act && !dead && f.pos.y - surface(f.pos.x, f.pos.z) < 45 && f.speed > 150) fx.jolt(.16) // rattle when low and fast

  const to = cockpit && !dead ? 1 : 0
  if (dead) view = 0; else if (snap || !act) view = to; else view = clamp(view + Math.sign(to - view) * DT / .45, 0, 1)
  const s = smoothstep(view, 0, 1)
  const fast = clamp((f.speed - 90) / 150, 0, 1), chaseFov = 52 + Math.max(0, orbit.zoom) * 16 + fast * 14
  share += (SHARE * (orbit.zoom < 0 ? 1 - orbit.zoom * 1.14 : 1 - orbit.zoom * .5) - share) * (snap ? 1 : .12) // the jet spans 5% of the width zoomed out, 10% by default, 21% zoomed in
  fov += (chaseFov - fov) * (snap ? 1 : .06)
  const wide = clamp(fov + kick.x, 25, 105)
  if (!dead) {
    fwd.set(0, 0, -1).applyQuaternion(f.q); up.set(0, 1, 0).applyQuaternion(f.q)
    const steep = smoothstep(Math.abs(fwd.y), .75, .97) // near vertical, borrow the jet's own up
    off.set(0, 1, 0).lerp(up, .12 + .88 * steep)
    want.setFromRotationMatrix(look.lookAt(o.set(0, 0, 0), fwd, off))
    rig.slerp(want, snap ? 1 : 1 - Math.exp(-3.4 * DT))
  }
  orbit.idle += DT
  if (!orbit.drag && orbit.idle > 2) { orbit.x = Math.atan2(Math.sin(orbit.x), Math.cos(orbit.x)) * .95; orbit.y *= .95 }
  const yaw = orbit.x + swing.x
  const dist = JET / share / (2 * Math.tan(wide * Math.PI / 360) * W / H) * (1 + .33 * Math.abs(Math.sin(yaw))) // side-on the exhaust makes it longer
  let elev = ELEV + orbit.y + dip.x
  for (let i = 0; i < 24; i++, elev += .08) { // swing up over terrain instead of clipping through it
    off.set(0, 0, dist).applyQuaternion(q.setFromEuler(e.set(-elev, yaw, 0))).applyQuaternion(rig)
    let ok = true
    for (let k = 1; k <= 4 && ok; k++) { o.copy(f.pos).addScaledVector(off, k / 4); ok = !solid(o.x, o.y - 5, o.z) }
    if (ok) break
  }
  const free = Math.min(1, Math.hypot(orbit.x, orbit.y) * 2)
  camera.position.copy(f.pos).add(off)
  camera.quaternion.copy(rig).multiply(q.setFromEuler(e.set(-elev + TILT * (1 - free), yaw, -lean.x)))
  camera.fov = wide
  if (s > 0) { // dive into the seat, or shoot back out of it
    seat.set(0, 1.3, -2.6).applyQuaternion(f.q).add(f.pos)
    camera.position.lerp(seat, s); camera.quaternion.slerp(seatQ.copy(f.q), s)
    camera.fov = wide + (62 + kick.x - wide) * s + Math.sin(Math.PI * view) * 16
    camera.setViewOffset(W, H, 0, 32 * s, W, H)
  } else camera.clearViewOffset()
  if (fx.shake) camera.position.add(o.set(Math.random() - .5, Math.random() - .5, 0).multiplyScalar(fx.shake * (view === 1 ? .5 : 1.6)))
  camera.updateProjectionMatrix(); camera.updateMatrixWorld(); snap = false
}

function findAim() { // first solid thing along the nose
  fwd.set(0, 0, -1).applyQuaternion(f.q)
  let d = 20
  for (; d < 1800; d += 8) { aim.copy(f.pos).addScaledVector(fwd, d); if (solid(aim.x, aim.y, aim.z)) break }
}
const TIPS = [[0, 0, -6.2], [0, 0, 4.5], [-4.7, 0, 2], [4.7, 0, 2]]
function collide() {
  for (const p of TIPS) {
    o.set(...p).applyQuaternion(f.q).add(f.pos)
    if (o.y < surface(o.x, o.z)) return crash()
    const h = blockAt(o.x, o.y, o.z)
    if (h) { if (h.b.ny > 1 || h.b.nx * h.b.nz > 1) return crash(); fx.explode(o, 16); killBlock(h, () => {}, true); f.vel.multiplyScalar(.8) }
  }
  const h = treeAt(f.pos.x, f.pos.y, f.pos.z, 2.5)
  if (h) { fx.felled(h, f.pos, fwd.copy(f.vel)); f.vel.multiplyScalar(.93) }
}

const on = (a, b) => keys.has(a) - keys.has(b)
export function step() {
  t += DT
  input.pitch = on('KeyS', 'KeyW'); input.roll = on('KeyD', 'KeyA'); input.yaw = on('KeyE', 'KeyQ'); input.throttle = on('ArrowUp', 'ArrowDown')
  if (pad.on) { // sideways asks for a bank angle, not a roll rate, so letting go always levels out
    const s = steer(); input.pitch += s.y
    if (s.x) input.roll = THREE.MathUtils.clamp((s.x * 1.2 - f.bank) * 2.5, -1, 1)
  }
  if (gp.name) {
    const add = (k, v) => { input[k] = THREE.MathUtils.clamp(input[k] + v, -1, 1) }
    add('pitch', gp.y * Math.abs(gp.y)); add('roll', gp.x * Math.abs(gp.x)); add('yaw', gp.yaw); add('throttle', gp.throttle) // squared, for fine aim near the middle
    if (!cockpit && (gp.lookX || gp.lookY)) { orbit.x -= gp.lookX * .045; orbit.y = THREE.MathUtils.clamp(orbit.y + gp.lookY * .03, -1.5, 1.1); orbit.idle = 0 }
    if (gp.zoom) zoom(gp.zoom * .025)
  }
  if (pad.flip) input.pitch = -input.pitch
  if (dead) { dead -= DT; if (dead <= 0) respawn() }
  else { f.step(input); collide(); if (!dead && fx.player.hp <= 0) crash() }
  updateWorld(f.pos, DT)
  if (!dead) findAim()
  stepSeeker(DT, f, fwd.set(0, 0, -1).applyQuaternion(f.q), !dead && fx.sel === 0, ticks++)
  poseJet(f, input, fx.loaded, t, fx.sel, fx.swapping / .42)
  moveCamera(); jet.visible = !dead && view < .8
  stepFoes(DT, f, !dead)
  sfx.update(f, camera, !dead, cockpit)
  fx.stepFx(DT, f, !dead, keys.has('Space') || gp.fire, camera.position)
}
export function draw() {
  aimSun(o.copy(f.pos).addScaledVector(fwd.set(0, 0, -1).applyQuaternion(f.q).setY(0), 260).setY(ground(f.pos.x, f.pos.z)))
  render()
  drawPad(f)
  drawHud({ f, input, view, seeker, aim, alive: !dead, t, muted, focused: active || !game.auto, touch: pad.on, controller: gp.name, floor: surface(f.pos.x, f.pos.z) })
}

// Fixed 60 Hz steps; a frame is drawn only when the simulation moved.
let last = 0, acc = 0, slow = 0
if (pad.on) setDetail(1)
function loop(now) {
  requestAnimationFrame(loop)
  if (!game.auto) return
  pollGamepad(padHooks)
  let dt = Math.min(.1, (now - last) / 1000); last = now
  if (Math.abs(dt - DT) < .003) dt = DT // lock to 60 Hz displays so frames never double or skip
  if (!active || menu.open) { draw(); acc = 0; slow = 0; return }
  // Frames that stay late step the detail down, never back up, so it cannot flicker
  slow = dt > .021 ? slow + 1 : Math.max(0, slow - 1); if (slow > 90) { slow = 0; setDetail(detail.level + 1) }
  acc += dt
  let moved = false
  while (acc >= DT - 1e-6) { acc -= DT; step(); moved = true }
  if (moved) { draw(); game.frames++ }
}
const game = window.game = { auto: true, gp, input, poll: () => pollGamepad(padHooks), pad, opts, war, setWar, spawn, seeker, get view() { return view }, detail, chunks, edits, sfx, frames: 0, f, keys, orbit, fx, step, draw, stats, camera, renderer, aim, jet, get dead() { return dead }, get inCockpit() { return cockpit }, set cockpit(v) { cockpit = v } }
f.reset(START, -.3); updateWorld(f.pos, 0, 999)
f.step(input); step(); requestAnimationFrame(loop)
