// The jobs that only an air company gets: things to drop, a load to fly far away, and the big ones Kestrel does not want to do alone.
// They run like the calls in missions.js: find, step, stop. harrow.js adds them to quests.js
import { Vector3 } from 'three'
import { career, DRIVE, write, yards, setYard } from './career.js'
import { build as rebuild, save } from './modules.js'
import { siteOf, middle } from './yard.js'
import { jolt, buzz, puff } from './fx.js'
import { quest } from './quests.js'
import { cargo } from './cargo.js'
import { fleet } from './fleet.js'
import { giants } from './giants.js'
import { station, onStrip } from './station.js'
import { padAt, dig } from './rocket.js'
import { tow } from './tow.js'
import { walk } from './walk.js'
import { MOON, aloft, lunar, spot, tide, under } from './lunar.js'
import { world, site, DECK, ROOF, GAP } from './worlds.js'
import { strange } from './strange.js'
import { known } from './scan.js'
import * as sfx from './audio.js'
import * as luna from './moonbase.js'
import { DROP } from './raise.js'
import { height, hash, baseDist, strip, BASE } from './height.js'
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
// A module for a station of their own, docked by hand from the arms of the Mule. at: { w: which place, k: which module }
export const join = {
  limit: 1e6, call: 'IT IS ON YOUR ARMS. LINE IT UP, GO IN SLOWLY, LET GO WHEN IT IS CLOSE', late: '',
  find() { tow.held = true; const { w, k } = career.job.at; mark.copy(siteOf(w)).add(middle(rebuild(yards()[w])[k])); return { name: 'PORT', p: mark } },
  step(dt, t, f, on, left, alive) {
    const { w, k } = career.job.at, all = rebuild(yards()[w]); tow.ready = false; if (all[k].state) return { won: 'IT CLICKED. I HEARD IT DOWN HERE. SOMEBODY HAS PUT THE LIGHTS ON' }
    if (!alive) return; if (!tow.held) { quest.mark.tag = 'LOAD'; mark.copy(tow.p); return }
    mark.copy(siteOf(w)).add(middle(all[k])); quest.mark.tag = 'PORT'; tow.ready = on && f.pos.distanceTo(mark) < 130 && f.speed < 130
    tow.drop = () => { tow.ready = tow.held = false; all[k].state = 1; setYard(w, save(all)); sfx.clunk(); sfx.ratchet(); sfx.fanfare(); jolt(.5); buzz(60, 1); for (let i = 0; i < 26; i++) puff(mark.x + (Math.random() - .5) * 50, mark.y + (Math.random() - .5) * 50, mark.z + (Math.random() - .5) * 50, 2.4, .8, 0xffe9a0, 14) }
  }, stop: () => { tow.ready = false; return [] },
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
// A part of the hyperdrive, made on one of the worlds: out by railgun, down beside the light, and home to Halo with it
let have = false
const PICKED = ['A RING OF OUR OWN METAL. IT IS HEAVIER THAN IT LOOKS. BRING IT TO HALO', 'IT IS SO COLD IT SMOKES. HALO PLEASE, BEFORE IT STOPS', 'THAT IS THE CORE. DO NOT SHAKE IT. I MEAN THAT', 'FULL TO THE TOP. NO SMOKING ANYWHERE NEAR HALO']
const FITTED = ['ONE RING. IT TAKES TWO', 'TWO RINGS. THEY HUM AT EACH OTHER. THAT IS GOOD', 'THE CORE IS IN. IT KNOWS WHERE NORTH IS. ALL OF THEM', 'THAT IS EVERYTHING. COME AND SEE WHAT WE HAVE DONE TO YOUR SHIP']
export const part = {
  limit: 1e6, late: '', get call() { return ['TWO RINGS, A CORE AND SOMETHING TO BURN. THAT IS A HYPERDRIVE. THE FIRST RING IS READY FOR YOU', 'THE SECOND RING HAS TO BE COLD. THEY MADE IT IN THE ICE', 'THE CORE CAME OUT OF THE LAVA. THEY ARE VERY PROUD OF IT', 'THE FUEL IS FROM THE CLOUDS. IT IS THE LAST THING WE NEED'][career.job.at.w - 1] },
  find(f) { have = false; mark.copy(f.pos).setY(f.pos.y + 3000); return { name: 'MOON', p: mark } },
  step(dt, t, f, on, left, alive) {
    const { mark: m } = quest, { w } = career.job.at, up = tag => { m.tag = tag; mark.copy(f.pos).setY(f.pos.y + 3000) }; if (!alive) return
    if (have) { if (aloft(f.pos.y)) return up('HOME'); m.tag = 'HALO'; mark.copy(station.p); if (!(f.landed && f.speed < 4 && onStrip(f.pos))) return; career.data.drive = Math.max(career.data.drive, w); if (w === 4) career.data.ch = 8; write(); return { won: FITTED[w - 1] } }
    if (!aloft(f.pos.y)) return up('MOON'); if (!world.i) { luna.rail(0, mark); mark.y += MOON + 12; m.tag = 'RAILGUN'; return } if (world.i !== w) return up('NOT THIS ONE')
    const b = known().beacon ?? site(0); m.tag = DRIVE[w - 1].toUpperCase(); if (world.card.gas) mark.set(DECK.x, MOON + tide.y + 14, DECK.z); else mark.set(b[0], MOON + lunar(b[0], b[1], MOON) + 14, b[1])
    if (f.landed && f.speed < 4 && flat(f.pos, mark) < (world.card.gas ? 400 : 160)) { have = true; sfx.clunk(); sfx.fanfare(); return { say: PICKED[w - 1] } }
  }, stop: () => [], get have() { return have },
}
// The way to the next world: up to the moon, down its railgun, and a light left wherever it was good to land
let told = 0
const HAIL = ['', 'THERE IS A RED DOT PAST THE MOON. THE GUN CAN REACH IT. WE SHOULD KNOCK FIRST', 'A WHITE MOON WITH HOLES IN IT. SOMETHING IS SHINING OUT OF THEM. GO AND LOOK', 'THIS ONE IS ON FIRE. PARTS OF IT ARE NOT. FIND ME ONE OF THOSE PARTS', 'THERE IS NOTHING TO STAND ON THERE. SO WE THREW SOMETHING. LAND ON THAT']
export const far = {
  limit: 1e6, get call() { return HAIL[career.job.at.w ?? 1] }, late: '',
  find(f) { told = 0; career.data.ch = Math.max(career.data.ch, career.job.at.w > 1 ? 7 : 5); mark.copy(f.pos).setY(f.pos.y + 3000); return { name: 'MOON', p: mark } },
  step(dt, t, f, on, left, alive) {
    const { mark: m } = quest, tell = (n, say) => { if (told < n) { told = n; return { say } } }; if (!alive) return
    if (!aloft(f.pos.y)) { m.tag = 'MOON'; mark.copy(f.pos).setY(f.pos.y + 3000); return }
    if (!world.i) { luna.rail(0, mark); mark.y += MOON + 12; m.tag = 'RAILGUN'; return tell(1, 'LAND ON THE STRIP. I HAVE TURNED THE GUN ROUND FOR YOU') }
    if (world.i !== (career.job.at.w ?? 1)) { m.tag = 'NOT THIS ONE'; mark.copy(f.pos).setY(f.pos.y + 3000); return }
    if (known().beacon) return { won: 'I CAN SEE IT. ONE LIGHT ON A WHOLE WORLD. COME HOME AND TELL ME' }
    if (world.card.gas) { m.tag = 'PLATFORM'; mark.set(DECK.x, MOON + tide.y + 14, DECK.z); return f.landed ? tell(3, 'IT IS HOLDING. LEAVE THE LIGHT ON') : tell(2, 'IT GOES UP AND DOWN A LITTLE. SO WILL YOU') }
    if (world.card.hollow && !under(f.pos.y)) { const n = Math.round(f.pos.x / GAP - .5), k = Math.round(f.pos.z / GAP - .5); m.tag = 'OPENING'; mark.set((n + .5) * GAP, MOON + ROOF, (k + .5) * GAP); return tell(2, 'THERE IS LIGHT COMING OUT OF THAT HOLE. FLY IN') }
    const h = Math.max(60, f.pos.y - MOON - lunar(f.pos.x, f.pos.z, f.pos.y)), k = Math.min(400, h) / Math.max(20, f.speed); mark.set(f.pos.x + f.vel.x * k, 0, f.pos.z + f.vel.z * k); mark.y = MOON + lunar(mark.x, mark.z, f.pos.y) + 14; m.tag = f.landed ? 'HERE' : 'ANYWHERE'
    return f.landed ? tell(3, 'YOU ARE STANDING ON IT. LEAVE THE LIGHT ON. THAT IS WHERE HOME WILL BE') : tell(2, 'KEEP IT IN THE MIDDLE OF THE GLASS. THE CARD FILLS ITSELF IN. THEN LAND ANYWHERE FLAT')
  }, stop: () => [],
}
// Three pictures from the air and a landing at the light. It starts there, too: see camp() in main.js
let shots = 0, places = []
export const survey = {
  limit: 1e6, call: 'THE GROUND THERE HAS NEVER BEEN TIRED. TAKE THREE PICTURES. LOW ONES', late: '',
  find() {
    const [x, z] = known(1).beacon ?? site(0), d = career.data.day; shots = 0; places = [0, 1, 2].map(i => { const a = hash(d, i, 641) * 1.6 + i * 2.1, r = 1500 + hash(d, i, 642) * 1700; return [x + Math.sin(a) * r, z + Math.cos(a) * r] })
    mark.set(places[0][0], MOON + lunar(...places[0]) + 40, places[0][1]); return { name: 'PICTURE 1', p: mark }
  },
  step(dt, t, f, on, left, alive) {
    if (!on || !alive || !world.i) return; const { mark: m } = quest, b = known().beacon ?? site(0), to = places[shots] ?? b; mark.set(to[0], MOON + lunar(...to) + 40, to[1]); m.tag = shots < 3 ? 'PICTURE ' + (shots + 1) : 'THE LIGHT'
    if (shots > 2) return f.landed && f.speed < 4 && flat(f.pos, mark) < 420 ? { won: 'GOOD GROUND. RED GROUND. I AM PUTTING THESE ON MY WALL' } : undefined
    if (flat(f.pos, mark) < 170 && f.pos.y - mark.y < 260) { shots++; sfx.notch(); sfx.snap(); return { say: ['ONE. LOVELY. A BIT LOWER NEXT TIME', 'TWO. IS THAT DUST GOING UP', 'THREE. NOW COME DOWN BY THE LIGHT'][shots - 1] } }
  }, stop: () => [],
}
// The Heron starts on the platform, drinks under the cloud tops and brings it back
export const scoop = {
  limit: 1e6, call: 'THE GOOD STUFF IS UNDER THE CLOUD TOPS. OPEN THE MOUTHS AND GO DOWN. NOT TOO FAR DOWN', late: '',
  find() { told = strange.fill = 0; mark.set(0, MOON - 300, -2200); return { name: 'CLOUDS', p: mark } },
  step(dt, t, f, on, left, alive) {
    if (!on || !alive || !world.card?.gas) return; const full = strange.fill >= 1; quest.mark.tag = full ? 'PLATFORM' : `TANKS ${Math.floor(strange.fill * 100)}`
    if (full) mark.set(DECK.x, MOON + tide.y + 14, DECK.z); else mark.set(f.pos.x + f.vel.x * 6, MOON - 420, f.pos.z + f.vel.z * 6)
    if (full && f.landed && f.speed < 4) return { won: 'FULL TO THE TOP. IT SMELLS OF EGGS. IT IS PERFECT' }
    if (full && told < 1) { told = 1; return { say: 'THAT IS ALL SHE HOLDS. COME BACK UP' } }
  }, stop: () => [],
}
