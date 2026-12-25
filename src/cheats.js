// The cheat page, for getting to a bug fast. A tab of the pause page, opened from Settings or with the ` key. Not in a room with friends.
// It works on the same `game` as the tests do (end of main.js)
import { menu, tab, openMenu } from './touch.js'
import { MOON } from './lunar.js'
import { EDGE } from './flight.js'
import { placeOf, near, habitable, system } from './stars.js'

const $ = id => document.getElementById(id), box = document.querySelector('[data-page=cheats]')
export const cheat = { safe: false, ammo: false, fast: 1, low: false, stats: false }
let game, own = 0, said = ''

// Flying at x, z over whatever world this is, h above the ground
function over(x, z, h) {
  if (!game.f.spec.orbit) game.setRide(14); const f = game.f, gas = game.globe.card?.gas, y = game.globe.i && (gas || game.globe.card.hollow) ? Math.max(h, 1500) : game.lunar(x, z) + h
  f.reset(f.pos.clone().set(x, MOON + y, z), 0); f.wheels = f.landed = false; f.throttle = .5
}
const height = () => cheat.low ? 250 : 15000
function world(id, i) { game.course(null); game.go(id, i); over(0, 3000, height()) }
const GO = {
  Runway() { game.course(null); game.travel(0, 0); game.begin(game.f.pos.clone().set(0, 0, 0)) },
  Space() { if (!game.f.spec.orbit) game.setRide(14); game.travel(0, 0); const f = game.f; f.reset(f.pos.clone().set(0, EDGE * 3, 0), 0); f.wheels = f.landed = false; f.throttle = .5 },
  'Halo station'() { const { station, place } = game.halo; if (!station.built) return 'Halo is not built yet'; if (!game.f.spec.orbit) game.setRide(14); game.travel(0, 0); const f = game.f; f.reset(place(0, f.spec.stand, 300), station.a); f.settle(station.a) },
  Moon() { game.travel(0, 0); game.course(null); over(0, 2500, height()) },
  'World 1': () => world(0, 1), 'World 2': () => world(0, 2), 'World 3': () => world(0, 3), 'World 4': () => world(0, 4),
  'Next star'() { const l = near(game.stars.sky.at || 0), id = l[own++ % l.length]; world(id, Math.max(1, system(id).findIndex((c, i) => i && habitable(id, i)))) },
  'Nearest town'() { const f = game.f.pos; let b, far = 1e9; if (!game.globe.i || !game.settled()) return 'Nobody lives here. Press Settle this world first'; for (let i = -6; i < 7; i++) for (let k = -6; k < 7; k++) { const t = game.townIn(Math.floor(f.x / 2400) + i, Math.floor(f.z / 2400) + k), d = t && Math.hypot(t.x - f.x, t.z - f.z); if (t && d < far) { b = t; far = d } } if (!b) return 'No town near here'; over(b.x, b.z + b.r + 500, 220) },
}
const DO = {
  'Settle this world'() { const { i } = game.globe, id = game.stars.sky.at; if (!i || game.globe.card.gas) return 'Fly to a world with ground first'; const c = { ...game.known(), scan: 7, odd: true, col: 8, hurt: 0, town: 0 }; c.beacon ??= [300, -400]; if (game.career.on) { Object.assign(game.known(), c); game.keep() } else { game.saved.towns = { ...game.saved.towns, [placeOf(id, i)]: c }; game.save() } },
  'Morning': () => game.setClock(500), 'Noon': () => game.setClock(600), 'Sunset': () => game.setClock(150), 'Night': () => game.setClock(300),
  Storm() { const w = game.weather; w.hold = w.hold ? null : 1; return w.hold ? 'Storm on' : 'Storm off' },
  'Wanted: none': () => game.setHeat(0), 'Wanted: 3 stars': () => game.setHeat(3), 'Wanted: 5 stars': () => game.setHeat(5),
  'Enemy jet': () => { game.spawn(game.f) }, 'Phone call': () => game.offer(game.f) ? '' : 'No call to be had here',
  Repair() { game.fx.rearm(game.f) },
  '1,000,000 credits'() { if (!game.career.on) return 'Only in a career'; game.pay(1e6) },
  'Own every plane'() { if (!game.career.on) return 'Only in a career'; const c = game.career.data; for (const v of document.querySelectorAll('#t-pick label:not(.old) [name=pick]')) if (game.planeOf(+v.value) && !c.own.includes(+v.value)) c.own.push(+v.value); game.keep() },
}
const TICKS = { 'No damage': 'safe', 'Endless ammo': 'ammo', 'Land low': 'low', 'Numbers on screen': 'stats' }

