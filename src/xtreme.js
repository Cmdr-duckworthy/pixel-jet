// The quest of the DeLorean Xtreme. The car is found with most of its gear dead. Six bosses in six other times each have a part of it, and each is beaten with the part won before.
// Each step: a sign that something is wrong with the world, the way in, the boss (lose, and it starts again at once), and the part. Only in free flight by yourself. main.js calls stepXtreme() once per step
import * as THREE from 'three'
import { clock, setClock, scene } from './render.js'
import { Build } from './jet.js'
import { glowing } from './heavy.js'
import { surface, swapWorld, turnSeason, clearing, detail } from './world.js'
import { height } from './height.js'
import { seasonCode } from './season.js'
import { saved, save } from './touch.js'
import { odd } from './odd.js'
import { at as railAt } from './rail.js'
import { kit, armFor, glare, say, bang, puff, spark, jolt, buzz, hooks, player } from './fx.js'
import { speak } from './radio.js'
import { tempo } from './tempo.js'
import { quest, drop } from './quests.js'
import { setHeat } from './heat.js'
import { train, burning, burn } from './nighttrain.js'
import { flock } from './flock.js'
import { rustfleet } from './rustfleet.js'
import { drain } from './drain.js'
import { moon } from './hollowmoon.js'
import { lastcar } from './lastcar.js'
import { life } from './life.js'
import { sky } from './clouds.js'
import * as sfx from './audio.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = a => (Math.random() - .5) * 2 * a, { hypot, min, max, sin } = Math, a = V(), b = V()
const VOICE = 'NO CALLSIGN' // whoever this is, they know what is about to happen
const won = kit.won = () => saved.tally?.xpart ?? 0
const BOSS = [
  { ...lines('RIGHT, SIXTY WAGONS. START FROM THE BACK. BREAK ONE AND EVERYTHING BEHIND IT COMES OFF TOO', 'WATCH THAT GUN, IT KICKS. I LOST A TOOTH THE FIRST TIME', 'BIG GUN AND OVERDRIVE'), it: train, name: 'THE NIGHT TRAIN' },
  { ...lines("THEY'RE ALL PLANES YOU SHOT DOWN. YEAH, I KNOW. GO FOR THE LIGHT IN THE MIDDLE", "THEY'LL FLY FOR YOU NOW, SIXTEEN AT A TIME. IT'S WEIRD, BUT USE THEM", 'THE FLOCK IS YOURS'), it: flock, name: 'THE FLOCK' },
  { ...lines("THE SEA'S JUST GONE. IT'S GOT SIXTEEN LOCKS, AND YOU HAVE TO BREAK THEM ALL AT ONCE OR IT WELDS THEM UP AGAIN", 'I USED TO COME FISHING HERE, YOU KNOW', 'STORM AND OVERDRIVE FOUR'), it: rustfleet, name: 'THE RUST FLEET' },
  { ...lines('THIS USED TO BE A CITY. IT GROWS IF YOU SHOOT IT, SO WAIT TILL IT BREATHES IN, THEN GIVE IT A WHOLE STORM', "YOU'VE GOT A PIECE OF IT NOW. BE CAREFUL WHERE YOU POINT THAT", 'POTHOLE. AND THE SKY IS OPEN'), it: drain, name: 'THE DRAIN' },
  { ...lines("THAT'S NOT THE MOON, AND IT'S AIMING AT YOUR RUNWAY. OPEN A POTHOLE IN FRONT OF THE SHELL", 'WELL, THE TIDES ARE GOING TO BE A MESS FOR A WHILE', 'BLUE SHIELD. AND OTHER STARS'), it: moon, name: 'THE MOON' },
  { ...lines("LAST ONE. YOU KNOW THAT CAR, IT'S YOURS. NOTHING GETS THROUGH ITS SHIELD EXCEPT ITSELF", "YOU'VE PROBABLY WORKED IT OUT. I'M YOU, A FEW YEARS ON. LOOK AFTER THE CAR. AND THE TOOTH", 'THE SHIELD. THE WHOLE CAR. ALL OF IT'), it: lastcar, name: 'THE LAST CAR' },
]
function lines(hello, bye, part) { return { hello, bye, part } }
const AGAIN = ["NO, THAT'S NOT HOW IT WENT. GO AGAIN", 'YEAH, THAT ONE HURT ME AS WELL. GO AGAIN', 'YOU DO GET IT IN THE END, I PROMISE. KEEP GOING']
// on: a boss is there. n: which one. pick: the next one is this one, once more. bolt: seconds since the part went on. mark: where to go, for the HUD, or null. task: the step that is on, for the HUD: its name, n steps done of of, goal in words, bar 0 to 1, hot: now or never
export const xtreme = { on: false, n: 0, pick: null, bolt: 0, mark: null, task: null, get boss() { return BOSS[xtreme.n].it }, BOSS, won }
let back = null, day = 0, tries = 0, talk = 0, told = -1, spoke = [], flash = 0, seen = false, tracks = null, path = null, wait = 6, had = 100, calm = 0, hard = 0, way = [], ticks = 0 // hard: how often this one has been beaten since the car was finished. way: where the player has just been, 12 seconds of it
// How close the way in is, 0 to 1, for the green lamps in the cockpit. From halfway on nobody rings
const near = d => { kit.near = min(1, max(0, (6300 - d) / 5400)); if (quest.hush = kit.near >= .5 && quest.stage !== 'go') if (quest.stage === 'ring') drop(); return kit.near }
const flat = (p, x, z) => hypot(p.x - x, p.z - z)
const hear = (text, after = 0, who = VOICE) => spoke.push({ text, after, who })

