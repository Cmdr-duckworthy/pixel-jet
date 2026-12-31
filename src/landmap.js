// The planet map: the ground of whatever world the player is at, seen from above with north at the top, the weather over it, the air races and the markers they put there. The third picture on the map page; chart.js shows it and hands on every touch and key.
import { Vector3 } from 'three'
import { aloft, MOON, lunar } from './lunar.js'
import { EDGE } from './flight.js'
import { CITIES, CITY, CARRIER, VOLCANO, strip, height, cityAt, cityDist, SPAN } from './height.js'
import { COURSES } from './racemap.js'
import { race, best, time, OWN, own, layOwn, track } from './races.js'
import { cover } from './render.js'
import { sky } from './clouds.js'
import { stormAt, weather } from './storm.js'
import { fogAt, spoutAt, wild } from './wild.js'
import { hamlet } from './roads.js'
import { nameOf } from './quests.js'
import { world, landsAt, LANDS } from './worlds.js'
import { placeOf, sky as stars } from './stars.js'
import { known, placeName } from './scan.js'
import { career, marksAt, setMarks, FULL } from './career.js'
import { season } from './season.js'
import { units } from './units.js'
import { shade } from './minimap.js'
import { hudParts, px, disc, line, text } from './hud.js'

const { abs, round, floor, ceil, min, max, hypot, atan2, sin, cos, PI } = Math, INK = '#110f1c', RUST = '#e0603a', CREAM = '#fffdf5', AMBER = '#ffd070', PINK = '#ff8fc8', TEAL = '#7ce0cc', BLUE = '#8fb4ff'
const STEPS = [16, 32, 60, 120, 240, 480], T = 32, title = s => s.toLowerCase().replace(/(^| )./g, c => c.toUpperCase())
export const land = { x: 0, z: 0, span: 60, at: [0, 0], now: () => 0, goal: null, live: () => [] } // goal: the place the way is shown to, { place, x, z, name }. live: what else to draw, [where, its name, colour] each. x, z: the middle of the picture. span: how far one dot is, before it snaps to a step. at: the place that is picked
const l = land, unit = () => STEPS.reduce((a, b) => abs(b - l.span) < abs(a - l.span) ? b : a); let W = 1, H = 1, me = null
export const landed = f => aloft(f.pos.y) ? f.pos.y - MOON < 9000 : f.pos.y < EDGE // is there a planet under them to look at?
const up = () => aloft(me.pos.y), place = () => up() ? world.i ? placeOf(stars.at, world.i) : 5 : 0
export const whereabouts = () => title(placeName(place()))
export function openLand(f) { me = f; l.x = f.pos.x; l.z = f.pos.z; l.at = [l.x, l.z]; l.span = f.pos.y - (up() ? MOON : 0) > 3000 ? 120 : 60 }

