// A short chase: somebody has stolen a jet and runs for it through one of the air race canyons, tunnels and all. A job like those in missions.js, run by quests.js.
import * as THREE from 'three'
import { COURSES, KNOWN } from './racemap.js'
import { jetModel, paint } from './jet.js'
import { foes, hooks, bang, scraps, decoy, showWear, hold, say } from './fx.js'
import * as sfx from './audio.js'

const V = () => new THREE.Vector3(), UP = V().set(0, 1, 0), O = V(), look = new THREE.Matrix4(), ahead = V(), q = new THREE.Quaternion()
const STILL = { pitch: 0, roll: 0, yaw: 0, throttle: 0 }, NONE = Array(6).fill(false), LOOK = { name: 'Thief', c: [0xe8b050, 0x242133, 0xd9482f], kind: 8 }
const lines = COURSES.slice(0, KNOWN).map(c => new THREE.CatmullRomCurve3(c.at.map(([x, z, y]) => V().set(x, y, z)), false, 'centripetal')), at = V()
let e = null, line = null, s = 0, long = 0, name = '', running = false, flares = 0, gap = 0
function make() {
  const jet = jetModel(4, 0xffffff), pos = V(), vel = V(); paint(jet, LOOK); jet.o.visible = false
  return { jet, o: jet.o, p: pos, v: vel, pos, vel, q: jet.o.quaternion, d: V(), hp: 0, full: 45, size: 1.4, foe: true, ace: {}, name: 'THIEF', side: 1, z: 1, chased: 0, barrel: 0, gear: 0, fan: 0, cut: 0, throttle: 1, speed: 0, spec: {} } // ace: one missile is not enough
}
const listed = on => { const i = foes.indexOf(e); if (on && i < 0) foes.push(e); else if (!on && i >= 0) foes.splice(i, 1) }
export const thief = {
  limit: 130, get call() { return `SOMEONE'S NICKED MY JET! THEY'RE GOING THROUGH THE ${name}. JUST SHOOT IT DOWN, I DON'T CARE` }, late: "THEY'RE OVER THE BORDER. THAT'S THAT, THEN",
  find(f) { // joins the nearest course with at least half of it still to go
    if (f.tank || f.spec.steady || f.landed) return
    let best = 4500; line = null
    lines.forEach((l, i) => { for (let u = 0; u <= .5; u += .05) { const d = Math.hypot(l.getPointAt(u, at).x - f.pos.x, at.z - f.pos.z); if (d < best && d > 700) { best = d; line = l; s = u; name = i ? i > 1 ? 'BRIDGES' : 'VIADUCT' : 'CANYON' } } }); if (!line) return
    e ??= make(); long = line.getLength(); s *= long; running = false; flares = 3; gap = 0; Object.assign(e, { hp: e.full, chased: 0, by: null, speed: 0 }); line.getPointAt(s / long, e.p); return { name: 'THIEF', p: e.p }
  },
  step(dt, t, f, on) {
    if (!on) return
    const d = e.p.distanceTo(f.pos)
    if (!running) { if (d > 1300) return; running = true; e.speed = 90; e.o.visible = true; line.getTangentAt(s / long, ahead); e.o.quaternion.setFromRotationMatrix(look.lookAt(O, ahead, UP)); listed(true); say('THERE IT GOES'); sfx.alarm() }
    if (e.hp <= 0) { const p = e.p.clone(); bang(p, 34, false); scraps(p, e.v); hold(.08); hooks.feat('kill'); hooks.score?.('THIEF', 3, p); return { won: 'YES! OH. THAT WAS MY JET. NO, WORTH IT, THANK YOU' } }
    if (d > 4500) return { lost: this.late }
    e.speed += ((d < 220 ? 185 : d < 700 ? 150 : 105) * Math.min(1.1, Math.max(.5, f.spec.slow)) - e.speed) * Math.min(1, dt * .9) // never quite out of reach, never easy to sit behind
    if ((s += e.speed * dt) >= long) return { lost: this.late }
    line.getTangentAt(s / long, ahead); e.v.copy(ahead).multiplyScalar(e.speed); line.getPointAt(s / long, e.p); line.getTangentAt(Math.min(1, (s + 90) / long), at)
    const turn = ahead.x * at.z - ahead.z * at.x; q.setFromRotationMatrix(look.lookAt(O, ahead, at.set(-ahead.z * turn * 4, 1, ahead.x * turn * 4))); e.o.quaternion.slerp(q, 1 - Math.exp(-7 * dt)); e.o.position.copy(e.p)
    e.jet.pose(e, STILL, NONE, t, 0, 0); showWear(e.jet, e, e.hp / e.full, e.v); e.chased -= dt
    if ((gap -= dt) <= 0 && e.chased > 0 && flares) { flares--; gap = 4; decoy({ pos: e.p, vel: e.v, q: e.o.quaternion, tank: false }, e) }
    return { count: e.hp }
  },
  stop() { if (e) { listed(false); e.o.visible = false; e.hp = 0 } running = false; return [] },
  get state() { return { e, s, long, line, lines, running } },
}