// The first sign: two lines of fire from the hollow rock into the nearest railway tunnel
const MOUTH = 1348, lay = () => {
  const { ROCK } = odd, m = railAt(MOUTH), way = new THREE.CatmullRomCurve3([[ROCK.x, ROCK.z], [ROCK.x - 40, ROCK.z + 230], [2250, -5760], [1500, -5660], [600, -5740], [-180, -5800], [m[0] - 18, m[2] - 150], [m[0], m[2]], railAt(MOUTH + 3).filter((_, i) => i !== 1)].map(([x, z]) => V(x, 0, z)), false, 'centripetal')
  path = way.getSpacedPoints(330); tracks = burning(path.map(p => [p.x, max(0, height(p.x, p.z)) + .4, p.z]), 1.6, 2.6)
}
// The second: a wreck that gets up and flies off to where the others are. Behind it and low, or it sees you
const ghost = { on: false, p: V(), v: V(), q: new THREE.Quaternion(), t: 0, seen: 0 }, M = new THREE.Matrix4(), O = V(), UP = V(0, 1, 0), GONE = 26 // seconds behind it
let wet = false // over water there is none to follow
function trail(dt, f) {
  const g = ghost, d = g.p.distanceTo(f.pos)
  if (!g.on) {
    if ((wait -= dt) > 0 || f.landed || f.speed < 40) return
    a.set(f.vel.x, 0, f.vel.z).normalize(); g.p.copy(f.pos).addScaledVector(a, 620); g.p.y = max(0, surface(g.p.x, g.p.z)) + 1; if (wet = g.p.y <= 1) { wait = 2; return } // not out of the sea
    Object.assign(g, { on: true, t: 0, seen: 0 }); g.v.set(0, 0, 0); g.q.setFromEuler(new THREE.Euler(.3, Math.random() * 6, .7)); sfx.creak(1); hear(told < 1 ? "YOU SHOT THAT ONE DOWN, DIDN'T YOU? LOOK, IT'S GETTING UP" : "THERE'S ANOTHER ONE"); wet = false; if (told < 1) hear("GET IN BEHIND IT AND STAY LOW. DON'T LET IT SEE YOU", .5); told = 1; return
  }
  g.t += dt; const fast = min(150, max(95, f.speed * .96)), floor = max(0, surface(g.p.x + g.v.x, g.p.z + g.v.z), surface(g.p.x, g.p.z)); if (g.t < 3) { if (g.t > 1) g.v.y += 14 * dt; if (Math.random() < .3) puff(g.p.x, g.p.y - 2, g.p.z, 7, 1.6, 0xcfada1, 3) }
  else { a.set(f.vel.x, 0, f.vel.z).normalize(); if (g.t < 5) b.copy(a); else b.set(g.v.x, 0, g.v.z).normalize(); const w = sin(g.t * .4) * .5 * dt; b.set(b.x - b.z * w, 0, b.z + b.x * w).multiplyScalar(fast * (d > 700 ? .7 : d < 200 ? 1.25 : 1)); b.y = (floor + 62 - g.p.y) * 1.2; g.v.lerp(b, dt * 1.6) }
  g.p.addScaledVector(g.v, dt); if (g.v.lengthSq() > 200) { M.lookAt(O, a.copy(g.v), UP); g.q.slerp(new THREE.Quaternion().setFromRotationMatrix(M), dt * 2.5) } if (Math.random() < .5) puff(g.p.x, g.p.y, g.p.z, 4, 1.8, 0x3a3042, 2)
  const high = f.pos.y - max(0, surface(f.pos.x, f.pos.z)) > 190 || d < 45; g.seen = max(0, g.seen + (high && g.t > 8 ? dt : -dt)); if (g.seen > 1.2 && g.seen - dt <= 1.2) hear("GET LOWER, IT'S LOOKING ROUND!")
  if (g.seen > 5 || d > 1700) { g.on = false; flock.lone.hide(); bang(g.p.clone(), 26, false); wait = 9; hear(d > 1700 ? "YOU LOST IT. IT'S FINE, THERE'S MORE OF THEM" : "IT SAW YOU. IT'S FINE, THERE'S MORE OF THEM"); return }
  if (g.t > GONE) { g.on = false; flock.lone.hide(); hooks.boss() }
}

