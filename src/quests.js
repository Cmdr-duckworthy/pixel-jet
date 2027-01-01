// Free flight by yourself: now and then a town rings for help. One call at a time, and nothing happens if nobody answers.
// This file runs the calls; comms.js draws the phone. main.js calls stepQuests() once per step.
import { Vector3 } from 'three'
import { scene } from './render.js'
import { Build, makeMat } from './jet.js'
import { box } from './life.js'
import { SIZE, BH, chunks, edits, ground, surface } from './world.js'
import { hamlet } from './roads.js'
import { height, hash, strip, CARRIER } from './height.js'
import { HIGH } from './flight.js'
import { spawn, spawnTank } from './foes.js'
import { heat } from './heat.js'
import { escort, runaway, blaze } from './missions.js'
import { duel } from './rival.js'
import { thief } from './thief.js'
import { tempo } from './tempo.js'
import { rooftop, flood, overboard, ruins } from './winch.js'
import { explode, puff, fire, buzz, jolt, hooks } from './fx.js'
import * as sfx from './audio.js'

const NAMES = ['FERNWICK', 'OAKHOLLOW', 'MAPLETON', 'EMBERLY', 'REDCOMBE', 'ASHFORD', 'BRACKEN', 'THISTLEBY', 'LOWMOOR', 'AMBERDALE', 'HAZELTON', 'WINDLEY', 'CINDERTON', 'LARKFIELD']
export const nameOf = (x, z) => NAMES[Math.floor(hash(Math.floor((x + 45) / SIZE), Math.floor((z + 45) / SIZE), 75) * NAMES.length)]
export const JOBS = { escort, runaway, thief, blaze, duel, rooftop, flood, overboard, ruins } // harrow.js adds its own
export const FIGHTS = ['attack', 'escort', 'runaway', 'thief', 'duel']
const RING = 30, LIMIT = { attack: 150, parcel: 150, wreck: 240, sea: 180 } // seconds to answer, and to get there or get it done
const HOOK = 48, DROP = 140 // how close the jet passes to catch the parcel, and to let it go
// stage: null, 'ring', 'go' once answered, or 'bye' for the last words. mark: where the marker points. left: seconds before they give up
// hold: no calls by themselves, for tests. hush: none now, close to the next boss of the Xtreme. talk: how long the phone stays unfolded. rise, open, push: 0 to 1, how far the phone is up, unfolded and its key pressed
export const quest = { hold: false, hush: false, won: false, stage: null, kind: '', town: null, to: null, mark: { p: new Vector3(), tag: '' }, left: 0, age: 0, text: '', said: 0, talk: 0, count: 0, rise: 0, open: 0, push: 0 }
const flat = (a, b) => Math.hypot(a.x - b.x, a.z - b.z), me = new Vector3()
let plea = '' // other words for a delivery
let next = 0, raiders = [], due = 0, shell = 0, tick = 0, parcel = 0, up = 0, lid = 0, kit = null, crates = null, raft = null, heavy = false, quick = false // parcel: 0 waiting, 1 on board, 2 on its way down
const wait = first => { next = first ? 40 + Math.random() * 50 : 60 + Math.random() * 90 }
wait(true)

// Towns are worked out from the land itself, so one can ring from further away than the world is loaded
const dry = (a, b) => { const n = Math.ceil(flat(a, b) / 60); for (let i = 0; i <= n; i++) if (height(a.x + (b.x - a.x) * i / n, a.z + (b.z - a.z) * i / n) < 3) return false; return true }
function findTown(from, near, far, byRoad, not, r = Math.random()) {
  const cx = Math.floor(from.x / SIZE), cz = Math.floor(from.z / SIZE), n = Math.ceil(far / SIZE), list = []
  for (let i = -n; i <= n; i++) for (let j = -n; j <= n; j++) {
    const h = hamlet(cx + i, cz + j); if (!h || h.houses.length < 5 || edits.get(h.k)?.blocks.size) continue // in ruins: nobody left to call
    const t = { ...h, x: h.x + 45, z: h.z + 45, name: nameOf(h.x, h.z) }, d = flat(t, from)
    if (d > near && d < far && t.name !== not && h.houses.every(b => height(b.x, b.z) > 7) && !(byRoad && !dry(from, t))) list.push(t)
  }
  return list[Math.floor(r * list.length)]
}
// For career mode, which knows before the call. far: how far out the towns can be. byRoad: only where a tank can get to
export function route(from, a, b, far = 2800, byRoad) {
  const town = byRoad ? findTown(from, 400, 2600, true, '', a) : findTown(from, 600, far, false, '', a) ?? findTown(from, 600, far + 1600, false, '', a), to = town && !byRoad && (findTown(town, 1000, 2800, false, town.name, b) ?? findTown(town, 1000, 4400, false, town.name, b))
  return town && (to || byRoad) ? { town, to } : undefined
}
const houses = t => chunks.get(t.k)?.buildings.filter(b => b.alive && b.ny === 1 && flat(b, t) < 120) // undefined while it is too far away to be loaded
const range = f => f.tank ? [400, 1500] : [1000, 2800]

