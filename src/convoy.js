// The jobs that build the colony (colony.js draws it) and the big one: flying next to the ship while everything out there wants a piece of it.
// They run like the ones in company.js. main.js calls stepConvoy() once per step and drawConvoy() once per picture, and asks beside() where to start after a crash on the way
import * as THREE from 'three'
import { scene, camera } from './render.js'
import { Build } from './jet.js'
import { career, write, task, towns, setTown } from './career.js'
import { known } from './scan.js'
import { quest } from './quests.js'
import { MOON, aloft, lunar } from './lunar.js'
import { world } from './worlds.js'
import { sky, placeOf } from './stars.js'
import { corvus } from './corvus.js'
import { warp, course } from './warp.js'
import { rail, railLong } from './moonbase.js'
import { station, onStrip, hull, light, block, BLACK } from './station.js'
import { gun } from './railgun.js'
import { meteors, throwOne, clearMeteors } from './meteors.js'
import { place, low, show, dressShip, hurtOf, gate, SHIP_AT, hit } from './colony.js'
import { podMesh } from './raise.js'
import { padAt, haul, land } from './rocket.js'
import { tow } from './tow.js'
import { foes, foeShoot, bang, puff, spark, say, jolt, hurt, fire } from './fx.js'
import * as sfx from './audio.js'

const { clamp, smoothstep } = THREE.MathUtils, V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), R = n => (Math.random() - .5) * n
const mark = V(), a = V(), b = V(), O = V(), UP = V(0, 1, 0), look = new THREE.Matrix4(), goal = () => ({ star: 0, w: 1, ...task()?.at }), here = () => known(goal().w, goal().star) // the world the job is about
const toGun = f => { const m = quest.mark; if (!aloft(f.pos.y)) { m.tag = 'MOON'; mark.copy(f.pos).setY(f.pos.y + 3000) } else if (world.i) { m.tag = 'NOT THIS ONE'; mark.copy(f.pos).setY(f.pos.y + 3000) } else { rail(0, mark); mark.y += MOON + 12; m.tag = 'RAILGUN' } }
const first = f => { toGun(f); return { name: aloft(f.pos.y) ? 'RAILGUN' : 'MOON', p: mark } }