// The other four: a burning ring where something is missing, and a word about where. Through it, and it begins
const GATES = { 2: { p: [1450, 34, -2900], tag: 'THE LEAK', say: "SOMETHING'S PULLED THE PLUG OUT OF THE SEA. IT'S EAST OF THE CITY, FLY INTO IT" }, 3: { p: [100, 150, -2900], flat: true, tag: 'THE GAP', say: "THERE'S HOUSES GOING MISSING IN THE CITY. THERE GOES ANOTHER ONE. GET IN THERE" }, 4: { p: [0, 900, -700], flat: true, tag: 'THE MOON', say: 'DOES THE MOON LOOK TOO BIG TO YOU? GO UP AND HAVE A LOOK' }, 5: { p: [0, 70, -500], tag: 'HOME', say: 'ALL THE CLOCKS HAVE STOPPED. GO HOME, QUICK AS YOU CAN' } }, WIDE = 48
let ring = null
function gate(t, f, n) {
  if ((wait -= 1 / 60) > 0) return; const { p, flat: lies, tag, say: line } = GATES[n], [x, y, z] = p
  if (!ring) { const b = new Build(); for (let i = 0; i < 28; i++) for (const [r, q, c] of [[.86, .93, 0xfffdf5], [.93, 1, 0xffc860], [1, 1.12, 0xe07060]]) { const u = i / 28 * 6.2832, w = (i + 1) / 28 * 6.2832, k = r === 1 ? 1 + (i * 7 % 5) * .04 : 1; b.poly([[sin(u) * r, Math.cos(u) * r, 0], [sin(w) * r, Math.cos(w) * r, 0], [sin(w) * q * k, Math.cos(w) * q * k, 0], [sin(u) * q * k, Math.cos(u) * q * k, 0]], c) } ring = new THREE.Mesh(b.mesh().geometry, glowing); scene.add(ring) }
  ring.visible = f.pos.distanceTo(a.set(x, y, z)) < 2700; ring.position.copy(a); ring.scale.setScalar(WIDE); ring.rotation.set(lies ? Math.PI / 2 : 0, lies ? 0 : Math.atan2(f.pos.x - x, f.pos.z - z), t * .8, 'YXZ'); xtreme.mark = { p: a.clone(), tag, boss: true }; if (near(f.pos.distanceTo(a)) >= .5) next(lies ? y > 400 ? 'FLY UP THROUGH THE RING' : 'DIVE THROUGH THE RING' : 'FLY THROUGH THE RING'); if (told < n) { told = n; hear(line, 1) }
  if (ring.visible && Math.random() < .5) { const w = Math.random() * 6.28, c = Math.cos(w) * WIDE, s = sin(w) * WIDE; if (n === 2) puff(x + c, 3, z + s, 16, 2.4, 0xdbe4ee, 14); else spark(x + c, y + (lies ? 0 : s), z + (lies ? s : 0), R(9), 10, R(9), { size: 1.8, life: 1, color: 0xffc860 }) }
  if (f.pos.distanceTo(a) < WIDE) hooks.boss()
}

