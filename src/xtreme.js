// The quest of the DeLorean Xtreme. The car is found with most of its gear dead. Six bosses in six other times each have a part of it, and each is beaten with the part won before. Two of them are here so far.
// Each step: a sign that something is wrong with the world, the way in, the boss (lose, and it starts again at once), and the part. Only in free flight by yourself. main.js calls stepXtreme() once per step
import * as THREE from 'three'
import { clock, setClock } from './render.js'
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
import * as sfx from './audio.js'

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z), R = a => (Math.random() - .5) * 2 * a, { hypot, min, max, sin } = Math, a = V(), b = V()
const VOICE = 'NO CALLSIGN' // whoever this is, they know what is about to happen
const won = kit.won = () => saved.tally?.xpart ?? 0
const BOSS = [
  { ...lines('SIXTY WAGONS. START AT THE BACK. WHATEVER HANGS BEHIND A BROKEN ONE GOES WITH IT', 'THAT GUN KICKS. THE FIRST TIME IT COST YOU A TOOTH', 'BIG GUN AND OVERDRIVE'), it: train },
  { ...lines('YOU KNOW THEM. EVERY SINGLE ONE. NOW SHOOT THE LIGHT', 'THEY FLY FOR YOU NOW. SIXTEEN AT A TIME', 'THE FLOCK IS YOURS'), it: flock },
]
function lines(hello, bye, part) { return { hello, bye, part } }
const AGAIN = ['NO. THAT IS NOT HOW IT WENT. AGAIN', 'I REMEMBER THIS ONE HURTING. AGAIN', 'YOU GET IT IN THE END. I SHOULD KNOW']
// on: a boss is there. n: which one. bolt: seconds since the part went on. mark: where to go, for the HUD, or null
export const xtreme = { on: false, n: 0, bolt: 0, mark: null, get boss() { return BOSS[xtreme.n].it }, BOSS, won }
let back = null, day = 0, tries = 0, talk = 0, told = -1, spoke = [], flash = 0, seen = false, tracks = null, path = null, wait = 6, had = 100, calm = 0
const flat = (p, x, z) => hypot(p.x - x, p.z - z)
const hear = (text, after = 0) => spoke.push({ text, after })