// A box let go over the settlement, and after the first field anything they buy
const pod = podMesh(), box = { t: -1, v: V(), y: 0 }; pod.visible = false; scene.add(pod)
const LINES = [['THE FOOD GOT THERE. THE CHOCOLATE WAS GONE IN ABOUT A MINUTE', "THEY'RE STILL SLEEPING OUTSIDE, SO QUICK AS YOU CAN"], ["THE TENTS ARE UP! ONE'S INSIDE OUT BUT IT'S UP", 'IT GETS REALLY COLD THERE AT NIGHT. THEY NEED POWER'], ["THEY'VE GOT LIGHTS! I SWEAR I CAN SEE THEM FROM HERE", "WATER NEXT. IT'S NEVER RAINED THERE, AS FAR AS I CAN TELL"], ['SOMEONE TURNED A TAP ON AND WATER CAME OUT AND EVERYONE CHEERED', "THERE'S THREE PROPER HOUSES NOW. WE CAN FIT A LOT MORE PEOPLE IN"]]
const FAR = { 2: ["THEY'VE EATEN ALL OF IT ALREADY. THEY'RE ASKING FOR MORE SOUP", "TENTS ARE UP. EVERYTHING LOOKS BLUE IN THERE, IT'S GORGEOUS", 'THE LIGHTS ARE ON! YOU CAN SEE THEM SHINING OUT THROUGH THE HOLES', "THE WATER'S RUNNING, AND THERE'S LOADS OF IT. THEY SAID THEY'LL SHARE"], 3: ["THE FOOD GOT THERE HOT. THEY DIDN'T HAVE TO COOK IT", "THEY'VE GOT ROOFS NOW, THANK GOD. IT KEEPS RAINING ASH", "WE'VE GOT THEM PLUGGED INTO ALL THAT HEAT. THEY'LL NEVER RUN OUT", 'COLD WATER, FINALLY. ONE OF THE BUILDERS BURST INTO TEARS'], 4: ["THEY HAD LUNCH OUT ON THE EDGE. I COULDN'T, I'D BE SICK", "THEY'VE GOT WALLS. THE WIND WAS BLOWING THE BLANKETS OFF THEM", "THE BALLOONS ARE HEATED NOW, SO IT'S NOT SINKING ANY MORE. IT WAS SINKING A BIT", "THEY'VE GOT WATER. THEY'RE SENDING US FUEL BACK IN THE EMPTY CANS"] }
export const goods = {
  limit: 1e6, late: '', get call() { return career.job.kind === 'trade' ? career.job.at.what ? `${career.job.at.what.toUpperCase()}. IT ONLY CAME IN LAST NIGHT, CAN YOU TAKE IT STRAIGHT OUT?` : "THEY'VE GOT MONEY TO SPEND NOW! COULD YOU TAKE THIS OVER FOR ME?" : ["NOBODY CAN MOVE THERE TILL THERE'S FOOD. DROP THIS BY THE LIGHT", "IT'S TENTS, BASICALLY. REALLY GOOD TENTS. DROP THEM BY THE LIGHT", "THAT'S THE GENERATOR, IT'S MEANT TO HUM. DON'T DROP IT TOO HARD", 'PIPES AND PUMPS. LAST BOX, AND THEN WE CAN START SENDING PEOPLE'][here().col ?? 0] },
  find(f) { box.t = -1; if (f.spec.tug) tow.held = true; return first(f) },
  step(dt, t, f, on, left, alive) {
    const { mark: m } = quest, trade = career.job?.kind === 'trade'; if (box.t > 9) return { won: trade ? ["IT'S ALL SOLD ALREADY! THEY WERE QUEUING!", "THEY SENT YOU A TOMATO! THEY GREW IT! IT'S TINY", "THEY'VE PUT UP ANOTHER HOUSE. I CAN'T KEEP UP WITH IT"][career.data.day % 3] : (FAR[career.job.at.w] ?? LINES.map(l => l[0]))[(here().col ?? 1) - 1] }
    tow.ready = false; if (!alive || box.t >= 0) return; if (world.i !== (career.job.at.w ?? 1) || !aloft(f.pos.y)) return toGun(f); if (f.spec.tug && !tow.held) { m.tag = 'LOAD'; mark.copy(tow.p); return }
    const p = place(); m.tag = 'DROP'; mark.set(p.x + 40, MOON + p.y + low(40, 40) + 14, p.z + 40); tow.ready = on && !f.landed && f.pos.y - mark.y < 700 && flat(f.pos, mark) < 700
    tow.drop = () => { tow.ready = tow.held = false; box.t = 0; pod.visible = true; pod.position.copy(f.pos); pod.quaternion.copy(f.q); box.v.copy(f.pos); sfx.whoosh() }
  },
  stop() { tow.ready = pod.visible = false; box.t = -1; return [] },
}
function fall(dt) { // it finds its own way down on four little rockets
  if (box.t < 0) return; const p = place(), was = box.t; box.t += dt; if (!p) return
  const k = smoothstep(box.t, 0, 3), x = p.x + 40, z = p.z + 40, y = MOON + p.y + low(40, 40); pod.position.set(box.v.x + (x - box.v.x) * k, y + (box.v.y - y) * (1 - k) ** 1.6, box.v.z + (z - box.v.z) * k); pod.quaternion.slerp(b.q ??= new THREE.Quaternion(), .05); if (box.t < 3) puff(pod.position.x, pod.position.y - 3, pod.position.z, 4, 1, 0xf3e4cf)
  if (was < 3.2 && box.t >= 3.2) { const w = here(); if (career.job.kind === 'trade') w.town = (w.town ?? 0) + 1; else { w.col = (w.col ?? 0) + 1; career.data.ch = Math.max(career.data.ch, 6) } write(); sfx.clunk(); jolt(.2) }
}
// The whole ship goes up in one last launch and is put together beside Halo
export const hullJob = { limit: 1e6, call: "THE WHOLE SHIP'S PACKED IN THERE, ALL EIGHT PIECES. ONE LAUNCH, NO PRESSURE", late: '', find(f) { mark.copy(padAt(f.pos)); mark.y += 70; return { name: 'LAUNCH PAD', p: mark } }, step(dt, t, f, on) { if (on && f.stage === 4) { here().col = 5; write(); return { won: "THAT'S ALL OF IT. LOOK UP! LOOK AT THE SIZE OF HER!" } } }, stop: () => [] }
// The families walk over to the plane by themselves once it stands still near the hall
export const boarding = {
  limit: 1e6, call: "EVERYONE I KNOW'S STOOD OUTSIDE THAT HALL. PULL UP NEXT TO THEM, YEAH?", late: '',
  find() { gate.t = -1; mark.set(gate.hall.x + 24, gate.hall.y + 24, gate.hall.z); return { name: 'FAMILIES', p: mark } },
  step(dt, t, f, on, left, alive) {
    if (!on || !alive) return; if (gate.t >= 9) { quest.mark.tag = 'HALO'; mark.copy(station.p); if (f.landed && f.speed < 4 && onStrip(f.pos)) { here().col = 6; write(); return { won: "THEY'RE ALL ON THE BIG SHIP. THE TWINS FOUND THE HORN ALREADY, SORRY" } } return }
    const near = f.landed && f.speed < 4 && flat(f.pos, gate.hall) < 230; if (!near) { gate.t = -1; return } gate.to.copy(f.pos); const was = gate.t; gate.t = Math.max(0, gate.t) + dt; if (was < 0) return { say: 'HERE THEY COME. STAY STILL A SEC' }; if (gate.t >= 9) return { say: "THAT'S EVERYONE. TAKE THEM UP TO HALO, AND GO EASY, MY NAN'S IN THERE" }
  },
  stop() { gate.t = -1; return [] },
}

