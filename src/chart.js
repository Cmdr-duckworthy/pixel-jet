// The map on the pause page. Three pictures: the ground of the planet below, which is landmap.js, every star around, and the worlds round one of them. touch.js opens it, main.js calls stepChart() while it shows.
// A new star has to be within one tank of where the player is. Any star they have been to can always be reached, home most of all
import { career, towns, away as lent, settled, waiting, hire, spare, planeOf, called, JOBS, GOODS, MAKES, FROM, LOADS } from './career.js'
import { at, star, system, near, apart, isStar, idOf, starOf, placeOf, habitable, sky, TANK } from './stars.js'
import { fuel } from './yard.js'
import { mine as theirs } from './visitors.js'
import { WORDS } from './words.js'
import { known, trip, been } from './scan.js'
import { world } from './worlds.js'
import { planet } from './planet.js'
import { card, ball } from './railcard.js'
import { warp, course, hasDrive, crude, within, SHORT } from './warp.js'
import { books, held, toll } from './corvus.js'
import { hudParts, px, disc, line, text } from './hud.js'
import { still } from './talk.js'
import { landed, openLand, drawLand, pickLand, moveLand, dragLand, zoomLand, landRows, markWord, toggleMark, goalWord, toggleGoal, raceAt, raceWord, racing } from './landmap.js'
import * as sfx from './audio.js'

const $ = id => document.getElementById(id), GREEN = '#86f0a8', AMBER = '#ffd070', CREAM = '#f3e4cf', GREY = '#a5a3b8', DIM = '#55597a', RUST = '#e0603a', INK = '#110f1c', { max, min, round, floor, cos, sin, hypot, PI } = Math
const title = s => s.toLowerCase().split(' ').map(w => w && w[0].toUpperCase() + w.slice(1)).join(' '), HANDS = ['magpie', 'finch']
// home, then each world's: how wide, how high, where on it
const ORBITS = [[34, 21, 3.6], [57, 36, .7], [79, 50, 5.3], [101, 63, 2.3], [122, 76, 3.75]], RISK = ['None. June would tell you', 'Meteor showers', 'A low roof, and ice hanging from it', 'Lava, and smoke you cannot see through', 'Too deep, and the hull gives in']
import { chart } from './touch.js'
export { chart }
Object.assign(chart, { land: false, stars: true, id: 0, i: 0, x: 0, y: 0, z: 30, t: 0, open: openChart, move: moveChart, zoom: n => zoomChart(n) }) // land: the ground, not the sky. stars: which of the two pictures of the sky. id: the star that is picked, i: the world. x, y, z: what the star picture is looking at, and how many dots to a cell
const c = chart; let W = 1, H = 1, k = 2, go = {}, alone = true
const far = () => !career.on || career.data.moon === LOADS.length, drive = () => !career.on || career.data.drive > 3
const word = (i, id = c.id) => id ? known(i, id).name ? title(known(i, id).name) : known(i, id).scan ? 'Unnamed' : '???' : i ? known(i, 0).name ? title(known(i, 0).name) : known(i, 0).scan ? career.on ? title(called(i)) : 'Unnamed' : '???' : 'Home'
const short = () => crude(go.ship()), reach = id => within(go.ship(), id) || !short() && (been(id) || apart(sky.at, id) <= TANK * fuel()), list = () => c.id ? system(c.id).map((_, i) => i).slice(1) : ORBITS.map((_, i) => i)
export function openChart() { c.on = true; c.stars = drive(); c.id = sky.at; c.i = sky.at ? world.i || 1 : 0; [c.x, c.y] = at(sky.at); c.land = landed(go.ship()); openLand(go.ship()); show(); say('') }
const say = s => { $('s-note').textContent = s }

