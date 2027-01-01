// The police cutter: what they send up into space from three stars on. It is slow and hard to kill, and whoever is inside its drag field is slow too. Break it, get out of the field, or drag it into a solar storm, where the field fails.
// heat.js decides when one comes and calls stepCutter()
import * as THREE from 'three'
import { scene } from './render.js'
import { shape } from './armada.js'
import { hull, light } from './station.js'
import { foes, hooks, bang, foeShoot, foeMissile, spark, jolt, buzz } from './fx.js'
import { lockedBy } from './threat.js'
import { gale } from './gale.js'
import { speak } from './radio.js'
import * as sfx from './audio.js'

const V = () => new THREE.Vector3(), R = n => (Math.random() - .5) * 2 * n, O = V(), UP = V().set(0, 1, 0), a = V(), b = V(), look = new THREE.Matrix4(), q = new THREE.Quaternion(), FIELD = 2500
export const cutter = { cop: true, boss: true, name: 'CUTTER', slot: 90, o: new THREE.Group(), p: V(), v: V(), rel: V(), hp: 0, full: 170, size: 3.4, side: 1, z: 1, foe: true, holds: false, gun: 0, missile: 0, wide: 14 }
const c = cutter; let made = false; c.o.visible = false; scene.add(c.o)
export function dropCutter() { if (!c.o.visible) return; c.o.visible = c.holds = false; c.hp = 0; const i = foes.indexOf(c); if (i >= 0) foes.splice(i, 1) }
export function callCutter(p, ahead) { // ahead: which way whoever it is after is going
  if (!made) { made = true; const G = shape('frigate', { top: 0xe6e9f2, side: 0x3f6fc0, low: 0x2b3a68, trim: 0xe6e9f2, lamp: 0xcfe0ff }); G.hulls.forEach((g, i) => c.o.add(new THREE.Mesh(g, hull), new THREE.Mesh(G.lamps[i], light))) }
  Object.assign(c, { hp: c.full, quit: false, spent: false, eye: false, holds: false, gun: 2, missile: 9, by: null, cut: 0 }); a.copy(ahead); if (a.lengthSq() < 1) a.set(R(1), 0, R(1)); a.normalize(); c.p.copy(p).addScaledVector(a, 5200).add(b.set(R(900), 300 + R(200), R(900))); c.v.set(0, 0, 0); c.rel.set(0, 0, 0); c.o.visible = true; foes.push(c)
}
export const slowCutter = () => c.holds ? 480 : Infinity
export function stepCutter(dt, t, f, alive) {
  if (!c.o.visible) return
  if (c.hp <= 0) { const p = c.p.clone(); bang(p, 90, false); jolt(1.2); for (let i = 1; i < 8; i++) setTimeout(() => bang(p.clone().add(b.set(R(26), R(12), R(60)).applyQuaternion(c.o.quaternion)), 30 + Math.random() * 30, false), i * 160); hooks.crime?.(160, p); hooks.feat('kill'); hooks.feat('boss'); speak('CUTTER', 'EVERYONE TO THE BOATS! GET TO THE BO', true); return dropCutter() }
  const d = c.p.distanceTo(f.pos), hunt = alive && !c.quit
  b.set(Math.sin(t * .11) * 700, 160, Math.cos(t * .11) * 700).add(f.pos).sub(c.p); if (c.quit) b.negate(); const after = !c.quit && !c.spent && (d > 2200 || f.speed > 700); b.clampLength(0, after ? 1100 : 420); c.rel.lerp(b, Math.min(1, dt * .9)); c.v.copy(c.rel); if (after) c.v.add(f.vel); c.p.addScaledVector(c.v, dt) // it keeps up until it has them, and once they have got away it is too slow
  if (c.v.lengthSq() > 25) { look.lookAt(O, c.v, UP); c.o.quaternion.slerp(q.setFromRotationMatrix(look), 1 - Math.exp(-.8 * dt)) } c.o.position.copy(c.p)
  if (d > 12000) return dropCutter()
  const was = c.holds; c.holds = hunt && d < FIELD && gale.k < .5
  if (c.holds !== was) { if (c.holds) { sfx.drain(); sfx.quake(undefined, .5); jolt(.8); buzz(90, 1); speak('CUTTER', "WE'VE GOT YOUR ENGINES LOCKED. STAY WHERE YOU ARE") } else { sfx.whoosh(); if (d >= FIELD) c.spent = true } }
  if (c.holds && Math.random() < .5) { a.lerpVectors(c.p, f.pos, Math.random()); spark(a.x, a.y, a.z, f.vel.x * .6, f.vel.y * .6, f.vel.z * .6, { size: 1 + d / 900, life: .18, g: 0, spin: 0, color: 0x6ab0ff }) }
  if (!hunt || gale.k > .5) return
  if (d < 1300 && (c.gun -= dt) <= 0) { c.n = (c.n ?? 0) + 1; c.gun = c.n % 5 ? .14 : 2.2; a.set(c.n % 2 ? 9 : -9, 8, -18).applyQuaternion(c.o.quaternion).add(c.p); b.subVectors(f.pos, a).addScaledVector(f.vel, d / 620).normalize(); foeShoot({ p: a.clone(), d: b.clone() }) }
  if (d < 2200) { c.missile -= dt; if (c.missile < 1.6 && c.missile % .5 < dt) lockedBy(c.p); if (c.missile <= 0) { c.missile = 12; foeMissile(a.copy(c.p).setY(c.p.y + 24).clone(), b.subVectors(f.pos, a).normalize(), 'me') } }
}
