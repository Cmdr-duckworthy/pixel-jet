// Wingmen: one or two computer pilots who come when they are called, keep formation and take on the police. Free flight by yourself only.
// While one of them is after a police plane, that plane is after them and not after the player. main.js calls stepWing() once per step.
import { Vector3, Quaternion, Matrix4 } from 'three'
import { jetModel, paint } from './jet.js'
import { surface, solid } from './world.js'
import { craft, blowUp, open } from './foes.js'
import { mates, showShot, showWear, explode, trail, say, buzz } from './fx.js'
import * as sfx from './audio.js'

const V = () => new Vector3(), UP = new Vector3(0, 1, 0), O = V(), goal = V(), side = V(), spot = V(), was = V(), look = new Matrix4(), turn = new Quaternion(), frame = new Quaternion()
const STILL = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }, NONE = Array(6).fill(false), FULL = 120, REST = 75 // hull, and seconds before a new pilot takes the place of one who was shot down
const LOOKS = [{ name: 'Magpie', c: [0xf4f1e4, 0x242133, 0x4d7792], kind: 5 }, { name: 'Finch', c: [0xe8b050, 0x6f4c38, 0xd9542f], kind: 5 }]
// state: '' at home, 'up', 'home' on the way back, or 'down' burning. near: flying in formation. f.pos and the like: the police fly after them as if they were a player
const men = LOOKS.map((l, i) => ({ name: l.name.toUpperCase(), i, jets: {}, jet: null, o: null, state: '', near: false, p: V(), v: V(), d: V(), up: V(), q: new Quaternion(), hp: 0, wait: 0, foe: null, wing: true, friend: true, id: 0, tank: false, spec: {}, barrel: 0, gear: 0, fan: 0, cut: 0, throttle: .6, speed: 0, mount: null, side: 1 }))
for (const m of men) { m.pos = m.p; m.vel = m.v; m.mount = { pos: m.p, q: m.q } }
export const wing = { men, get up() { return men.filter(m => m.state === 'up').length } }

const drop = m => { if (m.foe) m.foe.prey = null; m.foe = null; m.near = false; const i = mates.indexOf(m); if (i >= 0) mates.splice(i, 1) }
const hide = m => { drop(m); m.state = ''; if (m.o) m.o.visible = false }
const behind = (m, f) => { // out of the player's sight, already on the way
  goal.copy(f.vel).setY(0); if (goal.lengthSq() < 1) goal.set(0, 0, -1).applyQuaternion(f.q).setY(0); goal.normalize(); side.crossVectors(goal, UP)
  m.p.copy(f.pos).addScaledVector(goal, -700).addScaledVector(side, m.i ? -90 : 90); m.p.y = Math.max(f.pos.y + 40, surface(m.p.x, m.p.z) + 120); m.d.copy(goal); m.up.copy(UP); m.v.copy(goal).multiplyScalar(200); m.q.setFromRotationMatrix(look.lookAt(O, m.d, UP)); m.near = false
}
export function callWing(f) { // one, then the other, then both go home
  const m = men.find(m => !m.state && m.wait <= 0 && !m.busy)
  if (wing.up < 2 && m) {
    const kind = f.spec.prop ? 8 : [1, 4][m.i]; m.make = ['jet', kind]; m.coat = LOOKS[m.i]; m.jet = m.jets[kind] ??= jetModel(kind, 0xffffff); m.o = m.jet.o; paint(m.jet, LOOKS[m.i]); m.hp = FULL; m.state = 'up'; m.t = m.gap = m.away = m.burst = 0; m.cool = 1; behind(m, f); m.o.visible = true; mates.push(m); say(m.name + ' JOINING UP')
  } else if (wing.up === 2) { for (const m of men) if (m.state === 'up') { drop(m); m.state = 'home'; m.t = 0 } say('WINGMEN GOING HOME') }
  else { sfx.dry(); return say('NO ONE FREE YET') }
  sfx.beep(700, .05, .06); setTimeout(sfx.beep, 80, 930, .07, .06); buzz(20)
}

