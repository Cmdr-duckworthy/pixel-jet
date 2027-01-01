// The radio: towers, towns, pilots and the police have something to say about what you just did. Never advice, only remarks, and only now and then.
import { Vector3 } from 'three'
import { W, H, clock } from './render.js'
import { hudParts, text, px, safe, OY, scale } from './hud.js'
import { SIZE, surface } from './world.js'
import { CITIES, cityAt, cityDist, hash } from './height.js'
import { hamlet } from './roads.js'
import { railNear, HALF } from './rail.js'
import { life } from './life.js'
import { heat } from './heat.js'
import { quest, nameOf } from './quests.js'
import { skies } from './skies.js'
import { fairs } from './fairs.js'
import { MACH } from './sonic.js'
import * as sfx from './audio.js'

const LINES = {
  bridge: ["YOU'RE MEANT TO GO OVER THE BRIDGE, YOU IDIOT", 'DID YOU JUST GO UNDER THE BRIDGE?', "YEAH I SAW THAT. I'M WRITING IT DOWN", 'MY BOSS WANTS TO TALK TO YOU ABOUT THAT BRIDGE'],
  rail: ["THERE'S TRAINS ON THAT, YOU KNOW! GET OUT OF THERE!", "I'VE GOT THE RAILWAY ON THE OTHER LINE, THEY'RE FURIOUS", 'UNDER THE VIADUCT? ARE YOU SERIOUS?'],
  city: ["YOU'RE WAY TOO LOW OVER THE CITY, CLIMB NOW", "AIRCRAFT OVER THE CITY, PULL UP! YOU'RE BETWEEN BUILDINGS", 'CAN YOU NOT DO THAT OVER THE CITY, PLEASE?', "WE'RE GETTING CALLS ABOUT YOU. LIKE, A LOT OF CALLS"],
  town: ['OI! THAT WAS MY WASHING!', "YOU'VE SCARED THE CHICKENS HALF TO DEATH, YOU TOSSER", "YOU DO THAT ONE MORE TIME AND I'M GETTING THE SHOTGUN", "THAT'S MY ROOF YOU JUST TOOK THE TILES OFF!"],
  sonic: ['THE BABY WAS ASLEEP! SHE WAS FINALLY ASLEEP!', 'WHAT THE HELL WAS THAT? MY WINDOWS ARE GONE!', "YEAH, WE HEARD YOU. THE DOG'S UNDER THE BED NOW"],
  plane: ['JESUS, BACK OFF! ARSEHOLE!', "WATCH IT! I'VE ONLY JUST HAD THIS PAINTED", 'WHOA, WHOA, WAS THAT A JET?', "I'VE GOT COFFEE ALL OVER ME NOW, THANKS FOR THAT"],
  balloon: ["I CAN'T STEER THIS THING, MATE! GO AROUND!", "WE'RE TRYING TO HAVE A NICE MORNING UP HERE", 'I WAS PROPOSING! I WAS LITERALLY PROPOSING!'],
  airliner: ["WE'VE GOT 180 PASSENGERS ON HERE, GIVE US SOME ROOM", "YOU'RE WAY TOO CLOSE. PEOPLE ARE THROWING UP BACK HERE", "TOWER, THERE'S SOME LUNATIC IN A JET OFF OUR WING"],
  cut: ["WE'VE LOST POWER, WE'RE GOING DOWN A BIT. STAND BY", 'WE JUST GOT HIT BY LIGHTNING. ALL MY SCREENS ARE OUT'],
  struck: ['BLOODY HELL! ARE YOU STILL THERE?', 'THAT HIT YOU! WE SAW IT FROM HERE! YOU OKAY?'],
  spout: ["YOU DO KNOW THAT'S A TORNADO, RIGHT?", "WE'RE SENDING EVERYONE ELSE ROUND THAT, YOU KNOW", 'LOST YOU ON RADAR FOR A SECOND THERE. YOU ALRIGHT?'],
  ash: ["THAT'S AN ERUPTING VOLCANO. WHY ARE YOU NEAR IT?", "GET OUT OF THAT ASH, IT'LL KILL YOUR ENGINE", "THEY'RE FLYING INTO IT. NO, INTO IT. I DON'T KNOW WHY"],
  land: ['WELCOME BACK. BIT HEAVY ON THE BRAKES THERE', "OH GOOD, YOU'RE ALIVE. DAVE OWES ME TWENTY", "GOOD LANDING. WHAT'S THAT SMELL? IS THAT YOU?"],
  deck: ["WELCOME ABOARD. WATCH YOUR STEP, THE DECK'S WET", 'GOT THE WIRE! NICE ONE!'],
  one: ['OKAY PAL, LAND IT NOW AND WE CAN TALK ABOUT THIS', "THIS IS THE POLICE. LAND THE AIRCRAFT. I WON'T ASK AGAIN"],
  many: ["I NEED EVERYONE WE'VE GOT. YEAH, WAKE THEM UP", "WE'RE DONE WARNING THEM. SHOOT IT DOWN", "IF YOU'VE GOT A SHOT, TAKE IT. TAKE IT!"],
  away: ["I'VE LOST THEM. ANYONE GOT EYES ON? ANYONE?", "ALRIGHT, CALL IT OFF. WE'LL GET THEM NEXT TIME"],
  fair: ['YOU BLEW THE TENT OVER! THERE WERE PEOPLE IN THAT!', "THE KIDS THINK YOU'RE PART OF THE SHOW. DO IT AGAIN!", "THERE'S CHILDREN DOWN HERE! WHAT'S WRONG WITH YOU?"],
  works: ["STOP THE FIREWORKS! STOP! THERE'S A PLANE IN THEM!", "THEY'RE CLAPPING. THEY THINK WE PLANNED THAT"],
}
const TOWERS = ['HARBOUR TOWER', 'SOUTH TOWER', 'WEST TOWER', 'NORTH TOWER'], REST = 11, AGAIN = 50 // seconds between two calls, and before the same thing is worth another remark
export const radio = { who: '', text: '', said: 0, left: 0, rise: 0, LINES }
const heard = new Map(), used = new Map(), last = new Vector3(), low = { city: 0, town: 0 }
let now = 0, rest = 0, fast = false, dark = false, stars = 0, away = 0
export function hear(kind, who = TOWERS[CITIES.indexOf(cityAt(last.x, last.z))]) {
  if (rest > 0 || now - (heard.get(kind) ?? -1e9) < AGAIN || quest.stage === 'ring' || quest.talk > 0) return
  const l = LINES[kind], n = used.has(kind) ? (used.get(kind) + 1) % l.length : Math.random() * l.length | 0; used.set(kind, n); heard.set(kind, now)
  Object.assign(radio, { who, text: l[n], cut: false, said: 0, left: l[n].length / 26 + 3.2 }); rest = radio.left + REST; sfx.dry()
}
export function speak(who, text, cut = false) { // somebody with something of their own to say, now. cut: that is as far as they get
  if (quest.stage === 'ring' || quest.talk > 0) return
  Object.assign(radio, { who, text, cut, said: 0, left: text.length / 26 + (cut ? 1.2 : 3.2) }); rest = radio.left + (cut ? 2 : REST); sfx.dry()
}
const townAt = p => { let best = 115, h = null; const x = Math.floor(p.x / SIZE), z = Math.floor(p.z / SIZE); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { const o = hamlet(x + i, z + j), d = o ? Math.hypot(o.x + 45 - p.x, o.z + 45 - p.z) : 1e9; if (d < best) { best = d; h = o } } return h }
const callsign = k => 'PILOT ' + (10 + Math.floor(hash(k.length, k.charCodeAt(k.length - 1), 198) * 89))
export function stepRadio(dt, f, alive, on) { // on: not in endless mode, where nobody has time to read
  now += dt; rest -= dt; last.copy(f.pos)
  if (radio.left > 0) { radio.left -= dt; if (radio.said < radio.text.length) { const n = Math.floor(radio.said / 4); radio.said += dt * 26; if (Math.floor(radio.said / 4) > n) sfx.beep(260 + Math.random() * 110, .025, .02); if (radio.cut && radio.said >= radio.text.length) sfx.hiss() } }
  if (!on || quest.stage === 'ring' || quest.talk > 0) radio.left = 0
  radio.rise += ((radio.left > 0 ? 1 : 0) - radio.rise) * Math.min(1, dt * 12)
  if (!on) return
  if (heat.stars > stars) { if (heat.stars > 3) hear('many', 'POLICE'); else if (!stars) hear('one', 'POLICE') } else if (!heat.stars && stars && alive) away = 1.5
  stars = heat.stars; if (away > 0 && (away -= dt) <= 0 && alive && !stars) hear('away', 'POLICE')
  for (const q of skies.flying) { const cut = q.o.cut > 0; if (cut && !q.o.told && q.p.distanceTo(f.pos) < 1800) hear('cut', callsign(String(q.k))); q.o.told = cut }
  const { x, y, z } = f.pos, v = f.vel.length(), quick = v > MACH; if (!alive || f.tank || f.landed) { low.city = low.town = 0; fast = quick; return }
  if (f.cut > 0 !== dark) { dark = !dark; if (dark) hear('struck') }
  const up = y - surface(x, z), town = up < 400 ? townAt(f.pos) : null, name = town && nameOf(town.x, town.z)
  if (quick && !fast && up < 700) { if (town) hear('sonic', name); else if (cityDist(x, z) < 900) hear('sonic') } fast = quick
  if (up < 90) { // under something
    if (life.roads.over(x, z, y)) hear('bridge')
    const r = railNear(x, z); if (r && r.d < HALF && y < r.y - 3) hear('rail')
  }
  low.city = up < 60 && v > 80 && cityDist(x, z) < 560 ? low.city + dt : 0; if (low.city > 1.5) hear('city')
  low.town = up < 48 && v > 80 && town ? low.town + dt : 0; if (low.town > .25) hear(fairs.at?.k === town.k ? 'fair' : 'town', name)
  for (const o of life.things) { const near = { plane: 45, balloon: 48, airliner: 95 }[o.kind]; if (near && Math.hypot(o.x - x, o.y + o.h / 2 - y, o.z - z) < near) hear(o.kind, o.kind === 'balloon' ? 'BALLOON' : o.kind === 'airliner' ? 'FLIGHT 204' : callsign(o.k)) }
  if (fairs.show) for (const s of fairs.shells) if (s.w > 0 && s.w < 1.5 && Math.hypot(s.x - x, s.y - y, s.z - z) < 90) hear('works')
}

