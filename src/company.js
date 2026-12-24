// The jobs that only an air company gets: things to drop, a load to fly far away, and the big ones Kestrel does not want to do alone.
// They run like the calls in missions.js: find, step, stop. harrow.js adds them to quests.js
import { Vector3 } from 'three'
import { career, write } from './career.js'
import { quest } from './quests.js'
import { cargo } from './cargo.js'
import { fleet } from './fleet.js'
import { giants } from './giants.js'
import { station, onStrip } from './station.js'
import { padAt, dig } from './rocket.js'
import { tow } from './tow.js'
import { walk } from './walk.js'
import { MOON, aloft, lunar, spot } from './lunar.js'
import { DROP } from './raise.js'
import { height, baseDist, strip, BASE } from './height.js'
import { life } from './life.js'

const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), mark = new Vector3(), place = () => career.job.at
const over = at => mark.set(at.x, Math.max(0, height(at.x, at.z)) + 45, at.z)
// need: how many have to come down on land, r: how close to the middle of the town
function drops(kind, need, r, lines) {
  let from = 0, seen, good = 0, bad = 0
  return {
    limit: 420, ...lines,
    find() { from = Math.max(0, ...cargo.map(c => c.at ?? 0)); seen = new Set(); good = bad = 0; return { name: place().name.toUpperCase().slice(0, 15), p: over(place()) } },
    step(dt, t, f, on) {
      if (!on) return
      for (const c of cargo) if (c.kind === kind && c.state === 'down' && !c.ghost && c.at > from && !seen.has(c.at)) { seen.add(c.at); if (!c.wet && flat(c.p, place()) < r) good++; else bad++; if (good < need) return { count: need - good, say: good + bad === 1 ? good ? lines.hit : lines.miss : '' } }
      return good >= need ? { won: lines.done } : { count: need - good }
    },
    stop: () => [],
  }
}
export const supply = drops('crate', 3, 190, { call: 'NOTHING HAS GROWN HERE FOR A YEAR. DROP US THREE CRATES', late: 'WE WALKED TO THE NEXT TOWN FOR BREAD', hit: 'GOT ONE. IT SMELLS OF COFFEE', miss: 'THAT ONE IS IN A TREE. COME ROUND AGAIN', done: 'THAT IS ALL THREE. WE EAT TONIGHT' })
export const jump = drops('diver', 4, 260, { call: 'SIX PEOPLE WANT TO JUMP OUT OF A GOOD PLANE. FOUR ON TARGET WILL DO', late: 'THEY WENT HOME ON THE BUS', hit: 'FIRST ONE IS DOWN AND WAVING', miss: 'THAT ONE IS WALKING BACK', done: 'ALL THE ONES THAT COUNT. THEY WANT TO GO AGAIN' })
export const haul = {
  limit: 600, call: 'IT IS HEAVY AND IT IS NOT MINE. LAND IT AT THE NEXT AIRSTRIP', late: 'THEY CLOSED FOR THE NIGHT',
  find: () => ({ name: 'NORTH STRIP', p: over(place()) }),
  step(dt, t, f, on, left, alive) { if (on && alive && f.landed && f.speed < 4 && baseDist(f.pos.x, f.pos.z) === 0 && flat(strip(f.pos.x, f.pos.z), place()) < 10) return { won: 'NOT A SCRATCH ON IT. TAKE A DIFFERENT ROAD HOME' } },
  stop: () => [],
}
export const north = { x: BASE.x, z: strip(0, BASE.z - 6000).z, name: 'the north' }
// Something big that is out there anyway. them(): what it is, now
const hunt = (them, lines) => { let it = null; return { limit: 900, ...lines, find(f) { it = them(f); if (!it) return; mark.set(it.x, (it.y || 0) + 60, it.z); return { name: lines.name, p: mark } }, step(dt, t, f, on) { if (!it.on) return { won: lines.done }; mark.set(it.x, (it.y || 0) + 60, it.z) }, stop: () => [] } }
export const ship = hunt(f => fleet.filter(s => s.on && !s.with).sort((a, b) => flat(a, f.pos) - flat(b, f.pos))[0], { name: 'WARSHIP', call: 'ONE BIG GREY SHIP. NO FLAG. MAKE IT A SMALLER SHIP', late: 'IT SAILED OFF. YOU WERE TOO POLITE', done: 'GLUB GLUB. HALF OF THAT WAS MY IDEA' })
export const airship = hunt(() => giants.zep.on && giants.zep, { name: 'AIRSHIP', call: 'IT IS THE SIZE OF A TOWN AND IT IS IN MY SKY. MOVE IT', late: 'IT FLOATED AWAY. BIG THINGS DO', done: 'NOW THAT IS A LANDING. I SAW IT FROM HERE' })
export const warTrain = hunt(() => giants.train.on && giants.train, { name: 'WAR TRAIN', call: 'GUNS ON RAILS. IT CANNOT TURN. YOU CAN', late: 'IT MADE ITS CONNECTION', done: 'NO MORE STOPS. NICELY DONE. ANNOYINGLY' })
// The rocket's jobs are over when the booster is home. What it took up shows itself afterwards, see rocket.js
const lift = (lines, then = () => {}) => ({ limit: 1e6, ...lines, find(f) { mark.copy(padAt(f.pos)).setY(padAt(f.pos).y + 70); return { name: 'LAUNCH PAD', p: mark } }, step(dt, t, f, on) { if (on && f.stage === 4) { then(); return { won: lines.done } } }, stop: () => [] })
export const sat = lift({ call: 'SOMEBODY PAID A LOT FOR THIS BOX. IT GOES UP. THE ROCKET COMES BACK', late: '', done: 'IT IS TALKING TO US. IT SAYS BEEP' })
export const build = lift({ call: 'THIS ONE IS NOT FOR SALE. THIS ONE IS OURS. TAKE HER UP', late: '', done: 'BOOSTER IS HOME. NOW LOOK UP' }, () => { career.data.up++; write() })
export const dock = {
  limit: 1e6, call: 'TWELVE PEOPLE UP THERE AND ONE JAR OF COFFEE. PLEASE HURRY', late: '', find: () => ({ name: 'HALO', p: mark.copy(station.p) }),
  step(dt, t, f, on) { mark.copy(station.p); if (on && f.landed && f.speed < 4 && onStrip(f.pos)) return { won: 'I CAN SEE YOU FROM THE WINDOW. YOU ARE UPSIDE DOWN. OR I AM' } }, stop: () => [],
}
// The six loads for the moon. The first may come down anywhere, and where it does is where the base will be. The last ends with a walk outside, see walk.js
let sent = false
export const moon = {
  limit: 1e6, call: 'IT IS HEAVY AND IT IS FOR THE MOON. GO UP. WHEN UP TURNS INTO DOWN YOU ARE THERE', late: '',
  find(f) { sent = false; career.data.ch = Math.max(career.data.ch, 4); if (f.spec.tug) tow.held = true; mark.copy(f.pos).setY(f.pos.y + 3000); return { name: 'MOON', p: mark } },
  step(dt, t, f, on, left, alive) {
    const c = career.data, n = c.moon + 1, { mark: m } = quest
    if (walk.on) { mark.copy(walk.goal); m.tag = walk.step ? 'SOCKET' : 'CABLE'; tow.ready = false; return }
    if (sent) { tow.ready = false; return c.moon >= sent ? { won: ['THAT IS OUR SPOT NOW. IT HAS A LOVELY VIEW OF YOU', 'THERE ARE LIGHTS ON UP HERE. I MADE TEA', 'THE DIGGERS LOVE IT. LAND ON THE STRIP IF YOU LIKE', 'THAT IS A VERY LONG WAY TO LOOK ALONG', 'TWO RUSTED ONES. THE REST ARE PERFECT', 'IT IS ON. LAND ON THE STRIP AND TRY IT'][c.moon - 1] } : undefined }
    const up = aloft(f.pos.y); if (!alive) { tow.ready = false; return } if (f.spec.tug && !tow.held) { tow.ready = false; m.tag = 'LOAD'; mark.copy(tow.p); return }
    if (!up) { tow.ready = false; m.tag = 'MOON'; mark.copy(f.pos).setY(f.pos.y + 3000); return }
    if (n === 1) { const h = Math.max(60, f.pos.y - MOON - lunar(f.pos.x, f.pos.z)), k = Math.min(400, h) / Math.max(20, f.speed); mark.set(f.pos.x + f.vel.x * k, 0, f.pos.z + f.vel.z * k); m.tag = 'OUR SPOT' } else { mark.set(DROP[0], 0, DROP[2]); m.tag = 'DROP' }
    const x = mark.x, z = mark.z; mark.y = MOON + lunar(x, z) + 14; tow.ready = on && f.pos.y - mark.y < 700 && (n === 1 || flat(f.pos, mark) < 900)
    tow.drop = () => {
      sent = n; tow.ready = tow.held = false; if (n === 1) { c.spot = [Math.round(spot.x + x + 330), Math.round(spot.y + z - 260)]; f.pos.x -= x + 330; f.pos.z -= z - 260 } // the lander stands at -330, 260 of the base it starts
      if (n < 6) { c.moon = n; write() } dig(n, f)
    }
  }, stop: () => { tow.ready = false; return [] },
}