// Where things are on the picture
const spot = id => { const [x, y] = at(id); return [round(W / 2 + (x - c.x) * c.z), round(H / 2 + (y - c.y) * c.z)] }
const size = () => min(W / 264, H / 172), orbit = i => { const s = max(.62, size()), [a, b, u] = ORBITS[i]; return [round(W / 2 + cos(u) * a * s), round(H / 2 + sin(u) * b * s)] }
function around() { const l = [], X = W / 2 / c.z + 1, Y = H / 2 / c.z + 1; for (let x = floor(c.x - X); x <= c.x + X; x++) for (let y = floor(c.y - Y); y <= c.y + Y; y++) { const id = idOf(x, y); if (isStar(id)) l.push(id) } return l }
const specks = () => { for (let i = 0; i < 90; i++) px((i * 97 - (c.stars ? round(c.x * 6) : 0) % W + W * 9) % W, (i * 61 - (c.stars ? round(c.y * 6) : 0) % H + H * 9) % H, 1, 1, i % 5 ? '#39395a' : GREY) }
const frame = (x, y, r) => { for (const a of [-1, 1]) for (const b of [-1, 1]) { px(x + a * r - (a > 0 ? 3 : 0), y + b * r, 4, 1, AMBER); px(x + a * r, y + b * r - (b > 0 ? 3 : 0), 1, 4, AMBER) } }
const you = (x, y) => { for (let n = 0; n < 3; n++) px(x - 2 + n, y + n, 5 - n * 2, 1, GREEN) }
const folk = id => !career.on ? Object.keys(towns()).filter(p => starOf(+p) === id).length : id ? Object.values(been(id) ? trip(id).worlds : {}).filter(w => w.col > 3).length : [1, 2, 3, 4].filter(i => settled(i)).length + 1
const dots = (x, y, r, col) => { for (let n = 0; n < 24; n += 2) px(round(x + sin(n / 12 * PI) * r), round(y + cos(n / 12 * PI) * r), 1, 1, col) }, theirsAt = id => books().own.some(p => starOf(p) === id)
function drawStars() {
  const ids = around(), old = ids.filter(been), [hx, hy] = spot(sky.at), R = (short() ? SHORT : TANK * fuel()) * c.z
  for (let i = 0; i < 90; i++) if (i % 3) px(round(hx + cos(i / 45 * PI) * R), round(hy + sin(i / 45 * PI) * R), 1, 1, '#3f8a62') // what one tank reaches
  for (const id of old) { const o = old.filter(o => o !== id && apart(o, 0) < apart(id, 0)).sort((a, b) => apart(a, id) - apart(b, id))[0]; if (o !== undefined) line(...spot(id), ...spot(o), '#4c495d') } // the way they came, more or less
  if (warp.to && warp.to.id !== sky.at) { const [x, y] = spot(warp.to.id), d = hypot(x - hx, y - hy); for (let n = 6; n < d - 6; n++) if ((n - (still.matches ? 0 : floor(c.t * 9)) % 6 + 6) % 6 < 3) px(round(hx + (x - hx) * n / d), round(hy + (y - hy) * n / d), 1, 1, GREEN) }
  for (const id of ids) {
    const [x, y] = spot(id), s = star(id)
    if (been(id)) { disc(x, y, 5, id ? INK : '#8b8396'); disc(x, y, 4, id ? s.sun.map : '#fffdf5'); px(x - 2, y - 2, 2, 1, '#fffdf5'); if (s.twin) { disc(x + 6, y - 4, 2, s.sun.map) } if (folk(id)) for (let n = 0; n < 20; n++) px(round(x + sin(n / 10 * PI) * 8), round(y + cos(n / 10 * PI) * 8), 1, 1, GREEN); if (c.z > 20 || id === c.id) text(s.name, x + 1, y + 11, id === c.id ? CREAM : GREY, 1, true) } else { const ok = reach(id); for (let n = 0; n < 12; n += 2) px(round(x + sin(n / 6 * PI) * 4), round(y + cos(n / 6 * PI) * 4), 1, 1, ok ? GREY : DIM); if (ok) text('?', x - 1, y - 2, CREAM); else px(x, y, 1, 1, GREY) }
    if (theirsAt(id)) dots(x, y, 10, RUST); if (id && books().to && starOf(books().to) === id && (still.matches || c.t % 1 < .6)) dots(x, y, 12, RUST)
    if (id && id === theirs().to && !been(id)) for (let n = 0; n < 16; n++) px(round(x + sin(n / 8 * PI + c.t * .4) * 9), round(y + cos(n / 8 * PI + c.t * .4) * 9), 1, 1, '#' + WORDS[n % 8].c.toString(16).padStart(6, '0')) // the one they drew
    if (id === c.id) frame(x, y, 11); if (id === sky.at) you(x, y - 16)
  }
}
const bend = (a, b, u) => { const [x, y] = orbit(a), [X, Y] = orbit(b), k = sin(u * PI) * 14, l = hypot(X - x, Y - y) || 1; return [x + (X - x) * u + (Y - y) / l * k, y + (Y - y) * u - (X - x) / l * k] }
function drawWorlds() {
  const s = star(c.id), S = max(.62, size()), way = (a, b, col, dot) => { for (let n = 2; n < 30; n++) if ((n + (still.matches ? 0 : floor(c.t * 5))) % 3) px(...bend(a, b, n / 32).map(round), 2, 1, col); if (dot) { const u = (still.matches ? .5 : c.t * .13 + b * .2) % 1, [x, y] = bend(a, b, u < .5 ? u * 2 : 2 - u * 2).map(round); disc(x, y, 2, INK); disc(x, y, 1, '#fffdf5') } }
  for (const i of list()) for (let n = 0; n < 90; n++) if (n % 2) px(round(W / 2 + cos(n / 45 * PI) * ORBITS[i][0] * S), round(H / 2 + sin(n / 45 * PI) * ORBITS[i][1] * S), 1, 1, i === c.i ? '#e8b050' : DIM)
  const x = round(W / 2), y = round(H / 2); if (s.twin) disc(x + 13, y - 7, 5, s.sun.map); disc(x, y, 12, '#d9822f'); disc(x, y, 10, s.sun.map); disc(x - 2, y - 2, 6, '#ffe9a0')
  if (!c.id && career.on) { for (let i = 1; i < 5; i++) if (settled(i) && settled(FROM[i])) way(FROM[i], i, '#3f8a62'); for (const h of Object.values(career.data.hire)) if (h.to) way(0, h.to, GREEN, !h.back) } // goods that go round by themselves, and your own pilots
  for (const i of list()) {
    const [x, y] = orbit(i), n = i && known(i, c.id); ball(x, y, i, !i || n.scan > 0, i ? system(c.id)[i] : undefined); if (n?.beacon && c.t % 1.6 < .8) px(x - 1, y - 13, 2, 2, AMBER); if ((c.id || !career.on) && n?.col > 3) for (let q = 0; q < 24; q += 2) px(round(x + sin(q / 12 * PI) * 12), round(y + cos(q / 12 * PI) * 12), 1, 1, GREEN)
    if (c.id && i) { const p = placeOf(c.id, i); if (held(p)) dots(x, y, 12, RUST); else if (books().to === p && (still.matches || c.t % 1 < .6)) dots(x, y, 14, RUST) }
    if (!c.id && i && i === card.course || warp.to?.id === c.id && warp.to.i === i) { line(x, y - 24, x, y - 17, GREEN); you(x, y - 18) } else if (c.id === sky.at && i === world.i && (i || !planet.dark)) you(x, y - 19)
    if (i === c.i) frame(x, y, 13)
  }
}
function draw() {
  const v = $('s-view'), r = v.parentElement.getBoundingClientRect(); if (r.width < 9) return; k = r.width > 640 ? 3 : 2; const w = max(120, round(r.width / k)), h = max(90, round(r.height / k)); if (w !== v.width || h !== v.height) { v.width = w; v.height = h } W = w; H = h
  if (c.land && !landed(go.ship())) { c.land = false; show() }
  const g = v.getContext('2d'), was = hudParts.swap(g); px(0, 0, W, H, INK); if (c.land) drawLand(W, H, g, still.matches ? 0 : c.t); else if (specks(), c.stars) drawStars(); else drawWorlds(); hudParts.swap(was)
}

