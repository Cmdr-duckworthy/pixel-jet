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
export const supply = drops('crate', 3, 190, { call: "WE'VE HAD NOTHING GROW FOR A YEAR. CAN YOU DROP US THREE CRATES?", late: "IT'S ALRIGHT, SOME OF US WALKED TO THE NEXT TOWN AND GOT BREAD", hit: "GOT ONE! THERE'S COFFEE IN IT!", miss: "THAT ONE'S STUCK UP A TREE. COME ROUND AGAIN", done: "THAT'S ALL THREE! THANK YOU, REALLY" })
export const jump = drops('diver', 4, 260, { call: "I'VE GOT SIX PEOPLE HERE WHO WANT TO JUMP OUT OF A PLANE. GET FOUR ON TARGET", late: "THEY GOT SICK OF WAITING, LOVE. THEY'VE GONE HOME", hit: "THE FIRST ONE'S DOWN, SHE'S WAVING!", miss: "OH DEAR, THAT ONE'S GOT A LONG WALK BACK", done: "THAT'S ENOUGH ON TARGET. THEY'RE ALREADY ASKING TO GO AGAIN" })
export const haul = {
  limit: 600, call: "IT'S HEAVY, SO TAKE IT STEADY. LAND IT AT THE NEXT AIRSTRIP UP", late: "YOU'RE TOO LATE, THEY'VE LOCKED UP AND GONE HOME",
  find: () => ({ name: 'NORTH STRIP', p: over(place()) }),
  step(dt, t, f, on, left, alive) { if (on && alive && f.landed && f.speed < 4 && baseDist(f.pos.x, f.pos.z) === 0 && flat(strip(f.pos.x, f.pos.z), place()) < 10) return { won: "NOT A MARK ON IT. I'M IMPRESSED, I WON'T LIE" } },
  stop: () => [],
}
export const north = { x: BASE.x, z: strip(0, BASE.z - 6000).z, name: 'the north' }
// Something big that is out there anyway. them(): what it is, now
const hunt = (them, lines) => { let it = null; return { limit: 900, ...lines, find(f) { it = them(f); if (!it) return; mark.set(it.x, (it.y || 0) + 60, it.z); return { name: lines.name, p: mark } }, step(dt, t, f, on) { if (!it.on) return { won: lines.done }; mark.set(it.x, (it.y || 0) + 60, it.z) }, stop: () => [] } }
export const ship = hunt(f => fleet.filter(s => s.on && !s.with).sort((a, b) => flat(a, f.pos) - flat(b, f.pos))[0], { name: 'WARSHIP', call: "THERE'S A WARSHIP OUT THERE, NO FLAG ON IT. GO AND SINK IT", late: 'IT GOT AWAY. WHAT WERE YOU DOING?', done: "YES! DID YOU SEE IT GO DOWN? WE'RE SPLITTING THAT, IT WAS MY TIP" })
export const airship = hunt(() => giants.zep.on && giants.zep, { name: 'AIRSHIP', call: "THERE'S A MASSIVE AIRSHIP IN MY WAY. GET RID OF IT FOR ME", late: "IT'S GONE. YOU MISSED IT", done: 'HA! I SAW THAT COME DOWN FROM HERE!' })
export const warTrain = hunt(() => giants.train.on && giants.train, { name: 'WAR TRAIN', call: "IT'S GOT A LOT OF GUNS BUT IT'S STUCK ON RAILS. COME AT IT FROM THE SIDE", late: 'IT GOT THROUGH. NEVER MIND, EH', done: 'OKAY, THAT WAS REALLY GOOD. ANNOYING' })
// The rocket's jobs are over when the booster is home. What it took up shows itself afterwards, see rocket.js
const lift = (lines, then = () => {}) => ({ limit: 1e6, ...lines, find(f) { mark.copy(padAt(f.pos)).setY(padAt(f.pos).y + 70); return { name: 'LAUNCH PAD', p: mark } }, step(dt, t, f, on) { if (on && f.stage === 4) { then(); return { won: lines.done } } }, stop: () => [] })
export const sat = lift({ call: "THIS ONE'S FOR A CUSTOMER. PUT IT IN ORBIT AND BRING MY BOOSTER BACK, PLEASE", late: '', done: "WE'VE GOT A SIGNAL! IT'S WORKING!" })
export const build = lift({ call: "OKAY, THIS ONE'S OURS. I'M A BIT NERVOUS. TAKE HER UP", late: '', done: "THE BOOSTER'S DOWN. NOW LOOK UP, LOOK!" }, () => { career.data.up++; write() })
export const dock = {
  limit: 1e6, call: "THEY'RE NEARLY OUT OF COFFEE ON HALO AND IT'S GETTING UGLY. CAN YOU HURRY?", late: '', find: () => ({ name: 'HALO', p: mark.copy(station.p) }),
  step(dt, t, f, on) { mark.copy(station.p); if (on && f.landed && f.speed < 4 && onStrip(f.pos)) return { won: "I CAN SEE YOU OUT THE WINDOW! HI! YOU'RE UPSIDE DOWN!" } }, stop: () => [],
}
// A module for a station of their own, docked by hand from the arms of the Mule. at: { w: which place, k: which module }
export const join = {
  limit: 1e6, call: "IT'S ON YOUR ARMS NOW. LINE IT UP, GO IN SLOWLY AND LET GO WHEN YOU'RE CLOSE", late: '',
  find() { tow.held = true; const { w, k } = career.job.at; mark.copy(siteOf(w)).add(middle(rebuild(yards()[w])[k])); return { name: 'PORT', p: mark } },
  step(dt, t, f, on, left, alive) {
    const { w, k } = career.job.at, all = rebuild(yards()[w]); tow.ready = false; if (all[k].state) return { won: "IT'S IN! THE LIGHTS JUST CAME ON! OH WELL DONE" }
    if (!alive) return; if (!tow.held) { quest.mark.tag = 'LOAD'; mark.copy(tow.p); return }
    mark.copy(siteOf(w)).add(middle(all[k])); quest.mark.tag = 'PORT'; tow.ready = on && f.pos.distanceTo(mark) < 130 && f.speed < 130
    tow.drop = () => { tow.ready = tow.held = false; all[k].state = 1; setYard(w, save(all)); sfx.clunk(); sfx.ratchet(); sfx.fanfare(); jolt(.5); buzz(60, 1); for (let i = 0; i < 26; i++) puff(mark.x + (Math.random() - .5) * 50, mark.y + (Math.random() - .5) * 50, mark.z + (Math.random() - .5) * 50, 2.4, .8, 0xffe9a0, 14) }
  }, stop: () => { tow.ready = false; return [] },
}
// The six loads for the moon. The first may come down anywhere, and where it does is where the base will be. The last ends with a walk outside, see walk.js
let sent = false
export const moon = {
  limit: 1e6, call: "THIS ONE'S FOR THE MOON, SO JUST KEEP CLIMBING. IT FLIPS OVER HALFWAY, THAT'S NORMAL", late: '',
  find(f) { sent = false; career.data.ch = Math.max(career.data.ch, 4); if (f.spec.tug) tow.held = true; mark.copy(f.pos).setY(f.pos.y + 3000); return { name: 'MOON', p: mark } },
  step(dt, t, f, on, left, alive) {
    const c = career.data, n = c.moon + 1, { mark: m } = quest
    if (walk.on) { mark.copy(walk.goal); m.tag = walk.step ? 'SOCKET' : 'CABLE'; tow.ready = false; return }
    if (sent) { tow.ready = false; return c.moon >= sent ? { won: ["WE'RE ON THE MOON! WE'VE ACTUALLY GOT A SPOT ON THE MOON!", "THE POWER'S ON UP HERE! FIRST THING I DID WAS PUT THE KETTLE ON", "THE STRIP'S FINISHED, SO YOU CAN LAND HERE PROPERLY NOW IF YOU LIKE", "WOW, THOSE RAILS GO ON FOREVER, DON'T THEY", 'TWO OF THEM CAME IN RUSTY BUT THE REST ARE GOOD', "IT'S ON! LAND ON THE STRIP AND YOU CAN TRY IT"][c.moon - 1] } : undefined }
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
const PICKED = ["THAT'S THE FIRST RING. IT'S HEAVIER THAN IT LOOKS. BRING IT TO HALO", "IT'S FREEZING, DON'T TOUCH IT. GET IT TO HALO BEFORE IT WARMS UP, PLEASE", "OKAY, THAT'S THE CORE. PLEASE DON'T SHAKE IT. REALLY, PLEASE DON'T", "TANK'S FULL. KEEP IT AWAY FROM ANYTHING HOT AND BRING IT TO HALO"]
const FITTED = ["THAT'S THE FIRST RING IN! ONE MORE TO GO", "BOTH RINGS ARE IN. THEY'RE HUMMING. I THINK THAT'S GOOD?", "CORE'S IN. EVERY COMPASS IN THE ROOM IS GOING ROUND IN CIRCLES", "THAT'S THE LOT! COME AND SEE WHAT WE'VE DONE TO YOUR SHIP"]
export const part = {
  limit: 1e6, late: '', get call() { return ["SO WE NEED TWO RINGS, A CORE AND FUEL. THAT'S A HYPERDRIVE! THE FIRST RING'S READY", 'THE SECOND RING HAS TO STAY COLD, SO THEY MADE IT OUT ON THE ICE', "THEY'VE GOT THE CORE READY. THEY CAST IT IN LAVA, THEY WON'T STOP TALKING ABOUT IT", "IT'S JUST THE FUEL LEFT NOW. THEY'VE BEEN PULLING IT OUT OF THE CLOUDS"][career.job.at.w - 1] },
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
const HAIL = ['', 'SEE THE RED DOT PAST THE MOON? THE GUN CAN REACH IT. I REALLY WANT TO GO AND LOOK', "THERE'S A WHITE MOON FULL OF HOLES, AND THERE'S LIGHT COMING OUT OF THEM. GO AND SEE", "MOST OF THIS ONE'S ON FIRE. I JUST NEED YOU TO FIND A BIT THAT ISN'T", "THERE'S NO GROUND THERE, IT'S ALL GAS. WE'VE SENT A PLATFORM AHEAD, LAND ON THAT"]
export const far = {
  limit: 1e6, get call() { return HAIL[career.job.at.w ?? 1] }, late: '',
  find(f) { told = 0; career.data.ch = Math.max(career.data.ch, career.job.at.w > 1 ? 7 : 5); mark.copy(f.pos).setY(f.pos.y + 3000); return { name: 'MOON', p: mark } },
  step(dt, t, f, on, left, alive) {
    const { mark: m } = quest, tell = (n, say) => { if (told < n) { told = n; return { say } } }; if (!alive) return
    if (!aloft(f.pos.y)) { m.tag = 'MOON'; mark.copy(f.pos).setY(f.pos.y + 3000); return }
    if (!world.i) { luna.rail(0, mark); mark.y += MOON + 12; m.tag = 'RAILGUN'; return tell(1, "LAND ON THE STRIP. I'VE TURNED THE GUN ROUND FOR YOU") }
    if (world.i !== (career.job.at.w ?? 1)) { m.tag = 'NOT THIS ONE'; mark.copy(f.pos).setY(f.pos.y + 3000); return }
    if (known().beacon) return { won: 'I CAN SEE YOUR LIGHT! COME HOME, I WANT TO HEAR ALL OF IT' }
    if (world.card.gas) { m.tag = 'PLATFORM'; mark.set(DECK.x, MOON + tide.y + 14, DECK.z); return f.landed ? tell(3, "IT'S HOLDING! LEAVE THE LIGHT ON THERE FOR US") : tell(2, 'IT BOBS UP AND DOWN A BIT. YOU GET USED TO IT, APPARENTLY') }
    if (world.card.hollow && !under(f.pos.y)) { const n = Math.round(f.pos.x / GAP - .5), k = Math.round(f.pos.z / GAP - .5); m.tag = 'OPENING'; mark.set((n + .5) * GAP, MOON + ROOF, (k + .5) * GAP); return tell(2, "THERE'S LIGHT COMING OUT OF THAT HOLE. CAN YOU FLY IN?") }
    const h = Math.max(60, f.pos.y - MOON - lunar(f.pos.x, f.pos.z, f.pos.y)), k = Math.min(400, h) / Math.max(20, f.speed); mark.set(f.pos.x + f.vel.x * k, 0, f.pos.z + f.vel.z * k); mark.y = MOON + lunar(mark.x, mark.z, f.pos.y) + 14; m.tag = f.landed ? 'HERE' : 'ANYWHERE'
    return f.landed ? tell(3, "YOU'RE ON IT! YOU'RE STANDING ON IT! LEAVE A LIGHT THERE SO WE CAN FIND IT") : tell(2, 'KEEP IT IN THE MIDDLE OF THE GLASS WHILE IT SCANS. THEN LAND ANYWHERE FLAT')
  }, stop: () => [],
}
// Three pictures from the air and a landing at the light. It starts there, too: see camp() in main.js
let shots = 0, places = []
export const survey = {
  limit: 1e6, call: "NOBODY'S EVER FARMED THAT SOIL. GET ME THREE PHOTOS, AS LOW AS YOU CAN", late: '',
  find() {
    const [x, z] = known(1).beacon ?? site(0), d = career.data.day; shots = 0; places = [0, 1, 2].map(i => { const a = hash(d, i, 641) * 1.6 + i * 2.1, r = 1500 + hash(d, i, 642) * 1700; return [x + Math.sin(a) * r, z + Math.cos(a) * r] })
    mark.set(places[0][0], MOON + lunar(...places[0]) + 40, places[0][1]); return { name: 'PICTURE 1', p: mark }
  },
  step(dt, t, f, on, left, alive) {
    if (!on || !alive || !world.i) return; const { mark: m } = quest, b = known().beacon ?? site(0), to = places[shots] ?? b; mark.set(to[0], MOON + lunar(...to) + 40, to[1]); m.tag = shots < 3 ? 'PICTURE ' + (shots + 1) : 'THE LIGHT'
    if (shots > 2) return f.landed && f.speed < 4 && flat(f.pos, mark) < 420 ? { won: 'OH THIS IS GOOD SOIL! I COULD GROW THINGS IN THIS!' } : undefined
    if (flat(f.pos, mark) < 170 && f.pos.y - mark.y < 260) { shots++; sfx.notch(); sfx.snap(); return { say: ['GOT IT, THANKS! BIT LOWER FOR THE NEXT ONE?', "THAT'S TWO. HANG ON, IS THE DUST GOING UP?", "THAT'S ALL THREE! OKAY, LAND BY THE LIGHT"][shots - 1] } }
  }, stop: () => [],
}
// The Heron starts on the platform, drinks under the cloud tops and brings it back
export const scoop = {
  limit: 1e6, call: 'THE GAS WE WANT IS UNDER THE CLOUD TOPS. OPEN THE SCOOPS AND GO DOWN, JUST NOT TOO FAR', late: '',
  find() { told = strange.fill = 0; mark.set(0, MOON - 300, -2200); return { name: 'CLOUDS', p: mark } },
  step(dt, t, f, on, left, alive) {
    if (!on || !alive || !world.card?.gas) return; const full = strange.fill >= 1; quest.mark.tag = full ? 'PLATFORM' : `TANKS ${Math.floor(strange.fill * 100)}`
    if (full) mark.set(DECK.x, MOON + tide.y + 14, DECK.z); else mark.set(f.pos.x + f.vel.x * 6, MOON - 420, f.pos.z + f.vel.z * 6)
    if (full && f.landed && f.speed < 4) return { won: "THAT'S A FULL TANK! UGH, IT STINKS. IT'S PERFECT" }
    if (full && told < 1) { told = 1; return { say: "YOU'RE FULL, COME BACK UP" } }
  }, stop: () => [],
}