// The first sign: two lines of fire from the hollow rock into the nearest railway tunnel
const MOUTH = 1348, lay = () => {
  const { ROCK } = odd, m = railAt(MOUTH), way = new THREE.CatmullRomCurve3([[ROCK.x, ROCK.z], [ROCK.x - 40, ROCK.z + 230], [2250, -5760], [1500, -5660], [600, -5740], [-180, -5800], [m[0] - 18, m[2] - 150], [m[0], m[2]], railAt(MOUTH + 3).filter((_, i) => i !== 1)].map(([x, z]) => V(x, 0, z)), false, 'centripetal')
  path = way.getSpacedPoints(330); tracks = burning(path.map(p => [p.x, max(0, height(p.x, p.z)) + .4, p.z]), 1.6, 2.6)
}
// The second: a wreck that gets up and flies off to where the others are. Behind it and low, or it sees you
const ghost = { on: false, p: V(), v: V(), q: new THREE.Quaternion(), t: 0, seen: 0 }, M = new THREE.Matrix4(), O = V(), UP = V(0, 1, 0), GONE = 26 // seconds behind it
function trail(dt, f) {
  const g = ghost, d = g.p.distanceTo(f.pos)
  if (!g.on) {
    if ((wait -= dt) > 0 || f.landed || f.speed < 40) return
    a.set(f.vel.x, 0, f.vel.z).normalize(); g.p.copy(f.pos).addScaledVector(a, 620); g.p.y = max(0, surface(g.p.x, g.p.z)) + 1; if (g.p.y <= 1) { wait = 2; return } // not out of the sea
    Object.assign(g, { on: true, t: 0, seen: 0 }); g.v.set(0, 0, 0); g.q.setFromEuler(new THREE.Euler(.3, Math.random() * 6, .7)); sfx.creak(1); hear(told < 1 ? 'YOU SHOT THAT ONE DOWN. LOOK, IT IS GETTING UP' : 'THERE GOES ANOTHER ONE'); if (told < 1) hear('GET BEHIND IT AND STAY LOW. IT MUST NOT SEE YOU', .5); told = 1; return
  }
  g.t += dt; const fast = min(150, max(95, f.speed * .96)), floor = max(0, surface(g.p.x + g.v.x, g.p.z + g.v.z), surface(g.p.x, g.p.z)); if (g.t < 3) { if (g.t > 1) g.v.y += 14 * dt; if (Math.random() < .3) puff(g.p.x, g.p.y - 2, g.p.z, 7, 1.6, 0xcfada1, 3) }
  else { a.set(f.vel.x, 0, f.vel.z).normalize(); if (g.t < 5) b.copy(a); else b.set(g.v.x, 0, g.v.z).normalize(); const w = sin(g.t * .4) * .5 * dt; b.set(b.x - b.z * w, 0, b.z + b.x * w).multiplyScalar(fast * (d > 700 ? .7 : d < 200 ? 1.25 : 1)); b.y = (floor + 62 - g.p.y) * 1.2; g.v.lerp(b, dt * 1.6) }
  g.p.addScaledVector(g.v, dt); if (g.v.lengthSq() > 200) { M.lookAt(O, a.copy(g.v), UP); g.q.slerp(new THREE.Quaternion().setFromRotationMatrix(M), dt * 2.5) } if (Math.random() < .5) puff(g.p.x, g.p.y, g.p.z, 4, 1.8, 0x3a3042, 2)
  const high = f.pos.y - max(0, surface(f.pos.x, f.pos.z)) > 190 || d < 45; g.seen = max(0, g.seen + (high && g.t > 8 ? dt : -dt)); if (g.seen > 1.2 && g.seen - dt <= 1.2) hear('LOWER. IT IS LOOKING ROUND')
  if (g.seen > 5 || d > 1700) { g.on = false; flock.lone.hide(); bang(g.p.clone(), 26, false); wait = 9; hear(d > 1700 ? 'YOU LOST IT. THERE ARE MORE' : 'IT SAW YOU. THERE ARE MORE'); return }
  if (g.t > GONE) { g.on = false; flock.lone.hide(); hooks.boss() }
}