// The way there: from the moon's railgun to the light in three and a half minutes, slower once it is hurt. Once they have landed one, half a minute: just as fast, but let go much closer.
// stage 0: on its sled, 1: down the rail, 2: on the way down, 3: landing. harm: what each drum went through, 0 to 3
const TRIP = 210, SHORT = 30, RAIDERS = 6
const again = () => [towns(), career.data?.worlds, ...Object.values(career.data?.sys ?? {}).map(s => s.worlds)].some(l => Object.values(l ?? {}).some(w => w.col > 6)) // have they brought people down before, in a career or not?
export const convoy = { stage: 0, t: 0, u: 0, harm: [0, 0, 0], trip: TRIP, p: show.p, v: V(), share: 1, mother: null, get to() { return goal() } } // to: where it is going. trip: seconds down
const c = convoy, second = () => task()?.kind === 'second', settling = () => task()?.kind === 'settle', there = () => sky.at === goal().star && world.i === goal().w && !warp.stage, target = V(), from = V(), whole = () => 1 - (c.harm[0] + c.harm[1] + c.harm[2]) / 9
export const share = () => .4 + .6 * whole() // of the pay
const end = () => { const p = place(); return target.set(p.x + SHIP_AT.x, MOON + p.y + low(SHIP_AT.x, SHIP_AT.z) + 900, p.z + SHIP_AT.z) }
gun.near = v => { v.set(0, MOON + 26000, 9000); return ['convoy', 'second', 'settle'].includes(task()?.kind) && c.stage < 2 && sky.at === goal().star && world.i === goal().w && again() ? v.lerp(end(), 1 - SHORT / TRIP) : v } // where whoever comes from far away is let go
function trail(u, out) { out.lerpVectors(from, end(), u); const side = Math.sin(u * Math.PI) * c.trip / TRIP; out.x += side * 2600; out.z += side * 1500; return out } // a wide arc: from the side it looks like a road
export const wreckShip = (n, k = Math.floor(Math.random() * 3), at) => { if (c.stage !== 2) return; const was = Math.floor(c.harm[k] + .02); c.harm[k] = Math.min(3, c.harm[k] + n); if (at) { bang(at.clone(), 12, false); for (let i = 0; i < 8; i++) spark(at.x, at.y, at.z, R(60), R(60), R(60), { size: 1, life: 1, g: 0 }) } if (Math.floor(c.harm[k] + .02) > was) { say(['LIGHTS OUT IN THE FRONT HOMES', 'LIGHTS OUT IN THE MIDDLE HOMES', 'LIGHTS OUT IN THE REAR HOMES'][k]); sfx.impact(c.p) } }

