// The rival: one ace with a name, who joins up on your wing now and then in free flight. Answer the call and it is a duel; let it ring and they leave.
// They remember how it went, and every time they lose they come back tougher. A job like those in missions.js, run by quests.js.
import { Vector3, Quaternion } from 'three'
import { paint } from './jet.js'
import { pilotModel } from './eject.js'
import { saved, save } from './touch.js'
import { spawn } from './foes.js'
import { surface } from './world.js'
import { decoy } from './fx.js'
import * as sfx from './audio.js'

export const NAME = 'KESTREL'
export const LOOK = { name: NAME, c: [0x2b2438, 0xe8b050, 0xd9542f], kind: 8 }, spot = new Vector3(), side = new Vector3(), up = new Vector3(0, 1, 0), lean = new Quaternion(), pilot = { m: null, p: new Vector3(), v: new Vector3(), t: 0 }
const past = () => saved.rival ??= { met: 0, won: 0, lost: 0, last: '' } // won and lost: by the player
let ace = null, flares = 0, gap = 0, due = 0, begun = false
const wait = first => { due = (first ? 240 : 540) + Math.random() * 300 }
wait(true)
const greet = r => !r.met ? "SO YOU'RE THE ONE EVERYONE KEEPS GOING ON ABOUT. I'M KESTREL. LET'S SEE IT THEN" : r.last === 'lost' ? "BACK FOR MORE? I'VE STILL GOT A BIT OF YOUR TAIL FIN" : r.last === 'draw' ? "WE NEVER FINISHED THAT. I'VE GOT FULL TANKS THIS TIME" : ['', "YOU GOT LUCKY LAST TIME. I'VE PUT A NEW ENGINE IN", "OKAY, TWICE ISN'T LUCK. I'VE BEEN PRACTISING THOUGH", "THAT'S THREE. I'M NOT SLEEPING GREAT, IF I'M HONEST"][r.won] ?? `YOU'RE ${r.won} UP ON ME NOW. I REBUILT THE WHOLE JET FOR THIS`

export const duel = {
  limit: 240, get call() { return greet(past()) }, get late() { this.end('draw'); return "I'M OUT OF FUEL. THIS ISN'T OVER" },
  // Counts down in free flight only. True once it is time for another visit
  ripe: dt => (due -= dt) <= 0, get due() { return due }, set due(s) { due = s },
  find(f) {
    if (f.tank || f.landed || f.pos.y - surface(f.pos.x, f.pos.z) < 60) return
    const e = spawn(f, 500), n = Math.min(8, past().won); if (!e) return; wait()
    Object.assign(e, { wing: true, name: NAME, hp: 22 + n * 7, turn: 1.1 + n * .09, quick: 1 + n * .05, ace: { pace: 1 + n * .13, burst: 4 + (n >> 1) } }); e.full = e.hp; paint(e.jet, e.coat = LOOK); flares = 1 + (n + 1 >> 1); gap = 0; begun = false; ace = e
    e.p.copy(f.pos).addScaledVector(f.vel, -1.6).setY(f.pos.y + 50); e.v.copy(f.vel); e.o.quaternion.copy(f.q); return { name: NAME, p: e.p }
  },
  step(dt, t, f, on, left, alive) {
    const e = ace
    if (!e.o.visible && e.hp > 0) { this.end('draw'); return { lost: "WHERE'D YOU GO? FINE, WE'LL CALL IT A DRAW" } }
    if (!on) { // off the right wing, a little ahead, close enough to see them look across
      side.set(-f.vel.z, 0, f.vel.x).normalize(); spot.copy(f.pos).addScaledVector(side, 24).addScaledVector(f.vel, .09); spot.y = Math.max(spot.y + 3, surface(spot.x, spot.z) + 20)
      const was = side.copy(e.p); e.p.addScaledVector(f.vel, dt).lerp(spot, 1 - Math.exp(-1.8 * dt)); e.v.subVectors(e.p, was).divideScalar(dt); e.d.copy(e.v).normalize(); e.o.position.copy(e.p); e.o.quaternion.slerp(f.q, .08); return e.hp < e.full && { go: true } // shooting first is an answer too
    }
    if (!begun) { begun = true; past().met++; save(); e.wing = false; e.up.set(0, 1, 0); e.away = 3.5; side.crossVectors(e.d, up).normalize(); e.out.copy(e.d).add(side).setY(.5); e.next = 6; sfx.alarm() } // breaks away first, so nobody starts with the other in their sights
    if (e.hp <= 0) { this.end('won'); pilot.p.copy(e.p); pilot.v.copy(e.v).multiplyScalar(.4).setY(28); pilot.t = 14; return { won: "OW! OKAY, GOOD SHOT. I'LL BE BACK" } }
    if (!alive) { this.end('lost'); return { lost: 'TOO SLOW! GO AND PRACTISE, THEN CALL ME' } }
    if ((gap -= dt) <= 0 && e.chased > 0 && flares) { flares--; gap = 5; decoy({ pos: e.p, vel: e.v, q: e.o.quaternion, tank: false }, e) } // the same chaff the player has
  },
  end(how) { const r = past(); r.last = how; if (how !== 'draw') r[how]++; save() },
  stop() { const e = ace; ace = null; if (!e || e.hp <= 0 || !e.o.visible) return []; e.wing = false; e.next = e.cool = 1e9; return [e] }, // flies off
  float(dt, t) { // the beaten ace comes down under a parachute, waving no doubt
    const m = pilot.m ??= pilotModel(); pilot.t -= dt; pilot.v.y = Math.max(-14, pilot.v.y - 26 * dt); pilot.v.x *= 1 - dt; pilot.v.z *= 1 - dt; pilot.p.addScaledVector(pilot.v, dt); const y = surface(pilot.p.x, pilot.p.z), flat = pilot.p.y < y; if (flat) pilot.p.y = y
    m.pose(pilot.p, pilot.v, t, dt, pilot.v.y < 0, flat); if (pilot.t <= 0) m.o.visible = false
  },
  get ace() { return ace }, get record() { return past() },
  rest(dt, t) { if (pilot.t > 0) this.float(dt, t) },
}