// From the sign, or once more after a crash. Says where the car begins
export function startXtreme(f) {
  const { it, hello } = BOSS[xtreme.on ? xtreme.n : won()]; if (xtreme.on) { it.stop(); tries++ } else { xtreme.n = won(); xtreme.on = true; day = clock.t; tries = 0 }
  drop(); setHeat(0); kit.fight = true; armFor(67, f); xtreme.bolt = 0; back?.(); clearing.at = it.bare; back = swapWorld([]); turnSeason(it.season); setClock(it.clock); spoke = []; radioOff(); flash = detail.calm ? .5 : 1; sfx.sonic(); jolt(1); buzz(120, 1); xtreme.mark = null; hide()
  hear(tries ? AGAIN[(tries - 1) % AGAIN.length] : hello, 1.2); return it.start(f, tries > 0)
}
const radioOff = () => { talk = 0 }
const hide = () => { if (tracks) tracks.visible = false; if (ghost.on) { ghost.on = false; flock.lone.hide() } }
// Back to today, with the world as it was. f: also gives the car all its gear again
export function stopXtreme(f) {
  hide(); xtreme.mark = null; spoke = []; if (!xtreme.on) return
  BOSS[xtreme.n].it.stop(); xtreme.on = false; xtreme.bolt = 0; kit.fight = false; player.guard = 1; clearing.at = null; back?.(); back = null; turnSeason(seasonCode(saved.season)); setClock(day); glare.k = flash = 0; wait = 40; seen = false; if (f?.spec.wild) armFor(67, f)
}
export function stepXtreme(dt, t, f, alive, on) { // on: in the Xtreme, in free flight by yourself, low enough to see the ground
  if (flash > 0) { flash = max(0, flash - dt * .8); glare.k = flash ** 1.5 }
  if (!on) return stopXtreme(f)
  if (spoke.length && (talk -= dt) <= 0) { if (spoke[0].after > 0) { spoke[0].after -= dt; talk = 0 } else { const s = spoke.shift(); speak(VOICE, s.text); talk = s.text.length / 26 + 2.4 } }
  if (!xtreme.on) return sign(dt, t, f, alive)
  const { it, bye, part } = BOSS[xtreme.n]; setClock(it.clock); player.guard = max(.25, .5 - tries * .08) // a little kinder after every crash
  if (player.hp < had) calm = 0; else if ((calm += dt) > 1.8 && alive) player.hp = min(100, player.hp + 7 * dt) // left alone, it mends itself
  had = player.hp
  if (xtreme.bolt) { // the part comes flying and bolts itself on
    const u = xtreme.bolt += dt, k = Math.floor(u / .28); if (u < 2 && k !== Math.floor((u - dt) / .28)) { sfx.ratchet(); if (k % 2) sfx.clunk(); jolt(.25); buzz(25); for (let i = 0; i < 9; i++) spark(f.pos.x + R(2), f.pos.y + 1, f.pos.z + R(2), f.vel.x + R(26), f.vel.y + Math.random() * 22, f.vel.z + R(26), { size: .9, life: .7, color: i % 2 ? 0x9fdcff : 0xffd070, g: 30 }) }
    if (u >= 2 && u - dt < 2) { hooks.feat('xpart', xtreme.n + 1, true); save(); armFor(67, f); say(part); sfx.gate(4); sfx.fanfare(); jolt(1.2); buzz(150, 1); hear(bye); if (won() >= BOSS.length) hear('THE NEXT ONE IS WHERE THE SEA USED TO BE. NOT TODAY', .5) }
    if (u > 8.5 && alive) { hooks.home2day(); return } return
  }
  if (f.pos.distanceTo(a.set(it.at.x, f.pos.y, it.at.z)) > it.far) { say('ANOTHER TIME THEN'); return hooks.home2day() }
  const r = it.step(dt, t, f, alive); if (r?.say) hear(r.say); if (r?.won) xtreme.bolt = .01
}
function sign(dt, t, f, alive) {
  const n = won(); xtreme.mark = null; if (!alive || n >= BOSS.length) return hide()
  if (!tempo.free && !ghost.on || quest.stage || f.space) { if (tracks) tracks.visible = false; return }
  if (n) { if (tracks) tracks.visible = false; trail(dt, f); if (ghost.on) xtreme.mark = { p: ghost.p, tag: 'DEAD PLANE' }; return }
  if (!tracks) lay(); burn(t); let best = 1e9, k = 0; for (let i = 0; i < path.length; i += 4) { const d = flat(f.pos, path[i].x, path[i].z); if (d < best) { best = d; k = i } } tracks.visible = best < 3600
  if (told < 0) { told = 0; hear('THAT IS MY CAR. OR IT WILL BE. HALF OF IT IS DEAD', 2.5); hear('I LEFT FIRE ON THE GROUND FOR YOU. FOLLOW IT', .6) }
  if (best < 260 && !seen) { seen = true; hear('INTO THE TUNNEL. DO NOT LIFT') } if (best > 1800) seen = false
  const m = railAt(MOUTH + 2); a.set(m[0], surface(m[0], m[2]) + 20, m[2]); if (seen) xtreme.mark = { p: a.clone(), tag: 'TUNNEL' }; else { const p = path[k]; xtreme.mark = { p: V(p.x, max(0, height(p.x, p.z)) + 12, p.z), tag: 'FIRE' } }
  if (flat(f.pos, m[0], m[2]) < 30 && f.pos.y < m[1] + 36 && f.speed > 15) hooks.boss()
}
export function drawXtreme(f) { if (xtreme.on) { const { it } = BOSS[xtreme.n]; if (!it.over || it.over > 0) it.draw(); it.shine(f) } else if (ghost.on) flock.lone.show(ghost.p, ghost.q) }