export function offer(f, kind, given) { // given: { town, to } for a parcel, instead of any two towns
  heavy = quick = false; plea = ''; const [near, far] = range(f), kinds = kind ? [kind] : (f.spec.heli ? ['rooftop', 'flood', 'overboard'] : f.tank ? ['attack', 'parcel', 'wreck'] : ['attack', 'parcel', 'wreck', 'sea', 'escort', 'runaway', 'thief', 'blaze']).filter(k => k !== quest.kind).sort(() => Math.random() - .5)
  if (!kind) kinds.sort((a, b) => (FIGHTS.includes(b) - FIGHTS.includes(a)) * (FIGHTS.includes(quest.kind) ? -1 : 1)) // a fight, then something gentler, by turns
  for (const k of kinds) { // the first one there is a place for around here
    let town, to = null, job
    if (JOBS[k]) { if (!(job = JOBS[k].find(f))) continue }
    else if (k === 'sea') { town = adrift(f); to = home(f.pos); if (!town) continue }
    else { town = given?.town ?? findTown(f.pos, near, far, f.tank); if (!town) continue; to = given?.to ?? findTown(town, near, far, f.tank, town.name); heavy = !!given?.heavy; quick = !!given?.quick; plea = given?.call; if (k === 'parcel' && !to) continue }
    Object.assign(quest, { stage: 'ring', kind: k, town, to, age: 0, talk: 0, count: 0, text: '' }); quest.mark.p = job ? job.p : new Vector3(); if (job) quest.mark.tag = job.name; else point(town)
    if (k === 'sea') { quest.mark.p.x += town.off[0]; quest.mark.p.z += town.off[1] }
    raiders = []; due = heavy && k === 'attack' ? 5 : 2 + (Math.random() < .4); shell = 14; parcel = 0; return true
  }
  next = 20; return false
}
// A pilot in a raft, somewhere near where they think they are, and the closest place to bring them
function adrift(f) {
  for (let i = 0; i < 40; i++) {
    const a = Math.random() * 6.3, d = 900 + Math.random() * 1700, x = f.pos.x + Math.sin(a) * d, z = f.pos.z - Math.cos(a) * d
    if ([[0, 0], [160, 0], [-160, 0], [0, 160], [0, -160]].every(([p, q]) => height(x + p, z + q) < -8) && Math.hypot(x - CARRIER.x, z - CARRIER.z) > 700) return { x: x + 80, z, name: 'MAYDAY', off: [(Math.random() - .5) * 600, (Math.random() - .5) * 600] } // 80: deliver() puts a parcel that far beside a town
  }
}
const home = p => { const s = strip(p.x, p.z), ship = Math.hypot(p.x - CARRIER.x, p.z - CARRIER.z) < Math.hypot(p.x - s.x, p.z - s.z); return ship ? { x: CARRIER.x, z: CARRIER.z, name: 'CARRIER' } : { x: s.x, z: s.z, name: 'AIRSTRIP' } }
const point = t => { quest.mark.p.set(t.x, Math.max(0, height(t.x, t.z)) + 30, t.z); quest.mark.tag = t.name }
const speak = s => { quest.text = s; quest.said = 0; quest.talk = s.length / 24 + 5 }
const clock = f => { const way = quest.town ? flat(f.pos, quest.town) + (quest.kind === 'parcel' ? flat(quest.town, quest.to) : 0) : 0; quest.left = Math.max(1, way / 3600) * (JOBS[quest.kind]?.limit ?? LIMIT[quest.kind]) * (f.tank ? 2 : 1) * (quick ? .5 : 1) }
export function answer(f) { // or, once answered, hear it again
  if (!quest.stage) return
  quest.push = 1; sfx.clunk(); buzz(20)
  if (quest.stage !== 'ring') { quest.talk = Math.max(quest.talk, 5); return }
  if (quest.kind === 'today' && !JOBS.today.on) { quest.stage = 'bye'; quest.won = false; quest.age = 0; return speak(JOBS.today.hint) } // that one begins in the red smoke
  quest.stage = 'go'; clock(f)
  speak({ attack: "WE'RE UNDER ATTACK! CAN ANYONE HEAR ME? PLEASE HURRY!", parcel: plea || `HI, CAN YOU TAKE SOMETHING FOR ME? HOOK THE BALLOON AND DROP IT AT ${quest.to?.name}`, wreck: "WE'RE KNOCKING THE OLD TOWN DOWN. IT'S EMPTY, SO GO NUTS", sea: "I HAD TO EJECT, I'M IN THE SEA. LOOK FOR THE ORANGE SMOKE. IT'S REALLY COLD" }[quest.kind] ?? JOBS[quest.kind].call)
}
function finish(won, text) { quest.stage = 'bye'; quest.won = won; quest.age = 0; speak(text); if (won) { sfx.fanfare(); hooks.feat('quest') } else sfx.drain(); tidy(); retreat() }
const tidy = () => { if (kit) kit.o.visible = false; if (JOBS[quest.kind]) raiders = JOBS[quest.kind].stop() }
// Whoever is left flies off, and is gone once out of sight
function retreat() { for (const e of raiders) if (!e.ground && e.hp > 0) { e.away = 1e9; e.out.subVectors(e.p, me).setY(0).normalize().setY(.2) } raiders = [] }
export const giveUp = text => { if (quest.stage) finish(false, text) }
export const drop = () => { if (quest.stage) clear(); quest.rise = quest.open = 0 }
function clear() { if (quest.stage !== 'bye') tidy(); quest.stage = null; quest.mark.plate = false; retreat(); wait() }