export function setupCheats(g) {
  game = g; const legend = (t, l) => { const s = document.createElement('fieldset'); s.innerHTML = `<legend>${t}</legend>`; s.append(...l); return s }
  const button = ([name, f]) => { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { const no = f(); $('q-say').textContent = no || name + ': done'; if (f === GO[name] && !no) menu.close() }; return b }
  const tick = ([name, k]) => { const l = document.createElement('label'); l.innerHTML = `<input type="checkbox">${k === 'low' ? 'Arrive low, not in space' : name}`; l.firstChild.onchange = e => { cheat[k] = e.target.checked; if (k === 'stats') $('q-stats').hidden = !cheat.stats }; return l }
  const fast = document.createElement('label'); fast.innerHTML = '<input type="checkbox">Time runs 5 times faster'; fast.firstChild.onchange = e => { cheat.fast = e.target.checked ? 5 : 1 }
  box.append(legend('Keep on', [...Object.entries(TICKS).map(tick), fast]), legend('Go to', Object.entries(GO).map(button)), legend('Make it so', Object.entries(DO).map(button)))
  $('m-cheats').onclick = open; $('m-log').onclick = () => showLog()
  addEventListener('keydown', e => { if (e.code === 'Backquote' && !e.repeat && !/^(text|textarea)$/.test(e.target.type) && !game.title) menu.open ? menu.dataset.at === 'cheats' && menu.close() : open() })
}
function open() { if (game.net.on) return; document.querySelector('[data-tab=cheats]').hidden = false; $('q-say').textContent = game.career.on ? 'Money, planes and settled worlds stay in your career save.' : ''; menu.open ? tab('cheats') : openMenu('cheats') }
let frames = 0, since = 0
export function stepCheats() { // every step of the game
  if (game.net.on) { cheat.safe = cheat.ammo = false; cheat.fast = 1 } if (cheat.safe) game.fx.player.hp = 100; if (cheat.ammo) game.fx.refill()
}
export function drawCheats(now) { // every picture
  if (!cheat.stats) return; frames++; if (now - since < 500) return; const f = game.f, i = game.renderer.info, s = `${Math.round(frames * 1000 / (now - since))} fps, detail ${game.detail.level}, ${i.render.calls} draws, ${(i.render.triangles / 1000).toFixed(0)}k triangles, ${i.programs.length} shaders\nstar ${game.stars.sky.at}, world ${game.globe.i}, ride ${game.ride}\n${[f.pos.x, f.pos.y, f.pos.z].map(Math.round).join(', ')}, speed ${Math.round(f.speed)}`
  frames = 0; since = now; if (s !== said) $('q-stats').textContent = said = s
}
export function saved() { // no damage: would have been a crash. Up out of it, level, and on
  if (!cheat.safe) return false; const { f } = game; if (f.tank) return true; const v = Math.max(f.speed, 60); f.reset(f.pos.clone().setY(Math.max(f.pos.y, game.surface(f.pos.x, f.pos.z, f.pos.y)) + 60), Math.atan2(f.vel.x, -f.vel.z)); f.vel.setLength(v); f.speed = v; f.throttle = .6; return true
}
