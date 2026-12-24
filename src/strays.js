// Past the first sun every solar system hides one wrecked plane that nobody built twice. Body, wings, engines and the way it flies all come out of the star's own number.
// Found on foot. In the career Otis sends for it and it wants three parts, like an old plane out of a barn, see career.js. In free flight it flies away with whoever finds it
import * as THREE from 'three'
import { scene } from './render.js'
import { paint, jetModel } from './jet.js'
import { turn, plan } from './strayplan.js'
import { hash } from './height.js'
import { MOON, aloft } from './lunar.js'
import { site, terrain, world } from './worlds.js'
import { sky, star, system } from './stars.js'
import { career, write } from './career.js'
import { feat } from './looks.js'
import { saved, save } from './touch.js'
import { say, buzz, puff } from './fx.js'
import * as sfx from './audio.js'

export const STRAY = 33
export const have = () => career.on ? career.data.strays.l[career.data.strays.at]?.id ?? 0 : saved.stray ?? career.data?.strays.l[0]?.id ?? 0 // whose plane the player flies
let ride = null, wreck = null, at = 0
const build = id => { turn(id); return jetModel(STRAY) }
const bin = m => { m.o.removeFromParent(); m.o.traverse(o => { if (!o.userData.arm) o.geometry?.dispose() }) }
export function setupStrays(r) { ride = r; at = 0; morph() }
export function morph(id = have()) { // the one ride that can be any of them becomes this one
  if (!ride || at === id) return; const was = ride.model.o, seen = was.visible; bin(ride.model); at = id
  Object.assign(ride.model, build(id)); ride.model.o.visible = seen; Object.assign(ride.f.spec, plan(id).spec); if (ride.model.rails) ride.f.rails = ride.model.rails
}
export const strays = { floor: () => 0, ride: null, near: false, get wreck() { return wreck }, morph, plan, have, get at() { return at } }
const known = id => career.on ? career.data.strays.l.some(s => s.id === id) : saved.stray === id
export function where(id) { // which of its worlds, and the spot on it
  const l = system(id).map((c, i) => c && !c.gas ? i : 0).filter(Boolean); if (!id || !l.length) return null
  const i = l[Math.floor(hash(id, 1, 960) * l.length)]; return { i, at: site(31, system(id)[i], 5200) }
}
const RUST = { c: [0x9a6a48, 0x6b4a3a, 0x5a4a48], kind: 7 }, lamp = new THREE.Mesh(new THREE.IcosahedronGeometry(.5), new THREE.MeshBasicMaterial({ color: 0xffd9a0, fog: false })); lamp.visible = false; scene.add(lamp)
export function drawStrays(t, f) {
  const id = sky.at, w = id && !known(id) && aloft(f.pos.y) && world.i ? where(id) : null, here = w && w.i === world.i && Math.hypot(w.at[0] - f.pos.x, w.at[1] - f.pos.z) < 3600; strays.near = !!here
  if (!here || wreck && wreck.id !== id) { if (wreck) { bin(wreck.m); wreck = null } lamp.visible = false; if (!here) return }
  if (!wreck) { // on its belly, one wing down, for longer than anybody has been out here
    const m = build(id), [x, z] = w.at, y = strays.floor(x, z, MOON + terrain(x, z, world.card) + 2), a = hash(id, 2, 960) * 6.28; turn(at); m.o.visible = true; m.park(true); paint(m, RUST)
    m.o.position.set(x, y + .75, z); m.o.rotation.set(.06, a, .16, 'YXZ'); wreck = { id, m, x, y, z, a }
  }
  lamp.visible = t % 2.4 < .16; lamp.position.set(wreck.x, wreck.y + 3.4, wreck.z); lamp.scale.setScalar(1 + Math.hypot(wreck.x - f.pos.x, wreck.z - f.pos.z) / 240) // one lamp still has a little left in it
}
export function claim(f) { // the job button beside it, on foot
  if (!wreck || Math.hypot(wreck.x - f.pos.x, wreck.z - f.pos.z) > 9) return null
  if (career.on) return career.data.strays.l.length < 90 && { say: 'Send it home', go() { const { l } = career.data.strays; l.push({ id: wreck.id, k: [], done: 0 }); saved.stray ??= wreck.id; feat('oldH'); write(); for (let i = 0; i < 14; i++) puff(wreck.x + (Math.random() - .5) * 9, wreck.y + 1, wreck.z + (Math.random() - .5) * 9, 2.4, 1.4, 0xc4aa80, 1); sfx.fanfare(); buzz(90, 1); say('NOBODY BUILT THIS TWICE') } }
  return { say: 'Get in', go() { const { id, x, y, z, a } = wreck; saved.stray = id; save(); feat('oldH'); morph(id); sfx.fanfare(); strays.ride(STRAY, new THREE.Vector3(x, y, z), -a); say('NOBODY BUILT THIS TWICE') } }
}
export const hideStrays = () => { if (wreck) wreck.m.o.visible = false; lamp.visible = false }
export const nameOfStray = id => `From ${star(id).name.split(' ').map(s => s[0] + s.slice(1).toLowerCase()).join(' ')}`