const V = new Vector3()
function attack(dt, f, alive) {
  const { town } = quest, here = flat(f.pos, town) < 1500, left = houses(town)
  for (const e of [...raiders]) if (!e.o.visible) raiders.splice(raiders.indexOf(e), 1) // lost sight of them: they come back
    else if (e.hp <= 0 && e.down) { raiders.splice(raiders.indexOf(e), 1); due-- }
  quest.count = due
  if (!due) return finish(true, "THEY'RE GONE! THANK YOU, THANK YOU SO MUCH")
  if (left && tick % 24 === 0 && left.length) { const b = left[tick / 24 % left.length]; puff(b.x + 7, b.y + BH, b.z + 7, 11, 4, 0x3a3042, 12); if (here) fire(b.x + 7, b.y + BH, b.z + 7, 3, 6, .7) }
  if (!here) { quest.left -= dt; return }
  if (alive && !f.landed || f.tank && alive) while (raiders.length < due) { // around the town, not around the player
    const at = V.set(town.x, surface(town.x, town.z) + 60, town.z), o = { id: 0, tank: true, pos: at, q: f.q, mount: { pos: at, q: f.mount.q } }, e = (heavy || Math.random() < .35) && spawnTank(o, 130) || !heavy && spawn(o, 350)
    if (!e) break; if (!raiders.length) sfx.alarm(); raiders.push(e)
  }
  if (!left) return
  if (!left.length) return finish(false, "IT'S ALL GONE. THE WHOLE TOWN'S GONE")
  if (raiders.length && (shell -= dt) <= 0) { shell = 14; const b = left[Math.floor(Math.random() * left.length)]; explode(new Vector3(b.x + 7, b.y + 9, b.z + 7), 13, true, true) }
}