function steer(m, speed, rate, dt) { // towards goal, a direction, but never into the ground
  goal.normalize(); const ahead = Math.max(surface(m.p.x + m.d.x * 260, m.p.z + m.d.z * 260), surface(m.p.x + m.d.x * 90, m.p.z + m.d.z * 90))
  if (m.p.y < ahead + 45 || solid(m.p.x + m.d.x * 150, m.p.y + m.d.y * 150 - 12, m.p.z + m.d.z * 150)) { goal.y = Math.max(goal.y, 0) + 1.1; goal.normalize() }
  const angle = m.d.angleTo(goal); side.copy(goal).addScaledVector(m.d, -goal.dot(m.d))
  if (angle > .001) m.d.lerp(goal, Math.min(1, rate * dt / angle)).normalize()
  m.up.lerp(was.copy(UP).multiplyScalar(.5).addScaledVector(side, 1.6), 3 * dt).normalize()
  const v = m.v.length(); m.v.copy(m.d).multiplyScalar(v + Math.max(-90 * dt, Math.min(90 * dt, speed - v))); m.p.addScaledVector(m.v, dt)
  m.q.slerp(turn.setFromRotationMatrix(look.lookAt(O, m.d, m.up)), .2)
}
function hunt(m, dt) {
  const e = m.foe, dist = goal.subVectors(e.p, m.p).length(); e.prey = m; goal.addScaledVector(e.v, dist / 950)
  if (m.away > 0) { m.away -= dt; goal.copy(m.d).setY(.25).addScaledVector(side.crossVectors(m.d, UP), m.i ? -.8 : .8) } else if (dist < 90) m.away = 1
  const off = m.d.angleTo(was.copy(goal).normalize()); steer(m, off > .7 ? 150 : dist > 380 ? 290 : Math.max(120, e.v.length() * 1.05), 2.4, dt)
  if ((m.cool -= dt) <= 0 && !(m.away > 0) && off < .12 && dist < 600 && open(m.p, e.p)) { m.burst = 9; m.cool = 1.7 }
  if (m.burst > 0 && (m.gap -= dt) <= 0) { m.gap = .08; m.burst--; showShot(m.mount, m.v, true); if (off < .16 && Math.random() < .5) { e.hp--; e.by = null; e.side = Math.random() < .5 ? -1 : 1; if (e.hp <= 0) say(m.name + ' GOT ONE') } }
}
function follow(m, f, dt) {
  // The formation leans and climbs with the player a moment late, and sits out a barrel roll
  spot.set(m.i ? -21 : 21, 1.5, 5).applyQuaternion(frame).add(f.pos)
  const x = spot.x + f.vel.x * .5, z = spot.z + f.vel.z * .5; spot.y = Math.max(spot.y, surface(spot.x, spot.z) + 12, surface(x, z) + 12)
  for (let i = 0; i < 12 && (solid(spot.x, spot.y - 6, spot.z) || solid(x, spot.y - 6, z)); i++) spot.y += 14 // over the rooftops
  const dist = m.p.distanceTo(spot)
  if (!m.near) { if (dist < 30) m.near = true; else { goal.subVectors(spot, m.p).addScaledVector(f.vel, Math.min(2, dist / 220)); return steer(m, Math.min(f.speed + Math.min(dist * .8, 240), 900), 1.8, dt) } }
  else if (dist > 160) m.near = false
  was.copy(m.p); m.p.addScaledVector(f.vel, dt).lerp(spot, 1 - Math.exp(-2.4 * dt)); m.v.subVectors(m.p, was).divideScalar(dt); m.d.copy(m.v).normalize(); m.up.set(0, 1, 0).applyQuaternion(m.q); m.q.slerp(frame, .12)
}
function circle(m, f, dt, t) { // the player is on the ground, in a tank or under a parachute
  m.near = false; const a = t * .5 + m.i * Math.PI; spot.set(f.pos.x + Math.sin(a) * 260, Math.max(f.pos.y, surface(f.pos.x, f.pos.z)) + 110 + m.i * 25, f.pos.z - Math.cos(a) * 260); goal.subVectors(spot, m.p); steer(m, Math.min(300, 120 + goal.length() * .1), 1.3, dt)
}
export function stepWing(dt, t, f, flying, on) { // flying: the player is in the air, in something with wings
  if (!on) { for (const m of men) if (m.state) hide(m); return }
  if (!(f.barrel > 0)) frame.slerp(f.q, 1 - Math.exp(-5 * dt)); let cops = null
  for (const m of men) {
    m.wait -= dt; if (!m.state) continue
    if (m.state === 'down') {
      m.v.y -= 34 * dt; m.p.addScaledVector(m.v, dt); m.o.rotateZ(-6 * m.side * dt); m.o.position.copy(m.p); trail(m.p, true)
      if (solid(m.p.x, m.p.y, m.p.z) || (m.t += dt) > 9) { explode(m.p.clone(), 30, true, true); hide(m) } continue // the last word: nobody blames the player for it
    }
    if (m.hp <= 0) { drop(m); m.state = 'down'; m.t = 0; m.wait = REST; blowUp(m); explode(m.p.clone(), 20, false, true); say(m.name + ' IS DOWN'); continue }
    m.t += dt
    if (m.state === 'home') { goal.subVectors(m.p, f.pos).setY(0).normalize().addScaledVector(m.d, .6).setY(.25); steer(m, 280, 1.1, dt); if (m.t > 5 && m.p.distanceTo(f.pos) > 1300 || m.t > 14) { hide(m); continue } }
    else {
      if (m.p.distanceTo(f.pos) > 3000) { drop(m); mates.push(m); behind(m, f) }
      if (m.foe && (m.foe.hp <= 0 || !m.foe.o.visible || m.foe.quit || m.foe.p.distanceTo(f.pos) > 2200)) { m.foe.prey = null; m.foe = null }
      if (!m.foe) { // whoever is closest to the player and not already taken
        cops ??= craft().filter(e => (e.cop || e.war) && e.hp > 0 && !e.quit && e.p.distanceTo(f.pos) < 1500).sort((a, b) => a.p.distanceToSquared(f.pos) - b.p.distanceToSquared(f.pos))
        m.foe = cops.find(e => !men.some(n => n.foe === e)) ?? null; if (m.foe) m.near = false
      }
      if (m.foe) hunt(m, dt); else if (flying) follow(m, f, dt); else circle(m, f, dt, t)
      if (solid(m.p.x, m.p.y, m.p.z)) m.p.y = Math.max(m.p.y, surface(m.p.x, m.p.z)) + 6 // brushes past: they are not the ones who should be crashing
    }
    m.speed = m.v.length(); m.throttle = m.foe || !m.near ? .9 : .6; m.jet.pose(m, STILL, NONE, t + m.i * .3, 0, 0); showWear(m.jet, m, m.hp / FULL, m.v)
  }
}