const spot = (x, z) => { const u = unit(); return [round(W / 2 + (x - l.x) / u), round(H / 2 + (z - l.z) / u)] }
const back = (x, y) => { const u = unit(); return [l.x + (x - W / 2) * u, l.z + (y - H / 2) * u] }
// The ground is worked out in squares of 32 by 32 dots, nearest the middle first, for a few thousandths of a second per picture, and then kept
const tiles = new Map()
function tile(i, j, u, high) {
  const c = document.createElement('canvas'), g = c.getContext('2d'), img = g.createImageData(T, T), out = new Uint32Array(img.data.buffer); c.width = c.height = T
  for (let y = 0, n = 0; y < T; y++) for (let x = 0; x < T; x++) out[n++] = shade((i * T + x + .5) * u, (j * T + y + .5) * u, u, high)
  g.putImageData(img, 0, 0); return c
}
function ground(g) {
  const u = unit(), X = round(l.x / u - W / 2), Y = round(l.z / u - H / 2), want = [], end = performance.now() + 7, key = `${place()},${season.now},${u},`; px(0, 0, W, H, '#34324e')
  for (let i = floor(X / T); i <= (X + W) / T; i++) for (let j = floor(Y / T); j <= (Y + H) / T; j++) { const c = tiles.get(key + i + ',' + j); if (c) g.drawImage(c, i * T - X, j * T - Y); else want.push([hypot((i + .5) * T - X - W / 2, (j + .5) * T - Y - H / 2), i, j]) }
  if (tiles.size > 700) tiles.clear()
  for (const [, i, j] of want.sort((a, b) => a[0] - b[0])) { const c = tile(i, j, u, up()); tiles.set(key + i + ',' + j, c); g.drawImage(c, i * T - X, j * T - Y); if (performance.now() > end) break }
}
// What the weather is doing. Storms come over the whole country at once, clouds, fog and whirlwinds have a place
const storm = (t = l.now()) => weather.hold ?? stormAt(t), cloud = (x, z) => cover.image.data[(floor(z / 64) & 127) * 128 + (floor((x + sky.drift) / 64) & 127)] / 255 * 1.6 - .83 + storm() * .23 // above 0: a cloud, the same ones that throw the shadows
const held = (at, [x0, z0, x1, z1]) => at[0] > x0 && at[0] < x1 && at[1] > z0 && at[1] < z1 ? [{ x: at[0], z: at[1] }] : [] // for the tests
const fogs = (...box) => wild.hold.fog ? held(wild.hold.fog, box) : fogAt.within(l.now(), ...box).filter(o => o.t > 20 && o.t < 460)
const spouts = (...box) => wild.hold.spout ? held(wild.hold.spout, box) : spoutAt.within(l.now(), ...box).filter(o => o.t > 30 && o.t < 270)
const dusty = (x, z) => { const i = world.card?.ground.indexOf(landsAt(x, z)) ?? -1; return i >= 0 && world.card.mist[i][2] > .4 }
const veil = document.createElement('canvas')
function skies(g, t) {
  const u = unit(), high = up(), w = ceil(W / 2), h = ceil(H / 2); if (high && !world.card?.mist) return
  if (veil.width !== w || veil.height !== h) { veil.width = w; veil.height = h } const v = veil.getContext('2d'), img = v.createImageData(w, h), out = new Uint32Array(img.data.buffer), s = high ? 0 : storm(), white = s > .4 ? 0xe0b4a29e : 0xe0f8f5f6, X = floor(l.x / u / 2 - w / 2), Y = floor(l.z / u / 2 - h / 2), fall = floor(t * 6) // colours the wrong way round, as the canvas keeps them
  if (!high) for (let y = 0, n = 0; y < h; y++) for (let x = 0; x < w; x++, n++) { const c = cloud((X + x) * 2 * u, (Y + y) * 2 * u); if (c > .16 || c > 0 && (X + x + Y + y & 1)) out[n] = s > .4 && ((X + x) * 3 + Y + y - fall) % 7 === 0 ? season.snow ? 0xffffffff : 0xffe0a060 : (X + x + Y + y & 1) || c > .3 ? white : 0 }
  else if (u < 480) for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if ((X + x >> 1) % 3 === 0 && (Y + y >> 1) % 2 === 0 && dusty((X + x) * 2 * u, (Y + y) * 2 * u)) out[y * w + x] = 0xd090c8f0 // blowing dust
  v.putImageData(img, 0, 0); g.drawImage(veil, 0, 0, w * 2, h * 2); if (high) return
  const box = [...back(-20, -20), ...back(W + 20, H + 20)]
  for (const o of fogs(...box)) { const [x, y] = spot(o.x, o.z), r = max(4, round(560 / u)); for (let j = -r; j <= r; j += 2) { const n = round(Math.sqrt(r * r - j * j)); px(x - n + (j & 2), y + j, n * 2, 1, '#cfdbe5') } }
  for (const o of spouts(...box)) { const [x, y] = spot(o.x, o.z); for (let i = 0; i < 6; i++) { const n = 6 - i, k = round(sin(t * 5 + i) * 1.4); px(x - n + k - 1, y - 6 + i * 2, n * 2 + 2, 2, INK); px(x - n + k, y - 6 + i * 2, n * 2, 1, CREAM) } }
}
const pin = (x, y, n, on) => { disc(x, y - 7, 5, INK); disc(x, y - 7, 4, PINK); line(x, y - 3, x, y, INK); text(String(n), x - (n > 9 ? 3 : 1), y - 9, INK); if (on) px(x, y, 1, 1, CREAM) }
const block = (x, y, col, w = 5, h = 5) => { px(x - (w >> 1) - 1, y - (h >> 1) - 1, w + 2, h + 2, INK); px(x - (w >> 1), y - (h >> 1), w, h, col) }
export function drawLand(w, h, g, t) {
  W = w; H = h; const u = unit(), [x0, z0] = back(0, 0), [x1, z1] = back(W, H); ground(g); skies(g, t)
  if (!up()) {
    if (u < 100) for (let i = floor(x0 / 480); i <= x1 / 480; i++) for (let j = floor(z0 / 480); j <= z1 / 480; j++) { const t = hamlet(i, j); if (t) { const [x, y] = spot(t.x, t.z); px(x - 1, y - 1, 3, 3, INK); px(x, y, 1, 1, CREAM) } }
    if (u < 240) for (let x = strip(x0, 0).x; x <= x1 + SPAN; x += SPAN) for (let z = strip(0, z0).z; z <= z1 + SPAN; z += SPAN) block(...spot(x, z), CREAM, 3, 7)
    block(...spot(CARRIER.x, CARRIER.z), BLUE, 3, 7)
    for (const c of CITIES) { const [x, y] = spot(c.x, c.z); block(x, y, AMBER); text(nameOf(c.x, c.z), x, y + 7, CREAM, 1, true) }
  } else { const b = world.i ? known().beacon : [0, 0]; if (b) block(...spot(...b), TEAL, 5, 5) }
  { const [x, y] = spot(me.pos.x, me.pos.z), n = me.vel.lengthSq() > 4 ? atan2(me.vel.x, -me.vel.z) : me.heading ?? me.yaw ?? 0, a = sin(n), b = cos(n); for (const [r, col] of [[6, INK], [4, CREAM]]) for (let i = -r; i <= r; i++) { const w = (i + r) * .5; line(x - a * i - b * w, y + b * i - a * w, x - a * i + b * w, y + b * i + a * w, col) } }
  if (!up()) {
    const [vx, vy] = spot(VOLCANO.x, VOLCANO.z); disc(vx, vy, 3, INK); disc(vx, vy, 2, RUST); if (u < 100) text('VOLCANO', vx, vy + 7, CREAM, 1, true)
    if (!career.on) COURSES.forEach((c, i) => { const [x, y] = spot(...c.at[0]); if (i === start()) dots(c.at, AMBER); flag(x, y); if (u < 100 || i === start()) text(c.name.toUpperCase(), x, y + 5, AMBER, 1, true) })
    if (raceAt() === OWN) dots(marksAt(0), PINK)
  }
  for (const [p, tag, col] of l.live()) { const [x, y] = spot(p.x, p.z); disc(x, y, 3, INK); disc(x, y, 2, col); if (tag && u < 100) text(tag, x, y + 6, col, 1, true) }
  if (goalAt(me)) dots([[me.pos.x, me.pos.z], [l.goal.x, l.goal.z]], CREAM)
  marksAt(place()).forEach(([a, b], i) => pin(...spot(a, b), i + 1, a === l.at[0] && b === l.at[1]))
  const [x, y] = spot(...l.at); for (const a of [-1, 1]) for (const b of [-1, 1]) { px(x + a * 8 - (a > 0 ? 3 : 0), y + b * 8, 4, 1, AMBER); px(x + a * 8, y + b * 8 - (b > 0 ? 3 : 0), 1, 4, AMBER) }
}