// Raiders: rust and bone, a hooked fork of a hull. They go for the ship. One that has been shot at goes for whoever did it, for a while
const raider = (() => { const b = new Build(); for (const s of [-1, 1]) { b.poly([[s * .6, .5, 4], [s * 3.4, .1, 1], [s * 4.6, -.2, -5.6], [s * 2.6, .5, -.6], [s * .8, .7, -1.6]], 0x9a4a38).poly([[s * .6, -.4, 4], [s * 3.4, -.3, 1], [s * 4.6, -.4, -5.6], [s * 2.6, -.5, -.6], [s * .8, -.6, -1.6]], 0x4a2c38); block(b, s * 1, s * 2.2, -.5, .7, 1.8, 4.8, 0x3a3553); b.poly([[s * 2.8, 0, 2], [s * 2.8, 0, 4.6], [s * 3.6, 2.6, 5.4], [s * 3.4, 2.2, 3.6]], 0xe3cdbb) } block(b, -.9, .9, -.5, 1, -2.4, 3.6, 0xb36852, 0xe3cdbb); block(b, -.5, .5, .5, 1.3, -1.8, -.2, 0xffd070); return b.mesh(hull) })()
const wing = Array.from({ length: RAIDERS }, () => { const o = raider.clone(); o.visible = false; o.scale.setScalar(1.7); scene.add(o); return { p: V(), v: V(), hp: 0, full: 16, size: 2.4, foe: true, name: 'RAIDER', side: 1, z: 1, on: false, angry: 0, away: 0, gun: 0, off: V(), o } })
// The mothership: a long blade with four bays. Each bay is something to shoot, and four empty ones are the end of it
const BAYS = [[-26, -4, -70], [26, -4, -40], [-26, -4, 20], [26, -4, 50]]
const mother = (() => { const b = new Build(), S = [[-190, 1, 1], [-90, 20, 9], [40, 30, 15], [130, 22, 18], [170, 12, 9]], P = (i, k) => { const [z, w, h] = S[i]; return [[0, h, z], [w, 0, z], [0, -h, z], [-w, 0, z]][k % 4] }; for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) b.poly([P(i, k), P(i + 1, k), P(i + 1, k + 1), P(i, k + 1)], k % 3 ? 0x4a2c38 : i % 2 ? 0x9a4a38 : 0x823f34); b.poly([0, 1, 2, 3].map(k => P(4, k)), 0xffb060); for (const s of [-1, 1]) { b.poly([[s * 20, 3, 60], [s * 78, 14, 150], [s * 70, 14, 176], [s * 16, 3, 130]], 0x9a4a38); b.poly([[0, 14, 40], [s * 2, 46, 150], [s * 2, 44, 172], [0, 14, 130]], 0xb36852) } for (const [x, y, z] of BAYS) block(b, x - 9, x + 9, y - 6, y + 6, z - 12, z + 12, BLACK, 0x3a3553); for (let i = 0; i < 7; i++) block(b, -1.4, 1.4, 14.5 + (i > 3) * 2, 17, -30 + i * 18, -24 + i * 18, 0xffd070); const o = b.mesh(hull); o.visible = false; scene.add(o); return o })()
const doors = BAYS.map(([x, y, z]) => { const b = new Build(); block(b, Math.sign(x) * 9.1, Math.sign(x) * 10, -4.4, 4.4, -9, 9, 0xff6a3a); const m = b.mesh(light); m.position.set(x, y, z); mother.add(m); return { p: V(), v: V(), hp: 0, full: 46, size: 2.2, foe: true, name: 'BAY', side: 1, z: 1, on: false, o: m } })
Object.assign(c, { bays: doors, wing }) // for the tests
const add = o => { o.on = true; o.hp = o.full; if (!foes.includes(o)) foes.push(o) }, take = o => { o.on = false; const i = foes.indexOf(o); if (i >= 0) foes.splice(i, 1) }
function launch(at, n) { for (let i = 0; i < n; i++) { const r = wing.find(r => !r.on); if (!r) return; add(r); r.p.copy(at).add(a.set(R(60), R(40), R(60))); r.v.copy(c.v); r.angry = 0; r.away = 0; r.gun = 1 + Math.random() * 2; r.off.set(R(30), R(30), R(300)) } }
const aside = far => a.set(R(2), .2 + Math.random() * .5, R(2)).normalize().multiplyScalar(far).add(c.p).clone()
const turnTo = (o, d, k) => { if (d.lengthSq() < 1e-6) return; look.lookAt(O, d, UP); o.quaternion.slerp((o.want ??= new THREE.Quaternion()).setFromRotationMatrix(look), k) }
function hunt(dt, r, f, alive) {
  if (r.hp <= 0) { take(r); bang(r.p.clone(), 16, false); return }
  if (r.hp < r.last) r.angry = 12; r.last = r.hp; r.angry -= dt; r.away -= dt; r.gun -= dt
  const me = alive && r.angry > 0, to = me ? b.copy(f.pos) : b.copy(r.off).applyQuaternion(show.q).add(c.p), d = to.distanceTo(r.p), base = me ? f.vel : c.v
  if (d < (me ? 60 : 110) && r.away <= 0) { r.away = 3 + Math.random() * 2; (r.flee ??= V()).set(R(2), R(1.2), R(2)).normalize() }
  const go = r.away > 0 ? a.copy(r.flee) : a.subVectors(to, r.p).normalize(); go.multiplyScalar(r.away > 0 ? 130 : clamp(d * .5, 70, 190)).add(base).sub(r.v); const most = 150 * dt; if (go.length() > most) go.setLength(most); r.v.add(go); r.p.addScaledVector(r.v, dt)
  const nose = a.subVectors(r.away > 0 ? b.copy(r.flee).multiplyScalar(300).add(r.p) : to, r.p).normalize(); turnTo(r.o, nose, 1 - Math.exp(-dt * 5))
  if (Math.random() < .5) puff(r.p.x - r.v.x * dt * 2, r.p.y, r.p.z - r.v.z * dt * 2, 1.6, .5, 0xe8803c)
  if (r.away <= 0 && r.gun <= 0 && d < 650 && b.set(0, 0, -1).applyQuaternion(r.o.quaternion).dot(nose) > .95) { r.burst = (r.burst ?? 0) + 1; r.gun = r.burst % 4 ? .16 : 2.2; foeShoot({ p: r.p, d: nose.clone() }); if (!me && r.burst % 4 === 0) wreckShip(.035, undefined, a.set(R(40), 26, r.off.z * .5).applyQuaternion(show.q).add(c.p)) }
  for (const m of meteors.pile) if (m.on && m.p.distanceTo(r.p) < (m.big ? 16 : 9)) { r.hp = 0; m.hp = 0 } // their own fault
}
const QUICK = [[2, 'rocks', 12], [7, 'raid', 3]], PLAN = [[8, 'rocks', 22], [55, 'raid', 3], [90, 'rocks', 16], [94, 'raid', 3], [125, 'mother']], SAID = { rocks: 'ROCKS! GET THE BIG ONES BEFORE THEY HIT US!', raid: "HANG ON, THOSE AREN'T ROCKS. THEY'RE TURNING ROUND!", mother: "OH NO, THAT'S A BIG ONE. IT'S GOT FOUR BAY DOORS, SHOOT THE DOORS!" }
let rocks = 0, next = 0, brood = 0, tell = '' 
function clear() { wing.forEach(r => { take(r); r.o.visible = false }); doors.forEach(take); mother.visible = false; c.mother = null; meteors.high = false; if (rocks > 0) clearMeteors(); rocks = 0 }
function reset() { clear(); Object.assign(c, { stage: 0, t: 0, u: 0 }); c.harm = [0, 0, 0]; show.mode = ''; show.sled = false; tell = '' }
export const escort = {
  limit: 1e6, late: '', get call() { return settling() ? "WE'VE GOT A FULL SHIP AND THEY WANT A NEW SUN. SHE'LL FOLLOW YOU, SO YOU JUMP FIRST" : second() ? "MY SHIP, SO I'M IN CHARGE. ALL YOU'VE GOT TO DO IS SHOOT THE OTHERS" : "THERE'S FOUR HUNDRED OF US AND A GOAT. WE'RE READY WHEN YOU ARE. HEAD FOR THE RAILGUN" },
  find(f) { reset(); corvus.first = false; if (!settling()) return first(f); course(goal().star, goal().w); mark.copy(f.pos).setY(f.pos.y + 3000); return { name: 'UP', p: mark } },
  step(dt, t, f, on, left, alive) {
    const m = quest.mark; m.small = false; if (corvus.first) { corvus.first = false; return { lost: "CORVUS GOT THERE FIRST. WE'RE TURNING BACK" } } if (tell) { const s = tell; tell = ''; return { say: s } }
    if (c.stage === 4) return haul.on ? undefined : { won: whole() > .97 ? "WE'RE DOWN! EVERYONE'S FINE! I'M NOT CRYING, SHUT UP" : whole() > .6 ? "WE'RE DOWN. THE LIGHTS ARE OUT IN A FEW PLACES BUT EVERYONE'S WALKING" : "IT TOOK US AGES AND EVERYONE'S IN A MOOD, BUT WE'RE HERE" }
    if (c.stage < 2 && settling()) { const { star, w } = goal(); if (!warp.to && !warp.stage && !there()) course(star, w); m.small = f.space; m.tag = 'UP'; mark.copy(f.pos).setY(f.pos.y + 3000); return } // from there the rings show the way
    if (c.stage < 2) { if (!world.i) toGun(f); return }
    m.tag = `HOMES ${Math.round(whole() * 100)}`; mark.copy(c.p).setY(c.p.y + 60)
  },
  stop() { if (c.stage < 4) reset(); else { clear(); show.mode = ''; c.stage = 0 } career.sent = null; return [] },
}
// After a crash on the way there: behind the ship and going the same way
export const beside = () => c.stage === 2 ? { p: b.set(0, 90, 620).applyQuaternion(show.q).add(c.p).clone(), a: Math.atan2(c.v.x, -c.v.z), v: c.v } : null
export const slowNear = f => {
  if (c.stage !== 2) return Infinity; const d = a.subVectors(c.p, f.pos).length(); return 320 + Math.max(0, d - 500) * (a.dot(f.vel) > 0 ? 1 : .05) // it catches up quickly and does not run away by accident
}
export const struckShip = p => { // did somebody fly into it?
  if (c.stage !== 2 || p.distanceTo(c.p) > 240) return false; a.subVectors(p, c.p).applyQuaternion((b.i ??= new THREE.Quaternion()).copy(show.q).invert()); return Math.abs(a.z) < 208 && Math.hypot(a.x, a.y) < 30
}
export function stepConvoy(dt, f, alive) {
  const j = task(); show.sled = j?.kind === 'convoy' && c.stage === 0; gate.here = career.on && (here()?.col ?? 0) === 5 && j?.kind === 'board' && gate.t < 9; fall(dt); if (j?.kind !== 'convoy' && !second() && !settling() || !quest.stage) { if (c.stage && c.stage < 4) reset(); return }
  c.t += dt
  if (c.stage === 0 && settling()) { if (there()) come(f); return }
  if (c.stage === 0) { // on the sled, until the gun is fired. It goes first
    if (!world.i && gun.on && gun.moon) { c.stage = 1; c.t = 0; gun.to = goal().w; sfx.cannon(); say('SHE GOES FIRST') } else return
  }
  if (c.stage > 2) return; show.mode = 'fly'
  if (c.stage === 1) {
    const s = Math.min(1e5, 250 + 900 * c.t * c.t); rail(Math.min(s, railLong), a); if (s > railLong) a.add(b.set(0, Math.sin(.85), -Math.cos(.85)).multiplyScalar(s - railLong)); a.y += MOON + 52; b.copy(a).sub(c.p); if (c.t > dt * 1.5 && b.lengthSq() > .01) { look.lookAt(O, b, UP); show.q.slerp(new THREE.Quaternion().setFromRotationMatrix(look), .12) } else show.q.identity(); c.p.copy(a); jolt(clamp(.5 - c.t * .1, 0, .5))
    if (!gun.on && !world.i) { c.stage = 0; show.mode = '' } // it was let go of on the moon
    if (there() && !gun.on) come(f)
    return
  }
  if (c.stage !== 2) return
  if (!there()) { c.stage = 0; clear(); show.mode = ''; return } // whoever turns back finds the ship back on its sled
  const sore = 9 * (1 - whole()), was = c.t - dt; c.u += dt / c.trip * (1 - sore * .035) * (alive ? 1 : .25); a.copy(c.p); trail(Math.min(1, c.u), c.p); c.v.subVectors(c.p, a).divideScalar(dt); steer(dt)
  if (!alive) return calmDown()
  for (const [t, what, n] of c.trip < TRIP ? QUICK : PLAN) if (was < t && c.t >= t) { tell = SAID[what]; if (what === 'rocks') { rocks = n; next = 0; sfx.beep(330, .4, .08) } else if (what === 'raid') { launch(aside(1100), n); sfx.beep(220, .5, .1) } else { mother.visible = true; c.mother = { off: V(-820, 260, -500), t: 0 }; doors.forEach(d => { add(d); d.o.visible = true }); brood = 5; sfx.beep(110, 1, .14) } }
  if (rocks > 0) { rocks -= dt; if ((next -= dt) <= 0) { next = 1.5 + Math.random() * 1.3; const at = aside(1500).addScaledVector(c.v, 6), go = b.set(R(30), 0, R(330)).applyQuaternion(show.q).add(c.p).addScaledVector(c.v, 8).sub(at).multiplyScalar(1 / 8); throwOne(at, go.clone(), 1) } }
  for (const m of meteors.pile) if (m.on && struckShip(m.p)) { wreckShip(m.big ? .24 : .08, undefined, m.p); m.hp = 0; m.big = 0 }
  for (const r of wing) if (r.on) hunt(dt, r, f, alive)
  const M = c.mother
  if (M) {
    M.t += dt; const k = smoothstep(M.t, 0, 12); mother.at ??= V(); mother.at.copy(M.off).applyQuaternion(show.q).add(b.set(-2600, 1500, -2200).multiplyScalar(1 - k)).add(c.p); a.copy(c.v).y *= .45; look.lookAt(O, a, UP); mother.quaternion.setFromRotationMatrix(look); let left = 0
    for (const d of doors) if (d.on) { d.p.copy(d.o.position).applyQuaternion(mother.quaternion).add(mother.at); d.v.copy(c.v); if (d.hp <= 0) { take(d); d.o.visible = false; bang(d.p.clone(), 34, false); say('DOOR SHUT') } else left++; if (d.on && Math.random() < (1 - d.hp / d.full) * .4) fire(d.p.x, d.p.y, d.p.z, 4, 9, .8, 0) }
    if (left && (brood -= dt) <= 0) { const open = doors.filter(d => d.on), d = open[Math.floor(Math.random() * open.length)]; brood = 9 + 2 * (4 - left); launch(d.p, 3) }
    if (left && alive && f.pos.distanceTo(mother.at) < 900 && (M.gun = (M.gun ?? 2) - dt) <= 0) { M.gun = .5; const d = doors.find(d => d.on); foeShoot({ p: d.p, d: a.subVectors(f.pos, d.p).addScaledVector(f.vel, .5).normalize().clone() }) }
    if (!left) { for (let i = 0; i < 7; i++) bang(a.set(R(40), R(20), R(300)).applyQuaternion(mother.quaternion).add(mother.at).clone(), 50, false); jolt(1); sfx.fanfare(); mother.visible = false; c.mother = null; for (const r of wing) if (r.on) { r.away = 99; (r.flee ??= V()).set(R(2), 1, R(2)).normalize() } tell = "THAT'S ALL FOUR DOORS! IT'S BREAKING UP!" }
    if (alive && inside(f.pos)) hurt(200, f, mother.at)
  }
  if (c.u >= 1) { // down. What it went through is written down before anybody watches it land
    const w = here(), h = c.harm.map(n => Math.min(3, Math.round(n))); c.share = share(); clear(); if (second()) w.town = (w.town ?? 0) + (whole() > .6 ? 2 : 1); else Object.assign(w, { col: career.on && !settling() && goal().w === 1 ? 7 : 8, hurt: hurtOf(h), town: w.town ?? 0 }); if (career.on) write(); else setTown(placeOf(goal().star, goal().w), w); c.stage = 4; land(f, h)
  }
}
// Beside them from here on, ship and escort going the same way
function come(f) { c.stage = 2; c.t = 0; c.u = 0; c.trip = again() ? SHORT : TRIP; from.copy(f.pos).addScaledVector(f.vel, 1400 / Math.max(1, f.speed)); from.x += 220; from.y -= 120; trail(0, c.p); show.q.identity(); meteors.high = true; tell = `THERE IT IS! ${c.trip < TRIP ? 'HALF A MINUTE' : 'THREE MINUTES'} TO THE GROUND. STAY CLOSE, YEAH?`; for (let i = 0; i < 300; i++) steer(1 / 60) }
const inside = p => { a.subVectors(p, mother.at).applyQuaternion((b.i ??= new THREE.Quaternion()).copy(mother.quaternion).invert()); return Math.abs(a.z) < 170 && Math.abs(a.x) < 24 && Math.abs(a.y) < 14 }
const calmDown = () => { for (const r of wing) if (r.on) r.angry = 0 }
function steer(dt) { trail(Math.min(1, c.u + .004), a); trail(Math.min(1, c.u), b); a.sub(b); if (a.lengthSq() < 1e-4) return; a.y *= .45; look.lookAt(O, a, UP); show.q.slerp((show.want ??= new THREE.Quaternion()).setFromRotationMatrix(look), 1 - Math.exp(-dt * .7)) } // nose a little down, not all the way
export function drawConvoy(t) {
  if (show.mode === 'fly') dressShip({ burn: c.stage === 1 ? 1 : .35, sled: c.stage === 1 && c.t < 3, hurt: c.harm.map(n => Math.min(3, Math.round(n))) }, t)
  for (const r of wing) { r.o.visible = r.on; if (r.on) r.o.position.copy(r.p) }
  if (c.mother && mother.at) { a.subVectors(mother.at, camera.position); const k = Math.min(1, 2400 / a.length()); mother.visible = true; mother.position.copy(camera.position).addScaledVector(a, k); mother.scale.setScalar(k) }
}
export const hideConvoy = () => { mother.visible = false; for (const r of wing) r.o.visible = false }
export const ran = p => hit(p) || struckShip(p)