// From the sign, or once more after a crash. Says where the car begins
export function startXtreme(f) {
  if (xtreme.on) { xtreme.boss.stop(); tries++ } else { day = clock.t; xtreme.on = true; tries = 0; xtreme.n = xtreme.pick ?? min(won(), BOSS.length - 1) }
  xtreme.pick = null; hard = won() < BOSS.length ? 0 : 1 + (saved.tally[AGAINST(xtreme.n)] ?? 0); way = []; const { it, hello } = BOSS[xtreme.n]
  drop(); setHeat(0); kit.fight = true; kit.at = xtreme.n; armFor(67, f); xtreme.bolt = 0; back?.(); clearing.at = it.bare; life.dry = !!it.dry; clock.moonless = sky.clear = !!it.clear; back = swapWorld([]); turnSeason(it.season); setClock(it.clock); spoke = []; radioOff(); flash = detail.calm ? .5 : 1; sfx.sonic(); jolt(1); buzz(120, 1); xtreme.mark = xtreme.task = null; hide()
  hear(tries ? AGAIN[(tries - 1) % AGAIN.length] : hard ? "BACK AGAIN? CAREFUL, IT'S BEEN PRACTISING" : hello, 1.2); return it.start(f, tries > 0)
}
const AGAINST = n => 'xagain' + 'abcdef'[n]
const radioOff = () => { talk = 0 }
const hide = () => { if (tracks) tracks.visible = false; if (ring) ring.visible = false; if (ghost.on) { ghost.on = false; flock.lone.hide() } }
// Back to today, with the world as it was. f: also gives the car all its gear again
export function stopXtreme(f) {
  hide(); xtreme.mark = xtreme.task = null; spoke = []; if (!xtreme.on) return
  BOSS[xtreme.n].it.stop(); xtreme.on = false; xtreme.bolt = 0; kit.fight = false; player.guard = 1; clearing.at = null; life.dry = clock.moonless = sky.clear = false; back?.(); back = null; turnSeason(seasonCode(saved.season)); setClock(day); glare.k = flash = 0; wait = 40; seen = false; if (f?.spec.wild) armFor(67, f)
}
export function stepXtreme(dt, t, f, alive, on) { // on: in the Xtreme, in free flight by yourself, low enough to see the ground
  if (flash > 0) { flash = max(0, flash - dt * .8); glare.k = flash ** 1.5 }
  kit.near = on && won() < BOSS.length ? +xtreme.on : null; quest.hush = false
  if (!on) return stopXtreme(f)
  if (spoke.length && (talk -= dt) <= 0) { if (spoke[0].after > 0) { spoke[0].after -= dt; talk = 0 } else { const s = spoke.shift(); speak(s.who, s.text); talk = s.text.length / 26 + 2.4 } }
  if (!xtreme.on) return sign(dt, t, f, alive)
  const { it, bye, part } = BOSS[xtreme.n]; setClock(it.clock); player.guard = max(.25, .5 + min(1, hard * .15) - tries * .08) // a little kinder after every crash, and harder every time it has been beaten
  if (player.hp < had) calm = 0; else if ((calm += dt) > 1.8 && alive) player.hp = min(100, player.hp + 7 * dt) // left alone, it mends itself
  had = player.hp
  xtreme.mark = xtreme.task = null
  if (xtreme.bolt) { // the part comes flying and bolts itself on
    const u = xtreme.bolt += dt, k = Math.floor(u / .28); if (u < 2 && k !== Math.floor((u - dt) / .28)) { sfx.ratchet(); if (k % 2) sfx.clunk(); jolt(.25); buzz(25); for (let i = 0; i < 9; i++) spark(f.pos.x + R(2), f.pos.y + 1, f.pos.z + R(2), f.vel.x + R(26), f.vel.y + Math.random() * 22, f.vel.z + R(26), { size: .9, life: .7, color: i % 2 ? 0x9fdcff : 0xffd070, g: 30 }) }
    if (u >= 2 && u - dt < 2) { hooks.feat('xpart', xtreme.n + 1, true); if (hard) hooks.feat(AGAINST(xtreme.n)); save(); kit.at = max(kit.at, xtreme.n + 1); armFor(67, f); say(hard ? 'BEATEN AGAIN' : part); sfx.gate(4); sfx.fanfare(); jolt(1.2); buzz(150, 1); if (!hard) { hear(bye, 0, xtreme.n === 5 ? 'YOU' : VOICE); if (xtreme.n === 5) hear("THEY'RE ALL UP FOR A REMATCH, BY THE WAY. YOU PICK ONE WHERE YOU PICK THE CAR", .5, 'YOU') } }
    if (u > 8.5 && alive) { hooks.home2day(); return } return
  }
  if (f.pos.distanceTo(a.set(it.at.x, f.pos.y, it.at.z)) > it.far) { say('NO WORRIES, MAYBE LATER'); return hooks.home2day() }
  if (alive && !it.over && ticks++ % 15 === 0) { way.push(f.pos.x, f.pos.y, f.pos.z); if (way.length > 144) way.splice(0, 3) }
  const r = it.step(dt * (1 + min(.6, hard * .08)), t, f, alive); if (!it.over && !r?.won) { const s = it.now(f); xtreme.task = { name: BOSS[xtreme.n].name, ...s }; if (s.p) xtreme.mark = { p: s.p, tag: s.tag, boss: true } } if (r?.say) hear(r.say); if (r?.won) { xtreme.bolt = .01; if (way.length === 144 && xtreme.n < 5) { (saved.flights ??= [])[xtreme.n] = keepWay() } }
}
// The end of a won fight, turned so that it begins at 0 going north. The last boss sends it back. shortcut: only on this device, the account does not carry it, and lastcar.js has others for whoever has none
function keepWay() { const [x, y, z] = way, k = way.findIndex((v, i) => i % 3 === 0 && hypot(v - x, way[i + 2] - z) > 25), w = k < 0 ? 0 : Math.atan2(way[k] - x, z - way[k + 2]), c = Math.cos(w), s = sin(w); return way.map((_, i) => { const o = i - i % 3, X = way[o] - x, Z = way[o + 2] - z; return Math.round(i % 3 === 0 ? X * c + Z * s : i % 3 === 1 ? way[i] - y : Z * c - X * s) }).join() }
const next = (goal, bar, hot) => { xtreme.task = { name: `BOSS ${won() + 1}: ${BOSS[won()].name}`, n: won(), of: BOSS.length, goal, bar, hot } } // the way to the next one
function sign(dt, t, f, alive) {
  const n = won(); xtreme.mark = xtreme.task = null; if (!alive || n >= BOSS.length) return hide()
  if (!tempo.free && !ghost.on || quest.stage === 'go' || quest.stage === 'bye' || f.space) { if (tracks) tracks.visible = false; if (ring) ring.visible = false; return }
  if (n > 1) return gate(t, f, n)
  if (n) { if (tracks) tracks.visible = false; trail(dt, f); if (!ghost.on && wet) next('FIND A WRECK OVER LAND'); if (ghost.on) { next(ghost.seen > .4 ? 'LOWER! IT CAN SEE YOU' : 'STAY LOW BEHIND IT', min(1, ghost.t / GONE), ghost.seen > .4); near(900 + 5400 * (1 - ghost.t / GONE)); xtreme.mark = { p: ghost.p, tag: 'DEAD PLANE', boss: true } } return }
  if (!tracks) lay(); burn(t); let best = 1e9, k = 0; for (let i = 0; i < path.length; i += 4) { const d = flat(f.pos, path[i].x, path[i].z); if (d < best) { best = d; k = i } } tracks.visible = best < 3600
  if (told < 0) { told = 0; hear("HEY, THAT'S MY CAR! WELL, IT WILL BE. HALF OF IT DOESN'T WORK YET", 2.5); hear('I LEFT YOU A TRAIL OF FIRE ON THE GROUND. FOLLOW IT', .6) }
  if (best < 260 && !seen) { seen = true; hear('INTO THE TUNNEL, AND KEEP YOUR FOOT DOWN') } if (best > 1800) seen = false
  const m = railAt(MOUTH + 2); a.set(m[0], surface(m[0], m[2]) + 20, m[2]); const close = near(flat(f.pos, m[0], m[2])), there = seen || close === 1; if (there || close >= .5) next(there ? 'INTO THE TUNNEL' : 'FOLLOW THE FIRE'); if (there) xtreme.mark = { p: a.clone(), tag: 'TUNNEL', boss: true }; else { const p = path[k]; xtreme.mark = { p: V(p.x, max(0, height(p.x, p.z)) + 12, p.z), tag: 'FIRE', boss: true } }
  if (flat(f.pos, m[0], m[2]) < 30 && f.pos.y < m[1] + 36 && f.speed > 15) hooks.boss()
}
export function drawXtreme(f) { if (xtreme.on) { const { it } = BOSS[xtreme.n]; if (!it.over || it.over > 0) it.draw(); it.shine(f) } else if (ghost.on) flock.lone.show(ghost.p, ghost.q) }