// What shows up in the world itself: every marker while it is in sight, and the place the way is shown to with an arrow as well
const NEAR = 260; let pins = [], was = []
const over = (x, z) => up() ? MOON + lunar(x, z) + 45 : max(0, height(x, z)) + (cityDist(x, z) < CITY.r ? 170 : 45)
export function signs(f) {
  me = f; if (!landed(f)) return []
  const p = place(), all = marksAt(p), g = l.goal?.place === p ? l.goal : null; if (was[0] === all && was[1] === p && was[2] === g) return pins
  was = [all, p, g]; pins = all.map(([x, z], i) => ({ p: new Vector3(x, over(x, z), z), tag: '', pin: i + 1, plate: true, shy: true })).filter(s => !g || s.p.x !== g.x || s.p.z !== g.z); if (g) pins.push({ p: new Vector3(g.x, over(g.x, g.z), g.z), tag: g.name.toUpperCase(), pin: all.findIndex(m => m[0] === g.x && m[1] === g.z) + 1 || -1, plate: true }); return pins
}
export const goalAt = f => { me = f; return l.goal && landed(f) && l.goal.place === place() ? l.goal : null }
export function stepGoal(f) { const g = goalAt(f); if (!g || hypot(g.x - f.pos.x, g.z - f.pos.z) > NEAR) return; l.goal = null; return g.name } // there
const aimed = () => goalAt(me) && l.goal.x === l.at[0] && l.goal.z === l.at[1], here = () => hypot(l.at[0] - me.pos.x, l.at[1] - me.pos.z) < NEAR
export const goalWord = () => aimed() ? 'Hide the way' : here() ? 'You are here' : 'Show the way'
export function toggleGoal() { if (aimed()) l.goal = null; else { l.at = l.at.map(round); l.goal = { place: place(), x: l.at[0], z: l.at[1], name: landRows()[0] } } }
// Air races: the one whose start is picked, or else the player's own as soon as there are three markers. Not in a career, where somebody has to ask for one
const start = () => up() || career.on ? -1 : COURSES.findIndex(c => c.at[0][0] === l.at[0] && c.at[0][1] === l.at[1])
export function raceAt() { const i = start(); if (i >= 0 || up() || career.on || marksAt(0).length < 3) return i; if (race.home !== OWN && !race.active) layOwn(marksAt(0)); return OWN }
export const racing = () => race.home >= 0 && !(race.visit && race.last) // still to be flown
export const raceWord = () => racing() ? 'Leave the race' : raceAt() === OWN ? 'Race my markers' : 'Fly this race'
const flag = (x, y) => { px(x - 1, y - 9, 9, 7, INK); px(x - 1, y - 9, 3, 11, INK); px(x, y - 8, 1, 9, CREAM); for (let i = 0; i < 6; i++) for (let j = 0; j < 5; j++) px(x + 1 + i, y - 8 + j, 1, 1, (i >> 1) + (j >> 1) & 1 ? INK : AMBER) }
const dots = (at, col) => { for (let i = 1; i < at.length; i++) { const [x, y] = spot(at[i - 1][0], at[i - 1][1]), [X, Y] = spot(at[i][0], at[i][1]), d = hypot(X - x, Y - y); for (let n = 0; n < min(d, 6000); n += 5) { const a = x + (X - x) * n / d, b = y + (Y - y) * n / d; if (a > -3 && b > -3 && a < W + 3 && b < H + 3) { px(a - 1, b - 1, 4, 3, INK); px(a, b, 2, 1, col) } } } }
const stops = () => [...marksAt(place()), ...up() || career.on ? [] : COURSES.map(c => [c.at[0][0], c.at[0][1]])] // what a tap or the arrow keys catch on