// The parcel hangs from a balloon on a long line, so a jet can catch it on the way past
function makeKit(raft) { // or a pilot in a raft
  const m = makeMat(0xffffff), crate = new Build(), line = new Build(), ball = new Build(), N = 8, at = (i, k) => [Math.cos(i / N * 6.2832) * Math.sin(k / 5 * Math.PI), Math.cos(k / 5 * Math.PI), Math.sin(i / N * 6.2832) * Math.sin(k / 5 * Math.PI)]
  if (raft) { for (const s of [-1, 1]) { box(crate, s * 3, 0, 0, 1.6, 1.6, 7.6, 0xe8803c); box(crate, 0, 0, s * 3, 4.6, 1.6, 1.6, 0xf3e4cf) } box(crate, 0, .8, 0, 1.6, 2, 1.2, 0xa8a060); box(crate, 0, 2.8, 0, 1.2, 1.2, 1.2, 0xf3e4cf, 0x303048) }
  else { box(crate, 0, 0, 0, 5, 4, 5, 0xceb084, 0xb98f63); box(crate, 0, .1, 0, 1, 4.1, 5.2, 0xd9542f); box(crate, 0, .1, 0, 5.2, 4.1, 1, 0xd9542f) } box(line, 0, 0, 0, .5, 1, .5, 0xf3e4cf)
  for (let i = 0; i < N; i++) for (let k = 0; k < 5; k++) ball.poly([at(i, k), at(i + 1, k), at(i + 1, k + 1), at(i, k + 1)], i % 2 ? 0xf3e4cf : 0xd9542f)
  const o = crate.mesh(m), rope = line.mesh(m), balloon = ball.mesh(m); o.add(rope, balloon); o.visible = false; scene.add(o); return { o, rope, balloon }
}
const rig = (long, wide, tall) => { kit.rope.visible = kit.balloon.visible = long > 0; kit.rope.position.y = 4; kit.rope.scale.y = long || 1; kit.balloon.position.y = 4 + long; kit.balloon.scale.set(wide, tall, wide) }
function deliver(dt, t, f, alive) {
  const sea = quest.kind === 'sea'; kit = sea ? raft ??= makeKit(true) : crates ??= makeKit(); const { o } = kit, { town, to } = quest
  if (parcel < 2) quest.left -= dt
  if (parcel === 0) { // at the edge of town
    const x = town.x - 80, z = town.z, y = surface(x, z), far = sea && flat(f.pos, { x, z }) > 750; o.visible = true; o.scale.setScalar(1); o.position.set(x, y, z); o.rotation.set(0, 0, Math.sin(t) * .05); if (sea && tick % 7 === 0) puff(x, 4, z, 7, 5, 0xe8803c, 22)
    if (far) { rig(0, 1, 1); quest.mark.p.set(x + town.off[0], 30, z + town.off[1]); return } // no use sending the line up yet, and the marker only knows roughly where
    if (!kit.rope.visible && sea) { speak("I CAN SEE YOU! MY LINE'S UP, HOOK IT!"); sfx.whoosh() } rig(75, 8, 9.5); quest.mark.p.set(x, y + 78, z)
    if (alive && flat(f.pos, o.position) < HOOK && f.pos.y < y + 125) { parcel = 1; point(to); clock(f); sfx.ratchet(); sfx.clunk(); jolt(.4); buzz(40); speak(sea ? `OH MY GOD! OKAY, TAKE ME LOW OVER THE ${to.name} AND I'LL LET GO` : `YOU'VE GOT IT! FLY LOW OVER ${to.name} TO DROP IT`) }
  } else if (parcel === 1) {
    if (!alive) { parcel = 0; quest.mark.tag = town.name; return speak(sea ? "AND I'M BACK IN THE WATER. I'VE STILL GOT SMOKE, TRY AGAIN" : "YOU DROPPED IT. IT'S ALRIGHT, WE'VE PUT ANOTHER ONE UP") }
    rig(0, 1, 1); o.scale.setScalar(.6); o.position.set(0, f.tank ? 1.5 : -4.2, f.tank ? 4 : 0).applyQuaternion(f.q).add(f.pos); o.quaternion.copy(f.q)
    if (flat(f.pos, to) < DROP && f.pos.y < surface(to.x, to.z) + 260) { parcel = 2; o.rotation.set(0, 0, 0); sfx.clunk(); sfx.whoosh(); buzz(30) }
  } else { // down to the middle of town under a parachute
    o.scale.setScalar(1); rig(9, 6, 3.4); o.position.x += (to.x - o.position.x) * dt; o.position.z += (to.z - o.position.z) * dt; o.position.y -= 26 * dt; o.rotation.z = Math.sin(t * 2) * .12
    if (o.position.y < surface(o.position.x, o.position.z)) { for (let i = 0; i < 6; i++) puff(o.position.x, o.position.y + 1, o.position.z, 5, 1, 0xc4aa80); finish(true, sea ? 'DRY LAND! I OWE YOU A BEER. I OWE YOU ALL THE BEER' : "IT'S HERE, AND NOTHING'S BROKEN! THANK YOU") }
  }
}
function demolish(dt) {
  const left = houses(quest.town); quest.left -= dt; if (!left) return
  quest.count = left.length; if (!left.length) finish(true, "PERFECT, THAT'S THE LOT. SAVED US A MONTH OF WORK")
}