const wrap = (s, n) => { const out = ['']; for (const w of s.split(' ')) { if ((out.at(-1) + ' ' + w).trim().length > n) out.push(''); out[out.length - 1] = (out.at(-1) + ' ' + w).trim() } return out }
export function drawRadio(inside, tank, touch, shown) { // a strip of tin with a little speaker, low in the middle and out of the way of thumbs
  if (!shown || radio.rise < .03) return
  const k = touch ? 2 : 1, up = W < H, rows = wrap(radio.text, touch ? 26 : 34), w = Math.max(radio.who.length + 1, ...rows.map(r => r.length)) * 4 + 22, h = 11 + rows.length * 7, g = hudParts.g
  const mid = up || !touch ? W / 2 : (safe.l + 105 / scale + safe.r - 225 / scale) / 2, bottom = up ? H * .745 : touch ? safe.b - 6 : inside && !tank ? OY + 268 : H - 14
  const x = Math.round(mid - w * k / 2), y = Math.round(bottom - h * k + (1 - radio.rise) * 10); let left = Math.floor(radio.said)
  g.save(); g.globalAlpha = Math.min(1, radio.rise * 1.2); g.translate(x, y); g.scale(k, k)
  px(0, 0, w, h, '#110f1c'); px(1, 1, w - 2, h - 2, '#39395a'); px(1, 1, w - 2, 1, '#6f6e84'); px(16, 3, w - 19, h - 6, '#110f1c')
  for (let i = 0; i < 4; i++) px(4, 4 + i * 3, 9, 1, '#110f1c'); px(4, h - 4, 2, 2, radio.said < radio.text.length && radio.said % 6 < 4 ? '#ffe9a0' : '#4a2430')
  text(radio.who, 18, 4, '#e8b050'); rows.forEach((r, i) => { text(r.slice(0, Math.max(0, left)), 18, 11 + i * 7 - 1, '#f3e4cf'); left -= r.length + 1 }); g.restore()
}