const picked = () => marksAt(place()).findIndex(m => m[0] === l.at[0] && m[1] === l.at[1])
export function pickLand(x, y) { const near = stops().map(m => [min(hypot(spot(...m)[0] - x, spot(...m)[1] - y), hypot(spot(...m)[0] - x, spot(...m)[1] - 7 - y)), m]).sort((a, b) => a[0] - b[0])[0]; l.at = near?.[0] < 9 ? [...near[1]] : back(x, y).map(round) } // a marker close by is meant, or else the ground
export function moveLand(dx, dy) { const u = unit(), [x, y] = spot(...l.at); pickStep(x + dx * 10, y + dy * 10); l.x = min(l.at[0] + (W / 2 - 24) * u, max(l.at[0] - (W / 2 - 24) * u, l.x)); l.z = min(l.at[1] + (H / 2 - 24) * u, max(l.at[1] - (H / 2 - 24) * u, l.z)) }
const pickStep = (x, y) => { const m = stops().find(m => hypot(spot(...m)[0] - x, spot(...m)[1] - y) < 6 && (m[0] !== l.at[0] || m[1] !== l.at[1])); l.at = m ? [...m] : back(x, y).map(round) }
export const dragLand = (dx, dy) => { const u = unit(); l.x -= dx * u; l.z -= dy * u }
export const zoomLand = n => { l.span = min(480, max(16, l.span / n)) }
export const markWord = () => picked() >= 0 ? 'Remove marker' : marksAt(place()).length >= FULL ? 'No markers left' : 'Add marker'
export function toggleMark() { const p = place(), all = marksAt(p), i = picked(); if (i >= 0) setMarks(p, all.filter((_, n) => n !== i)); else if (all.length < FULL) { l.at = l.at.map(round); setMarks(p, [...all, [...l.at]]) } }