const spring = (x, v, to, dt) => { v += ((to - x) * 160 - v * 17) * dt; return [x + v * dt, v] }
export function stepQuests(dt, t, f, alive, on) { // on: free flight by yourself
  const q = quest; tick++; me.copy(f.pos); if (!['runaway', 'today'].includes(q.kind) || !q.stage || q.stage === 'bye') runaway.rest(dt); duel.rest(dt, t)
  ;[q.rise, up] = spring(q.rise, up, q.stage ? 1 : 0, dt); [q.open, lid] = spring(q.open, lid, q.stage && q.talk > 0 ? 1 : 0, dt); q.push = Math.max(0, q.push - dt * 6)
  if (!on) { if (q.stage) clear(); wait(true); q.rise = q.open = up = lid = 0; return }
  if (!q.stage) { if (heat.stars || q.hold || q.hush || f.pos.y > HIGH) return; next -= dt; const ripe = !f.tank && !f.spec.heli && duel.ripe(dt); if (!tempo.free) return; if (ripe) { if (!offer(f, 'duel')) duel.due = 20 } else if (next <= 0) offer(f); return }
  const was = q.age; q.age += dt; q.talk -= dt
  if (q.said < q.text.length) { const n = Math.floor(q.said / 3); q.said += dt * 24; if (Math.floor(q.said / 3) > n) sfx.beep(210 + Math.random() * 130, .03, .035) } // a voice too far away to make out
  const job = q.stage !== 'bye' && JOBS[q.kind]; let said
  if (job) { if (q.stage === 'go') q.left -= dt; said = job.step(dt, t, f, q.stage === 'go', q.left, alive); if (said?.won || said?.lost) { finish(!!said.won, said.won ?? said.lost); return } q.count = Math.max(0, Math.ceil(said?.count ?? 0)); if (said?.say) speak(said.say); if (said?.tag) q.mark.tag = said.tag; if (said?.go) answer(f) }
  if (q.stage === 'ring') {
    if (Math.floor(was / 2) !== Math.floor(q.age / 2) || !was) { for (let i = 0; i < 4; i++) setTimeout(sfx.beep, i * 75, i % 2 ? 1180 : 940, .05, .05); buzz(35, .2) }
    if (q.age > RING) clear() // nobody picked up: they stop trying
    return
  }
  if (q.stage === 'bye') { if (q.talk <= 0) clear(); return }
  if (q.kind === 'attack') attack(dt, f, alive); else if (q.kind === 'parcel' || q.kind === 'sea') deliver(dt, t, f, alive); else if (!job) demolish(dt)
  if (q.stage === 'go' && q.left <= 0) finish(false, { attack: "WE COULDN'T WAIT ANY LONGER, WE HAD TO RUN", parcel: "DON'T WORRY ABOUT IT, SOMEONE ELSE IS TAKING IT", wreck: "FORGET IT, WE'LL DO IT OURSELVES", sea: "IT'S OKAY, A FISHING BOAT PICKED ME UP" }[q.kind] ?? JOBS[q.kind].late)
}
