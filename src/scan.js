// What the player knows about each far world, and how they find out: hold it in the middle of the view and its card fills in a row at a time.
// main.js calls stepScan() once per step and drawScan() once per picture. The last row waits for a landing. Nothing here ever stops anybody from flying on
import { Vector3 } from 'three'
import { camera, W, H } from './render.js'
import { MOON, LUNE, aloft } from './lunar.js'
import { world, WORLDS, HOMECARD, MOONCARD } from './worlds.js'
import { sky, star, placeOf, starOf, worldOf } from './stars.js'
import { career, write, towns, keepTowns, names, setName, yards, MOST, PLAIN } from './career.js'
import { gun } from './railgun.js'
import { planet } from './planet.js'
import { hudParts, text, line, px, disc, safe, toScreen } from './hud.js'
import { say, buzz } from './fx.js'
import { quest } from './quests.js'
import * as sfx from './audio.js'

const BALL = 900000, free = {}, away = {}, GREEN = '#86f0a8', CREAM = '#f3e4cf', AMBER = '#e8b050', GREY = '#a5a3b8', { min, max, sqrt, round, floor } = Math
// name: what the player calls it. scan: how many rows are filled, 0 to 7. odd: they have landed. beacon: where they left a light. Free flight keeps only the name once the page closes (names), but for the worlds with a colony (towns)
export const trip = id => (career.on ? career.data.sys : away)[id] ??= { n: 0, left: 0, worlds: {} } // another star: how often they have been, how many jobs they had flown when they left, and its worlds
export const been = id => !id || !!(career.on ? career.data.sys : away)[id]?.n || !career.on && [towns(), yards()].some(o => Object.keys(o).some(p => starOf(+p) === id)) // where something of theirs stands they have been
export const known = (i = world.i, id = sky.at) => !career.on && towns()[placeOf(id, i)] || ((id ? trip(id).worlds : career.on ? career.data.worlds : free)[i] ??= { name: !career.on && names()[placeOf(id, i)] || '', scan: 0, odd: false, beacon: null })
export const nameOf = (i = world.i) => { // new only until they have looked at it, been there or settled it
  const k = known(i); return k.name || !career.on && names()[placeOf(sky.at, i)] || (k.scan || k.odd || k.beacon || k.col ? sky.at ? `${star(sky.at).name} ${i}` : PLAIN[i].toUpperCase() : 'A NEW WORLD')
}
export const placeName = p => p === 0 ? 'HOME' : p === 5 ? 'MOON' : known(worldOf(p), starOf(p)).name || (starOf(p) ? star(starOf(p)).name + ' ' + worldOf(p) : 'A NEW WORLD') // of a station, see placeOf()
// Leaving one star for another. What was settled there goes on growing while they fly elsewhere, by jobs and never by the clock
export function reached(id) {
  const n = career.on ? career.data.flights : 0, from = trip(sky.at), to = trip(id), gone = to.n ? n - to.left : 0; from.left = n; to.n++
  if (gone > 0) for (const k of Object.values(to.worlds)) if (k.town !== undefined) k.town = Math.min(12, k.town + Math.ceil(gone / 2))
  if (career.on) { const l = Object.entries(career.data.sys).filter(([i, s]) => +i && +i !== id && !Object.values(s.worlds).some(w => w.beacon)); while (l.length && Object.keys(career.data.sys).length > MOST) delete career.data.sys[l.shift()[0]] }
  learn(); return gone
}
gun.name = nameOf
export const learn = () => career.on ? write() : keepTowns()
export const canName = () => !!world.i && !gun.on && (known().scan > 6 || known().odd) && !known().name
export function nameIt(s, p = placeOf(sky.at, world.i)) { const n = String(s).toUpperCase().replace(/[^A-Z0-9 ]/g, '').replace(/ +/g, ' ').trim().slice(0, 12); if (!n) return false; known(worldOf(p), starOf(p)).name = n; if (!career.on) setName(p, n); learn(); say(n); sfx.fanfare(); return true }