const WAYS = ['North', 'North-east', 'East', 'South-east', 'South', 'South-west', 'West', 'North-west']
function next() { // when the storm comes, or goes
  const t = l.now(), on = storm() > .3, mins = n => n < 60 ? 'within a minute' : `in about ${round(n / 60)} minute${n < 90 ? '' : 's'}`; if (weather.hold !== null) return on ? 'Over everything' : 'None'
  for (let n = 5; n < 900; n += 5) if (stormAt(t + n) > .3 !== on) return on ? `Over everything. Clears ${mins(n)}` : `None. The next comes ${mins(n)}`
}
export function landRows() {
  const [x, z] = l.at, n = picked(), d = hypot(x - me.pos.x, z - me.pos.z), high = up(), out = []; let name, sight
  if (high) { const g = world.i && LANDS[landsAt(x, z)]; name = g ? title(g.name) : world.i ? whereabouts() : 'Moon dust'; sight = !world.i || !(world.card.air > .05) ? 'No air, no weather' : dusty(x, z) ? 'Dust, blowing' : 'Clear' } else {
    const c = cityAt(x, z), s = strip(x, z), i = floor(x / 480), k = floor(z / 480), h = height(x, z), t = [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => hamlet(i + a, k + b))).filter(t => t && hypot(t.x - x, t.z - z) < 330)[0], box = [x - 700, z - 700, x + 700, z + 700]
    name = hypot(c.x - x, c.z - z) < c.r ? title(nameOf(c.x, c.z)) : hypot(VOLCANO.x - x, VOLCANO.z - z) < VOLCANO.r ? 'Volcano' : hypot(CARRIER.x - x, CARRIER.z - z) < 260 ? 'Aircraft carrier' : hypot(s.x - x, s.z - z) < 600 ? 'Airstrip' : t ? title(nameOf(t.x, t.z)) : h < 0 ? 'Sea' : h < 5 ? 'Beach' : h < 80 ? 'Open country' : h < 170 ? 'Hills' : 'Mountains'
    sight = spouts(...box).length ? 'Whirlwind' : fogs(...box).length ? 'Fog' : storm() > .3 ? season.snow ? 'Snow' : 'Rain' : cloud(x, z) > 0 ? 'Cloudy' : 'Clear'
  }
  const i = n >= 0 ? -1 : start(), k = i >= 0 ? i : n >= 0 ? raceAt() : -1
  if (k >= 0) { const c = track(k), b = best(k); if (k === i) name = c.name; let m = 0; for (let j = 1; j < c.at.length; j++) m += c.p[j].distanceTo(c.p[j - 1]); out.push([k === OWN ? 'Your race' : 'Air race', `${c.at.length} rings, ${units.far(m)} ${units.metric ? 'km' : 'miles'}. ${b ? 'Best ' + time(b.t) : 'No time yet'}`]) }
  out.push(['Weather there', sight]); if (!high) out.push(['Storm', next()])
  out.push(['From you', d < 200 ? 'You are here' : `${units.far(d)} ${units.metric ? 'km' : 'miles'}, ${WAYS[round(atan2(x - me.pos.x, me.pos.z - z) / PI * 4 + 8) % 8].toLowerCase()}`])
  return [n >= 0 ? `Marker ${n + 1}` : name, n >= 0 ? [['Place', name], ...out] : out]
}