// What is known about the one that is picked, and what can be done about it
function rows() {
  if (c.land) return landRows()
  if (c.stars) {
    const s = star(c.id), old = been(c.id); if (!old) return ['???', [['Sun', reach(c.id) ? s.sun.name : '???'], ['Been there', 'Never'], ['Worlds', '???'], ['Distance', reach(c.id) ? short() ? 'One short jump' : 'One tank' : 'Too far for ' + (short() ? 'a short jump' : 'one tank')]]]
    const t = c.id ? trip(c.id) : null, l = Object.values(t?.worlds ?? {}), here = c.id === sky.at, gone = career.on && t && !here ? career.data.flights - t.left : 0, free = c.id ? waiting().filter(w => w.star === c.id).length : 0
    return [title(s.name), [['Sun', s.sun.name + (s.twin ? ', and a second one' : '')], ['Been there', c.id ? t.n === 1 ? 'Once' : t.n + ' times' : 'You live here'], ['Worlds', c.id ? `${system(c.id).length - 1}, ${l.filter(w => w.scan).length} looked at` : 'Four, and a moon'], ...career.on ? [['Colonies', String(folk(c.id) - !c.id || 'None')], ['While you were away', here ? 'You are here' : !gone ? 'Nothing yet' : l.some(w => w.col > 3) ? `${gone} jobs, and ${min(12, Math.ceil(gone / 2))} new houses` : `${gone} jobs. Nobody noticed`], ['Waiting for you', !c.id ? 'June. The kettle is on' : free ? `${free} light${free > 1 ? 's' : ''}, and nobody there` : l.some(w => w.col > 3) ? 'People who know your name' : 'A world without a light']] : []]]
  }
  const i = c.i, n = i ? known(i, c.id) : null, C = c.id ? system(c.id)[i] : null, all = c.id || i === 1 ? 8 : 4, col = n?.col ?? 0, at = c.id && i ? placeOf(c.id, i) : 0, step = !i ? 'Harrow Field' : held(at) ? 'Corvus, and a fleet over it' : at && books().to === at ? career.on ? `Corvus lands in ${books().left} job${books().left > 1 ? 's' : ''}` : 'Corvus is on the way' : col >= all ? 'People live there' : !n.scan && !n.odd && !n.name ? 'Nobody has looked yet' : !n.beacon ? 'No light there yet' : !career.on ? 'Your light, blinking' : col ? `${GOODS[col - 1] ?? 'The big ship'}, step ${col} of ${all}` : 'A light, and nobody'
  return [word(i), [['Colony', step], ...held(at) && career.on ? [['Your pilots', `Bring in ${round(toll() * 100)}% of it`]] : [], ...c.id ? n.scan ? C.rows.slice(0, 3).map(([a, b]) => [title(a), b[0] + b.slice(1).toLowerCase()]) : [['Shape', '???']] : career.on ? [['Makes', !i ? 'Food, mostly' : n.scan ? title(MAKES[i]) : '???'], ['Wants', !i ? 'New ground' : n.scan ? `${title(MAKES[FROM[i]])}, from ${known(FROM[i], 0).scan ? called(FROM[i]) : 'somewhere else'}` : '???']] : [], ['Danger', !i || n.scan ? c.id ? C.risk : RISK[i] : '???']]]
}
// The colony ship: what the button says, and whether it can go. A career has its own story for the first one, and wants a light there and a plane for it
function send() {
  const n = known(c.i, c.id), way = JOBS[c.id ? 'settle' : 'convoy'].rides
  return n.col > 3 ? 'People live there' : held(placeOf(c.id, c.i)) ? 'Corvus holds it' : !habitable(c.id, c.i) ? 'Nobody could live there' : career.on && !n.beacon ? 'Needs your light there' : career.on && !way.some(r => career.data.own.includes(r) && !lent(r)) ? 'Needs a space plane' : c.id && !drive() ? 'Needs the hyperdrive' : c.id && !career.on && !within({ spec: { warp: true } }, c.id) ? 'Too far' : career.job || career.sent || go.busy?.() ? 'Not right now' : ''
}
const pilot = () => HANDS.find(w => career.data?.met[w] !== undefined && !career.data.hire[w])
function show() {
  const [head, l] = rows(), main = $('s-go'), lev = $('s-level'), r = $('s-route'), here = c.stars ? c.id === sky.at : c.id === sky.at && c.i === world.i, away = c.id || sky.at, set = warp.to && warp.to.id === c.id && (c.stars || warp.to.i === c.i)
  $('s-facts').innerHTML = `<dt class="big">${head}</dt>` + l.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join('')
  const ground = $('s-land'), mark = $('s-mark'), way = $('s-goal'), fly = $('s-race'); way.hidden = !c.land; fly.hidden = !c.land || !racing() && raceAt() < 0; ground.hidden = !landed(go.ship()); ground.textContent = c.land ? 'Star map' : 'Planet map'; mark.hidden = !c.land; main.hidden = c.land; $('s-sky').ariaLabel = c.land ? 'Planet map. The arrow keys move the place that is picked' : 'Star map. The arrow keys go from star to star'
  if (c.land) { mark.textContent = markWord(); mark.disabled = mark.textContent[0] === 'N'; way.textContent = goalWord(); way.disabled = way.textContent[0] === 'Y'; const no = !racing() && go.noRace(); fly.textContent = no || raceWord(); fly.disabled = !!no; for (const k of ['s-list', 's-level', 's-send', 's-name', 's-route']) $(k).hidden = true; return }
  $('s-list').hidden = c.stars; if (!c.stars) $('s-list').innerHTML = list().map(i => `<button data-world="${i}" aria-pressed="${i === c.i}">${word(i)}</button>`).join('')
  lev.hidden = !been(c.id) && c.stars; lev.textContent = c.stars ? 'See its worlds' : 'All stars'
  if (c.stars || away) { main.textContent = set ? 'Course is set' : here ? 'You are here' : !drive() ? 'Needs the hyperdrive' : !reach(c.id) ? 'Too far' : c.stars ? been(c.id) ? 'Jump back' : 'Jump' : 'Jump there'; main.disabled = !alone || !drive() || !reach(c.id) || here && !set || !c.stars && !c.id && !sky.at } else { main.textContent = c.i && card.course === c.i ? 'Course is set' : c.i ? 'Set course' : 'No course'; main.disabled = !far() || !alone }
  const q = $('s-send'); q.hidden = c.stars || !c.i || career.on && !settled(1); if (!q.hidden) { const no = send(); q.textContent = no || 'Send colony ship'; q.disabled = !!no || !alone }
  const w = !c.stars && c.i ? known(c.i, c.id) : null, b = $('s-name'); b.hidden = !(w?.scan || w?.odd || w?.name); if (w) b.textContent = w.name ? 'Rename' : 'Name it'
  r.hidden = c.stars || !!c.id || !career.on; r.disabled = !(c.i && !c.id && career.on && settled(c.i) && pilot() && spare().some(p => planeOf(p).space)); r.title = r.disabled ? 'Needs people there, a free pilot and a space plane to spare' : ''
}
function set() {
  if ($('s-go').disabled) return; sfx.clunk()
  if (!c.stars && !c.id && !sky.at) { card.course = c.i; show(); return say(c.i ? 'Course is set. In a space plane, go up to space, point at the ring and hold the throttle open. Railguns aim there too.' : 'The railguns point where they always did.') }
  const to = { id: c.id, i: c.stars ? +!!c.id : c.i }; if (warp.to && warp.to.id === to.id && warp.to.i === to.i) { course(null); show(); return say('No course any more.') }
  course(to.id, to.i); show(); const f = go.ship(); say(!hasDrive(f) ? 'Course is set. Only the Starling, the Peregrine and the Shrike can jump.' : f.space && !f.landed ? 'Course is set. Point at the ring in the sky and hold the throttle open.' : 'Course is set. Go up to space, point at the ring and hold the throttle open.')
}
const choose = id => { if (id === c.id && c.stars) return; c.id = id; c.i = id ? 1 : 0; sfx.notch(); say(''); show() }
function pick(x, y) { // a tap: whatever is nearest to it
  if (c.land) { pickLand(x, y); sfx.notch(); return show() }
  if (c.stars) { const l = around().map(id => [hypot(spot(id)[0] - x, spot(id)[1] - y), id]).sort((a, b) => a[0] - b[0])[0]; if (l && l[0] < 16) choose(l[1]) } else { const l = list().map(i => [hypot(orbit(i)[0] - x, orbit(i)[1] - y), i]).sort((a, b) => a[0] - b[0])[0]; if (l && l[0] < 26) { c.i = l[1]; sfx.notch(); say(''); show() } }
}
export function moveChart(b) { // 12 up, 13 down, 14 left, 15 right: on to the nearest one that way. False if there is none
  if (c.land) { moveLand(...[[0, -1], [0, 1], [-1, 0], [1, 0]][b - 12]); sfx.notch(); show(); return true }
  if (!c.stars) { if (b < 14) return false; const l = list(), n = l.indexOf(c.i) + (b > 14 ? 1 : -1); if (!l[n] && l[n] !== 0) return false; c.i = l[n]; sfx.notch(); show(); return true }
  const [dx, dy] = [[0, -1], [0, 1], [-1, 0], [1, 0]][b - 12], [x, y] = at(c.id); let best = null, m = 1e9; for (const id of near(c.id, 2.6)) { const [u, v] = at(id), on = (u - x) * dx + (v - y) * dy, off = Math.abs((u - x) * dy) + Math.abs((v - y) * dx); if (on > .2 && on > off * .8 && on + off * 1.6 < m) { m = on + off * 1.6; best = id } }
  if (best !== null) { choose(best); const [u, v] = at(best), X = W / 2 / c.z - .8, Y = H / 2 / c.z - .8; c.x = min(u + X, max(u - X, c.x)); c.y = min(v + Y, max(v - Y, c.y)) } return true
}
export const zoomChart = n => { if (c.land) return zoomLand(n); c.z = min(70, max(9, c.z * n)) }
export function setupChart(hooks) { // hooks: { ship(), route(world), send(star, world), name(place, then), busy(), race(course), noRace() }
  go = hooks; const s = $('s-sky'), fingers = new Map(); let moved = 0, wide = 0
  const place = e => { const r = s.getBoundingClientRect(); return [(e.clientX - r.left) / k, (e.clientY - r.top) / k] }
  s.onpointerdown = e => { s.setPointerCapture(e.pointerId); fingers.set(e.pointerId, place(e)); if (fingers.size === 1) moved = 0; else moved = 99; wide = 0 }
  s.onpointermove = e => { const was = fingers.get(e.pointerId); if (!was) return; const now = place(e); fingers.set(e.pointerId, now); if (!c.stars && !c.land) return
    if (fingers.size > 1) { const [a, b] = [...fingers.values()], d = hypot(a[0] - b[0], a[1] - b[1]); if (wide) zoomChart(d / wide); wide = d } else { moved += hypot(now[0] - was[0], now[1] - was[1]); if (moved > 4) if (c.land) dragLand(now[0] - was[0], now[1] - was[1]); else { c.x -= (now[0] - was[0]) / c.z; c.y -= (now[1] - was[1]) / c.z } } }
  s.onpointerup = e => { if (fingers.delete(e.pointerId) && moved <= 4) pick(...place(e)) }; s.onpointercancel = e => fingers.delete(e.pointerId)
  s.onwheel = e => { e.preventDefault(); if (c.stars || c.land) zoomChart(e.deltaY < 0 ? 1.15 : 1 / 1.15) }; s.onclick = e => { if (!e.detail) (c.land ? $('s-goal').disabled ? $('s-mark') : $('s-goal') : $('s-go').disabled ? $('s-level') : $('s-go')).focus({ focusVisible: true }) } /* from the map on to its buttons */; s.onkeydown = e => { if (e.key === '+' || e.key === '=') zoomChart(1.2); if (e.key === '-') zoomChart(1 / 1.2) }
  $('s-go').onclick = set; $('s-land').onclick = () => { c.land = !c.land; say(''); show() }; $('s-goal').onclick = () => { toggleGoal(); sfx.clunk(); show() }; $('s-race').onclick = () => { sfx.clunk(); hooks.race(raceAt()) }; $('s-mark').onclick = () => { toggleMark(); sfx.clunk(); show() }; $('s-level').onclick = () => { c.stars = !c.stars; say(''); show() }; $('s-send').onclick = () => hooks.send(c.id, c.i); $('s-name').onclick = () => hooks.name(placeOf(c.id, c.i), () => { show(); $('s-name').focus({ focusVisible: false }) }); $('s-route').onclick = () => hooks.route(c.i, pilot())
  $('s-list').onclick = e => { const b = e.target.closest('button'); if (!b) return; c.i = +b.dataset.world; sfx.notch(); say(''); show(); $('s-list').querySelector(`[data-world="${c.i}"]`).focus({ focusVisible: false }) }
}
let wait = 0
export function stepChart(dt, solo = true) { if (!c.on) return; if (alone !== solo) { alone = solo; show() } c.t += dt; if ((wait -= dt) <= 0) { wait = .06; draw() } }