const which = y => aloft(y) ? world.i || -1 : y > 125000 ? -2 : 0, KNOWN = { scan: 7, odd: true } // -1: the moon, -2: home, seen from past the station
const s = { held: false, close: 0, part: 0, out: 0, show: 0, t: 0, was: 0 }, look = new Vector3(), at = new Vector3(), spotted = {} // close: how far the brackets are in. out: how far the line and the card are. show: seconds the card stays once it is looked away from
export const scan = { s, box: null, dot: null, far: false } // box: where the card is. The tests look here
export function stepScan(dt, f, alive) {
  const i = gun.on && !world.i ? 0 : which(f.pos.y), old = i < 0, home = i === -2; scan.far = false; if (planet.dark || !i || which(camera.position.y) !== i) { s.was = 0; s.held = false; s.close = s.out = s.show = 0; return }
  const k = old ? KNOWN : known(), up = f.pos.y - (home ? 0 : MOON); s.t += dt; if (s.was !== i) { s.was = i; s.part = k.scan; s.told = 0 }
  if (f.landed && f.speed < 4 && !k.odd) { k.odd = true; learn(); s.show = 9; say(world.card.odd); sfx.fanfare(); buzz(40) }
  const wide = Math.asin((home ? BALL : LUNE) / ((home ? BALL : LUNE) + up)), off = Math.acos(min(1, max(-1, -camera.getWorldDirection(look).y))); scan.far = up > 5000
  if (old && s.close > .8) s.told += dt // those two cards show once on the way in, not every time
  s.held = alive && scan.far && !(old && (s.told > 7 || f.vel.y > 0)) && off < max(.3, wide * .55); s.close += ((s.held ? 1 : 0) - s.close) * min(1, dt * 5)
  if (s.held && s.part < 7) {
    if (s.close > .9) s.part = min(7, s.part + dt / .45) // quick enough to be full by the time a fast plane is down among the hills
    if (floor(s.part + 1e-6) > k.scan) { k.scan = floor(s.part + 1e-6); learn(); if (k.scan < 7) { sfx.beep(520 + k.scan * 90, .06, .05); buzz(12) } else { say(k.name || 'CARD IS FULL'); sfx.fanfare(); buzz(40, 1) } }
  }
  s.show = s.held ? 5 : max(0, s.show - dt); s.out += ((s.show > 0 && (s.close > .8 || s.out > .1 || !scan.far) ? 1 : 0) - s.out) * min(1, dt * 7)
}
export function drawScan(touch, shown) {
  scan.box = scan.dot = null; if (!shown || !s.was || s.was < 0 && quest.box) return
  const up = W < H, k = touch ? 2 : 1, c = camera.position, v = toScreen(at.set(c.x, c.y - 500, c.z)), home = s.was === -2, R0 = home ? BALL : LUNE, wide = Math.asin(R0 / (R0 + max(1, c.y - (home ? 0 : MOON))))
  const r = round(Math.tan(min(1.4, wide)) / Math.tan(camera.fov * Math.PI / 360) * H / 2), R = min(r, round(up ? W * .4 : H * .3)), seen = scan.far && v.ok, X = round(seen ? v.x : W / 2), Y = round(seen ? v.y : H * .4)
  if (seen && !s.held && s.part < 7 && r < H) for (let i = 0; i < 60; i++) if (i % 2) { const a = i / 30 * Math.PI; px(round(X + Math.sin(a) * (r + 3)), round(Y - Math.cos(a) * (r + 3)), k, k, AMBER) } // still far off, or not looked at yet
  if (seen && s.close > .05) {
    const e = round((R + 7 * k) * (2 - s.close)), l = 9 * k
    for (const a of [-1, 1]) for (const b of [-1, 1]) { px(min(X + a * e, X + a * (e - l)), Y + b * e, l + 1, k, GREEN); px(X + a * e, min(Y + b * e, Y + b * (e - l)), k, l + 1, GREEN) }
    if (s.part < 7 && s.close > .8) { const y = (s.part % 1.75 / 1.75 * 2 - 1) * R * .97, w = sqrt(max(0, R * R - y * y)); for (let x = -w; x < w; x++) px(round(X + x), round(Y + y + (1 - (x / w) ** 2) * R * .13), 1, k, GREEN) }
  }
  if (s.out < .05) return
  // The card sits beside it, or below it on an upright phone, with a line to it from a point on the ground
  const card = home ? HOMECARD : s.was < 0 ? MOONCARD : world.card, w = 130 * k, gap = up ? 6 : 7, tall = 22 + gap * 7, h = tall * k, x = round(up ? (W - w) / 2 : touch ? safe.r - w - 40 : min(W - w - 12, max(X + R + 44, W * .6))), y = round(up ? (seen ? H * .6 : safe.t + 205) : touch ? safe.t + 98 : max(70, Y - h / 2 - 8)), o = min(1, s.out * 1.4)
  if (seen) {
    const a = up ? X : round(X + R * .55), b = round(Y + (up ? R * .45 : -R * .3)), tx = up ? a : x, ty = up ? y : y + 9 * k, mx = up ? a : round(max(a + 6, tx - 22 * k)); disc(a, b, 2 * k, GREEN); scan.dot = [a, b, tx, ty]
    for (let i = 0; i < k; i++) { const p = min(1, o * 2), q = max(0, o * 2 - 1); line(a + i, b, a + (mx - a) * p + i, b + (ty - b) * p, GREEN); if (q && !up) px(mx, ty + i, (tx - mx) * q, 1, GREEN) }
  }
  if (o < .8) return
  scan.box = [x, y, x + w, y + h]; const n = s.was < 0 ? KNOWN : known(), t = (z, a, b, c) => text(z, a, b, c, 0, true); hudParts.g.save(); hudParts.g.translate(x, y); hudParts.g.scale(k, k)
  px(0, 0, 130, tall, '#110f1cd9'); px(0, 0, 130, 1, AMBER); px(0, tall - 1, 130, 1, AMBER); px(0, 0, 1, tall, AMBER); px(129, 0, 1, tall, AMBER)
  t(card.name || n.name || 'UNNAMED WORLD', 5, 5, AMBER); card.rows.forEach(([a, b], i) => { const done = n.scan > i; const y = 14 + i * gap; t(a, 5, y, done ? CREAM : GREY); if (done) t(b, 39, y, GREY); else if (floor(s.part) === i && s.held) t('READING', 39, y, GREEN) })
  t('ODDITY', 5, tall - 8, n.odd ? CREAM : GREY); if (n.odd || n.scan > 5) t(n.odd ? card.odd : 'LAND TO FIND OUT', 39, tall - 8, n.odd ? AMBER : GREEN)
  hudParts.g.restore()
}
